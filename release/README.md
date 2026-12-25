# Rilis Android Nadi

- Sumber aplikasi ada di [apk](https://github.com/pratamarafiadytio-star/apk), web dan Worker di [web_apk](https://github.com/pratamarafiadytio-star/web_apk). Server pembaruan aktif menggunakan [Nadi di Cloudflare Pages](undefined). Folder cloudflare di repo aplikasi adalah prototipe lama yang terpisah.
- Naikkan versi dan build di mobile/pubspec.yaml. Samakan versi dan catatan di release/notes.json. Jalankan npm test, commit, dan push ke main repo apk.
- Di mesin signing ini gunakan GitHub CLI yang sudah masuk ke akun dengan hak tulis dan jalankan `./scripts/candidate.ps1` dari root. Jaga salinan aman mobile/android/nadi-release.jks dan mobile/android/key.properties di luar Git. Kehilangan kunci menghalangi pembaruan pengguna lama.
- Alternatif CI manual memakai secret environment production ANDROID_KEYSTORE_BASE64, ANDROID_KEY_ALIAS, ANDROID_STORE_PASSWORD, ANDROID_KEY_PASSWORD dengan kunci yang sama. Jangan buat kunci baru untuk update.
- Kandidat GitHub publik bisa diunduh siapa saja. Format tag vX.Y.Z dan nama Nadi-X.Y.Z-vcN.apk. Di [Rilis Nadi](https://sijagoexcel.daysheet.id/admin#nadi) klik Tarik dari GitHub, unduh, uji di Android, baru pilih Rilis ke pengguna. Panel memeriksa ulang GitHub dan menolak build yang sama atau lebih rendah. Biarkan aset lama tersedia.
- Aplikasi memeriksa versi saat masuk dan saat aktif setiap 15 menit. Notifikasi latar belakang opsional di Pengaturan menggunakan JobScheduler setiap sekitar 6 jam, bergantung pada baterai, koneksi, dan izin Android. Pengguna tetap menyetujui pemasangan. Firebase tidak diperlukan.
