# AYO NGOPI — Aplikasi Kasir Kopi (Brutalism)

Aplikasi kasir offline untuk kedai kopi, dibuat dengan React Native (Expo). Tampilannya bergaya **brutalism**: border tebal, bayangan keras tanpa blur, dan huruf kapital, dengan palet **espresso + karamel**. Semua data (menu, foto, transaksi, PIN, rekening, QRIS) tersimpan di HP, jadi aplikasi jalan **tanpa internet**.

> Project UAS — [isi nama mata kuliah / kampus / nama kamu]

## Screenshot

| Login | Beranda | Bayar | Produk | Laporan |
|---|---|---|---|---|
| ![Login](docs/screenshots/login.png) | ![Beranda](docs/screenshots/beranda.png) | ![Bayar](docs/screenshots/bayar.png) | ![Produk](docs/screenshots/produk.png) | ![Laporan](docs/screenshots/laporan.png) |

## Unduh APK

Download APK terbaru di halaman [Releases](../../releases/latest), lalu install di HP Android (izinkan "install dari sumber tidak dikenal"). Aplikasi pertama kali dibuka dalam keadaan **kosong**: kamu yang membuat PIN dan mengisi menu sendiri.

## Fitur

- **Login PIN buatan sendiri.** PIN 4 angka dibuat saat pertama kali membuka aplikasi dan disimpan terenkripsi di HP (bukan di kode). Salah 5 kali, login dikunci 2 menit.
- **Pengaturan awal:** setelah membuat PIN, isi data rekening (nama bank, nomor, atas nama) dan pilih gambar QRIS dari galeri. Keduanya boleh dilewati dan bisa diubah kapan saja lewat tombol **ATUR** di Beranda.
- **Beranda (kasir):** daftar menu dengan foto, pencarian, filter Semua / Best Seller / Makanan / Minuman, dan keranjang yang jumlahnya bisa ditambah atau dikurangi.
- **Bayar + struk:** metode TUNAI (uang pas, 100K, atau numpad, kembalian dihitung otomatis), TRANSFER (menampilkan rekening), dan QRISH (menampilkan gambar QRIS). Struk bisa dicetak (placeholder) atau dibagikan sebagai teks.
- **Produk:** tambah menu (nama, jenis, harga, foto dari galeri) dan hapus menu. Ada total produk dan kartu **Best Seller**.
- **Laporan:** grafik penjualan per **hari / minggu / bulan**, menu terlaris, dan riwayat transaksi per periode. **Ekspor Excel (.xlsx) per bulan**: menu yang dipesan tiap hari dan total pemasukannya.
- **Best Seller:** 3 menu terlaris dalam 7 hari terakhir, dihitung dari transaksi yang tersimpan.

## Alur kerja aplikasi

```mermaid
flowchart TD
    A[Buka aplikasi] --> B{Sudah punya PIN?}
    B -- Belum --> C[Buat PIN 4 angka]
    C --> D[Isi rekening dan QRIS, boleh dilewati]
    D --> E
    B -- Sudah --> L[Login dengan PIN]
    L --> E[Beranda]
    E -->|tap menu| F[Masuk keranjang]
    F -->|BAYAR| G[Halaman Bayar]
    G --> H{Metode}
    H -->|TUNAI| I[Isi uang diterima, kembalian dihitung]
    H -->|TRANSFER| J[Tampil rekening]
    H -->|QRISH| K[Tampil gambar QRIS]
    I --> M[CETAK atau BAGIKAN struk]
    J --> M
    K --> M
    M -->|transaksi tersimpan| E
    E --> N[Produk: tambah, hapus, foto menu]
    E --> O[Laporan: grafik, terlaris, riwayat, ekspor Excel]
    E -->|ATUR| P[Rekening, QRIS, ubah PIN, kunci aplikasi]
```

Aplikasi hanya punya **5 halaman**: Login, Beranda, Bayar + Struk, Produk, dan Laporan. Pengaturan dibuat sebagai pop-up dari Beranda, bukan halaman baru.

## Teknologi

- React Native + [Expo](https://expo.dev) (SDK 58), TypeScript, Expo Router
- Penyimpanan offline: `@react-native-async-storage/async-storage` (data), `expo-secure-store` (PIN)
- `expo-image-picker` + `expo-image-manipulator` (foto menu dan QRIS dari galeri)
- `xlsx` + `expo-file-system` + `expo-sharing` (ekspor Excel)
- Font: Space Mono dan Space Grotesk (`@expo-google-fonts`)

## Struktur folder

```
src/
├─ app/                    halaman (Expo Router)
│  ├─ _layout.tsx
│  ├─ index.tsx            Login + pengaturan awal
│  ├─ beranda.tsx          kasir
│  ├─ bayar.tsx            pembayaran + struk
│  ├─ produk.tsx           kelola menu
│  └─ laporan.tsx          laporan + ekspor Excel
├─ components/
│  ├─ brutal.tsx           warna, font, tombol brutalism
│  ├─ bottom-nav.tsx       navigasi bawah
│  ├─ settings-modal.tsx   pop-up pengaturan
│  └─ store-setup.tsx      isian rekening dan QRIS
└─ store/                  data bersama antar halaman
   ├─ cart.ts  products.ts  transactions.ts
   ├─ bestseller.ts  photos.ts  settings.ts
   ├─ pin.ts  persist.ts  export-excel.ts
```

Data dibagi antar halaman lewat store kecil berbasis `useSyncExternalStore` (tanpa library tambahan), dan disimpan ke HP lewat `persist.ts`. Transaksi disimpan terpisah per bulan supaya tetap ringan.

## Menjalankan di komputer

Butuh [Node.js](https://nodejs.org) dan aplikasi **Expo Go** di HP.

```bash
git clone https://github.com/USERNAME/brutkasir.git
cd brutkasir
npm install
npx expo start
```

Scan QR code yang muncul memakai Expo Go. Ganti `USERNAME` dengan nama akun GitHub.

## Membuat APK

Pakai [EAS Build](https://docs.expo.dev/build/introduction/) (build di cloud Expo, butuh akun Expo gratis).

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

Profil `preview` di `eas.json` diatur agar hasilnya berupa `.apk`. Setelah selesai, unduh APK dari link yang diberikan, lalu upload ke halaman Releases di GitHub.

## Catatan dan batasan

- Data tersimpan **hanya di satu HP**. Tidak ada sinkronisasi atau cadangan online. Kalau aplikasi di-uninstall atau data aplikasi dihapus, semua data hilang.
- **Tidak ada cara reset PIN** (aplikasi offline). Kalau lupa PIN, satu-satunya jalan adalah menghapus data aplikasi.
- Tombol CETAK belum terhubung ke printer. Saat ini hanya menyimpan transaksi dan menampilkan konfirmasi. Struk bisa dibagikan lewat tombol BAGIKAN.
- Tulisan metode bayar "QRISH" mengikuti desain awal.

## Lisensi

Lihat file [LICENSE](LICENSE).
