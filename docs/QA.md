# Checklist manual sebelum release

Gunakan Node 24 dan jalankan `npm test` untuk memeriksa logika aplikasi, tampilan dan API. Jalankan `flutter test` dari folder `mobile` untuk memeriksa komponen Flutter.

Untuk menguji tombol lewat browser, pasang dependensi sekali dengan `npm --prefix app-ui install`, lalu jalankan `npm run test:ui` dari folder utama. Atur `CHROME_PATH` jika Chrome, Chromium atau Edge terpasang di lokasi lain. Tes menggunakan profil sementara dan pratinjau lokal dalam mode offline. Tes memeriksa apakah tombol terhalang saat digulir, membuka form dan pemilih, serta mencoba alur simpan, batal, hapus, muat ulang, dan PIN pada layar kecil.

Lanjutkan pemeriksaan berikut di emulator dan HP asli dengan data uji.

- [ ] Onboarding baru: pilih data kosong; edit nama; pilih tema. Tutup buka aplikasi, data tetap ada.
- [ ] Ubah font, ukuran, light/dark, warna, icon kategori. Cek input dialog, kontras, Android back, keyboard, safe area, scroll capsule.
- [ ] Dompet: buat saldo Rp12.000; input 12.000 dengan format otomatis; tambah pemasukan; pengeluaran; mutasi; saldo akhir benar; tombol simpan dan delete konfirmasi.
- [ ] Hutang/piutang beda arah; bayar/cicil dari dompet sesuai; sisa dan saldo berubah; jatuh tempo kalender.
- [ ] Tabungan lintas dompet; setor/tarik sebagian; cek dana tersimpan dan saldo tidak dihitung ganda.
- [ ] Investasi: tambah modal dengan dan tanpa potongan kas, tarik, update nilai; modal/profit/loss konsisten.
- [ ] Laporan filter tanggal/dompet/jenis; buka PDF dari Download/Nadi; backup JSON dan restore setelah backup aman.
- [ ] Tugas dan checklist, prioritas, jam mulai/akhir, daftar/papan status/kalender bulanan-mingguan-harian, drag/drop/resize pada touch; geser task tanpa menyebabkan scroll liar.
- [ ] Pilih tanggal pada kalender kebiasaan. Pastikan hanya kebiasaan terjadwal yang muncul dan progres tersimpan per tanggal.
- [ ] Coba suara pengingat, termasuk mode senyap. Ubah frekuensi dari Setiap hari ke Satu tanggal, buka kalender, pilih tanggal dan simpan. Pastikan tanggal hilang saat kembali ke Setiap hari.
- [ ] Cek perubahan durasi dari jam mulai dan selesai, kolom jam saat kalender digeser, dan pembagian waktu untuk tugas bersamaan.
- [ ] Pastikan keuangan menolak pemasukan dan pengeluaran tanpa kategori. Ubah transaksi di riwayat dan periksa saldo kedua dompet.
- [ ] Hapus transaksi biasa, batalkan konfirmasi lalu ulangi sampai selesai. Pastikan transfer mengembalikan kedua saldo dan gagal tanpa perubahan bila dana penerima sudah terpakai. Coba hapus dompet kosong serta dompet yang masih terhubung.
- [ ] Dengan 1.000 transaksi, uji tombol Tampilkan lagi pada Riwayat dan Detail dompet. Periksa halaman pertama memuat 30 transaksi.
- [ ] Coba dropdown, warna dan tanggal di kedua bahasa dan mode gelap. Di Koleksi, pastikan fokus pencarian mengelilingi seluruh kolom.
- [ ] Buat kebiasaan hari ini. Pastikan tanggal kemarin kosong dan perubahan nama besok tidak memundurkan tanggal mulai. Periksa catatan lama setelah migrasi.
- [ ] Periksa durasi tugas 59, 60, 90 dan 180 menit. Pastikan jam dan menit mengikuti bahasa pilihan.
- [ ] Uji PIN lama saat memutakhirkan aplikasi. Pastikan PIN baru memerlukan enam digit dan konfirmasi yang cocok.
- [ ] Di Android, aktifkan biometrik dengan PIN dan verifikasi sistem. Uji batal, sidik jari salah, berhasil, aplikasi masuk latar belakang, dan perangkat tanpa biometrik. Ganti PIN lalu pastikan biometrik harus diaktifkan ulang.
- [ ] Simpan gender, tanggal lahir dan karakter. Buat PIN di Pengaturan, pastikan tetap di sana. Uji PIN salah dan benar saat buka ulang. Kembali sebelum 3 menit harus mempertahankan halaman tanpa PIN. Setelah 3 menit atau proses dimulai ulang, PIN wajib diisi.
- [ ] Cari dan pilih beberapa genre. Uji Batal dan Terapkan, filter koleksi, ganti grafik ke penulis dan pilih tiga buku favorit. Periksa kembali setelah aplikasi dibuka ulang.
- [ ] Mundurkan tanggal selesai buku yang sudah punya progres. Periksa pemberitahuan sebelum menyimpan, tanggal di Riwayat, dan total halaman.
- [ ] Reading: penulis baru/autocomplete, upload cover JPG/PNG/WebP, edit status dan tanggal, halaman terakhir, kutipan/catatan, rating. Target buku sinkron.
- [ ] Uji mood, pemicu, templat, simpan otomatis, pencarian dan statistik jurnal. Pastikan kalender ada di Ringkasan, ekspor PDF jurnal hanya di Arsip dan jurnal terkunci setelah pengguna meninggalkan modul.
- [ ] Goals: manual + link ke modul; milestone; persentase/tahun/tenggat.
- [ ] Ramadan: 29 atau 30 hari, qadha, ibadah, 10 malam, tilawah, target, sedekah/zakat linked transaction, wrap-up/export.
- [ ] Mode pesawat: seluruh fungsi offline utama tetap dapat digunakan. Update error tidak memblokir app.
- [ ] Force stop/restart; verify data; recovery snapshot diuji pada perangkat uji terpisah, bukan pengguna.
- [ ] Coba update stable build lebih tinggi signed dengan key sama; lihat changelog, verify SHA, installer Android; tolak izin, coba lagi; data lama tetap ada.
- [ ] Beta isolation, versi lama tidak didowngrade, APK rusak/hash salah tidak dipasang; server offline tidak crash.
- [ ] Uji Aktifkan, Batal dan Nonaktifkan pada notifikasi pembaruan. Tolak izin, lalu buka pengaturan Android dan izinkan kembali.
- [ ] Dari lonceng, kirim notifikasi uji. Uji setiap nada dan mode senyap. Coba pengingat sekali dan harian saat aplikasi terbuka, di latar belakang, dan setelah restart. Pastikan tidak ada duplikat dan jadwal yang dihapus tidak berbunyi.
- [ ] Aktifkan PIN dan periksa bahwa judul pengingat disembunyikan. Ketuk notifikasi dan buka kunci untuk melihat pengingat.
- [ ] Periksa privasi Recent Apps dari halaman transaksi dan jurnal, lalu kembali ke Nadi. Uji animasi sambutan dengan dan tanpa pengurangan gerakan.
- [ ] Ekspor dua PDF bernama sama. Ketuk notifikasi masing-masing untuk membuka file yang sesuai. Saat izin ditolak, periksa lokasi file di pesan dalam aplikasi.
- [ ] Website di desktop, Android, serta responsif; link unduh muncul hanya setelah release asli; admin token salah ditolak; changelog, download, riwayat, retry push.
- [ ] Security: tidak ada keystore/token/backup asli dalam git; keystore release dicadangkan, API admin dilindungi; jurnal belum terenkripsi, informasikan ke pengguna.

Catatan yang harus diverifikasi sebelum production: visual perangkat, SDK/plugin compatibility, FilePicker URI pada OS, permissions APK, real D1/R2, FCM delivery, dan migration test pada versi lama. Gunakan data dummy saat uji.
