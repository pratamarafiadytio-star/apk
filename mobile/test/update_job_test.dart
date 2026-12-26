import 'dart:io';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('persistent network update checks declare Android job permissions', () {
    final manifest =
        File('android/app/src/main/AndroidManifest.xml').readAsStringSync();
    for (final permission in [
      'ACCESS_NETWORK_STATE',
      'INTERNET',
      'RECEIVE_BOOT_COMPLETED',
      'POST_NOTIFICATIONS',
    ]) {
      expect(
          manifest,
          contains(
              'uses-permission android:name="android.permission.$permission"'));
    }
  });
}
