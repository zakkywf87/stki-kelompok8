"use client";

import { useEffect, useRef, useState } from "react";
import anime from "animejs";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Database,
  History,
  Layers,
  Search,
  Sigma,
  Sparkles,
  Users,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const PREVIEW_MODELS = [
  {
    id: "tfidf",
    label: "TF-IDF + Cosine",
    tag: "Baseline",
    color: "#D95F02",
    pendek: 87,
    sedang: 11,
    panjang: 2,
    deviation: "89,46%",
    ndcg: "0,5921",
    p10: "0,80",
    loyal: "14%",
    note: "Dominasi kuat dokumen pendek (87%) akibat normalisasi vektor L2.",
  },
  {
    id: "bm25_75",
    label: "BM25 (b=0,75)",
    tag: "Default",
    color: "#7570B3",
    pendek: 55,
    sedang: 41,
    panjang: 4,
    deviation: "27,12%",
    ndcg: "0,8036",
    p10: "0,92",
    loyal: "24%",
    note: "Bias panjang berkurang tajam, namun profil panjang masih kurang terwakili.",
  },
  {
    id: "bm25_50",
    label: "BM25 (b=0,50)*",
    tag: "Optimal",
    color: "#1B9E77",
    pendek: 36,
    sedang: 42,
    panjang: 22,
    deviation: "12,54%",
    ndcg: "0,8878",
    p10: "1,00",
    loyal: "41%",
    note: "Titik keseimbangan optimal: deviasi terendah sekaligus mengangkat segmen Loyal.",
  },
];

const TEAM_MEMBERS = [
  "Mochammad Zakky Wildan Firdaus",
  "Dennis Kiftirul Aziz",
  "Rania Devi Vianitasari",
  "Sathiul Inayah",
];

