# Deploy Nadi — GitHub + Cloudflare

Cloudflare adalah server distribusi, bukan server data pribadi. Flutter APK tetap aplikasi offline. Gunakan domain milik Anda sendiri (misalnya subdomain Daysheet bila tersedia). Contoh di bawah `https://nadi.example.org` adalah placeholder.

## A. Setup Worker, D1 dan R2 (sekali)
Prasyarat: akun Cloudflare, Node.js 24, akses domain bila ingin custom domain, R2 diaktifkan (biaya/limit sesuai akun), repository GitHub private.
```bash
cd cloudflare
npm install
npx wrangler login
npx wrangler d1 create nadi-releases
npx wrangler r2 bucket create nadi-apks
```
1. Dari output D1 copy database_id asli ke `wrangler.jsonc`, ganti UUID nol. Sesuaikan nama bucket/database jika berbeda (termasuk scripts package.json).
2. Set vars.PUBLIC_ORIGIN ke origin HTTPS final tanpa path (mis. workers.dev URL setelah deploy atau domain yang Anda kontrol). Jika belum memiliki URL, biarkan kosong untuk deploy pertama; setelah tahu origin, isi dan deploy lagi.
3. Buat token admin acak minimal 24 karakter (disarankan minimal 32 random byte), simpan di password manager. Masukkan dengan:
   ```bash
   npx wrangler secret put ADMIN_TOKEN
   npx wrangler d1 migrations apply nadi-releases --remote
   npx wrangler deploy
   ```
4. Dashboard Cloudflare → Worker → Settings → Domains & Routes: tambahkan custom domain jika diperlukan. Pastikan HTTPS dan origin sama dengan mobile. R2 tetap private, Worker menyalurkan APK; tidak perlu public bucket.
5. Cek URL `/api/health` dan `/api/version?channel=stable`. Sebelum release pertama, `available:false` adalah normal. `/admin/` adalah panel untuk mengecek rilis dan publish metadata objek R2 yang sudah diupload. Token hanya disimpan sementara pada tab, bukan localStorage. Endpoint admin wajib token; jangan taruh token di website maupun aplikasi mobile.

Untuk dev di mesin sendiri, copy `.dev.vars.example` menjadi `.dev.vars` lalu isi token dev berbeda. Jalankan `npm run migration:local` dan `npm run dev` dari cloudflare. Jangan masukkan data pribadi atau token production ke dev. Cloudflare Workers Builds Git integration boleh dipakai sebagai alternatif untuk deploy website, tapi jangan aktifkan bersamaan dengan workflow deploy GitHub; migrasi D1 harus tetap dijalankan.

## B. Signing Android (sekali, simpan aman)

Jalankan setup Android lokal terlebih dahulu. Di folder mobile:
```bash
keytool -genkeypair -v -keystore nadi-release.jks -alias nadi -keyalg RSA -keysize 2048 -validity 10000
```
Simpan keystore dan password di tempat aman, buat backup terenkripsi. Kunci hilang → tidak bisa mengupdate APK sideload lama dengan package sama. Jika sudah ada APK lama dengan package `id.daysheet.nadi`, gunakan signing key asli, bukan kunci baru. Pastikan versionCode meningkat dari APK yang terinstal.

Untuk build release lokal, copy keystore ke `mobile/android/nadi-release.jks`, buat `mobile/android/key.properties` (jangan commit):

```properties
storeFile=../nadi-release.jks
storePassword=ISI_PASSWORD
keyPassword=ISI_PASSWORD_KEY
keyAlias=nadi
```

Bash:
```bash
cd mobile
NADI_RELEASE_BUILD=1 flutter build apk --release --dart-define=NADI_RELEASE_ORIGIN=https://nadi.example.org --dart-define=NADI_CHANNEL=stable
```
PowerShell:
```powershell
cd mobile
$env:NADI_RELEASE_BUILD = "1"
flutter build apk --release --dart-define=NADI_RELEASE_ORIGIN=https://nadi.example.org --dart-define=NADI_CHANNEL=stable
```
Jangan bagikan file signing/password. Debug signing hanya untuk pengujian; CI release wajib signing asli. Aplikasi Google Play membutuhkan jalur distribusi/update yang mengikuti kebijakan Play, bukan installer sideload ini.

## C. GitHub Actions

Repository Settings → Secrets and variables → Actions. Buat environment `production` dengan aturan approval sesuai kebutuhan. Workflow membaca secrets & vars berikut (repository-level atau environment-level sebagaimana didukung; **flags harus repository variable** karena digunakan pada job if).

### Secrets
| Name | Isi |
|---|---|
| CLOUDFLARE_ACCOUNT_ID | Account ID di Cloudflare |
| CLOUDFLARE_API_TOKEN | API token akses akun: Workers scripts edit, D1 edit, R2 object/bucket write sesuai kebutuhan deployment; jangan global API key |
| NADI_ADMIN_TOKEN | Token yang sama dengan secret ADMIN_TOKEN di Worker |
| ANDROID_KEYSTORE_BASE64 | Keystore release dalam base64 |
| ANDROID_STORE_PASSWORD | Password keystore |
| ANDROID_KEY_PASSWORD | Password key |
| ANDROID_KEY_ALIAS | Alias key (mis. nadi) |
| GOOGLE_SERVICES_JSON_BASE64 | Opsional: konfigurasi Firebase client dalam base64 |

