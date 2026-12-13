-- ============================================================================
-- SCHEMA DATABASE SUPABASE (FREE TIER POSTGRESQL - GRATIS SELAMANYA)
-- Proyek Akhir STKI - Kelompok 8 (UNESA)
-- Artikel: Pengaruh Panjang Dokumen Profil Pelanggan E-Commerce terhadap
--          TF-IDF, Cosine Similarity, dan Okapi BM25 Berbasis K-Means
-- ============================================================================

-- 1. Tabel Profil Pelanggan (3.291 baris dari customer_profiles.csv)
CREATE TABLE IF NOT EXISTS public.customer_profiles (
  customer_id TEXT PRIMARY KEY,
  recency_days INTEGER NOT NULL,
  frequency INTEGER NOT NULL,
  monetary DOUBLE PRECISION NOT NULL,
  age INTEGER,
  gender TEXT,
  location TEXT,
  subscription_status TEXT,
  cluster_id INTEGER NOT NULL,
  cluster_label TEXT NOT NULL,
  doc_length INTEGER NOT NULL,
  length_category TEXT NOT NULL,
  profile_text TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_customer_cluster ON public.customer_profiles (cluster_id);
CREATE INDEX IF NOT EXISTS idx_customer_length ON public.customer_profiles (length_category);

-- 2. Tabel Riwayat Pencarian (Live READ & WRITE dari Aplikasi Web)
CREATE TABLE IF NOT EXISTS public.search_logs (
  id BIGSERIAL PRIMARY KEY,
  query_text TEXT NOT NULL,
  k1 DOUBLE PRECISION NOT NULL DEFAULT 1.5,
  b DOUBLE PRECISION NOT NULL DEFAULT 0.5,
  top_k INTEGER NOT NULL DEFAULT 10,
  tfidf_short_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
  bm25_short_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
  tfidf_loyal_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
  bm25_loyal_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
  total_matched INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Aktifkan Row Level Security (RLS) dengan kebijakan akses publik untuk demo aplikasi
ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read customer_profiles" ON public.customer_profiles;
CREATE POLICY "Allow public read customer_profiles"
  ON public.customer_profiles FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow public read search_logs" ON public.search_logs;
CREATE POLICY "Allow public read search_logs"
  ON public.search_logs FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow public insert search_logs" ON public.search_logs;
CREATE POLICY "Allow public insert search_logs"
  ON public.search_logs FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public delete search_logs" ON public.search_logs;
CREATE POLICY "Allow public delete search_logs"
  ON public.search_logs FOR DELETE
  USING (true);
