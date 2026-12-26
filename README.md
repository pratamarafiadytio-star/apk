# Nadi — Personal Life Planner
**v0.9.3 / build 14 / Android 10+ / Daysheet**

Nadi menyatukan keuangan, tugas, kebiasaan, membaca, jurnal, target tahunan, dan Ramadhan. Proyek ini berisi aplikasi Android dan pratinjau desain. Situs unduhan dan API rilis di web_pa menggunakan Cloudflare Pages, R2 dan D1.

> Flutter menangani layar pembuka dan navigasi bawah. Pengenalan, tur, Beranda, dan seluruh modul berjalan dalam satu WebView lokal yang tetap aktif. Ikuti [panduan rilis](release/README.md) untuk membuat kandidat APK. [Unduh Nadi](https://nadi.daysheet.id) atau [buka panel rilis](https://sijagoexcel.daysheet.id/admin#nadi).

## 1. Buka dan coba desain (tanpa Flutter)

1. Ekstrak ZIP, lalu buka **folder Nadi_Project** di VS Code: File → Open Folder.
2. Buka `preview/index.html` langsung di Chrome/Edge, atau install Node.js 24 LTS dan jalankan:
   ```bash
   npm run dev
   ```
   (`npm run preview` menjalankan workflow yang sama.)
   Buka http://localhost:8080. Preview memakai mockup HP di desktop; di lebar mobile tampilan memenuhi layar. Akun baru mulai kosong. Data contoh tersedia dari Pengaturan.
3. Situs produksi ada di repo [web_apk](https://github.com/pratamarafiadytio-star/web_apk) dan folder saudara web_pa.
4. Semua tes model dan simulasi API:
   ```bash
   npm test
   ```

## 2. Jalankan di HP Android

Prasyarat: Flutter SDK 3.50.3, Android Studio + Android SDK, Java sesuai Flutter SDK, Node 24, VS Code extension Flutter dan Dart. Aktifkan USB debugging HP sendiri atau emulator. **Android 10+ (API 29)**. Ikuti [Flutter Android setup](https://docs.flutter.dev/platform-integration/android/setup).

```bash
flutter doctor
npm run setup:mobile
cd mobile
flutter pub get
flutter devices
flutter run
```

`setup:mobile` menghasilkan platform Gradle Android dengan `flutter create` menggunakan SDK lokal, menambahkan bridge Kotlin, ikon, FileProvider, konfigurasi signing dan FCM opsional. Skrip tidak menimpa `mobile/android` yang sudah ada. Template SDK perlu Kotlin DSL (Flutter modern); bila marker berubah, skrip berhenti dan platform belum dicopy. Tidak ada Gradle wrapper buatan/placeholder. Setelah berhasil, review lalu commit `mobile/android`, `.metadata` dan `pubspec.lock` agar build reproduktif.

VS Code: Run and Debug → **Nadi Android (debug, offline)**. Jalankan setup mobile dahulu. Setelah mengedit UI:
```bash
# dari folder Nadi_Project
npm run build:ui
# dari mobile
flutter run
```
Hot reload Dart tidak selalu memuat ulang file HTML asset; hentikan dan jalankan ulang aplikasi jika UI buatan ulang belum terlihat.

Build APK uji internal (debug signing, tidak untuk publik):
```bash
cd mobile
flutter build apk --debug
```
File: `mobile/build/app/outputs/flutter-apk/app-debug.apk`.

Untuk APK rilis, ikuti [panduan signing dan publikasi](release/README.md). Cadangkan data sebelum berpindah build atau perangkat.

## 3. Struktur folder — tempat edit UI dan fungsi

```text
Nadi_Project/
├── app-ui/src/
│   ├── index.template.html       # kerangka / asset font dan icon offline
│   ├── styles/                  # desain, komponen, tema, layout per modul
│   └── logic/                   # logika per modul, migrasi/bridge/boot
├── preview/index.html            # output hasil build, mockup HP
├── mobile/
│   ├── lib/main.dart             # Flutter host, izin, export, update, navigasi
│   ├── lib/services/             # release + recovery SQLite
│   ├── assets/index.html         # output build lokal (jangan edit langsung)
│   ├── platform_templates/       # Android native bridge, icon, FileProvider
│   ├── test/
│   └── pubspec.yaml              # versi APK dan dependensi Flutter
├── cloudflare/
│   ├── public/                   # landing page, halaman /admin/
│   ├── src/                      # Worker API release + FCM
│   ├── migrations/              # D1 release metadata
│   ├── tests/
│   └── wrangler.jsonc            # bindings D1/R2/ASSETS
├── .github/workflows/            # pemeriksaan kode
├── .vscode/                      # launch + tasks
├── release/notes.json            # catatan versi release
├── scripts/                      # build UI, setup, preview, release, test
└── docs/                         # arsitektur, deploy, QA, edit desain
```

**Sumber UI ada di `app-ui/src`, bukan HTML hasil build.** File JS bernomor adalah script klasik yang sengaja dirangkai menurut urutan agar model/migrasi lama tetap kompatibel. Jangan mengubah urutan atau memakai import/export ES module tanpa refactor. CSS: edit `50-polish.css` untuk polish akhir; `00-foundation.css` dan `30-personalization.css` untuk token tema/typography. Jalankan npm run build:ui setelah setiap perubahan.

Lihat [UI & modul](docs/UI-MODULES.md), [arsitektur dan batas](docs/ARCHITECTURE.md), [cek manual](docs/QA.md).

## 4. Rilis lewat Cloudflare Daysheet

Aktifkan upload kandidat dari laptop Windows dengan `npm run r2:enable` sekali per clone. Setelah push ke main, pantau `npm run r2:status` dan konfirmasi rilis di panel. Lihat [panduan rilis](release/README.md). Worker dan web aktif ada di ../web_pa. Folder cloudflare dan docs/CLOUDFLARE.md hanya referensi lama.

## 5. Privasi dan data

Aplikasi menyimpan fungsi/data pengguna di perangkat (WebView localStorage + snapshot recovery SQLite terbatas). Cloudflare D1/R2 hanya untuk rilis publik, bukan transaksi, journal, atau akun pengguna. Backup/restore JSON dan PDF ada pada menu terkait. Data dapat hilang saat uninstall, clear data perangkat, atau penyimpanan rusak: buat backup. PIN di Pengaturan mengunci tampilan saat aplikasi dimulai ulang atau kembali setelah minimal 3 menit di latar belakang. PIN baru terdiri dari enam digit. Jika sebelumnya sudah ada PIN jurnal, gunakan PIN yang sama untuk masuk. Di Android, buka Pengaturan → PIN aplikasi → Aktifkan sidik jari / biometrik. Masukkan PIN lalu verifikasi lewat dialog Android. Setelah mengganti PIN, aktifkan kembali biometrik. Data lokal dan cadangan tetap tidak terenkripsi. Ekspor PDF jurnal ada di Jurnal → Arsip. Di Android, buka lonceng → Izinkan notifikasi → Kirim notifikasi uji. Pengingat lokal tetap dijadwalkan saat aplikasi ditutup. Jika Android menawarkan Atur alarm tepat waktu, aktifkan untuk mengurangi keterlambatan. Di browser pengingat memerlukan halaman aktif. Notifikasi pembaruan opsional menggunakan Android JobScheduler. Belum ada sinkronisasi cloud/akun multi-device.

## 6. Tes dan lisensi

Jalankan npm test, lalu flutter analyze dan flutter test dari mobile. Verifikasi pemasangan dan update di perangkat Android. Lisensi ikon/font yang dipakai tersedia di docs/. Kepemilikan kode aplikasi mengikuti proyek pemilik (Daysheet); tidak ada lisensi open-source untuk kode Nadi yang otomatis ditambahkan.