export default function LandingView({ onEnterApp, stats }) {
  const [previewId, setPreviewId] = useState("bm25_50");
  const heroRef = useRef(null);
  const previewCardRef = useRef(null);

  const activePreview =
    PREVIEW_MODELS.find((m) => m.id === previewId) || PREVIEW_MODELS[2];

  // Animasi masuk halus sekali saat landing page terbuka
  useEffect(() => {
    if (!heroRef.current) return;
    const targets = heroRef.current.querySelectorAll(".lp-reveal");
    anime.remove(targets);
    anime({
      targets,
      translateY: [14, 0],
      opacity: [0, 1],
      delay: anime.stagger(75),
      duration: 620,
      easing: "easeOutExpo",
    });
  }, []);

  // Micro-animation saat pengguna menguji perbandingan model di kartu preview
  useEffect(() => {
    if (!previewCardRef.current) return;
    const nums = previewCardRef.current.querySelectorAll(".lp-metric-pop");
    anime.remove(nums);
    anime({
      targets: nums,
      scale: [0.94, 1],
      opacity: [0.55, 1],
      duration: 360,
      easing: "easeOutQuad",
    });
  }, [previewId]);

  const totalCustomers = stats?.totalCustomers
    ? stats.totalCustomers.toLocaleString("id-ID")
    : "3.291";
  const avgDocLength = stats?.avgDocLength ?? 21.27;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1C1917]">
      {/* Minimal Distraction-Free Topbar (Encapsulation) */}
      <header className="sticky top-0 z-40 frosted-bar">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo size={36} className="shrink-0 rounded-xl shadow-sm" />
            <div>
              <span className="block text-sm font-bold text-[#1C1917] leading-tight tracking-tight">
                STKI Kelompok 8
              </span>
              <span className="block text-[11px] text-[#57534E] leading-tight">
                S1 Pendidikan Teknologi Informasi • UNESA
              </span>
            </div>
          </div>

          <nav
            aria-label="Navigasi halaman pengantar"
            className="hidden md:flex items-center gap-6 text-xs font-semibold text-[#57534E]"
          >
            <a href="#ringkasan" className="hover:text-[#9F1239] transition">
              Temuan Kunci
            </a>
            <a href="#alur" className="hover:text-[#9F1239] transition">
              Alur & Modul
            </a>
            <a href="#tim" className="hover:text-[#9F1239] transition">
              Tim Peneliti
            </a>
          </nav>

          <button
            type="button"
            onClick={() => onEnterApp("search")}
            className="btn-tactile-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold shrink-0"
          >
            Buka Aplikasi
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <main ref={heroRef} className="flex-1">
        {/* SECTION 1: ABOVE-THE-FOLD HERO (F-Pattern + Interactive Try-Before-You-Buy Preview) */}
        <section className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Kolom Kiri: Value Proposition + Single Primary CTA */}
            <div className="lg:col-span-6 space-y-5">
              <div className="lp-reveal inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 border border-rose-200/90 text-[#9F1239] text-[11px] font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Sistem Temu Kembali Informasi • Profil Pelanggan E-Commerce
              </div>

              <h1 className="lp-reveal text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#1C1917] tracking-tight leading-[1.14]">
                Uji Akurasi{" "}
                <span className="text-[#9F1239]">TF-IDF vs Okapi BM25</span>{" "}
                Berbasis Klaster K-Means
              </h1>

              <p className="lp-reveal text-sm sm:text-[15px] text-[#57534E] leading-relaxed max-w-xl">
                Bandingkan pemeringkatan <b className="text-[#1C1917]">{totalCustomers} profil pelanggan</b> secara
                real-time, atur parameter normalisasi panjang <i>b</i> dan saturasi <i>k₁</i>, serta audit
                kontribusi setiap token kueri secara transparan langsung dari database PostgreSQL.
              </p>

              {/* Click-Through CTA Kontras Tinggi + Sekunder Ringan */}
              <div className="lp-reveal flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onEnterApp("search")}
                  className="btn-tactile-primary inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold shadow-sm"
                >
                  Mulai Eksplorasi Ranking
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onEnterApp("analytics")}
                  className="btn-tactile-secondary inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold"
                >
                  <BarChart3 className="w-4 h-4 text-[#9F1239]" />
                  Lihat Analitik Visual
                </button>
              </div>

              {/* Micro-Trust Cues */}
              <div className="lp-reveal flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-[#57534E]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />
                  10.000 Transaksi → {totalCustomers} Profil Unik
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />
                  Live Supabase PostgreSQL
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />
                  Audit Rumus KaTeX
                </span>
              </div>
            </div>

            {/* Kolom Kanan: Interactive Preview Card ("Try Before You Buy" + Encapsulation) */}
            <div className="lg:col-span-6 lp-reveal">
              <div
                ref={previewCardRef}
                className="bento-card p-5 sm:p-6 bg-white border-t-2 border-t-[#9F1239] space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#9F1239]">
                      Pratinjau Interaktif • Agregat 10 Kueri Uji
                    </span>
                    <h2 className="text-sm sm:text-base font-bold text-[#1C1917] mt-0.5">
                      Dampak Normalisasi Panjang pada Top-10
                    </h2>
                  </div>
                  <span className="text-[11px] font-mono bg-stone-100 text-[#57534E] px-2.5 py-1 rounded-lg border border-stone-200/80">
                    avgdl = {avgDocLength} tok
                  </span>
                </div>

                {/* Pemilih Model Interaktif */}
                <div className="grid grid-cols-3 gap-1.5 bg-stone-100 p-1 rounded-xl border border-stone-200/80">
                  {PREVIEW_MODELS.map((m) => {
                    const active = m.id === previewId;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPreviewId(m.id)}
                        className={`px-2 py-2 rounded-lg text-[11px] font-semibold transition text-center ${
                          active
                            ? "bg-white text-[#1C1917] shadow-sm ring-1 ring-stone-200"
                            : "text-[#57534E] hover:text-[#1C1917]"
                        }`}
                      >
                        <span className="inline-flex items-center justify-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: m.color }}
                          />
                          <span className="truncate">{m.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Stacked Bar Proporsi Panjang Dokumen */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#1C1917]">
                      Komposisi Panjang Dokumen Top-10
                    </span>
                    <span className="text-[#57534E] font-mono">
                      Baseline: 42,3% / 40,2% / 17,6%
                    </span>
                  </div>
                  <div className="w-full h-3.5 rounded-full overflow-hidden flex bg-stone-100 border border-stone-200/60">
                    <div
                      style={{ width: `${activePreview.pendek}%` }}
                      className="bg-amber-600 h-full transition-all duration-500 ease-out"
                      title={`Pendek: ${activePreview.pendek}%`}
                    />
                    <div
                      style={{ width: `${activePreview.sedang}%` }}
                      className="bg-[#1D4ED8] h-full transition-all duration-500 ease-out"
                      title={`Sedang: ${activePreview.sedang}%`}
                    />
                    <div
                      style={{ width: `${activePreview.panjang}%` }}
                      className="bg-[#9F1239] h-full transition-all duration-500 ease-out"
                      title={`Panjang: ${activePreview.panjang}%`}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E] tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-600" />
                      Pendek (≤14): <b className="text-[#1C1917]">{activePreview.pendek}%</b>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#1D4ED8]" />
                      Sedang (15–28): <b className="text-[#1C1917]">{activePreview.sedang}%</b>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#9F1239]" />
                      Panjang (&gt;28): <b className="text-[#1C1917]">{activePreview.panjang}%</b>
                    </span>
                  </div>
                </div>

                {/* 4 Metrik Kunci Dinamis */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  {[
                    { label: "Deviasi Bias", val: activePreview.deviation, accent: activePreview.color },
                    { label: "NDCG@10", val: activePreview.ndcg, accent: "#1C1917" },
                    { label: "Precision@10", val: activePreview.p10, accent: "#1C1917" },
                    { label: "Klaster Loyal", val: activePreview.loyal, accent: "#15803D" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="lp-metric-pop rounded-xl bg-[#FAF9F6] border border-stone-200/90 px-3 py-2.5 text-center"
                    >
                      <span className="block text-[10px] font-medium text-[#57534E]">
                        {item.label}
                      </span>
                      <span
                        className="block font-mono font-extrabold text-sm sm:text-base mt-0.5 tabular-nums"
                        style={{ color: item.accent }}
                      >
                        {item.val}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-stone-100 text-xs">
                  <p className="text-[#57534E] leading-snug">{activePreview.note}</p>
                  <button
                    type="button"
                    onClick={() => onEnterApp("search")}
                    className="shrink-0 font-bold text-[#9F1239] hover:underline inline-flex items-center gap-1"
                  >
                    Uji Sendiri
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: EMPIRICAL PROOF STRIP (Angka Kunci Terverifikasi) */}
        <section
          id="ringkasan"
          className="border-y border-stone-200/90 bg-white/85 py-8"
        >
          <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {[
                {
                  value: "89,46% → 12,54%",
                  label: "Penurunan Total Deviasi",
                  sub: "Bias panjang dokumen ditekan 86% oleh BM25 (b=0,50)",
                },
                {
                  value: "0,8878",
                  label: "Skor NDCG@10 Optimal",
                  sub: "Precision@10 1,0000 & MAP@10 1,0000 pada 10 kueri uji",
                },
                {
                  value: "14% → 41%",
                  label: "Keterwakilan Klaster Loyal",
                  sub: "Pelanggan bernilai tinggi tidak lagi tergeser dokumen pendek",
                },
                {
                  value: "3 Klaster RFM",
                  label: "Segmentasi K-Means",
                  sub: "Silhouette 0,3554 • DBI 0,9879 (853 Loyal, 1.636 Reguler, 802 Berisiko)",
                },
              ].map((stat) => (
                <div key={stat.label} className="space-y-1">
                  <p className="font-mono text-lg sm:text-xl font-extrabold text-[#9F1239] tabular-nums">
                    {stat.value}
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-[#1C1917]">{stat.label}</p>
                  <p className="text-[11px] text-[#57534E] leading-relaxed">{stat.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 3: ALUR SISTEM & 4 MODUL UTAMA (Scannable Hierarchy) */}
        <section
          id="alur"
          className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-12 lg:py-14 space-y-10"
        >
          <div className="max-w-2xl space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9F1239]">
              Arsitektur & Modul Interaktif
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917] tracking-tight">
              Dari Data Transaksi hingga Audit Skor Transparan
            </h2>
            <p className="text-sm text-[#57534E]">
              Setiap modul terhubung langsung ke basis data profil pelanggan sehingga setiap perubahan
              parameter langsung terhitung dan tervisualisasi.
            </p>
          </div>

          {/* 3 Tahap Alur Metodologi */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                step: "01",
                title: "Segmentasi RFM K-Means",
                desc: "10.000 transaksi diagregasi menjadi 3.291 profil pelanggan lalu dikelompokkan ke Klaster Loyal, Reguler, dan Berisiko.",
                Icon: Layers,
              },
              {
                step: "02",
                title: "Pemeringkatan TF-IDF vs BM25",
                desc: "Profil direpresentasikan dalam 71 token prefiks dan diperingkat paralel untuk membandingkan efek normalisasi panjang b.",
                Icon: Search,
              },
              {
                step: "03",
                title: "Audit & Evaluasi Deterministik",
                desc: "Setiap baris hasil dapat dibedah melalui Calculation Inspector, rumus KaTeX interaktif, dan visualisasi 3D/ECharts.",
                Icon: Sigma,
              },
            ].map(({ step, title, desc, Icon }) => (
              <div key={step} className="bento-card p-5 space-y-2.5 bg-white">
                <div className="flex items-center justify-between">
                  <span className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200/80 text-[#9F1239] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="font-mono text-xs font-bold text-stone-400">{step}</span>
                </div>
                <h3 className="text-sm font-bold text-[#1C1917]">{title}</h3>
                <p className="text-xs text-[#57534E] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>

          {/* 4 Kartu Modul Langsung Klik */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              {
                tab: "search",
                title: "Komparasi IR",
                desc: "Uji kueri bebas atau 10 kueri benchmark, geser slider b & k₁, lalu inspeksi bobot token.",
                Icon: Search,
              },
              {
                tab: "analytics",
                title: "Analitik Visual",
                desc: "Scatter 3D RFM, proyeksi PCA 2D, Boxplot RFM, kurva Elbow-Silhouette, dan Sweep parameter b.",
                Icon: BarChart3,
              },
              {
                tab: "customers",
                title: "Database Profil",
                desc: "Telusuri 3.291 profil pelanggan lengkap dengan filter klaster K-Means dan kategori panjang.",
                Icon: Database,
              },
              {
                tab: "logs",
                title: "Riwayat Pencarian",
                desc: "Pantau log eksperimen pencarian yang tersimpan otomatis pada Supabase PostgreSQL.",
                Icon: History,
              },
            ].map(({ tab, title, desc, Icon }) => (
              <button
                key={tab}
                type="button"
                onClick={() => onEnterApp(tab)}
                className="bento-card bento-card-interactive p-4 text-left flex flex-col justify-between gap-3 bg-white group"
              >
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-[#1C1917] group-hover:text-[#9F1239] transition">
                    <Icon className="w-4 h-4 text-[#9F1239]" />
                    {title}
                  </span>
                  <p className="text-xs text-[#57534E] leading-relaxed">{desc}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9F1239]">
                  Buka Modul
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* SECTION 4: TIM PENELITI (TRUST SIGNAL) + CLOSING ENCAPSULATED CTA */}
        <section
          id="tim"
          className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 pb-14 space-y-6"
        >
          <div className="bento-card p-6 bg-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9F1239]">
                <Users className="w-3.5 h-3.5" />
                Tim Pengembang • Kelompok 8
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-[#1C1917]">
                S1 Pendidikan Teknologi Informasi — Universitas Negeri Surabaya
              </h2>
              <p className="text-xs text-[#57534E] inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-stone-400" />
                Mata Kuliah Sistem Temu Kembali Informasi • Dosen Pengampu:{" "}
                <b className="text-[#1C1917]">Muhammad Sonhaji Akbar, S.Pd., M.Kom.</b>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {TEAM_MEMBERS.map((name) => (
                <div
                  key={name}
                  className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200/90 font-semibold text-[#1C1917]"
                >
                  {name}
                </div>
              ))}
            </div>
          </div>

          {/* Closing CTA Banner */}
          <div className="rounded-2xl bg-gradient-to-br from-[#9F1239] to-[#881337] text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-5 shadow-sm">
            <div className="space-y-1.5 max-w-xl">
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                Siap Menguji Sensitivitas Parameter BM25 secara Langsung?
              </h2>
              <p className="text-xs sm:text-sm text-rose-100/90 leading-relaxed">
                Masuk ke workspace komparasi untuk mencoba kueri pelanggan, melihat pergeseran
                peringkat, dan mengeksplorasi visualisasi 3D klaster K-Means.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onEnterApp("search")}
              className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-[#9F1239] hover:bg-rose-50 font-extrabold text-sm transition shadow-sm"
            >
              Masuk ke Workspace
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200/90 bg-white/80">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E]">
          <span>Proyek Akhir STKI • Kelompok 8 • S1 Pendidikan Teknologi Informasi, Universitas Negeri Surabaya</span>
          <span className="font-mono">TF-IDF + Cosine vs Okapi BM25 • 3.291 Profil • Supabase PostgreSQL</span>
        </div>
      </footer>
    </div>
  );
}
