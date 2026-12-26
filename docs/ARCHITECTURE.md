# Arsitektur dan keputusan teknis

```text
PERANGKAT ANDROID
 Flutter / Dart (native shell)
    ├── WebView: UI lokal + JS model v0.5, offline fonts & icons
    ├── WebView localStorage (utama)
    ├── SQLite snapshot recovery (salinan JSON, maksimal 12 MiB)
    ├── FilePicker dan MediaStore Download/Nadi (JSON, PDF)
    └── Update Manager HTTPS + SHA-256 + installer Android
                   │ update metadata/APK saja
                   ▼
 CLOUDFLARE → Workers API + static landing page
    ├── D1: release metadata (version/build/changelog)
    ├── R2: signed APK, private bucket
    └── Firebase HTTP v1 optional: notification release saja
                   ▲
 GITHUB ACTIONS → sign + build + upload + publish setelah tag
```

## Mengapa transitional Flutter host?
V0.5 adalah implementasi UI/model JavaScript dengan penyimpanan lokal. Mengganti seluruh fitur dengan Dart widgets sekaligus berisiko merusak perhitungan keuangan, integrasi, dan migrasi. Flutter host menyediakan APK native, picker/export, notifikasi update, native updater; aset HTML tidak membutuhkan internet. Ini **bukan** rewrite Flutter native widgets. Jika ingin migrasi bertahap, pindahkan modul satu per satu (DTO/repository relasional SQLite, Dart widget), dengan regression tests dan migrasi/rollback. Jangan menjalankan dua database utama atau menduplikasi transaksi.

## Penyimpanan
Primary key data lama disimpan dalam format JSON dengan key `nadi.mobile.v1`. Ekspor/impor JSON tetap kompatibel dengan v0.5. Preview browser dan aplikasi Android mempunyai sandbox berbeda. SQLite recovery hanya copy asinkron pada save, bukan storage utama atau backup encrypted; gagal mirror tidak membatalkan transaksi yang sudah berhasil tersimpan di localStorage. Jangan hapus data WebView secara manual; bila kosong, host mencoba restore snapshot. Clear app data/uninstall menghapus keduanya; backup manual dibutuhkan. Karena foto dan file tersimpan sebagai data URI, quota localStorage membatasi ukuran; kompres cover/foto sebelum upload.

## Keamanan
- UI asset lokal saja; WebView menolak navigasi website eksternal dan tidak mengunggah konten user ke Cloudflare.
- HTTPS origin ditentukan saat compile, metadata validasi channel, build dan URL; APK ukuran/hash diverifikasi; Android package installer memvalidasi signature sesuai instalasi.
- SHA-256 dari backend bukan pengganti signing; lindungi signing key dan admin token. Backend tidak menyimpan keystore.
- PIN aplikasi menggunakan PIN jurnal yang tersimpan. Kunci tampilan aktif saat membuka aplikasi dan saat kembali dari latar belakang. Database lokal tetap tidak terenkripsi. Tidak ada sync otomatis atau backup cloud; Android backup dimatikan pada template untuk mengurangi kebocoran data.
- R2 object key memuat hash; API immutable download, channel stable dan beta terpisah metadata. Admin publish butuh Bearer token, file harus ada dan ukuran cocok. SHA benar dihitung CI; APK diverifikasi client. Publish tidak melakukan verifikasi signature APK di Worker.
- FCM hanya untuk release, tidak ada analytics tracker atau upload transaksi.

## Roadmap
- Migrasi field data ke relational SQLite (foreign keys, transactions, schema version, encrypted private journal).
- Native scheduled local notifications/alarms saat app ditutup.
- Flutter native widget migration dan widget/integration/device tests.
- Sync opsional dengan login, encrypted transport dan conflict resolution apabila benar-benar dibutuhkan.
