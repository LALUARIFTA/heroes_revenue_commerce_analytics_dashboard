# Heroes — Revenue & Commerce Analytics Dashboard

Dibuat oleh [Lalu Arif Trasna Ashari](https://github.com/LALUARIFTA) · [Portofolio](https://porto.laluarif.site/)

Template dashboard e-commerce responsif untuk memantau pendapatan, penjualan, pelanggan, dan tagihan. Dibangun dengan JavaScript, Vite, Tailwind CSS, Chart.js, dan Lucide. Demo tidak memerlukan akun, API key, atau backend.

**[Buka demo](https://laluarifta.github.io/heroes_revenue_commerce_analytics_dashboard/)**

## Preview

![Preview dashboard Heroes: kartu KPI pendapatan dan pengguna, grafik tren, serta tabel produk.](docs/images/dashboard-preview.png)

## Fitur

- Enam halaman: Overview, Analytics, Customers, Billing, Reports, dan Settings.
- KPI dan grafik interaktif dengan filter periode dan kanal penjualan.
- Tabel dengan pencarian, filter status, pengurutan, dan paginasi; kelola data demo dan ekspor CSV.
- Perubahan tersimpan di `localStorage` browser pengunjung dan tidak dibagikan ke pengguna lain. Untuk mulai ulang, pilih **Reset Data Default** dari menu profil.

## Jalankan secara lokal

Butuh Node.js 22.12+ dan npm.

```sh
npm ci
npm run dev
```

Untuk melihat hasil build produksi:

```sh
npm run build
npm run preview
```

## Struktur proyek

```text
.
├── .github/workflows/pages.yml   # Build dan deploy otomatis ke GitHub Pages
├── docs/images/                # Screenshot untuk README
├── public/images/              # Aset gambar yang disajikan oleh website
├── src/
│   ├── data/demo.js            # Data awal dan aset demo
│   ├── styles/dashboard.css    # Tampilan dan komponen dashboard
│   └── dashboard.js           # Tampilan dinamis, grafik, dan interaksi
├── index.html                  # Kerangka halaman
├── tailwind.config.js          # Token tema dan pemindaian utility class
└── vite.config.js              # Build yang mendukung hosting di subfolder
```

Ubah `src/data/demo.js` untuk mengganti merek dan isi demo. Ubah `src/styles/dashboard.css` dan `tailwind.config.js` untuk menyesuaikan visual. Demo tidak terhubung ke toko atau gateway pembayaran; jangan masukkan data pelanggan sungguhan.

## Deploy versi sendiri

Fork atau gunakan repo ini sebagai template. Di repo baru, pilih **Settings → Pages → Build and deployment → Source → GitHub Actions**. Push ke `main` atau jalankan workflow **Deploy dashboard to GitHub Pages** dari tab **Actions**. Untuk hosting statis lain, unggah isi folder `dist/` setelah menjalankan `npm run build`.
