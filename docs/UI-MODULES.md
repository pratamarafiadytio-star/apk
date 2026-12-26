# Edit desain dan peta modul

Tampilan mobile menggunakan palet sage, cream, aksen lavender dan pilihan tema soft. Bottom navigation berbentuk floating capsule dengan gesture/home indicator mockup (saat preview desktop), bukan iOS system UI. Layout asli dibuat untuk Nadi, bukan menyalin aplikasi referensi. Font offline: Inter, Poppins, DM Sans, Manrope, Nunito. Pengaturan menyediakan light/dark/system, tema, warna, font, ukuran, icon kategori. Default tema dapat disesuaikan sesuai merek.

| Source | Fungsi |
|---|---|
| styles/00-foundation.css | base, fonts, color token, reset |
| styles/10-design-system.css | cards, nav, icons dan components |
| styles/20-layout-forms.css | form, planner, onboarding dan layout |
| styles/30-personalization.css | themes, phone mock, responsive |
| styles/40-personal-modules.css | reading, journal, annual goals, Ramadan |
| styles/50-polish.css | penyesuaian visual v0.6 |
| styles/80-details.css | kalender, grafik harian, profil, koleksi, keypad PIN |
| logic/00-core-legacy.js | state, utilities, legacy views |
| logic/10-finance-planner-habits.js | pembayaran, transaksi, kalender, habit, PDF |
| logic/20-onboarding-finance.js | onboarding, format rupiah, wallet, investasi, papan status |
| logic/30-appearance.js | tema, font, profil, persistent save |
| logic/40-reading.js | buku, penulis, genre, favorit, progres, catatan, rating |
| logic/50-journal.js | mood, journal, template, PIN, autosave |
| logic/51-pin.js | keypad PIN dan kunci aplikasi |
| logic/60-annual-goals.js | milestone, unit, integrasi progres |
| logic/70-ramadan.js | periode, puasa/qadha, ibadah, tilawah, zakat, wrap-up |
| logic/80-reports-reminders.js | filter, report, reminder saat aktif, settings |
| logic/90-native-bridge.js | bridge ke Flutter update/file/recovery |
| logic/99-bootstrap.js | inisialisasi aplikasi |
| cloudflare/public | website unduhan & admin release |

Catatan: file JS menggunakan override kompatibilitas dari versi sebelumnya. Jika fungsi memiliki definisi ganda, implementasi yang terakhir dimuat berlaku. Cari nama fungsi di seluruh folder (Ctrl+Shift+F), edit override aktif atau refactor secara terukur. File preview dan mobile asset adalah generated; jangan edit manual. Untuk tambah modul, definisikan di script bernomor sebelum bootstrap dan tulis tes regresi model. Data awal contoh bersifat fiktif.
