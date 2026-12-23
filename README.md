# Nadi — Personal Life Planner
**v0.6.0 · build 6 · Android-first · offline-first · by Daysheet**

Nadi menyatukan keuangan, tugas, kebiasaan, membaca, jurnal, target tahunan, dan Ramadhan. Satu source repository untuk aplikasi Android, preview desain, website unduhan, API rilis, serta otomasi GitHub → Cloudflare.

> Status: paket source development, bukan APK siap instal. Antarmuka dan logika v0.5 dipertahankan dalam Flutter Android host (WebView aset lokal), tidak dibungkus website online. Flutter SDK/Android runtime belum tersedia pada lingkungan penyusunan sehingga build native dan gesture perangkat perlu diuji di VS Code/Android. Tidak ada kredensial asli, domain aktif atau server yang sudah dideploy.

## 1. Buka dan coba desain (tanpa Flutter)

1. Ekstrak ZIP, lalu buka **folder Nadi_Project** di VS Code: File → Open Folder.
2. Buka `preview/index.html` langsung di Chrome/Edge, atau install Node.js 24 LTS dan jalankan:
   ```bash
   npm run preview
   ```
   Buka http://localhost:8080. Preview memakai mockup HP di desktop; di lebar mobile tampilan memenuhi layar. Mode data contoh tersedia; pilih mulai kosong di onboarding untuk input pribadi. Data preview disimpan di browser masing-masing, bukan di server.
3. Untuk website download:
   ```bash
   npm run preview:website
   ```
   Buka http://localhost:8081. Website preview belum memiliki API aktif; unduhan belum tersedia sampai APK dirilis. Dashboard admin di `/admin/` memerlukan API asli.
4. Semua tes model dan simulasi API:
   ```bash
   npm test
   ```

## 2. Jalankan di HP Android

Prasyarat: Flutter SDK stable, Android Studio + Android SDK, Java sesuai Flutter SDK, Node 24, VS Code extension Flutter dan Dart. Aktifkan USB debugging HP sendiri atau emulator. **Android 10+ (API 29)**. Ikuti [Flutter Android setup](https://docs.flutter.dev/platform-integration/android/setup).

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

Untuk build rilis gunakan sertifikat **yang sama pada setiap versi**, `NADI_RELEASE_BUILD=1` dan signing release (lihat [DEPLOYMENT](docs/CLOUDFLARE.md)). Android debug tidak dapat ditimpa dengan APK release jika signing berbeda. Jangan uninstall aplikasi berisi data asli tanpa backup.

## 3. Struktur folder — tempat edit UI dan fungsi

```text
Nadi_Project/
├── app-ui/src/
│   ├── index.template.html       # kerangka / asset font dan icon offline
│   ├── styles/                  # desain, komponen, tema, layout per modul
│   └── logic/                   # logika per modul, migrasi/bridge/boot
├── preview/index.html            # output hasil build, mockup HP
├── mobile/
│   ├── lib/main.dart             # Flutter host, izin, export, update, FCM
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
├── .github/workflows/            # checks, deploy website, release APK
├── .vscode/                      # launch + tasks
├── release/notes.json            # catatan versi release
├── scripts/                      # build UI, setup, preview, release, test
└── docs/                         # arsitektur, deploy, QA, edit desain
```

**Sumber UI ada di `app-ui/src`, bukan HTML hasil build.** File JS bernomor adalah script klasik yang sengaja dirangkai menurut urutan agar model/migrasi lama tetap kompatibel. Jangan mengubah urutan atau memakai import/export ES module tanpa refactor. CSS: edit `50-polish.css` untuk polish akhir; `00-foundation.css` dan `30-personalization.css` untuk token tema/typography. Jalankan npm run build:ui setelah setiap perubahan.

Lihat [UI & modul](docs/UI-MODULES.md), [arsitektur dan batas](docs/ARCHITECTURE.md), [cek manual](docs/QA.md).

## 4. GitHub dan Cloudflare

Sebaiknya buat repository **private** baru (mis. `nadi-app`) tanpa README awal. Dari folder ini:
```bash
git init
git add .
git commit -m "Initial Nadi v0.6.0"
git branch -M main
git remote add origin https://github.com/USERNAME/nadi-app.git
git push -u origin main
```

Jangan commit keystore, token, file Firebase, `.dev.vars` atau backup pengguna; `.gitignore` sudah disiapkan. Buat D1 dan R2, masukkan ID D1 dan origin HTTPS, deploy Worker, lalu isi GitHub variables/secrets sesuai [panduan Cloudflare lengkap](docs/CLOUDFLARE.md). Workflow website hanya aktif setelah `CF_DEPLOY_ENABLED=true` dan release Android hanya setelah `ANDROID_RELEASE_ENABLED=true`.

- Push `main` (perubahan cloudflare) → D1 migration dan deploy website/API.
- Tag `vX.Y.Z` setelah version/build dan release notes diperbarui → CI build signed APK → upload R2 → publish D1 → notifikasi FCM jika diaktifkan.
- HP cek update ketika app dibuka, manual melalui Pengaturan, atau saat menerima push. APK didownload dan diverifikasi ukuran/SHA-256 lalu installer Android meminta persetujuan. Tidak ada instalasi diam-diam.

## 5. Privasi dan data

Aplikasi menyimpan fungsi/data pengguna di perangkat (WebView localStorage + snapshot recovery SQLite terbatas). Cloudflare D1/R2 hanya untuk rilis publik, bukan transaksi, journal, atau akun pengguna. Backup/restore JSON dan PDF ada pada menu terkait. Data dapat hilang saat uninstall, clear data perangkat, atau penyimpanan rusak: buat backup. PIN journal merupakan pengunci tampilan, bukan enkripsi database. Reminder lama berjalan saat app aktif, bukan alarm/background scheduling native. Push khusus versi baru opsional; Firebase mendapatkan data teknis push, bukan catatan pribadi. Belum ada sinkronisasi cloud/akun multi-device.

## 6. Tes dan lisensi

Tes JavaScript model dan API simulasi tersedia via npm test; Flutter analyze/test/build dan tes R2/FCM asli dijalankan setelah SDK dan Cloudflare dikonfigurasi. Jangan menyamakan tes model dengan tes visual/touch Android. Tidak ada klaim deployment atau uji perangkat dari paket ini. Dependency Flutter/Node belum di-resolve di mesin penyusunan; commit lockfile setelah setup. Lisensi ikon/font yang dipakai tersedia di docs/. Kepemilikan kode aplikasi mengikuti proyek pemilik (Daysheet); tidak ada lisensi open-source untuk kode Nadi yang otomatis ditambahkan.
