import 'dart:convert';
import 'dart:io';
import 'dart:ffi' show Abi;
import 'package:crypto/crypto.dart';
import 'package:path_provider/path_provider.dart';
import 'package:path/path.dart' as p;

const releaseOrigin = String.fromEnvironment('NADI_RELEASE_ORIGIN',
    defaultValue: 'https://nadi.daysheet.id');
const releaseChannel =
    String.fromEnvironment('NADI_CHANNEL', defaultValue: 'stable');

class ReleaseInfo {
  ReleaseInfo(
      {required this.version,
      required this.build,
      required this.minimum,
      required this.sha,
      required this.size,
      required this.download,
      required this.notes});
  final String version, sha;
  final int build, minimum, size;
  final Uri download;
  final List<String> notes;

  factory ReleaseInfo.fromJson(
      Map<String, dynamic> j, Uri origin, String channel) {
    final version = j['version'] as String;
    final build = j['build'] as int;
    final minimum = j['min_supported_build'] as int;
    final size = j['size_bytes'] as int;
    final sha = j['sha256'] as String;
    final download = Uri.parse(j['download_url'] as String);
    if (!RegExp(r'^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$').hasMatch(version) ||
        build < 1 ||
        minimum < 0 ||
        minimum > build ||
        size < 1 ||
        size > 2 * 1024 * 1024 * 1024 ||
        !RegExp(r'^[a-f0-9]{64}$').hasMatch(sha) ||
        j['channel'] != channel ||
        download.scheme != 'https' ||
        download.origin != origin.origin ||
        download.userInfo.isNotEmpty ||
        (download.path != '/downloads/$channel/$build' &&
            download.path != '/downloads/$channel/$build/$apkAbi') ||
        download.hasQuery ||
        download.hasFragment) {
      throw const FormatException('Metadata pembaruan tidak valid.');
    }
    return ReleaseInfo(
        version: version,
        build: build,
        minimum: minimum,
        sha: sha,
        size: size,
        download: download,
        notes: (j['changelog'] as List).whereType<String>().take(20).toList());
  }
}

String get apkAbi => switch (Abi.current()) {
      Abi.androidArm64 => 'arm64-v8a',
      Abi.androidArm => 'armeabi-v7a',
      Abi.androidX64 => 'x86_64',
      _ => 'universal'
    };

class ReleaseService {
  Uri? get origin {
    final value = Uri.tryParse(releaseOrigin.trim());
    return value != null &&
            value.scheme == 'https' &&
            value.hasAuthority &&
            value.userInfo.isEmpty &&
            (value.path.isEmpty || value.path == '/') &&
            !value.hasQuery &&
            !value.hasFragment &&
            ['stable', 'beta'].contains(releaseChannel)
        ? value
        : null;
  }

  HttpClient _client() =>
      HttpClient()..connectionTimeout = const Duration(seconds: 15);
  Future<ReleaseInfo?> latest() async {
    final base = origin;
    if (base == null) throw StateError('Server pembaruan belum dikonfigurasi.');
    final client = _client();
    try {
      final request = await client.getUrl(
          base.resolve('/api/version?channel=$releaseChannel&abi=$apkAbi'));
      request.followRedirects = false;
      final response =
          await request.close().timeout(const Duration(seconds: 20));
      if (response.statusCode != 200)
        throw HttpException('Server: ${response.statusCode}');
      final data = <int>[];
      await for (final chunk in response.timeout(const Duration(seconds: 20))) {
        data.addAll(chunk);
        if (data.length > 128 * 1024)
          throw const FormatException('Metadata terlalu besar.');
      }
      final json = jsonDecode(utf8.decode(data)) as Map<String, dynamic>;
      if (json['available'] == false) return null;
      return ReleaseInfo.fromJson(json, base, releaseChannel);
    } finally {
      client.close(force: true);
    }
  }

  Future<File> download(
      ReleaseInfo info, void Function(double) onProgress) async {
    final cache = await getTemporaryDirectory();
    final folder = Directory(p.join(cache.path, 'nadi-updates'));
    await folder.create(recursive: true);
    final finalFile = File(p.join(folder.path, 'nadi-${info.build}.apk'));
    final partial = File('${finalFile.path}.part');
    final client = _client();
    IOSink? output;
    try {
      if (await finalFile.exists()) {
        if (await finalFile.length() == info.size &&
            (await sha256.bind(finalFile.openRead()).first).toString() ==
                info.sha) {
          onProgress(1);
          return finalFile;
        }
        await finalFile.delete();
      }
      final request = await client.getUrl(info.download);
      request.followRedirects = false;
      final res = await request.close().timeout(const Duration(seconds: 30));
      if (res.statusCode != 200)
        throw HttpException('Unduhan: ${res.statusCode}');
      if (res.contentLength >= 0 && res.contentLength != info.size) {
        throw const FormatException('Ukuran file tidak cocok.');
      }
      output = partial.openWrite();
      int received = 0;
      await for (final chunk in res.timeout(const Duration(seconds: 40))) {
        received += chunk.length;
        if (received > info.size)
          throw const FormatException('Ukuran file melebihi metadata.');
        output.add(chunk);
        onProgress(received / info.size);
      }
      await output.close();
      output = null;
      if (received != info.size ||
          (await sha256.bind(partial.openRead()).first).toString() !=
              info.sha) {
        throw const FormatException(
            'Verifikasi SHA-256 gagal. File tidak diinstal.');
      }
      return await partial.rename(finalFile.path);
    } finally {
      client.close(force: true);
      if (output != null) await output.close();
      if (await partial.exists()) await partial.delete();
    }
  }
}