PowerShell encode file tanpa upload ke situs pihak ketiga:
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path ".\nadi-release.jks"))) | Set-Clipboard
```
Paste ke secret GitHub. Hapus clipboard setelah selesai. FCM client json juga dapat di-encode dengan metode ini.

### Variables
| Name | Isi |
|---|---|
| CF_DEPLOY_ENABLED | true setelah D1/R2/Worker siap |
| ANDROID_RELEASE_ENABLED | true setelah signing & API siap |
| NADI_RELEASE_ORIGIN | origin final HTTPS, sama dengan PUBLIC_ORIGIN |
| NADI_R2_BUCKET | nadi-apks |
| NADI_MIN_BUILD | 0 (tidak memunculkan anjuran mendesak) atau build minimum |

Upload repo pertama tidak menerbitkan APK apa pun. Setelah secrets dan flags siap, Actions → Deploy Cloudflare website and API → Run workflow. Set dia setelah migrasi lokal berhasil.

## D. Cara merilis versi berikutnya

1. Edit UI dan jalankan npm run build:ui → npm test → test di perangkat. Update version code di `mobile/pubspec.yaml`, contoh `version: 0.6.1+7`; angka +7 harus naik (juga dibanding APK yang diinstal). Sesuaikan `release/notes.json` version dan notes.
2. Commit perubahan dan push main.
3. Pastikan deployment website/API sukses. Buat tag untuk stable:
   ```bash
   git tag v0.6.1
   git push origin v0.6.1
   ```
4. Workflow release-android.yml membuat APK signed, mengunggah ke path R2 `releases/stable/7/<sha256>.apk`, menyimpan metadata D1, dan mengirim push bila FCM siap. Lihat Actions; jangan announce ke pengguna sampai build & publish selesai.
5. Rilis beta: Actions → Build and publish Android release → Run workflow → beta. Channel ditentukan saat APK dibuild. Pengguna stable hanya melihat stable. Karena app ID sama, stable/beta tidak bisa dipasang berdampingan dan Android tetap menolak downgrade. Disarankan gunakan build number unik secara global pada kedua channel.
6. Jika publish gagal, periksa log. Jika APK sudah terpublikasi, jangan rebuild/overwrite file build yang sama (hasil compile dapat punya hash berbeda). Gunakan build number baru. Release API hanya menerima build yang meningkat per channel; request identik idempotent. Jika put APK sukses tapi publish gagal, objek bisa tertinggal di R2; admin dapat publish metadata yang sama setelah memeriksa file, atau hapus objek orphan secara manual.
7. Update biasa mempertahankan data app dengan package ID/key yang sama; tidak ada jaminan data jika uninstall/clear data. Test migrasi dan backup sebelum production.

Website otomatis menampilkan metadata latest release melalui GET /api/version, serta riwayat via /api/releases. Tombol unduh memakai URL APK immutable. Android memeriksa saat dibuka dan manual; auto popup maksimal sekali per build, manual dapat mengulang. Server gagal → aplikasi lokal tetap dapat dipakai.

## E. Push notifikasi versi baru (opsional)

Cloudflare bukan provider push Android: Firebase Cloud Messaging (FCM) dipakai untuk mengirim notifikasi sistem. Tanpa Firebase, cek update saat buka dan cek manual tetap bekerja.

1. Buat project Firebase; tambahkan app Android package `id.daysheet.nadi`. Unduh client `google-services.json` ke `mobile/android/app/`. Tambahkan secret base64 client config di GitHub. Setup Android mengaplikasikan Google services plugin bila file ada.
2. Enable Firebase Cloud Messaging HTTP v1 API. Siapkan service account dengan hak mengirim FCM (least privilege); ambil project ID, client email dan private key. **Jangan commit service account JSON atau private key.**
3. Set `FCM_PROJECT_ID` dalam cloudflare/wrangler.jsonc; dari cloudflare:
   ```bash
   npx wrangler secret put FCM_CLIENT_EMAIL
   npx wrangler secret put FCM_PRIVATE_KEY
   npx wrangler deploy
   ```
   Tempel key multiline atau escaped newline yang benar ke Wrangler; simpan semua credential dengan aman.
4. Build APK dengan `--dart-define=NADI_ENABLE_FCM=true`. CI otomatis menambahkan jika client config tersedia. Pada HP, pengguna masuk Pengaturan → Notifikasi pembaruan → Aktifkan dan mengizinkan notifikasi Android. Device perlu Google Play services dan koneksi. FCM mengirim ke topic `nadi_release_stable` atau `nadi_release_beta`, bukan token personal di D1.
5. Tes dengan beta release pada Android sungguhan; notifikasi foreground memicu pemeriksaan versi, background menggunakan payload notification FCM. OS/user settings dapat menunda atau memblokir notifikasi. Tidak menjamin semua perangkat menerima push. Jika notifikasi belum dikirim, panel admin /admin/ menyediakan tombol retry untuk release terakhir. API mencatat status accepted, bukan delivery individual.

Dokumentasi resmi:
- [Flutter Android deployment](https://docs.flutter.dev/deployment/android)
- [Cloudflare Worker deploy](https://developers.cloudflare.com/workers/wrangler/commands/)
- [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/)
- [R2 Workers API](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/)
- [Firebase Flutter](https://firebase.google.com/docs/flutter/setup)
- [FCM HTTP v1](https://firebase.google.com/docs/cloud-messaging/send/v1-api)
