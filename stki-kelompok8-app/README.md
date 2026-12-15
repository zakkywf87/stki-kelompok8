# STKI Kelompok 8 — Komparasi Pemeringkatan TF-IDF vs Okapi BM25

[[https://img.shields.io/badge/Live%20Demo-Vercel-9F1239?style=flat-square&logo=vercel&logoColor=white]](https://stki-kelompok8.vercel.app)
[[https://img.shields.io/badge/Next.js-14.2.15-1C1917?style=flat-square&logo=next.js&logoColor=white]](https://nextjs.org/)
[[https://img.shields.io/badge/React-18.3.1-1D4ED8?style=flat-square&logo=react&logoColor=white]](https://react.dev/)
[[https://img.shields.io/badge/Tailwind%20CSS-3.4.14-0F766E?style=flat-square&logo=tailwindcss&logoColor=white]](https://tailwindcss.com/)
[[https://img.shields.io/badge/Supabase-PostgreSQL-15803D?style=flat-square&logo=supabase&logoColor=white]](https://supabase.com/)
[[https://img.shields.io/badge/Status-Aktif-15803D?style=flat-square]](#)

Aplikasi web interaktif Sistem Temu Kembali Informasi (STKI) untuk menguji **bias panjang dokumen** dan membandingkan performa pemeringkatan **TF-IDF + Cosine Similarity** melawan **Okapi BM25** pada **3.291 profil pelanggan** berbasis klasterisasi **K-Means (`k = 3`)**.

**Demo Langsung:** [Buka Aplikasi STKI Kelompok 8 di Vercel](https://stki-kelompok8.vercel.app)

---

## Daftar Isi

1. [Latar Belakang & Ringkasan Eksperimen](#latar-belakang--ringkasan-eksperimen)
2. [Fitur Utama](#fitur-utama)
3. [Teknologi yang Digunakan](#teknologi-yang-digunakan)
4. [Struktur Folder](#struktur-folder)
5. [Prasyarat & Instalasi Lokal](#prasyarat--instalasi-lokal)
6. [Konfigurasi Database Supabase](#konfigurasi-database-supabase)
7. [Panduan Penggunaan](#panduan-penggunaan)
8. [Daftar Endpoint API](#daftar-endpoint-api)
9. [Tim Pengembang & Pengakuan](#tim-pengembang--pengakuan)
10. [Lisensi](#lisensi)

---

## Latar Belakang & Ringkasan Eksperimen

Pada pencarian profil pelanggan berbasis riwayat transaksi, dokumen pelanggan aktif (loyal) memiliki panjang token jauh lebih besar dibandingkan pelanggan baru. Model **TF-IDF + Cosine Similarity** cenderung memihak dokumen pendek sehingga pelanggan loyal sering tergeser dari peringkat teratas (*length bias*).

Aplikasi ini dibangun untuk memvisualisasikan dan membuktikan secara real-time bagaimana parameter normalisasi panjang **$b$** dan saturasi frekuensi **$k_1$** pada **Okapi BM25** menyeimbangkan hasil temu kembali pada korpus **10.000 transaksi** yang diagregasi menjadi **3.291 profil pelanggan** (71 token berprefiks, rata-rata panjang dokumen `avgdl = 21,27`).

### Hasil Benchmark Agregat (Top-10, 10 Kueri Uji)

| Model Pemeringkatan | P@10 | MAP@10 | NDCG@10 | Deviasi Panjang | Proporsi Loyal (K1) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **TF-IDF + Cosine** | `0,8000` | `0,7300` | `0,5921` | `89,46%` | `14%` |
| **Okapi BM25 (`b = 0,75`)** | `0,9200` | `0,8727` | `0,8036` | `27,12%` | `24%` |
| **Okapi BM25 (`b = 0,50` Optimal)** | **`1,0000`** | **`1,0000`** | **`0,8878`** | **`12,54%`** | **`41%`** |

### Segmentasi K-Means (`k = 3`)

- **K1 — Loyal:** `853` profil (`25,92%`)
- **K2 — Reguler:** `1.636` profil (`49,71%`)
- **K3 — Berisiko:** `802` profil (`24,37%`)
- **Validasi Klaster:** Inertia `4.162,90` · Silhouette Score `0,3554` · Davies-Bouldin Index `0,9879`

---

## Fitur Utama

- **Panggung Visual 3D Interaktif (Landing Page):** 6 fase animasi scroll-driven (turbin 3D koaksial, kronograf dial, matriks titik 13×13, bola K-Means 3D, batang metrik Top-10, dan arsitektur 3D terurai dengan interaksi seret 360°).
- **Komparasi Pemeringkatan Real-Time:** Uji 10 kueri preset (`Q01`–`Q10`) atau rakit kueri bebas lewat pemilih token berkategori, geser parameter BM25 (`b` dan `k₁`), dan pantau perubahan peringkat secara langsung.
- **Calculation Inspector (Explainable IR):** Drawer audit mendalam untuk setiap pelanggan guna memeriksa bobot IDF, frekuensi token (TF), Token Weight Heatmap, dan ekspor detail perhitungan dalam format JSON.
- **Analitik Visual 3D & 2D:** Visualisasi interaktif Scatter 3D RFM, proyeksi PCA 2D, Boxplot RFM, kurva Elbow-Silhouette, serta grafik sensitivitas sweep parameter `b` (`0,00`–`1,00`).
- **Database Profil & Riwayat Pencarian:** Penjelajah 3.291 profil pelanggan dengan filter klaster/panjang dokumen serta pencatatan log eksperimen otomatis ke Supabase PostgreSQL.

---

## Teknologi yang Digunakan

| Lapisan | Teknologi & Versi | Fungsi |
| :--- | :--- | :--- |
| **Framework** | Next.js `14.2.15` (App Router), React `18.3.1` | Antarmuka pengguna & serverless API routes |
| **Styling** | Tailwind CSS `3.4.14`, Lucide React `0.453.0` | Tata letak responsif dan ikonografi |
| **Visualisasi** | Apache ECharts `5.5.1`, Anime.js `3.2.2`, KaTeX `0.16.11` | Grafik analitik, animasi, dan perenderan rumus |
| **Database** | Supabase (`@supabase/supabase-js` `2.45.4`) | Penyimpanan korpus profil dan log pencarian |
| **Deployment** | Vercel | Hosting produksi otomatis dari GitHub |

---

## Struktur Folder

```text
stki-kelompok8-app/
├── app/
│   ├── api/
│   │   ├── analytics/route.js    # Agregasi data grafik RFM, PCA, & sweep b
│   │   ├── customers/route.js    # Filter, pencarian, & paginasi 3.291 profil
│   │   ├── logs/route.js         # Baca & hapus riwayat pencarian Supabase
│   │   ├── search/route.js       # Mesin komparasi TF-IDF vs BM25 + simpan log
│   │   └── stats/route.js        # Ringkasan statistik korpus & daftar preset
│   ├── globals.css               # Gaya global & kustomisasi slider
│   ├── icon.svg                  # Favicon aplikasi
│   ├── layout.js                 # Root layout, font, & CDN KaTeX
│   └── page.js                   # Orkestrator utama ruang kerja aplikasi
├── components/
│   ├── ui/                       # Komponen UI generik lintas modul
│   │   ├── AnimatedCloseButton.js
│   │   ├── BrandLogo.js
│   │   ├── CustomSelect.js
│   │   └── IRMotionLayer.js
│   ├── landing/                  # Pengalaman halaman pembuka 3D
│   │   └── LandingView.js
│   ├── analytics/                # Modul grafik & klasterisasi
│   │   ├── AnalyticsPanel.js
│   │   ├── DiagnosticCharts.js
│   │   └── KMeans2DViews.js
│   └── workspace/                # Modul ruang kerja komparasi & eksplorasi
│       ├── CalculationInspectorDrawer.js
│       ├── CategoryTokenPicker.js
│       ├── DatabaseExplorerTab.js
│       ├── FormulaModal.js
│       └── SearchLogsTab.js
├── lib/
│   ├── irEngine.js               # Logika inti TF-IDF, Okapi BM25, & preset kueri
│   ├── irFormatters.js           # Konstanta konfigurasi & fungsi utilitas murni
│   └── supabase.js               # Inisialisasi klien Supabase
└── supabase/
    ├── customer_profiles.csv     # Dataset 3.291 profil pelanggan siap impor
    └── supabase_schema.sql       # Skema tabel PostgreSQL (customer_profiles & search_logs)
```

---

## Prasyarat & Instalasi Lokal

Pastikan perangkat Anda telah terpasang **Node.js v18+** dan **npm**.

1. **Kloning repositori dan masuk ke direktori aplikasi:**

   ```bash
   git clone [https://github.com/zakkywf87/stki-kelompok8.git](https://github.com/zakkywf87/stki-kelompok8.git)
   cd stki-kelompok8/stki-kelompok8-app
   ```

2. **Pasang seluruh dependensi:**

   ```bash
   npm install
   ```

3. **Buat file `.env.local` di root `stki-kelompok8-app/`:**

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<project-id-anda>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-public-key-anda>
   ```

4. **Jalankan server pengembangan:**

   ```bash
   npm run dev
   ```

5. Buka **[http://localhost:3000](http://localhost:3000)** di peramban Anda.

Perintah tambahan untuk verifikasi build produksi:

```bash
npm run build
npm run start
```

---

## Konfigurasi Database Supabase

Untuk mereproduksi data secara mandiri pada akun Supabase baru:

1. Buat proyek baru di [Supabase Dashboard](https://supabase.com/dashboard).
2. Buka menu **SQL Editor**, salin dan jalankan seluruh isi file `supabase/supabase_schema.sql` untuk membuat tabel `customer_profiles` dan `search_logs`.
3. Buka menu **Table Editor** → pilih tabel `customer_profiles` → klik **Import data from CSV**, lalu unggah file `supabase/customer_profiles.csv` (`3.291` baris).
4. Salin **Project URL** dan **anon public key** dari **Project Settings → API** ke file `.env.local` (lokal) atau **Environment Variables** di Vercel (produksi).

---

## Panduan Penggunaan

1. **Eksplorasi Halaman Pembuka:** Gulir halaman awal untuk menyaksikan transisi 6 fase visualisasi 3D, atau klik **Mulai Eksplorasi Ranking** untuk langsung masuk ke ruang kerja.
2. **Uji Bias Panjang Dokumen:** Di tab **Komparasi IR**, pilih salah satu preset (`Q01`–`Q10`) atau tambahkan token kategori, lalu geser slider **`b`** dari `0,75` ke `0,50` untuk mengamati pergeseran peringkat profil pelanggan loyal.
3. **Audit Bobot Token:** Klik tombol inspeksi pada kartu hasil pelanggan mana pun untuk membuka **Calculation Inspector** beserta rincian rumus dan heatmap bobot token.
4. **Analisis Klaster & Log:** Pindah ke tab **Analitik Visual** untuk meninjau sebaran RFM 3D/PCA 2D, **Database Profil** untuk menyaring korpus pelanggan, atau **Riwayat Pencarian** untuk melihat log eksperimen tersimpan.

---

## Daftar Endpoint API

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `POST` | `/api/search` | Menjalankan pemeringkatan komparatif TF-IDF vs BM25 (`query`, `b`, `k1`, `topK`) dan menyimpan log. |
| `GET` | `/api/stats` | Mengembalikan ringkasan statistik korpus, distribusi klaster, dan 10 kueri benchmark. |
| `GET` | `/api/analytics` | Menyediakan data visualisasi RFM 3D, PCA 2D, boxplot, metrik klaster, dan kurva sweep `b`. |
| `GET` | `/api/customers` | Mengambil daftar profil pelanggan dengan dukungan pencarian, filter klaster/panjang, dan paginasi. |
| `GET` / `DELETE` | `/api/logs` | Mengambil daftar riwayat pencarian dari Supabase atau menghapus entri log tertentu. |

---

## Tim Pengembang & Pengakuan

Proyek akhir mata kuliah **Sistem Temu Kembali Informasi (STKI)** — Program Studi **S1 Pendidikan Teknologi Informasi, Universitas Negeri Surabaya (UNESA)**.

- **Mochammad Zakky Wildan Firdaus**
- **Dennis Kiftirul Aziz**
- **Rania Devi Vianitasari**
- **Sathiul Inayah**

**Dosen Pengampu:** Bapak **Muhammad Sonhaji Akbar, S.Pd., M.Kom.**

---

## Lisensi

Proyek ini dirilis untuk keperluan akademik dan pembelajaran di bawah **Lisensi MIT**. Anda bebas mempelajari, memodifikasi, dan menggunakan ulang kode sumber dengan tetap mencantumkan atribusi kepada tim pengembang.
