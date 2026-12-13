# Panduan Deploy Gratis Selamanya (Supabase + GitHub + Vercel)

Seluruh layanan di bawah ini menggunakan **paket gratis permanen (bukan trial dan tidak memerlukan kartu kredit)**:
- **Database:** Supabase Free Plan (PostgreSQL 500 MB — data proyek ini hanya ~2 MB)
- **Repository:** GitHub Free
- **Hosting Web:** Vercel Hobby Plan (Gratis selamanya)

---

## Langkah 1 — Buat Database di Supabase (5 Menit)

1. Buka [https://supabase.com](https://supabase.com) lalu daftar/login (bisa langsung pakai akun GitHub).
2. Klik **New Project**:
   - **Name**: `stki-kelompok8`
   - **Database Password**: buat password bebas (simpan di catatan).
   - **Region**: pilih **Southeast Asia (Singapore)** agar cepat diakses dari Indonesia.
   - Pastikan paketnya **Free ($0/month)** → klik **Create new project** dan tunggu ~1 menit sampai siap.
3. Di menu kiri Supabase, buka **SQL Editor** → klik **New query**.
4. Buka file `supabase/supabase_schema.sql` dari folder proyek ini, salin semua isinya, tempel ke SQL Editor, lalu klik **Run** (pastikan muncul `Success`).
5. Impor 3.291 data profil pelanggan:
   - Di menu kiri Supabase, buka **Table Editor** → klik tabel **`customer_profiles`**.
   - Klik tombol **Insert** (hijau di atas) → pilih **Import data from CSV**.
   - Pilih file `supabase/customer_profiles.csv` dari folder proyek ini → klik **Import data**.
   - Tunggu beberapa detik sampai tertera **3,291 rows**.
6. Ambil 2 kunci koneksi Supabase:
   - Di menu kiri, klik **Project Settings** (ikon gerigi di bawah) → pilih **API** (atau **Data API** / **API Keys**).
   - Salin:
     - **Project URL** (contoh: `https://abcdefgh.supabase.co`)
     - **`anon` / `public` key** (teks panjang yang diawali `eyJ...`)

---

## Langkah 2 — Upload Kode ke GitHub (3 Menit)

1. Ekstrak file `.zip` ini di komputermu sampai muncul folder `stki-kelompok8-app`.
2. Buka [https://github.com](https://github.com) → klik **+** di pojok kanan atas → **New repository**.
3. Beri nama misalnya `stki-kelompok8-jdmsi` (pilih **Public** atau **Private**, bebas) → klik **Create repository**.
4. Upload isi folder `stki-kelompok8-app` ke repository tersebut:
   - Cara termudah tanpa terminal: klik **uploading an existing file**, lalu seret seluruh isi di dalam folder `stki-kelompok8-app` (file `package.json`, `next.config.mjs`, folder `app`, `lib`, `supabase`, dll.) → klik **Commit changes**.
   - Atau via terminal di dalam folder `stki-kelompok8-app`:
     ```bash
     git init
     git add .
     git commit -m "Initial commit STKI Kelompok 8"
     git branch -M main
     git remote add origin https://github.com/USERNAME_KAMU/stki-kelompok8-jdmsi.git
     git push -u origin main
     ```

---

## Langkah 3 — Deploy ke Vercel (3 Menit)

1. Buka [https://vercel.com](https://vercel.com) → login dengan akun **GitHub** (pilih paket **Hobby / Free**).
2. Klik **Add New...** → **Project** → klik **Import** pada repository `stki-kelompok8-jdmsi`.
3. Buka bagian **Environment Variables**, lalu tambahkan 2 variabel ini:
   - Key: `NEXT_PUBLIC_SUPABASE_URL` | Value: *(tempel Project URL dari Supabase)*
   - Key: `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Value: *(tempel anon public key dari Supabase)*
4. Klik **Deploy** dan tunggu ~1–2 menit sampai muncul status **Congratulations!**.
5. Klik link domain Vercel yang diberikan (misalnya `https://stki-kelompok8-jdmsi.vercel.app`).
6. Pastikan di pojok kanan atas aplikasi muncul badge hijau:
   **`Supabase PostgreSQL Aktif • 3.291 Profil`**
7. Coba klik salah satu kueri (misal `Q01: brand_nike`), lalu buka tab **Riwayat Query (Live DB)** untuk memastikan pencarian langsung tersimpan di database PostgreSQL.

Selesai! Link `https://....vercel.app` itulah yang kamu kumpulkan di **Poin 4** pengumpulan Proyek Akhir Semester.
