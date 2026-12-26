import 'dart:async';
import 'dart:convert';
import 'dart:io';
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
import 'navigation.dart';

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
  String route = 'home';
  bool modalOpen = false;
  bool get english => model['language'] == 'en';
  String tr(String id, String en) => english ? en : id;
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
    if (pageReady && state == AppLifecycleState.paused) {
      unawaited(web.runJavaScript(
          'backgroundNadi(${DateTime.now().millisecondsSinceEpoch})'));
    }
    if (state == AppLifecycleState.resumed) {
      if (pageReady) unawaited(web.runJavaScript('resumeNadi()'));
      checkWhenActive();
      if (pageReady) unawaited(refreshAlerts());
    }
  }

  static const files = MethodChannel('id.daysheet.nadi/files');
  final store = SnapshotStore();
  final releases = ReleaseService();
  late final WebViewController web;
  PackageInfo? package;
  SharedPreferences? prefs;
  bool pageReady = false, checking = false;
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
      if (call.method == 'showReminders' && pageReady) await openReminderTap();
      if (call.method == 'showUpdate' && screen != 'welcome')
        await checkUpdate(manual: true);
    });
    web = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(const Color(0xfffff5f8))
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
            setState(() => loadError = tr(
                'Tidak dapat membuka antarmuka lokal.',
                'Could not open the local interface.'));
          }
        },
      ));
    unawaited(start());
  }

  Future<void> start() async {
    try {
      package = await PackageInfo.fromPlatform();
      prefs = await SharedPreferences.getInstance();
      model['language'] = prefs?.getString('nadi_language') ?? 'id';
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
      {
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
        setState(() => loadError = tr(
            'Aplikasi gagal dimulai. Silakan coba lagi.',
            'Nadi could not start. Please try again.'));
    }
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
        message(tr(
            'Penyimpanan lokal tidak dapat diakses. Jangan masukkan data penting sebelum memulihkannya.',
            'Local storage is unavailable. Restore access before entering important data.'));
      }
    } catch (_) {
      message(tr('Salinan pemulihan lokal tidak dapat diperiksa.',
          'Could not check your local recovery copy.'));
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
      await refreshAlerts();
      await openReminderTap();
    } catch (_) {
      if (mounted)
        setState(() =>
            loadError = tr('Gagal membuka Beranda.', 'Could not open Home.'));
    }
  }

  Future<void> sendInfo() async {
    if (!pageReady) return;
    final info = {
      'version': package?.version ?? '0.9.3',
      'build': package?.buildNumber ?? '14',
      'channel': releaseChannel,
      'fcm': pushEnabled ? 'Aktif' : 'Nonaktif',
      'updates': pushEnabled,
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
        case 'screen':
          final previousLanguage = model['language'];
          if (!mounted || !pageReady) return;
          setState(() {
            route = d['page'] as String? ?? route;
            if (d['appearance'] is Map)
              model.addAll(d['appearance'] as Map<String, dynamic>);
            model['ready'] = d['ready'] == true;
            modalOpen = d['modal'] == true;
            screen = d['guide'] == true || model['ready'] != true
                ? 'welcome'
                : 'modules';
          });
          if (model['language'] != previousLanguage) {
            await prefs?.setString('nadi_language', english ? 'en' : 'id');
            if (pushEnabled) await scheduleUpdates(true);
          }
          if (screen == 'modules' && route == 'home') checkWhenActive();
          break;
        case 'biometric':
          final request = d['request'] as int;
          String result;
          try {
            result = await files.invokeMethod<String>('biometric', {
                  'mode': d['mode'],
                  'salt': d['salt'],
                  'english': d['english'] == true,
                }) ??
                '';
          } catch (_) {
            result = 'unavailable';
          }
          if (mounted && pageReady) {
            await web.runJavaScript(
                'biometricResult($request,${jsonEncode(result)})');
          }
          break;
        case 'saveSnapshot':
          await store.save(d['state'] as String);
          break;
        case 'checkUpdate':
          await checkUpdate(manual: true);
          break;
        case 'scheduleReminders':
          await files.invokeMethod<bool>(
              'scheduleReminders', jsonEncode(d['schedule']));
          break;
        case 'testAlert':
          if (await requestAlerts()) {
            final sent = await files.invokeMethod<bool>('testAlert', {
              'english': english,
              'sound': d['sound'],
            });
            if (sent != true) {
              message(tr('Aktifkan kanal pengingat di Pengaturan Android.',
                  'Enable the reminder channel in Android settings.'));
            }
          }
          break;
        case 'allowReminders':
          await requestAlerts();
          break;
        case 'alertSettings':
          await files.invokeMethod<void>('alertSettings', d['target']);
          break;
        case 'notificationSettings':
          await notificationSettings(d['enabled'] == true);
          break;
      }
    } catch (_) {
      message(tr('Operasi lokal tidak berhasil. Periksa ruang penyimpanan.',
          'Could not complete the operation. Check device storage.'));
    }
  }

  Future<void> exportFile(String raw) async {
    try {
      if (raw.length > 56 * 1024 * 1024) throw const FormatException();
      final d = jsonDecode(raw) as Map<String, dynamic>;
      var data = d['data'] as String;
      if (data.contains(',')) data = data.substring(data.indexOf(',') + 1);
      if (data.length > 64 * 1024 * 1024) throw const FormatException();
      final pdf = d['mime'] == 'application/pdf' || d['mime'] == null;
      if (pdf && prefs?.getBool('pdf_alert_asked') != true) {
        await prefs?.setBool('pdf_alert_asked', true);
        try {
          await files.invokeMethod<bool>('allowUpdates');
        } catch (_) {}
      }
      final result = await files.invokeMethod<String>('saveFile', {
        'english': english,
        'name': d['filename'],
        'mime': d['mime'] ?? 'application/pdf',
        'bytes': base64Decode(data),
      });
      if (pdf && mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
            behavior: SnackBarBehavior.floating,
            duration: const Duration(seconds: 6),
            content: Row(children: [
              const Icon(Icons.picture_as_pdf_rounded, color: Colors.white),
              const SizedBox(width: 12),
              Expanded(
                  child:
                      Text(tr('PDF tersimpan\n$result', 'PDF saved\n$result'))),
            ])));
      } else {
        message(tr('Tersimpan: $result', 'Saved: $result'));
      }
    } catch (_) {
      message(tr('Gagal menyimpan file. Coba ekspor ulang.',
          'Could not save the file. Try exporting again.'));
    }
  }

  Future<void> scheduleUpdates(bool enabled) async {
    await files.invokeMethod<void>('scheduleUpdates', {
      'enabled': enabled,
      'language': english ? 'en' : 'id',
      'endpoint': releases.origin!
          .resolve('/api/version?channel=$releaseChannel')
          .toString()
    });
  }

  Future<void> openReminderTap() async {
    if (await files.invokeMethod<bool>('reminderTap') == true && mounted) {
      await web.runJavaScript('nadiReminderTap()');
    }
  }

  Future<void> refreshAlerts() async {
    if (!pageReady || !mounted) return;
    try {
      final status =
          await files.invokeMapMethod<String, dynamic>('alertStatus');
      if (mounted && status != null) {
        await web.runJavaScript('setAlertStatus(${jsonEncode(status)})');
      }
    } catch (_) {
      message(tr('Tidak dapat membaca izin notifikasi.',
          'Could not check notification permission.'));
    }
  }

  Future<bool> requestAlerts() async {
    final allowed = await files.invokeMethod<bool>('allowUpdates') == true;
    await refreshAlerts();
    if (!allowed && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(tr('Notifikasi Nadi belum diizinkan.',
              'Nadi notifications are disabled.')),
          action: SnackBarAction(
              label: tr('Pengaturan', 'Settings'),
              onPressed: () {
                files.invokeMethod<void>('alertSettings', 'notifications');
              })));
    }
    return allowed;
  }

  Future<void> notificationSettings(bool enabled) async {
    try {
      if (enabled && !await requestAlerts()) return;
      await scheduleUpdates(enabled);
      pushEnabled = enabled;
      await prefs?.setBool('release_notifications_$releaseChannel', enabled);
      await sendInfo();
      message(enabled
          ? tr('Notifikasi pembaruan aktif.', 'Update notifications enabled.')
          : tr('Notifikasi pembaruan nonaktif.',
              'Update notifications disabled.'));
    } on PlatformException catch (error) {
      debugPrint('Update notifications: ${error.code} ${error.message}');
      if (error.code == 'SCHEDULE') {
        message(tr(
            'Android gagal mengubah jadwal pemeriksaan versi. Gunakan Cek pembaruan untuk memeriksa secara manual.',
            'Android could not change the update schedule. Use Check for updates to check manually.'));
      } else {
        message(tr('Periksa izin notifikasi Nadi di pengaturan Android.',
            'Check Nadi notification permissions in Android settings.'));
      }
    } catch (error) {
      debugPrint('Update notifications: $error');
      message(tr('Gagal menyimpan pengaturan notifikasi pembaruan.',
          'Could not save update notification settings.'));
    }
  }

  Future<void> checkUpdate({bool manual = false}) async {
    if (checking || !mounted) return;
    if (releases.origin == null) {
      if (manual)
        message(tr('Server pembaruan belum dikonfigurasi.',
            'Update server is not configured.'));
      return;
    }
    checking = true;
    lastCheck = DateTime.now();
    try {
      if (manual) message(tr('Memeriksa pembaruan…', 'Checking for updates…'));
      final info = await releases.latest();
      final current = int.tryParse(package?.buildNumber ?? '0') ?? 0;
      if (info == null || info.build <= current) {
        if (manual)
          message(info == null
              ? tr('Belum ada rilis di server.', 'No releases available yet.')
              : tr('Versi aplikasi sudah terbaru.',
                  'You have the latest version.'));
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
                title: Text(tr('Pembaruan tersedia', 'Update available')),
                content: SingleChildScrollView(
                    child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                      Text('Nadi ${package?.version ?? ''} → ${info.version}'),
                      Text(
                          '${(info.size / 1024 / 1024).toStringAsFixed(1)} MB · ${!english && releaseChannel == 'stable' ? 'STABIL' : releaseChannel.toUpperCase()}'),
                      if (english)
                        const Text(
                            'This update includes the latest changes for Nadi.'),
                      if (current < info.minimum)
                        Padding(
                            padding: const EdgeInsets.only(top: 12),
                            child: Text(tr(
                                'Versi ini disarankan segera diperbarui. Data offline tetap tersedia.',
                                'We recommend updating now. Your offline data will remain available.'))),
                      const SizedBox(height: 12),
                      if (!english)
                        ...info.notes.map((n) => Padding(
                            padding: const EdgeInsets.only(bottom: 6),
                            child: Text('• $n'))),
                      Text(tr(
                          'Cadangkan data penting sebelum memperbarui. APK diverifikasi sebelum installer Android dibuka.',
                          'Back up important data first. Nadi verifies the APK before opening the Android installer.')),
                    ])),
                actions: [
                  TextButton(
                      onPressed: () => Navigator.pop(ctx, false),
                      child: Text(tr('Nanti', 'Later'))),
                  FilledButton(
                      onPressed: () => Navigator.pop(ctx, true),
                      child: Text(tr('Unduh & pasang', 'Download and install')))
                ],
              ));
      if (ok == true && mounted) await downloadUpdate(info);
    } catch (_) {
      if (manual)
        message(tr(
            'Tidak dapat memeriksa pembaruan. Periksa koneksi dan coba lagi.',
            'Could not check for updates. Check your connection and try again.'));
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
                title: Text(tr('Mengunduh pembaruan', 'Downloading update')),
                content: ValueListenableBuilder<double>(
                    valueListenable: progress,
                    builder: (_, value, __) =>
                        Column(mainAxisSize: MainAxisSize.min, children: [
                          LinearProgressIndicator(value: value),
                          const SizedBox(height: 12),
                          Text(
                              '${(value * 100).round()}% · ${tr('memverifikasi berkas', 'verifying file')}')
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
      message(tr('Unduhan atau verifikasi gagal. File tidak dipasang.',
          'Download or verification failed. No file was installed.'));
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
                  title: Text(tr('Izinkan pemasangan', 'Allow installation')),
                  content: Text(tr(
                      'Aktifkan izin pemasangan dari Nadi di pengaturan Android, kembali ke sini, lalu tekan Pasang.',
                      'Allow installs from Nadi in Android settings. Return here and tap Install.')),
                  actions: [
                    TextButton(
                        onPressed: () => Navigator.pop(ctx, false),
                        child: Text(tr('Nanti', 'Later'))),
                    FilledButton(
                        onPressed: () => Navigator.pop(ctx, true),
                        child: Text(tr('Pasang', 'Install')))
                  ],
                ));
        if (retry == true && mounted) await openInstaller();
      }
    } catch (_) {
      message(tr('Installer gagal dibuka. Pastikan APK dan tanda tangan cocok.',
          'Could not open the installer. Check the APK and its signature.'));
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    files.setMethodCallHandler(null);
    refresh?.cancel();

    super.dispose();
  }

  Future<void> openRoute(String next) async {
    FocusManager.instance.primaryFocus?.unfocus();
    try {
      await web.runJavaScript('nadiOpen(${jsonEncode(next)})');
    } catch (_) {
      message(tr('Menu belum bisa dibuka. Coba lagi.',
          'Could not open this menu. Try again.'));
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        bottomNavigationBar: screen == 'modules' &&
                !modalOpen &&
                MediaQuery.viewInsetsOf(context).bottom == 0 &&
                loadError == null
            ? SafeArea(
                top: false,
                child: NadiDock(route: route, data: model, open: openRoute))
            : null,
        body: SafeArea(
            child: PopScope(
                canPop: screen == 'modules' && route == 'home' && !modalOpen,
                onPopInvokedWithResult: (popped, _) {
                  if (!popped && pageReady) web.runJavaScript('nadiBack()');
                },
                child: Stack(children: [
                  Positioned.fill(child: WebViewWidget(controller: web)),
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
                                        child:
                                            Text(tr('Coba lagi', 'Try again'))),
                                  ],
                                ])))),
                ]))),
      );
}
