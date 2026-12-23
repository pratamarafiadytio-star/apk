# Checklist manual sebelum release

Tes otomatis (Node 24): npm test — 5 skrip model/render v0.2-v0.5 + 4 kasus API dengan fake R2/database SQLite in-memory. Flutter tests tersedia tetapi belum dijalankan di lingkungan penyusunan. Semua item berikut perlu dicek dengan emulator dan HP asli.

- [ ] Onboarding baru: pilih data kosong; edit nama; pilih tema. Tutup buka aplikasi, data tetap ada.
- [ ] Ubah font, ukuran, light/dark, warna, icon kategori. Cek input dialog, kontras, Android back, keyboard, safe area, scroll capsule.
- [ ] Dompet: buat saldo Rp12.000; input 12.000 dengan format otomatis; tambah pemasukan; pengeluaran; mutasi; saldo akhir benar; tombol simpan dan delete konfirmasi.
- [ ] Hutang/piutang beda arah; bayar/cicil dari dompet sesuai; sisa dan saldo berubah; jatuh tempo kalender.
- [ ] Tabungan lintas dompet; setor/tarik sebagian; cek dana tersimpan dan saldo tidak dihitung ganda.
- [ ] Investasi: tambah modal dengan dan tanpa potongan kas, tarik, update nilai; modal/profit/loss konsisten.
- [ ] Laporan filter tanggal/dompet/jenis; buka PDF dari Download/Nadi; backup JSON dan restore setelah backup aman.
- [ ] Tugas dan checklist, prioritas, jam mulai/akhir, daftar/papan status/kalender bulanan-mingguan-harian, drag/drop/resize pada touch; geser task tanpa menyebabkan scroll liar.
- [ ] Habit frekuensi hari tertentu dan streak; reminder saat app terbuka.
- [ ] Reading: penulis baru/autocomplete, upload cover JPG/PNG/WebP, edit status dan tanggal, halaman terakhir, kutipan/catatan, rating. Target buku sinkron.
- [ ] Journal: mood, trigger, template, autosave, PIN, kalender, pencarian, statistik; pastikan jurnal terkunci saat berpindah/tutup.
- [ ] Goals: manual + link ke modul; milestone; persentase/tahun/tenggat.
- [ ] Ramadan: 29 atau 30 hari, qadha, ibadah, 10 malam, tilawah, target, sedekah/zakat linked transaction, wrap-up/export.
- [ ] Mode pesawat: seluruh fungsi offline utama tetap dapat digunakan. Update error tidak memblokir app.
- [ ] Force stop/restart; verify data; recovery snapshot diuji pada perangkat uji terpisah, bukan pengguna.
- [ ] Coba update stable build lebih tinggi signed dengan key sama; lihat changelog, verify SHA, installer Android; tolak izin, coba lagi; data lama tetap ada.
- [ ] Beta isolation, versi lama tidak didowngrade, APK rusak/hash salah tidak dipasang; server offline tidak crash.
- [ ] FCM: izin aktif/nonaktif, foreground/background pada perangkat yang mendukung Play services; push diterima ketika ada rilis baru. Reminder aktivitas saat app ditutup **belum** merupakan native alarm.
- [ ] Website di desktop, Android, serta responsif; link unduh muncul hanya setelah release asli; admin token salah ditolak; changelog, download, riwayat, retry push.
- [ ] Security: tidak ada keystore/token/backup asli dalam git; keystore release dicadangkan, API admin dilindungi; jurnal belum terenkripsi, informasikan ke pengguna.

Catatan yang harus diverifikasi sebelum production: visual perangkat, SDK/plugin compatibility, FilePicker URI pada OS, permissions APK, real D1/R2, FCM delivery, dan migration test pada versi lama. Gunakan data dummy saat uji.
