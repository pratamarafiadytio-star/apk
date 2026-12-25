import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:file_picker/file_picker.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';
import 'services/release_service.dart';
import 'services/snapshot_store.dart';
import 'screens.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const NadiApp());
}

class NadiApp extends StatelessWidget {
  const NadiApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        debugShowCheckedModeBanner: false,
        title: 'Nadi',
        theme: ThemeData(
            useMaterial3: true,
            colorScheme: ColorScheme.fromSeed(seedColor: rose)),
        home: const NadiHome(),
      );
}

class NadiHome extends StatefulWidget {
  const NadiHome({super.key});
  @override
  State<NadiHome> createState() => _NadiHomeState();
}

class _NadiHomeState extends State<NadiHome> with WidgetsBindingObserver {
  final splashDelay = Future<void>.delayed(const Duration(milliseconds: 1050));
  Map<String, dynamic> model = {};
  String screen = 'loading';
  DateTime? lastCheck;
  Timer? refresh;

  void checkWhenActive() {
    if (!mounted ||
        model['ready'] != true ||
        screen == 'welcome' ||
        WidgetsBinding.instance.lifecycleState != AppLifecycleState.resumed)
      return;
    if (lastCheck == null ||
        DateTime.now().difference(lastCheck!) >= const Duration(minutes: 15)) {
      unawaited(checkUpdate());
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) checkWhenActive();
  }

