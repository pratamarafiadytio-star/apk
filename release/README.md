# Rilis Android Nadi

1. Naikkan versi dan nomor build di mobile/pubspec.yaml. Sesuaikan versi dan catatan di release/notes.json. Simpan kunci rilis dan key.properties di luar Git. Gunakan kunci lama untuk semua pembaruan.
2. Siapkan Flutter, Android SDK build-tools 36.0.0, JDK, Node.js dan Wrangler dengan profil NadiDaysheet di APPDATA. Jalankan ./scripts/candidate.ps1 di root proyek. Opsi -VerifyOnly membangun dan memeriksa berkas tanpa mengunggahnya. Gunakan -SkipBuild hanya jika keempat APK sudah dibangun dari kode yang sama.
3. Skrip memeriksa identitas aplikasi, penanda tangan, ABI dan nomor build lalu mengunggah APK ke bucket privat nadi-apks-daysheet. Manifest kandidat diunggah terakhir. Kode aplikasi tetap lokal. GitHub tidak dibutuhkan untuk rilis.
4. Masuk ke [Rilis Nadi](https://sijagoexcel.daysheet.id/admin#nadi), pilih Tarik dari Cloudflare R2, lalu unduh APK untuk uji. Tombol Rilis menampilkan versi dan nomor build tertinggi yang lebih baru dari rilis aktif. Jika kandidat berubah, tinjau ulang versi yang ditawarkan. Server memeriksa ukuran APK, nomor build tertinggi di R2 dan revisi kandidat sebelum menyimpan rilis di D1. Pertahankan APK lama untuk pengguna yang masih mengunduh.
5. Cek [situs](https://nadi.daysheet.id/#rilis) dan /api/version. Klien lama menerima APK universal. Mulai versi 0.9.0 aplikasi memilih paket sesuai ABI untuk pembaruan berikutnya dan memeriksa SHA-256 sebelum pemasangan. Pengguna 0.8.0 perlu satu kali pemasangan manual tanpa menghapus aplikasi. Cadangkan data terlebih dahulu.

Aplikasi memeriksa versi saat dibuka serta setiap 15 menit saat aktif. Notifikasi latar belakang menggunakan Android JobScheduler dan memerlukan izin pengguna. Jadwal bisa dipengaruhi baterai dan koneksi. Pemasangan tetap memerlukan konfirmasi Android.
