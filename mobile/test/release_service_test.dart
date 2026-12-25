import 'package:flutter_test/flutter_test.dart';
import 'package:nadi/services/release_service.dart';

void main() {
  test('production feed uses the Daysheet domain', () {
    expect(ReleaseService().origin?.origin, 'https://nadi.daysheet.id');
  });
  final origin = Uri.parse('https://nadi.example.org');
  Map<String, dynamic> metadata() => {
        'version': '0.6.1',
        'build': 7,
        'min_supported_build': 6,
        'size_bytes': 100,
        'sha256': List.filled(64, 'a').join(),
        'channel': 'stable',
        'download_url': 'https://nadi.example.org/downloads/stable/7',
        'changelog': ['Perbaikan'],
      };
  test(
      'valid release',
      () =>
          expect(ReleaseInfo.fromJson(metadata(), origin, 'stable').build, 7));
  test(
      'rejects another origin',
      () => expect(
          () => ReleaseInfo.fromJson(
              metadata()
                ..['download_url'] =
                    'https://other.example.org/downloads/stable/7',
              origin,
              'stable'),
          throwsFormatException));
  test(
      'rejects wrong channel',
      () => expect(
          () => ReleaseInfo.fromJson(
              metadata()..['channel'] = 'beta', origin, 'stable'),
          throwsFormatException));
}