  static const files = MethodChannel('id.daysheet.nadi/files');
  final store = SnapshotStore();
  final releases = ReleaseService();
  late final WebViewController web;
  PackageInfo? package;
  SharedPreferences? prefs;
  StreamSubscription<RemoteMessage>? incoming, opened;
  bool firebaseReady = false, pageReady = false, checking = false;
  bool pushEnabled = false;
  String? loadError;
  File? verifiedApk;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    refresh =
        Timer.periodic(const Duration(minutes: 15), (_) => checkWhenActive());
    files.setMethodCallHandler((call) async {
      if (call.method == 'showUpdate' && screen != 'welcome')
        await checkUpdate(manual: true);
    });
    web = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(const Color(0xfff6f8f6))
      ..addJavaScriptChannel('NadiNativeBridge',
          onMessageReceived: (m) => unawaited(bridge(m.message)))
      ..addJavaScriptChannel('NadiPdfBridge',
          onMessageReceived: (m) => unawaited(exportFile(m.message)))
      ..setNavigationDelegate(NavigationDelegate(
        onNavigationRequest: (req) {
          final u = Uri.tryParse(req.url);
          return req.url == 'about:blank' ||
                  (u?.scheme == 'file' &&
                      u?.path ==
                          '/android_asset/flutter_assets/assets/index.html')
              ? NavigationDecision.navigate
              : NavigationDecision.prevent;
        },
        onPageFinished: (_) => unawaited(onPageReady()),
        onWebResourceError: (error) {
          if (error.isForMainFrame == true && mounted) {
            setState(() => loadError = 'Tidak dapat membuka antarmuka lokal.');
          }
        },
      ));
    unawaited(start());
  }

  Future<void> start() async {
    try {
      package = await PackageInfo.fromPlatform();
      prefs = await SharedPreferences.getInstance();
      if (web.platform is AndroidWebViewController) {
        await (web.platform as AndroidWebViewController)
            .setOnShowFileSelector((params) async {
          final backup = params.acceptTypes
              .any((e) => e.contains('json') || e.contains('sql'));
          final picked = await FilePicker.platform.pickFiles(
            type: FileType.custom,
            allowedExtensions:
                backup ? ['json', 'sql'] : ['jpg', 'jpeg', 'png', 'webp'],
          );
          return picked?.files
                  .where((file) => file.path != null)
                  .map((file) => File(file.path!).uri.toString())
                  .toList() ??
              [];
        });
      }
      await web.loadFlutterAsset('assets/index.html');
      if (enableFcm) {
        unawaited(startFcm());
      } else {
        pushEnabled =
            prefs?.getBool('release_notifications_$releaseChannel') == true;
        if (pushEnabled)
          try {
            await scheduleUpdates(true);
          } catch (_) {
            pushEnabled = false;
          }
      }
    } catch (_) {
      if (mounted)
        setState(
            () => loadError = 'Aplikasi gagal dimulai. Silakan coba lagi.');
    }
  }

  Future<void> startFcm() async {
    if (!enableFcm) return;
    try {
      await Firebase.initializeApp();
      firebaseReady = true;
      final settings =
          await FirebaseMessaging.instance.getNotificationSettings();
      pushEnabled = prefs?.getBool('release_notifications_$releaseChannel') ==
              true &&
          (settings.authorizationStatus == AuthorizationStatus.authorized ||
              settings.authorizationStatus == AuthorizationStatus.provisional);
      if (pushEnabled) {
        await FirebaseMessaging.instance
            .subscribeToTopic('nadi_release_$releaseChannel');
      } else {
        await FirebaseMessaging.instance
            .unsubscribeFromTopic('nadi_release_$releaseChannel');
      }
      incoming = FirebaseMessaging.onMessage.listen((m) {
        if (pushEnabled && m.data['channel'] == releaseChannel)
          unawaited(checkUpdate());
      });
      opened = FirebaseMessaging.onMessageOpenedApp
          .listen((_) => unawaited(checkUpdate(manual: true)));
      final initial = await FirebaseMessaging.instance.getInitialMessage();
      if (initial != null && pageReady) unawaited(checkUpdate(manual: true));
    } catch (_) {
      firebaseReady = false;
    }
    await sendInfo();
  }

  Future<void> onPageReady() async {
    if (!mounted) return;
    try {
      final result =
          (await web.runJavaScriptReturningResult('v6StorageStatus()'))
              .toString();
      final localSavedAt = int.tryParse(
            (await web.runJavaScriptReturningResult('v6LocalSavedAt()'))
                .toString()
                .replaceAll('"', ''),
          ) ??
          0;
      final saved = await store.read();
      if (saved != null) {
        final snapshotSavedAt =
            DateTime.parse(saved['saved_at']!).toLocal().millisecondsSinceEpoch;
        final storageState = result.replaceAll('"', '');
        if (storageState != 'present' ||
            (localSavedAt > 0 && snapshotSavedAt > localSavedAt)) {
          final restored = await web.runJavaScriptReturningResult(
            'v6RestoreSnapshot(${jsonEncode(saved['state'])},$snapshotSavedAt,true)',
          );
          if (restored == true || restored.toString() == 'true') return;
        }
      }
      if (result.replaceAll('"', '') == 'unavailable') {
        message(
            'Penyimpanan lokal tidak dapat diakses. Jangan masukkan data penting sebelum memulihkannya.');
      }
    } catch (_) {
      message('Salinan pemulihan lokal tidak dapat diperiksa.');
    }
    if (!mounted) return;
    await splashDelay;
    if (!mounted) return;
    setState(() {
      pageReady = true;
      loadError = null;
    });
    await sendInfo();
    try {
      await web.runJavaScript('nadiAttach()');
    } catch (_) {
      if (mounted) setState(() => loadError = 'Gagal membuka Beranda.');
    }
  }

  Future<void> sendInfo() async {
    if (!pageReady) return;
    final info = {
      'version': package?.version ?? '0.8.1',
      'build': package?.buildNumber ?? '9',
      'channel': releaseChannel,
      'fcm': firebaseReady || !enableFcm
          ? (pushEnabled ? 'Aktif' : 'Nonaktif')
          : 'Belum dikonfigurasi',
      'server': releases.origin?.host ?? 'Belum dikonfigurasi'
    };
    try {
      await web.runJavaScript('v6SetNativeInfo(${jsonEncode(info)})');
    } catch (_) {}
  }

  void message(String text) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));
  }

  Future<void> bridge(String raw) async {
    try {
      if (raw.length > 128 * 1024 * 1024) throw const FormatException();
      final d = jsonDecode(raw) as Map<String, dynamic>;
      switch (d['action']) {
        case 'tour':
        case 'screen':
          if (!mounted || !pageReady) return;
          setState(() {
            if (d['summary'] != null)
              model = d['summary'] as Map<String, dynamic>;
            screen = d['action'] == 'tour' || model['ready'] != true
                ? 'welcome'
                : d['page'] == 'home'
                    ? 'home'
                    : 'modules';
          });
          if (screen == 'home') checkWhenActive();
          break;
        case 'saveSnapshot':
          await store.save(d['state'] as String);
          break;
        case 'checkUpdate':
          await checkUpdate(manual: true);
          break;
        case 'notificationSettings':
          await notificationSettings();
          break;
      }
    } catch (_) {
      message('Operasi lokal tidak berhasil. Periksa ruang penyimpanan.');
    }
  }

  Future<void> exportFile(String raw) async {
    try {
      if (raw.length > 56 * 1024 * 1024) throw const FormatException();
      final d = jsonDecode(raw) as Map<String, dynamic>;
      var data = d['data'] as String;
      if (data.contains(',')) data = data.substring(data.indexOf(',') + 1);
      if (data.length > 64 * 1024 * 1024) throw const FormatException();
      final result = await files.invokeMethod<String>('saveFile', {
        'name': d['filename'],
        'mime': d['mime'] ?? 'application/pdf',
        'bytes': base64Decode(data),
      });
      message('Tersimpan: $result');
    } catch (_) {
      message('Gagal menyimpan file. Coba ekspor ulang.');
    }
  }

  Future<void> scheduleUpdates(bool enabled) async {
    await files.invokeMethod<void>('scheduleUpdates', {
      'enabled': enabled,
      'endpoint': releases.origin!
          .resolve('/api/version?channel=$releaseChannel')
          .toString()
    });
  }

  Future<void> notificationSettings() async {
    final enabled = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
              title: const Text('Notifikasi versi baru'),
              content: Text(pushEnabled
                  ? 'Notifikasi pembaruan saat ini aktif.'
                  : 'Periksa versi setiap 6 jam saat online dan beri tahu jika ada versi baru? Waktu pemeriksaan mengikuti pengaturan baterai Android.'),
              actions: [
                TextButton(
                    onPressed: () => Navigator.pop(ctx),
                    child: const Text('Batal')),
                FilledButton(
                    onPressed: () => Navigator.pop(ctx, !pushEnabled),
                    child: Text(pushEnabled ? 'Nonaktifkan' : 'Aktifkan')),
              ],
            ));
    if (enabled == null) return;
    try {
      if (!firebaseReady) {
        if (enabled && await files.invokeMethod<bool>('allowUpdates') != true) {
          message('Izinkan notifikasi Nadi di pengaturan Android.');
          return;
        }
        await scheduleUpdates(enabled);
        pushEnabled = enabled;
        await prefs?.setBool('release_notifications_$releaseChannel', enabled);
        await sendInfo();
        return;
      }
      final messaging = FirebaseMessaging.instance;
      if (enabled) {
        final permission = await messaging.requestPermission();
        if (permission.authorizationStatus != AuthorizationStatus.authorized &&
            permission.authorizationStatus != AuthorizationStatus.provisional) {
          message('Izin notifikasi belum diberikan.');
          return;
        }
        await messaging.subscribeToTopic('nadi_release_$releaseChannel');
      } else {
        await messaging.unsubscribeFromTopic('nadi_release_$releaseChannel');
      }
      pushEnabled = enabled;
      await prefs?.setBool('release_notifications_$releaseChannel', enabled);
      await sendInfo();
    } catch (_) {
      message('Pengaturan notifikasi gagal. Coba lagi saat online.');
    }
  }

  Future<void> checkUpdate({bool manual = false}) async {
    if (checking || !mounted) return;
    if (releases.origin == null) {
      if (manual) message('Server release belum dikonfigurasi.');
      return;
    }
    checking = true;
    lastCheck = DateTime.now();
    try {
      if (manual) message('Memeriksa pembaruan…');
      final info = await releases.latest();
      final current = int.tryParse(package?.buildNumber ?? '0') ?? 0;
      if (info == null || info.build <= current) {
        if (manual)
          message(info == null
              ? 'Belum ada rilis di server.'
              : 'Versi aplikasi sudah terbaru.');
        return;
      }
      final key = 'last_prompt_build_$releaseChannel';
      if (!manual &&
          (screen == 'welcome' ||
              ((prefs?.getInt(key) ?? 0) >= info.build &&
                  DateTime.now().millisecondsSinceEpoch -
                          (prefs?.getInt('${key}_at') ?? 0) <
                      86400000))) return;
      if (!mounted) return;
      await prefs?.setInt(key, info.build);
      await prefs?.setInt('${key}_at', DateTime.now().millisecondsSinceEpoch);
      if (!mounted) return;
      final ok = await showDialog<bool>(
          context: context,
          builder: (ctx) => AlertDialog(
                title: const Text('Pembaruan tersedia'),
                content: SingleChildScrollView(
                    child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                      Text('Nadi ${package?.version ?? ''} → ${info.version}'),
                      Text(
                          '${(info.size / 1024 / 1024).toStringAsFixed(1)} MB · ${releaseChannel.toUpperCase()}'),
                      if (current < info.minimum)
                        const Padding(
                            padding: EdgeInsets.only(top: 12),
                            child: Text(
                                'Versi ini disarankan segera diperbarui. Data offline tetap tersedia.')),
                      const SizedBox(height: 12),
                      ...info.notes.map((n) => Padding(
                          padding: const EdgeInsets.only(bottom: 6),
                          child: Text('• $n'))),
                      const Text(
                          'Cadangkan data penting sebelum memperbarui. APK diverifikasi sebelum installer Android dibuka.'),
                    ])),
                actions: [
                  TextButton(
                      onPressed: () => Navigator.pop(ctx, false),
                      child: const Text('Nanti')),
                  FilledButton(
                      onPressed: () => Navigator.pop(ctx, true),
                      child: const Text('Unduh & pasang'))
                ],
              ));
      if (ok == true && mounted) await downloadUpdate(info);
    } catch (_) {
      if (manual)
        message(
            'Tidak dapat memeriksa pembaruan. Periksa koneksi dan coba lagi.');
    } finally {
      checking = false;
    }
  }

  Future<void> downloadUpdate(ReleaseInfo info) async {
    final progress = ValueNotifier<double>(0);
    final dialog = showDialog<void>(
        context: context,
        barrierDismissible: false,
        builder: (_) => PopScope(
            canPop: false,
            child: AlertDialog(
                title: const Text('Mengunduh pembaruan'),
                content: ValueListenableBuilder<double>(
                    valueListenable: progress,
                    builder: (_, value, __) =>
                        Column(mainAxisSize: MainAxisSize.min, children: [
                          LinearProgressIndicator(value: value),
                          const SizedBox(height: 12),
                          Text('${(value * 100).round()}% · memverifikasi file')
                        ])))));
    // Defer work until the dialog route is attached.
    await Future<void>.delayed(Duration.zero);
    try {
      verifiedApk =
          await releases.download(info, (value) => progress.value = value);
      if (mounted) Navigator.of(context, rootNavigator: true).pop();
      await dialog;
      if (mounted) await openInstaller();
    } catch (_) {
      if (mounted) Navigator.of(context, rootNavigator: true).pop();
      await dialog;
      message('Unduhan atau verifikasi gagal. File tidak dipasang.');
    } finally {
      progress.dispose();
    }
  }

  Future<void> openInstaller() async {
    try {
      final result = await files
          .invokeMethod<String>('installApk', {'path': verifiedApk!.path});
      if (result == 'permission_required' && mounted) {
        final retry = await showDialog<bool>(
            context: context,
            builder: (ctx) => AlertDialog(
                  title: const Text('Izinkan pemasangan'),
                  content: const Text(
                      'Aktifkan izin pemasangan dari Nadi di pengaturan Android, kembali ke sini, lalu tekan Pasang.'),
                  actions: [
                    TextButton(
                        onPressed: () => Navigator.pop(ctx, false),
                        child: const Text('Nanti')),
                    FilledButton(
                        onPressed: () => Navigator.pop(ctx, true),
                        child: const Text('Pasang'))
                  ],
                ));
        if (retry == true && mounted) await openInstaller();
      }
    } catch (_) {
      message('Installer gagal dibuka. Pastikan APK dan tanda tangan cocok.');
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    files.setMethodCallHandler(null);
    refresh?.cancel();
    incoming?.cancel();
    opened?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        body: SafeArea(
            child: PopScope(
                canPop: screen != 'modules',
                onPopInvokedWithResult: (popped, _) {
                  if (!popped && screen == 'modules')
                    web.runJavaScript('nadiBack()');
                },
                child: Stack(children: [
                  Positioned.fill(
                      child: Offstage(
                          offstage: screen != 'modules',
                          child: WebViewWidget(controller: web))),
                  if (screen == 'home')
                    Positioned.fill(
                        child: HomeScreen(
                            data: model,
                            open: (route) => web.runJavaScript(
                                'nadiOpen(${jsonEncode(route)})'),
                            toggle: (id) => web.runJavaScript(
                                'toggleTask(${jsonEncode(id)})'))),
                  if (screen == 'welcome')
                    Positioned.fill(
                        child: Welcome(
                            initial: model,
                            onFinish: (name, lang) => web.runJavaScript(
                                'nadiComplete(${jsonEncode(name)},${jsonEncode(lang)})'),
                            onCancel: () =>
                                setState(() => screen = 'modules'))),
                  if (!pageReady || screen == 'loading')
                    const Positioned.fill(child: SplashScreen()),
                  if (loadError != null)
                    Positioned.fill(
                        child: ColoredBox(
                            color: const Color(0xfff6f8f6),
                            child: Center(
                                child: Column(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                  const Icon(Icons.eco_rounded,
                                      color: Color(0xff527a69), size: 54),
                                  const SizedBox(height: 14),
                                  const Text('Nadi',
                                      style: TextStyle(
                                          fontWeight: FontWeight.w700,
                                          fontSize: 28)),
                                  const SizedBox(height: 16),
                                  if (loadError == null)
                                    const CircularProgressIndicator()
                                  else ...[
                                    Text(loadError!,
                                        textAlign: TextAlign.center),
                                    TextButton(
                                        onPressed: () {
                                          setState(() => loadError = null);
                                          unawaited(start());
                                        },
                                        child: const Text('Coba lagi')),
                                  ],
                                ])))),
                ]))),
      );
}
