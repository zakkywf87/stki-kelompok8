"use client";

import { useEffect, useRef, useState } from "react";
import anime from "animejs";
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  Database,
  History,
  Search,
} from "lucide-react";
import BrandLogo from "@/components/ui/BrandLogo";

const STAGE_CHAPTERS = [
  {
    id: "hero",
    num: "00",
    eyebrow: "STKI • KELOMPOK 8 UNESA",
    accent: "#9F1239",
    titleTop: "Komparasi",
    titleBottom: "TF-IDF vs BM25",
    desc: "Uji bias panjang dokumen pada 3.291 profil pelanggan berbasis K-Means, atur normalisasi b secara real-time, dan audit setiap bobot token.",
    isHero: true,
    isExploded: false,
    bullets: [
      "10.000 TRANSAKSI → 3.291 PROFIL",
      "3 KLASTER K-MEANS • LIVE SQL",
      "AUDIT RUMUS KATEX INTERAKTIF",
    ],
    codeLines: [
      { text: "// Arsitektur Sistem IR", cls: "text-stone-400" },
      { text: "initRetrievalEngine({", cls: "text-[#9F1239] font-semibold" },
      { text: "  korpus: '3.291 profil',", cls: "text-[#1C1917]" },
      { text: "  transaksi: 10000,", cls: "text-[#1D4ED8]" },
      { text: "  klaster: '3 K-Means',", cls: "text-[#15803D] font-semibold" },
      { text: "})", cls: "text-[#9F1239] font-semibold" },
    ],
  },
  {
    id: "clockwork",
    num: "01",
    eyebrow: "BAB 01 / 04",
    accent: "#B45309",
    titleTop: "Presisi Normalisasi",
    titleBottom: "Parameter b",
    desc: "Mengatur penalti panjang dokumen b secara presisi agar profil pelanggan pendek, sedang, dan panjang tampil proporsional.",
    isHero: false,
    isExploded: false,
    bullets: [
      "DEVIASI BIAS 89,46% → 12,54%",
      "KLASTER LOYAL 14% → 41%",
      "TITIK OPTIMAL b = 0,50 (k₁ = 1,5)",
    ],
    codeLines: [
      { text: "// Okapi BM25 Optimal", cls: "text-stone-400" },
      { text: "evaluateBM25({", cls: "text-[#1D4ED8] font-semibold" },
      { text: "  k1: 1.5, b: 0.50,", cls: "text-[#9F1239] font-semibold" },
      { text: "  avgdl: 21.27,", cls: "text-[#B45309]" },
      { text: "  deviasi: '12.54%',", cls: "text-[#15803D] font-semibold" },
      { text: "})", cls: "text-[#1D4ED8] font-semibold" },
    ],
  },
  {
    id: "stagger",
    num: "02",
    eyebrow: "BAB 02 / 04",
    accent: "#1D4ED8",
    titleTop: "Distribusi Korpus",
    titleBottom: "3.291 Profil",
    desc: "10.000 transaksi e-commerce diagregasi menjadi 3.291 profil dokumen terstruktur dengan 71 token fitur berprefiks.",
    isHero: false,
    isExploded: false,
    bullets: [
      "PENDEK (7–14 TOKEN): 42,27%",
      "SEDANG (15–28 TOKEN): 40,17%",
      "PANJANG (29–70 TOKEN): 17,56%",
    ],
    codeLines: [
      { text: "// Representasi Dokumen", cls: "text-stone-400" },
      { text: "buildCorpus({", cls: "text-[#1D4ED8] font-semibold" },
      { text: "  transaksi: 10000,", cls: "text-[#1C1917]" },
      { text: "  profilUnik: 3291,", cls: "text-[#9F1239] font-semibold" },
      { text: "  kosakata: '71 token',", cls: "text-[#15803D] font-semibold" },
      { text: "})", cls: "text-[#1D4ED8] font-semibold" },
    ],
  },
  {
    id: "kmeans3d",
    num: "03",
    eyebrow: "BAB 03 / 04",
    accent: "#9F1239",
    titleTop: "Segmentasi 3D",
    titleBottom: "K-Means RFM",
    desc: "Pemetaan pelanggan ke dalam tiga klaster nilai (Loyal, Reguler, Berisiko) berbasis Recency, Frequency, dan Monetary.",
    isHero: false,
    isExploded: false,
    bullets: [
      "KLASTER 1 LOYAL: 853 (25,9%)",
      "KLASTER 2 REGULER: 1.636 (49,7%)",
      "SILHOUETTE 0,3554 • DBI 0,9879",
    ],
    codeLines: [
      { text: "// Validasi K-Means (k=3)", cls: "text-stone-400" },
      { text: "clusterRFM({", cls: "text-[#9F1239] font-semibold" },
      { text: "  k: 3, scaler: 'Z-Score',", cls: "text-[#1C1917]" },
      { text: "  silhouette: 0.3554,", cls: "text-[#15803D] font-semibold" },
      { text: "  inertia: 4162.90,", cls: "text-[#B45309]" },
      { text: "})", cls: "text-[#9F1239] font-semibold" },
    ],
  },
  {
    id: "metrics",
    num: "04",
    eyebrow: "BAB 04 / 04",
    accent: "#15803D",
    titleTop: "Terbukti Unggul",
    titleBottom: "di 10 Kueri Uji",
    desc: "Pengujian deterministik pada metrik utama Information Retrieval menunjukkan lonjakan stabil pada BM25 (b = 0,50).",
    isHero: false,
    isExploded: false,
    bullets: [
      "PRECISION@10: 0,80 → 1,00",
      "MAP@10: 0,73 → 1,00",
      "NDCG@10: 0,5921 → 0,8878",
    ],
    codeLines: [
      { text: "// Evaluasi Agregat Top-10", cls: "text-stone-400" },
      { text: "benchmarkIR({", cls: "text-[#15803D] font-semibold" },
      { text: "  precision10: 1.0000,", cls: "text-[#15803D] font-bold" },
      { text: "  map10: 1.0000,", cls: "text-[#15803D] font-bold" },
      { text: "  ndcg10: 0.8878,", cls: "text-[#9F1239] font-semibold" },
      { text: "})", cls: "text-[#15803D] font-semibold" },
    ],
  },
  {
    id: "exploded",
    num: "05",
    eyebrow: "ARSITEKTUR 3D TERURAI",
    accent: "#9F1239",
    titleTop: "Empat Lapisan",
    titleBottom: "Satu Workspace",
    desc: "Mesin 3D utama terurai menjadi empat modul interaktif. Arahkan kursor ke modul di kanan untuk menyorot cincin 3D-nya, lalu klik untuk membuka.",
    isHero: false,
    isExploded: true,
    bullets: [
      "01 KOMPARASI IR • BM25 b=0,50",
      "02 ANALITIK VISUAL • 3D & PCA",
      "03 DATABASE SQL • 04 LOG LIVE",
    ],
    codeLines: [],
  },
];

const MODULES_DATA = [
  {
    num: "01",
    tab: "search",
    title: "Komparasi IR",
    layerLabel: "Lapisan 01 • Mesin Skor",
    accent: "#9F1239",
    metric: "BM25 b=0,50",
    desc: "Uji kueri, geser slider b & k₁, dan audit bobot token.",
    Icon: Search,
  },
  {
    num: "02",
    tab: "analytics",
    title: "Analitik Visual",
    layerLabel: "Lapisan 02 • Proyeksi 3D",
    accent: "#1D4ED8",
    metric: "PCA & RFM 3D",
    desc: "Scatter 3D RFM, PCA 2D, Boxplot, Elbow & Sweep b.",
    Icon: BarChart3,
  },
  {
    num: "03",
    tab: "customers",
    title: "Database Profil",
    layerLabel: "Lapisan 03 • Korpus SQL",
    accent: "#15803D",
    metric: "3.291 Profil",
    desc: "Telusuri profil pelanggan berdasar klaster & panjang.",
    Icon: Database,
  },
  {
    num: "04",
    tab: "logs",
    title: "Riwayat Pencarian",
    layerLabel: "Lapisan 04 • Log Real-Time",
    accent: "#D97706",
    metric: "Supabase Log",
    desc: "Log eksperimen pencarian tersimpan di PostgreSQL.",
    Icon: History,
  },
];

const EXPLODED_LAYERS = [
  { x: -0.92, r: 0.62, color: "#9F1239", label: "01 IR", segs: 40 },
  { x: -0.31, r: 0.68, color: "#1D4ED8", label: "02 3D", segs: 44 },
  { x: 0.31, r: 0.68, color: "#15803D", label: "03 SQL", segs: 44 },
  { x: 0.92, r: 0.62, color: "#D97706", label: "04 LOG", segs: 40 },
];

const NAV_ITEMS = [
  { id: "sec-hero", label: "01 Beranda" },
  { id: "sec-stage", label: "02 Mesin IR" },
  { id: "sec-modules", label: "03 Arsitektur" },
  { id: "sec-start", label: "04 Mulai" },
];

const TEAM_MEMBERS = [
  "Mochammad Zakky Wildan Firdaus",
  "Dennis Kiftirul Aziz",
  "Rania Devi Vianitasari",
  "Sathiul Inayah",
];

const DIAL_TICKS = Array.from({ length: 144 }, (_, i) => i);
const SCRUB_TICKS = Array.from({ length: 48 }, (_, i) => i);

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

// ===========================================================================
// PEMBANGKIT 126 PARTIKEL PERSISTEN UNTUK 6 FASE TERPADU
// (00 HERO -> 01 DIAL -> 02 MATRIX -> 03 SPHERE -> 04 METRICS -> 05 TERURAI)
// ===========================================================================
function createMorphParticles() {
  const centers3D = [
    { cid: 1, color: "#15803D", cx: -0.58, cy: 0.28, cz: 0.22 },
    { cid: 2, color: "#1D4ED8", cx: 0.54, cy: 0.3, cz: -0.2 },
    { cid: 3, color: "#D97706", cx: 0.04, cy: -0.58, cz: 0.14 },
  ];

  // 7 Cincin Koaksial Turbin 3D untuk Fase 00 (Hero)
  const heroRings = [
    { x: -1.08, r: 0.54, color: "#D97706" },
    { x: -0.72, r: 0.72, color: "#1D4ED8" },
    { x: -0.36, r: 0.88, color: "#9F1239" },
    { x: 0.0, r: 0.96, color: "#9F1239" },
    { x: 0.36, r: 0.88, color: "#15803D" },
    { x: 0.72, r: 0.72, color: "#15803D" },
    { x: 1.08, r: 0.54, color: "#1D4ED8" },
  ];

  const gridSlots = [];
  const gridN = 13;
  const half = (gridN - 1) / 2;
  for (let r = 0; r < gridN; r++) {
    for (let c = 0; c < gridN; c++) {
      const dx = c - half;
      const dy = r - half;
      const d = Math.hypot(dx, dy);
      if (d <= half + 0.15) {
        gridSlots.push({
          gx: (dx / (half + 0.4)) * 0.78,
          gy: (dy / (half + 0.4)) * 0.78,
          dist: d,
        });
      }
    }
  }
  gridSlots.sort((a, b) => a.dist - b.dist);

  const metricGroups = [
    { vals: [0.8, 0.92, 1.0] },
    { vals: [0.73, 0.87, 1.0] },
    { vals: [0.59, 0.8, 0.89] },
  ];
  const barColors = ["#D95F02", "#7570B3", "#15803D"];

  let seed = 88;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const particles = [];
  let idx = 0;

  for (let cIdx = 0; cIdx < 3; cIdx++) {
    const c = centers3D[cIdx];
    for (let i = 0; i < 42; i++) {
      // Fase 00 (Hero 3D Turbine)
      const rgIdx = idx % heroRings.length;
      const rg = heroRings[rgIdx];
      const hAng = (Math.floor(idx / heroRings.length) / 18) * Math.PI * 2;

      // Fase 01 (Clockwork): 3 sub-dial kronograf
      const subCenters = [
        { x: -0.43, y: 0.05 },
        { x: 0.43, y: 0.05 },
        { x: 0.0, y: 0.47 },
      ];
      const sc = subCenters[cIdx];
      const subAng = (i / 42) * Math.PI * 2;
      const subRad = i % 2 === 0 ? 0.235 : 0.265;
      const s1x = sc.x + Math.cos(subAng) * subRad;
      const s1y = sc.y + Math.sin(subAng) * subRad;

      // Fase 02 (Dot-Matrix): grid lingkaran 13x13
      const slot = gridSlots[idx % gridSlots.length];

      // Fase 03 (3D K-Means Sphere)
      const u = rand() * Math.PI * 2;
      const v = Math.acos(2 * rand() - 1);
      const r3 = 0.11 + rand() * 0.34;
      const bx = c.cx + r3 * Math.sin(v) * Math.cos(u);
      const by = c.cy + r3 * Math.sin(v) * Math.sin(u);
      const bz = c.cz + r3 * Math.cos(v);

      // Fase 04 (Metric Bar Pillars): 9 batang metrik Top-10
      const barIdx = idx % 9;
      const gIdx = Math.floor(barIdx / 3);
      const mIdx = barIdx % 3;
      const stackRank = Math.floor(idx / 9);
      const barHeight = metricGroups[gIdx].vals[mIdx];
      const groupLeft = -0.56 + gIdx * 0.41;
      const barCenterX = groupLeft + mIdx * 0.115 + 0.04;
      const colOffset = stackRank % 2 === 0 ? -0.022 : 0.022;
      const rowFrac = Math.floor(stackRank / 2) / 6.5;
      const s4x = barCenterX + colOffset;
      const s4y = 0.44 - rowFrac * (barHeight * 0.88);

      // Fase 05 (Exploded 3D Architecture): 4 cincin lapisan modul
      const expLayerIdx = idx % EXPLODED_LAYERS.length;
      const expLayer = EXPLODED_LAYERS[expLayerIdx];
      const expAng = (Math.floor(idx / EXPLODED_LAYERS.length) / 32) * Math.PI * 2;
      const expInner = idx % 3 === 0 ? 0.62 : 1.0;

      particles.push({
        idx,
        cid: c.cid,
        color: c.color,
        heroColor: rg.color,
        barColor: barColors[mIdx],
        expLayerIdx,
        expColor: expLayer.color,
        expX: expLayer.x,
        expR: expLayer.r * expInner,
        expAng,
        expSpd: expLayerIdx % 2 === 0 ? 0.62 : -0.54,
        hx: rg.x,
        hr: rg.r,
        hAng,
        hSpd: rgIdx % 2 === 0 ? 0.55 : -0.48,
        s1x,
        s1y,
        s2x: slot.gx,
        s2y: slot.gy,
        s2Dist: slot.dist,
        bx,
        by,
        bz,
        s4x,
        s4y,
        size: 1.9 + rand() * 1.9,
        phase: rand() * Math.PI * 2,
      });
      idx++;
    }
  }

  return { particles, centers3D, heroRings };
}

const MORPH_DATA = createMorphParticles();

function project3D(x, y, z, yaw, pitch, cx, cy, scale) {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const y2 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;

  const dist = 3.6;
  const persp = dist / (dist - z2);
  return {
    sx: cx + x1 * scale * persp,
    sy: cy - y2 * scale * persp,
    depth: z2,
    persp,
  };
}

export default function LandingView({ onEnterApp, stats }) {
  const [activeNav, setActiveNav] = useState("sec-hero");
  const [stageIdx, setStageIdx] = useState(0);
  const [activeScrubTick, setActiveScrubTick] = useState(0);
  const [hoveredModIdx, setHoveredModIdx] = useState(null);

  const stageTrackRef = useRef(null);
  const stageCanvasRef = useRef(null);
  const stageDialSvgRef = useRef(null);
  const outerRingGroupRef = useRef(null);
  const innerProgressArcRef = useRef(null);
  const sweepArcRef = useRef(null);
  const stageTextRef = useRef(null);
  const stageRightRef = useRef(null);
  const startRef = useRef(null);
  const closingCanvasRef = useRef(null);

  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const stageIdxRef = useRef(0);
  const lastScrubTickRef = useRef(0);
  const hoveredModRef = useRef(null);

  // Interaksi drag 360° pada instrumen utama (aktif di Hero 00, Bola 3D 03, & Terurai 05)
  const dragRef = useRef({
    reveal: 0.15,
    yaw: 0.58,
    pitch: 0.22,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    hoveredModRef.current = hoveredModIdx;
  }, [hoveredModIdx]);

  const totalCustomers = stats?.totalCustomers
    ? stats.totalCustomers.toLocaleString("id-ID")
    : "3.291";

  const activeChapter = STAGE_CHAPTERS[stageIdx] || STAGE_CHAPTERS[0];

  // =========================================================================
  // 1. INITIAL ENTRY ANIMATION (ELASTIC REVEAL PADA LOAD PERTAMA)
  // =========================================================================
  useEffect(() => {
    const entry = anime({
      targets: dragRef.current,
      reveal: [0.15, 1],
      duration: 1300,
      easing: "easeOutElastic(1, .75)",
    });
    return () => entry.pause();
  }, []);

  // =========================================================================
  // 2. SCROLL ENGINE: SATU TRACK TERPADU 6 FASE (00 -> 01 -> 02 -> 03 -> 04 -> 05)
  // =========================================================================
  useEffect(() => {
    const handleScroll = () => {
      if (stageTrackRef.current) {
        const rect = stageTrackRef.current.getBoundingClientRect();
        const totalScrollable = Math.max(1, rect.height - window.innerHeight);
        const raw = -rect.top / totalScrollable;
        const clamped = clamp01(raw);
        targetProgressRef.current = clamped;

        const nextIdx = Math.min(
          STAGE_CHAPTERS.length - 1,
          Math.floor(clamped * STAGE_CHAPTERS.length * 0.999)
        );
        if (nextIdx !== stageIdxRef.current) {
          stageIdxRef.current = nextIdx;
          setStageIdx(nextIdx);
          if (nextIdx !== 5) setHoveredModIdx(null);
        }

        const nextTick = Math.round(clamped * (SCRUB_TICKS.length - 1));
        if (nextTick !== lastScrubTickRef.current) {
          lastScrubTickRef.current = nextTick;
          setActiveScrubTick(nextTick);
        }
      }

      const startEl = startRef.current;
      const triggerY = window.innerHeight * 0.45;

      if (startEl && startEl.getBoundingClientRect().top <= triggerY) {
        setActiveNav("sec-start");
      } else if (stageIdxRef.current >= 5) {
        setActiveNav("sec-modules");
      } else if (stageIdxRef.current >= 1) {
        setActiveNav("sec-stage");
      } else {
        setActiveNav("sec-hero");
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // =========================================================================
  // 3. ANIME.JS TRANSITION SAAT BERPINDAH FASE (00 -> 05)
  // =========================================================================
  useEffect(() => {
    if (stageTextRef.current) {
      const items = stageTextRef.current.querySelectorAll(".st-in");
      anime.remove(items);
      anime({
        targets: items,
        translateY: [16, 0],
        opacity: [0, 1],
        delay: anime.stagger(46),
        duration: 480,
        easing: "easeOutExpo",
      });
    }

    if (stageRightRef.current) {
      anime.remove(stageRightRef.current);
      anime({
        targets: stageRightRef.current,
        translateY: [10, 0],
        opacity: [0.35, 1],
        duration: 420,
        easing: "easeOutExpo",
      });
    }

    if (stageDialSvgRef.current && stageIdx > 0 && stageIdx < 5) {
      const ticks = stageDialSvgRef.current.querySelectorAll(".k-tick");
      anime.remove(ticks);
      anime({
        targets: ticks,
        opacity: [
          { value: 0.95, duration: 140, easing: "easeOutQuad" },
          { value: 0.34, duration: 400, easing: "easeOutSine" },
        ],
        delay: anime.stagger(4),
      });
    }
  }, [stageIdx]);

  // =========================================================================
  // 4. SINGLE UNIFIED 60FPS MORPHING ENGINE (6 FASE MENYATU TANPA TERPISAH!)
  //    u = 0.0 (Hero 3D Turbine)
  //     -> u = 1.0 (Kronograf Dial Bab 01)
  //     -> u = 2.0 (Dot-Matrix Bab 02)
  //     -> u = 3.0 (3D K-Means Sphere Bab 03)
  //     -> u = 4.0 (Bar Metrik Top-10 Bab 04)
  //     -> u = 5.0 (Arsitektur 3D Terurai 4 Modul Bab 05)
  // =========================================================================
  useEffect(() => {
    const canvas = stageCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let rafId;
    let t = 0;

    const innerCirc = 2 * Math.PI * 196;

    const renderUnifiedStage = () => {
      t += 0.015;
      const st = dragRef.current;
      if (!st.dragging) st.yaw += 0.0034;

      const targetP = targetProgressRef.current;
      smoothProgressRef.current += (targetP - smoothProgressRef.current) * 0.09;
      const p = smoothProgressRef.current;
      const u = p * 5; // 0.00 .. 5.00 kontinu

      // Bezel SVG Dial muncul mulus saat masuk Bab 01, lalu memudar kembali saat terurai di Bab 05
      const dialIn = smoothstep((u - 0.08) / 0.82);
      const dialOut = 1 - smoothstep((u - 4.05) / 0.82);
      const dialReveal = dialIn * dialOut;

      if (stageDialSvgRef.current) {
        stageDialSvgRef.current.style.opacity = String((0.09 + 0.91 * dialReveal).toFixed(3));
        stageDialSvgRef.current.style.transform = `scale(${(0.93 + 0.07 * dialReveal).toFixed(4)})`;
      }
      if (outerRingGroupRef.current) {
        outerRingGroupRef.current.setAttribute(
          "transform",
          `rotate(${(p * 380 + t * 4).toFixed(2)} 250 250)`
        );
      }
      if (sweepArcRef.current) {
        sweepArcRef.current.setAttribute(
          "transform",
          `rotate(${(p * 860 - t * 28).toFixed(2)} 250 250)`
        );
      }
      if (innerProgressArcRef.current) {
        innerProgressArcRef.current.setAttribute(
          "stroke-dashoffset",
          String((innerCirc * (1 - Math.max(0.04, p))).toFixed(2))
        );
      }

      const dpr = window.devicePixelRatio || 1;
      const size = canvas.clientWidth || 500;
      if (canvas.width !== Math.round(size * dpr) || canvas.height !== Math.round(size * dpr)) {
        canvas.width = Math.round(size * dpr);
        canvas.height = Math.round(size * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const R = size * 0.44 * st.reveal;
      const innerR = R * 0.85;

      // Bobot kehadiran kontinu tiap fase (0..1)
      const wHero = 1 - smoothstep(u / 0.9);
      const wClock = smoothstep((u - 0.2) / 0.72) * (1 - smoothstep((u - 1.15) / 0.7));
      const wGrid = smoothstep((u - 1.2) / 0.65) * (1 - smoothstep((u - 2.2) / 0.65));
      const wSphere = smoothstep((u - 2.15) / 0.7) * (1 - smoothstep((u - 3.15) / 0.65));
      const wBars = smoothstep((u - 3.15) / 0.7) * (1 - smoothstep((u - 4.1) / 0.68));
      const wExploded = smoothstep((u - 4.08) / 0.82);

      // -------------------------------------------------------------------
      // Latar Lensa Aperture (solid glass saat Dial, transparan glow saat Hero/Terurai)
      // -------------------------------------------------------------------
      if (dialReveal > 0.02) {
        ctx.save();
        ctx.globalAlpha = dialReveal;
        ctx.beginPath();
        ctx.arc(cx, cy, R * 0.87, 0, Math.PI * 2);
        const bgGrad = ctx.createRadialGradient(
          cx - R * 0.22,
          cy - R * 0.22,
          R * 0.08,
          cx,
          cy,
          R * 0.87
        );
        bgGrad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
        bgGrad.addColorStop(1, "rgba(247, 245, 240, 0.88)");
        ctx.fillStyle = bgGrad;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cx, cy, R * 0.79, Math.PI * 1.08, Math.PI * 1.42);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
        ctx.lineWidth = R * 0.048;
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.restore();
      }

      if (1 - dialReveal > 0.05) {
        ctx.save();
        ctx.globalAlpha = 1 - dialReveal;
        const glow = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.12);
        glow.addColorStop(0, "rgba(159, 18, 57, 0.065)");
        glow.addColorStop(0.58, "rgba(29, 78, 216, 0.03)");
        glow.addColorStop(1, "rgba(250, 249, 246, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, size, size);
        ctx.restore();
      }

      // =====================================================================
      // LAYER 00: HERO 3D COAXIAL WIREFRAME ENGINE (MELIPAT MULUS KE DIAL)
      // =====================================================================
      const alignT = smoothstep(u);
      const heroYaw = lerp(st.yaw, Math.PI / 2, alignT * 0.92);
      const heroPitch = lerp(st.pitch + Math.sin(t * 0.55) * 0.04, 0, alignT * 0.92);
      const heroScale = R * 0.9;

      if (wHero > 0.01) {
        ctx.save();
        ctx.globalAlpha = wHero;
        const hRings = MORPH_DATA.heroRings;

        for (let k = 0; k < 14; k++) {
          const ang = (k / 14) * Math.PI * 2 + t * 0.36;
          ctx.beginPath();
          hRings.forEach((rg, idx) => {
            const rx = rg.x * (1 - alignT * 0.95);
            const pt = project3D(
              rx,
              Math.cos(ang) * rg.r,
              Math.sin(ang) * rg.r,
              heroYaw,
              heroPitch,
              cx,
              cy,
              heroScale
            );
            if (idx === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          });
          ctx.strokeStyle = k % 3 === 0 ? "rgba(159, 18, 57, 0.22)" : "rgba(28, 25, 23, 0.09)";
          ctx.lineWidth = k % 3 === 0 ? 1.15 : 0.75;
          ctx.stroke();
        }

        hRings.forEach((rg, rIdx) => {
          const rx = rg.x * (1 - alignT * 0.95);
          ctx.beginPath();
          for (let s = 0; s <= 44; s++) {
            const ang = (s / 44) * Math.PI * 2 + t * (rIdx % 2 === 0 ? 0.38 : -0.34);
            const pt = project3D(
              rx,
              Math.cos(ang) * rg.r,
              Math.sin(ang) * rg.r,
              heroYaw,
              heroPitch,
              cx,
              cy,
              heroScale
            );
            if (s === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          }
          ctx.strokeStyle = rg.color;
          ctx.globalAlpha = wHero * (rIdx === 3 ? 0.65 : 0.36);
          ctx.lineWidth = rIdx === 3 ? 2.1 : 1.2;
          ctx.stroke();
        });

        const pL = project3D(-1.32 * (1 - alignT * 0.92), 0, 0, heroYaw, heroPitch, cx, cy, heroScale);
        const pR = project3D(1.32 * (1 - alignT * 0.92), 0, 0, heroYaw, heroPitch, cx, cy, heroScale);
        ctx.beginPath();
        ctx.moveTo(pL.sx, pL.sy);
        ctx.lineTo(pR.sx, pR.sy);
        ctx.strokeStyle = "rgba(159, 18, 57, 0.36)";
        ctx.globalAlpha = wHero;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // =====================================================================
      // LAYER 01: KRONOGRAF (u ~ 1)
      // =====================================================================
      if (wClock > 0.01) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
        ctx.clip();
        ctx.globalAlpha = wClock;
        const scClock = 0.85 + 0.15 * wClock;

        const subDials = [
          { x: cx - innerR * 0.43 * scClock, y: cy + innerR * 0.05 * scClock, color: "#9F1239", spd: 1.1 },
          { x: cx + innerR * 0.43 * scClock, y: cy + innerR * 0.05 * scClock, color: "#1D4ED8", spd: -0.95 },
          { x: cx, y: cy + innerR * 0.47 * scClock, color: "#15803D", spd: 1.35 },
        ];

        for (const sd of subDials) {
          const sr = innerR * 0.24 * scClock;
          ctx.beginPath();
          ctx.arc(sd.x, sd.y, sr, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(28, 25, 23, 0.13)";
          ctx.lineWidth = 1.1;
          ctx.stroke();

          for (let k = 0; k < 20; k++) {
            const a = (k / 20) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(sd.x + Math.cos(a) * (sr - 5), sd.y + Math.sin(a) * (sr - 5));
            ctx.lineTo(sd.x + Math.cos(a) * sr, sd.y + Math.sin(a) * sr);
            ctx.strokeStyle = "rgba(180, 83, 9, 0.34)";
            ctx.lineWidth = 1;
            ctx.stroke();
          }

          const handA = t * sd.spd + p * Math.PI * 6;
          ctx.beginPath();
          ctx.moveTo(sd.x, sd.y);
          ctx.lineTo(sd.x + Math.cos(handA) * (sr * 0.74), sd.y + Math.sin(handA) * (sr * 0.74));
          ctx.strokeStyle = sd.color;
          ctx.lineWidth = 2;
          ctx.lineCap = "round";
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(sd.x, sd.y, 3, 0, Math.PI * 2);
          ctx.fillStyle = sd.color;
          ctx.fill();
        }

        const mainA1 = -Math.PI / 2 + p * Math.PI * 8 + t * 0.45;
        const mainA2 = -Math.PI / 2 + p * Math.PI * 3.2 - t * 0.18;
        const mainA3 = -Math.PI / 2 - p * Math.PI * 4.5 + t * 0.25;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(mainA3) * (innerR * 0.48 * scClock), cy + Math.sin(mainA3) * (innerR * 0.48 * scClock));
        ctx.strokeStyle = "rgba(28, 25, 23, 0.35)";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(mainA2) * (innerR * 0.64 * scClock), cy + Math.sin(mainA2) * (innerR * 0.64 * scClock));
        ctx.strokeStyle = "#1C1917";
        ctx.lineWidth = 3.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(mainA1) * (innerR * 0.86 * scClock), cy + Math.sin(mainA1) * (innerR * 0.86 * scClock));
        ctx.strokeStyle = "#B45309";
        ctx.lineWidth = 2.1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.fillStyle = "#B45309";
        ctx.fill();
        ctx.restore();
      }

      // =====================================================================
      // LAYER 03: WIREFRAME 3D SPHERE (u ~ 3)
      // =====================================================================
      const sphereYaw = st.yaw * 0.7 + p * Math.PI * 4;
      const spherePitch = st.pitch + Math.sin(t * 0.65) * 0.1 + (u - 3) * 0.12;
      const rad3D = innerR * 0.82;

      if (wSphere > 0.01) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
        ctx.clip();
        ctx.globalAlpha = wSphere;
        ctx.lineWidth = 0.95;

        for (const lat of [-0.72, -0.36, 0, 0.36, 0.72]) {
          const rL = Math.cos(lat);
          const yL = Math.sin(lat);
          ctx.beginPath();
          for (let s = 0; s <= 54; s++) {
            const lon = (s / 54) * Math.PI * 2;
            const pt = project3D(rL * Math.cos(lon), yL, rL * Math.sin(lon), sphereYaw, spherePitch, cx, cy, rad3D);
            if (s === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          }
          ctx.strokeStyle = lat === 0 ? "rgba(159, 18, 57, 0.38)" : "rgba(28, 25, 23, 0.11)";
          ctx.stroke();
        }

        for (let m = 0; m < 4; m++) {
          const lon = (m / 4) * Math.PI;
          ctx.beginPath();
          for (let s = 0; s <= 48; s++) {
            const lat = (s / 48) * Math.PI * 2;
            const pt = project3D(
              Math.cos(lat) * Math.cos(lon),
              Math.sin(lat),
              Math.cos(lat) * Math.sin(lon),
              sphereYaw,
              spherePitch,
              cx,
              cy,
              rad3D
            );
            if (s === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          }
          ctx.strokeStyle = "rgba(28, 25, 23, 0.08)";
          ctx.stroke();
        }
        ctx.restore();
      }

      // =====================================================================
      // LAYER 04: METRIC BARS BACKDROP (u ~ 4)
      // =====================================================================
      if (wBars > 0.01) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
        ctx.clip();
        ctx.globalAlpha = wBars;
        const box = innerR * 1.24;
        const x0 = cx - box / 2;
        const y0 = cy - box / 2;

        ctx.strokeStyle = "rgba(21, 128, 61, 0.24)";
        ctx.lineWidth = 1.1;
        ctx.strokeRect(x0, y0, box, box);

        for (let g = 1; g < 4; g++) {
          const gx = x0 + (box / 4) * g;
          const gy = y0 + (box / 4) * g;
          ctx.beginPath();
          ctx.moveTo(gx, y0);
          ctx.lineTo(gx, y0 + box);
          ctx.moveTo(x0, gy);
          ctx.lineTo(x0 + box, gy);
          ctx.strokeStyle = "rgba(28, 25, 23, 0.07)";
          ctx.stroke();
        }

        const groups = [
          { label: "P@10", vals: [0.8, 0.92, 1.0] },
          { label: "MAP", vals: [0.73, 0.87, 1.0] },
          { label: "NDCG", vals: [0.59, 0.8, 0.89] },
        ];
        const barColors = ["#D95F02", "#7570B3", "#15803D"];
        const groupW = box / 3;
        groups.forEach((gr, gIdx) => {
          const baseX = x0 + gIdx * groupW + 14;
          const barW = (groupW - 34) / 3;
          gr.vals.forEach((v, bIdx) => {
            const bh = v * (box * 0.72) * wBars;
            const bx = baseX + bIdx * (barW + 4);
            const by = y0 + box - 22 - bh;
            ctx.fillStyle = barColors[bIdx];
            ctx.globalAlpha = wBars * 0.22;
            ctx.beginPath();
            ctx.roundRect(bx, by, barW, bh, [5, 5, 0, 0]);
            ctx.fill();
          });

          ctx.globalAlpha = wBars;
          ctx.fillStyle = "#57534E";
          ctx.font = "700 11px monospace";
          ctx.textAlign = "center";
          ctx.fillText(gr.label, x0 + gIdx * groupW + groupW / 2, y0 + box - 6);
        });
        ctx.restore();
      }

      // =====================================================================
      // LAYER 05: MODEL 3D TERURAI (EXPLODED 4 MODUL MENYATU DARI DIAL!)
      // =====================================================================
      const explodeT = smoothstep(u - 4); // 0 = rapat menghadap depan, 1 = terurai 3D penuh
      const expYaw = lerp(Math.PI / 2, st.dragging ? st.yaw : 0.56 + Math.sin(t * 0.45) * 0.1, explodeT);
      const expPitch = lerp(0, st.dragging ? st.pitch : 0.24 + Math.cos(t * 0.4) * 0.05, explodeT);
      const expScale = R * 0.82;
      const activeLayer = hoveredModRef.current;

      if (wExploded > 0.01) {
        ctx.save();
        ctx.globalAlpha = wExploded;

        // Poros pipeline terurai
        const pL = project3D(-1.25 * explodeT, 0, 0, expYaw, expPitch, cx, cy, expScale);
        const pR = project3D(1.25 * explodeT, 0, 0, expYaw, expPitch, cx, cy, expScale);
        ctx.beginPath();
        ctx.moveTo(pL.sx, pL.sy);
        ctx.lineTo(pR.sx, pR.sy);
        ctx.strokeStyle = "rgba(28, 25, 23, 0.22)";
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.setLineDash([]);

        // Struts penghubung 4 lapisan
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2 + t * 0.35;
          ctx.beginPath();
          EXPLODED_LAYERS.forEach((ly, idx) => {
            const lx = ly.x * (0.08 + 0.92 * explodeT);
            const pt = project3D(lx, Math.cos(ang) * ly.r, Math.sin(ang) * ly.r, expYaw, expPitch, cx, cy, expScale);
            if (idx === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          });
          ctx.strokeStyle = "rgba(28, 25, 23, 0.09)";
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }

        // 4 Cincin Lapisan Modul + Label (aman dari clipping!)
        EXPLODED_LAYERS.forEach((ly, idx) => {
          const isFocus = activeLayer === idx;
          const hasFocus = activeLayer !== null;
          const layerAlpha = wExploded * (hasFocus ? (isFocus ? 1 : 0.22) : 0.9);
          const lx = ly.x * (0.08 + 0.92 * explodeT);
          const rad = ly.r * (isFocus ? 1.1 : 1);

          ctx.save();
          ctx.globalAlpha = layerAlpha;
          ctx.beginPath();
          for (let s = 0; s <= ly.segs; s++) {
            const ang = (s / ly.segs) * Math.PI * 2 + t * (idx % 2 === 0 ? 0.45 : -0.42);
            const pt = project3D(lx, Math.cos(ang) * rad, Math.sin(ang) * rad, expYaw, expPitch, cx, cy, expScale);
            if (s === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          }
          ctx.strokeStyle = ly.color;
          ctx.lineWidth = isFocus ? 2.8 : 1.7;
          ctx.stroke();

          // Cincin dalam tiap modul
          ctx.beginPath();
          for (let s = 0; s <= 28; s++) {
            const ang = (s / 28) * Math.PI * 2 - t * 0.36;
            const pt = project3D(
              lx,
              Math.cos(ang) * (rad * 0.62),
              Math.sin(ang) * (rad * 0.62),
              expYaw,
              expPitch,
              cx,
              cy,
              expScale
            );
            if (s === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          }
          ctx.strokeStyle = ly.color;
          ctx.globalAlpha = layerAlpha * 0.36;
          ctx.lineWidth = 1;
          ctx.stroke();

          // Label lapisan di atas tiap cincin (posisi proporsional, tidak pernah terpotong)
          if (explodeT > 0.35) {
            const labelAlpha = layerAlpha * smoothstep((explodeT - 0.35) / 0.5);
            const topP = project3D(lx, rad + 0.2, 0, expYaw, expPitch, cx, cy, expScale);
            ctx.globalAlpha = labelAlpha;
            ctx.font = isFocus ? "700 12px monospace" : "600 10.5px monospace";
            ctx.fillStyle = ly.color;
            ctx.textAlign = "center";
            ctx.fillText(ly.label, topP.sx, topP.sy);
          }
          ctx.restore();
        });

        ctx.restore();
      }

      // =====================================================================
      // LAYER PARTIKEL PERSISTEN (126 NODE TERBANG MULUS DARI 00 -> 01 -> 02 -> 03 -> 04 -> 05)
      // =====================================================================
      const drawList = MORPH_DATA.particles.map((pt) => {
        // Fase 00: Hero 3D Turbine
        const hAng = pt.hAng + t * pt.hSpd;
        const hProj = project3D(
          pt.hx * (1 - alignT * 0.95),
          Math.cos(hAng) * pt.hr,
          Math.sin(hAng) * pt.hr,
          heroYaw,
          heroPitch,
          cx,
          cy,
          heroScale
        );
        const p0x = hProj.sx;
        const p0y = hProj.sy;

        // Fase 01: Kronograf
        const p1x = cx + pt.s1x * innerR;
        const p1y = cy + pt.s1y * innerR;

        // Fase 02: Dot-Matrix
        const wave2 = Math.sin(pt.s2Dist * 0.85 - t * 2.5 + p * 18);
        const p2x = cx + pt.s2x * innerR;
        const p2y = cy + pt.s2y * innerR;

        // Fase 03: 3D K-Means Sphere
        const sProj = project3D(pt.bx, pt.by, pt.bz, sphereYaw, spherePitch, cx, cy, rad3D);
        const p3x = sProj.sx;
        const p3y = sProj.sy;

        // Fase 04: 9 Batang Metrik
        const p4x = cx + pt.s4x * innerR;
        const p4y = cy + pt.s4y * innerR;

        // Fase 05: 4 Cincin 3D Terurai
        const eAng = pt.expAng + t * pt.expSpd;
        const isLayerFocus = activeLayer === pt.expLayerIdx;
        const eRad = pt.expR * (isLayerFocus ? 1.1 : 1);
        const eProj = project3D(
          pt.expX * (0.08 + 0.92 * explodeT),
          Math.cos(eAng) * eRad,
          Math.sin(eAng) * eRad,
          expYaw,
          expPitch,
          cx,
          cy,
          expScale
        );
        const p5x = eProj.sx;
        const p5y = eProj.sy;

        let x, y, rDot, alpha, fill, depth;

        if (u <= 1) {
          const m = smoothstep(u);
          x = lerp(p0x, p1x, m);
          y = lerp(p0y, p1y, m);
          const rHero = Math.max(1.5, 2.2 * hProj.persp);
          rDot = lerp(rHero, 1.7, m);
          const aHero = Math.max(0.25, Math.min(0.92, 0.55 + hProj.depth * 0.25));
          alpha = lerp(aHero, 0.52, m);
          fill = m < 0.45 ? pt.heroColor : pt.color;
          depth = hProj.depth;
        } else if (u <= 2) {
          const m = smoothstep(u - 1);
          const swirl = Math.sin(m * Math.PI) * 16 * Math.sin(pt.phase + t);
          x = lerp(p1x, p2x, m) + swirl * 0.4;
          y = lerp(p1y, p2y, m) + swirl * 0.4;
          rDot = lerp(1.7, Math.max(1.8, 3.6 + wave2 * 1.6), m);
          alpha = lerp(0.52, 0.42 + (wave2 + 1) * 0.28, m);
          fill = pt.color;
          depth = 0;
        } else if (u <= 3) {
          const m = smoothstep(u - 2);
          x = lerp(p2x, p3x, m);
          y = lerp(p2y, p3y, m);
          const rGrid = Math.max(1.8, 3.6 + wave2 * 1.6);
          const rSphere = Math.max(1.6, pt.size * sProj.persp * 1.15);
          rDot = lerp(rGrid, rSphere, m);
          const aGrid = 0.42 + (wave2 + 1) * 0.28;
          const aSphere = Math.max(0.28, Math.min(0.95, 0.6 + sProj.depth * 0.3));
          alpha = lerp(aGrid, aSphere, m);
          fill = pt.color;
          depth = sProj.depth;
        } else if (u <= 4) {
          const m = smoothstep(u - 3);
          x = lerp(p3x, p4x, m);
          y = lerp(p3y, p4y, m);
          const rSphere = Math.max(1.6, pt.size * sProj.persp * 1.15);
          rDot = lerp(rSphere, 3.4, m);
          const aSphere = Math.max(0.28, Math.min(0.95, 0.6 + sProj.depth * 0.3));
          alpha = lerp(aSphere, 0.9, m);
          fill = m > 0.5 ? pt.barColor : pt.color;
          depth = sProj.depth;
        } else {
          const m = smoothstep(u - 4);
          x = lerp(p4x, p5x, m);
          y = lerp(p4y, p5y, m);
          const rExp = Math.max(1.6, (isLayerFocus ? 3.2 : 2.2) * eProj.persp);
          rDot = lerp(3.4, rExp, m);
          const hasFocus = activeLayer !== null;
          const baseExpAlpha = Math.max(0.28, Math.min(0.95, 0.6 + eProj.depth * 0.25));
          const aExp = hasFocus ? (isLayerFocus ? 0.96 : 0.18) : baseExpAlpha;
          alpha = lerp(0.9, aExp, m);
          fill = m > 0.4 ? pt.expColor : pt.barColor;
          depth = eProj.depth;
        }

        return { x, y, rDot, alpha, fill, depth };
      });

      if (wHero > 0.1 || wSphere > 0.1 || wExploded > 0.1) {
        drawList.sort((a, b) => a.depth - b.depth);
      }

      for (const d of drawList) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.rDot, 0, Math.PI * 2);
        ctx.fillStyle = d.fill;
        ctx.globalAlpha = d.alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Segitiga & Centroid X Merah (Fase 03)
      if (wSphere > 0.05) {
        ctx.save();
        ctx.globalAlpha = wSphere;
        const cPts = MORPH_DATA.centers3D.map((c) =>
          project3D(c.cx, c.cy, c.cz, sphereYaw, spherePitch, cx, cy, rad3D)
        );
        ctx.beginPath();
        ctx.moveTo(cPts[0].sx, cPts[0].sy);
        ctx.lineTo(cPts[1].sx, cPts[1].sy);
        ctx.lineTo(cPts[2].sx, cPts[2].sy);
        ctx.closePath();
        ctx.strokeStyle = "rgba(159, 18, 57, 0.48)";
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.setLineDash([]);

        for (const c of cPts) {
          const s = 5.6;
          ctx.strokeStyle = "#9F1239";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(c.sx - s, c.sy - s);
          ctx.lineTo(c.sx + s, c.sy + s);
          ctx.moveTo(c.sx + s, c.sy - s);
          ctx.lineTo(c.sx - s, c.sy + s);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Gelombang cincin tipis di Fase 02 (Dot-Matrix)
      if (wGrid > 0.05) {
        ctx.save();
        ctx.globalAlpha = wGrid * 0.25;
        ctx.beginPath();
        ctx.arc(cx, cy, innerR * (0.3 + ((t * 0.25) % 0.65)), 0, Math.PI * 2);
        ctx.strokeStyle = "#1D4ED8";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      rafId = requestAnimationFrame(renderUnifiedStage);
    };

    rafId = requestAnimationFrame(renderUnifiedStage);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // =========================================================================
  // 5. SECTION PENUTUP: CLOSING CONVERGENCE ORBITAL CANVAS
  // =========================================================================
  useEffect(() => {
    const canvas = closingCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let rafId;
    let t = 0;

    const ringSpecs = [
      { r: 0.92, tiltX: 0.45, tiltY: 0.3, color: "#9F1239", spd: 0.55 },
      { r: 0.74, tiltX: -0.5, tiltY: 0.65, color: "#1D4ED8", spd: -0.7 },
      { r: 0.56, tiltX: 0.25, tiltY: -0.55, color: "#15803D", spd: 0.85 },
      { r: 0.38, tiltX: -0.3, tiltY: -0.2, color: "#D97706", spd: -1.0 },
    ];

    const renderClosing = () => {
      t += 0.015;
      const dpr = window.devicePixelRatio || 1;
      const size = canvas.clientWidth || 220;
      if (canvas.width !== Math.round(size * dpr) || canvas.height !== Math.round(size * dpr)) {
        canvas.width = Math.round(size * dpr);
        canvas.height = Math.round(size * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const rad = size * 0.4;

      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.48);
      g.addColorStop(0, "rgba(159, 18, 57, 0.10)");
      g.addColorStop(0.6, "rgba(29, 78, 216, 0.04)");
      g.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);

      ringSpecs.forEach((rg, rIdx) => {
        const yaw = rg.tiltY + t * rg.spd * 0.4;
        const pitch = rg.tiltX + Math.sin(t * 0.5 + rIdx) * 0.15;
        ctx.beginPath();
        for (let s = 0; s <= 48; s++) {
          const a = (s / 48) * Math.PI * 2;
          const p = project3D(Math.cos(a) * rg.r, Math.sin(a) * rg.r, 0, yaw, pitch, cx, cy, rad);
          if (s === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.strokeStyle = rg.color;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        for (let d = 0; d < 3; d++) {
          const a = (d / 3) * Math.PI * 2 + t * rg.spd;
          const p = project3D(Math.cos(a) * rg.r, Math.sin(a) * rg.r, 0, yaw, pitch, cx, cy, rad);
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 2.8, 0, Math.PI * 2);
          ctx.fillStyle = rg.color;
          ctx.globalAlpha = 0.92;
          ctx.fill();
        }
      });

      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 6 + Math.sin(t * 2.5) * 1.2, 0, Math.PI * 2);
      ctx.fillStyle = "#9F1239";
      ctx.fill();

      rafId = requestAnimationFrame(renderClosing);
    };

    rafId = requestAnimationFrame(renderClosing);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // =========================================================================
  // 6. SCROLL REVEAL UNTUK CLOSING CARD
  // =========================================================================
  useEffect(() => {
    const target = startRef.current;
    if (!target) return;
    let revealed = false;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || revealed) continue;
          revealed = true;
          const els = entry.target.querySelectorAll(".sec-reveal");
          if (els.length) {
            anime({
              targets: els,
              translateY: [24, 0],
              opacity: [0, 1],
              delay: anime.stagger(75),
              duration: 720,
              easing: "easeOutExpo",
            });
          }
        }
      },
      { threshold: 0.16 }
    );

    io.observe(target);
    return () => io.disconnect();
  }, []);

  const scrollToStageChapter = (index) => {
    if (!stageTrackRef.current) return;
    const rect = stageTrackRef.current.getBoundingClientRect();
    const top = window.scrollY + rect.top;
    const scrollable = Math.max(1, rect.height - window.innerHeight);
    const targetY = top + (index / (STAGE_CHAPTERS.length - 1)) * scrollable;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  const handleNavClick = (e, id) => {
    e.preventDefault();
    if (id === "sec-hero") {
      scrollToStageChapter(0);
    } else if (id === "sec-stage") {
      scrollToStageChapter(1);
    } else if (id === "sec-modules") {
      scrollToStageChapter(5);
    } else {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const onStageDown = (e) => {
    dragRef.current.dragging = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
  };
  const onStageMove = (e) => {
    const st = dragRef.current;
    if (!st.dragging) return;
    const dx = e.clientX - st.lastX;
    const dy = e.clientY - st.lastY;
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    st.yaw += dx * 0.008;
    st.pitch = Math.max(-0.9, Math.min(0.9, st.pitch + dy * 0.008));
  };
  const onStageUp = () => {
    dragRef.current.dragging = false;
  };

  const innerCirc = 2 * Math.PI * 196;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917] selection:bg-[#9F1239] selection:text-white">
      {/* Topbar Terang Konsisten dengan Workspace Utama */}
      <header className="fixed top-0 inset-x-0 z-40 bg-[#FAF9F6]/85 backdrop-blur-md border-b border-stone-200/80">
        <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-10 h-[60px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo size={34} className="shrink-0 rounded-xl shadow-sm" />
            <div>
              <span className="block text-sm font-bold text-[#1C1917] leading-tight tracking-tight">
                STKI Kelompok 8
              </span>
              <span className="block text-[11px] text-[#57534E] leading-tight">
                S1 Pendidikan Teknologi Informasi • UNESA
              </span>
            </div>
          </div>

          <nav aria-label="Navigasi beranda" className="hidden md:flex items-center gap-7 text-xs font-mono">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleNavClick(e, item.id)}
                className={`transition ${
                  activeNav === item.id
                    ? "text-[#9F1239] font-bold"
                    : "text-stone-500 hover:text-[#1C1917]"
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => onEnterApp("search")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9F1239] hover:bg-[#BE123C] text-white text-xs font-bold transition shadow-sm"
          >
            Buka Aplikasi
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <main className="pt-[60px]">
        {/* =================================================================== */}
        {/* UNIFIED STICKY STAGE: HERO (00) -> DIAL (01-04) -> TERURAI (05)     */}
        {/* Satu objek 3D tunggal yang bertransformasi tanpa putus dari awal    */}
        {/* =================================================================== */}
        <section
          id="sec-hero"
          ref={stageTrackRef}
          className="relative h-[620vh]"
        >
          <div className="sticky top-[60px] h-[calc(100vh-60px)] w-full max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-14 flex items-center">
            <div className="w-full h-full py-6 lg:py-8 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-center">
              {/* KIRI-ATAS: Konten Hero (00), Bab 01-04, & Arsitektur Terurai (05) */}
              <div
                ref={stageTextRef}
                className="lg:col-span-3 lg:self-start lg:pt-[6vh] space-y-3.5 max-w-[330px]"
              >
                <span
                  className="st-in inline-block font-mono text-[10.5px] font-bold uppercase tracking-[0.16em]"
                  style={{ color: activeChapter.accent }}
                >
                  {activeChapter.eyebrow}
                </span>

                {activeChapter.isHero ? (
                  <h1 className="st-in text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.08] text-[#1C1917]">
                    {activeChapter.titleTop}
                    <span className="block text-[#9F1239] mt-0.5">
                      {activeChapter.titleBottom}
                    </span>
                  </h1>
                ) : (
                  <h2 className="st-in text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.08]">
                    <span style={{ color: activeChapter.accent }}>{activeChapter.titleTop}</span>
                    <span className="block text-[#1C1917] mt-0.5">{activeChapter.titleBottom}</span>
                  </h2>
                )}

                <p className="st-in text-[13.5px] sm:text-[14.5px] text-[#57534E] leading-[1.6]">
                  {activeChapter.isHero ? (
                    <>
                      Uji bias panjang dokumen pada{" "}
                      <b className="text-[#1C1917]">{totalCustomers} profil pelanggan</b> berbasis
                      K-Means, atur normalisasi <i>b</i> secara real-time, dan audit setiap bobot token.
                    </>
                  ) : (
                    activeChapter.desc
                  )}
                </p>

                <div className="st-in w-full max-w-[230px] h-px bg-stone-300/90" />

                {activeChapter.isHero ? (
                  <div className="st-in flex flex-col sm:flex-row lg:flex-col gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onEnterApp("search")}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#9F1239] hover:bg-[#BE123C] text-white text-xs sm:text-sm font-bold transition shadow-sm"
                    >
                      Mulai Eksplorasi Ranking
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToStageChapter(1)}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-stone-200 hover:border-stone-300 text-stone-700 hover:text-[#1C1917] text-xs sm:text-sm font-semibold transition shadow-sm"
                    >
                      Gulir Transformasi 3D
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </div>
                ) : activeChapter.isExploded ? (
                  <div className="st-in pt-1 space-y-2 max-w-[290px]">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="font-semibold text-[#1C1917]">Komposisi Korpus Aktif</span>
                      <span className="font-bold text-[#9F1239]">{totalCustomers} Profil</span>
                    </div>
                    <div className="w-full h-2 rounded-full overflow-hidden flex bg-stone-200/70">
                      <div style={{ width: "25.92%" }} className="bg-[#15803D]" title="Klaster 1 Loyal: 25,92%" />
                      <div style={{ width: "49.71%" }} className="bg-[#1D4ED8]" title="Klaster 2 Reguler: 49,71%" />
                      <div style={{ width: "24.37%" }} className="bg-[#D97706]" title="Klaster 3 Berisiko: 24,37%" />
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-[10.5px] font-mono text-[#57534E]">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" /> K1 25,9%
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8]" /> K2 49,7%
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" /> K3 24,4%
                      </span>
                    </div>
                  </div>
                ) : (
                  <ul className="st-in space-y-1.5 font-mono text-[11px] tracking-[0.03em] text-[#57534E]">
                    {activeChapter.bullets.map((bText) => (
                      <li key={bText} className="flex items-start gap-2">
                        <span style={{ color: activeChapter.accent }} className="font-bold leading-4">
                          →
                        </span>
                        <span className="leading-4">{bText}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* TENGAH: SATU OBJEK PERSISTEN 76vh (00 HERO -> 01-04 DIAL -> 05 TERURAI) */}
              <div className="lg:col-span-6 flex items-center justify-center">
                <div
                  className="relative flex items-center justify-center"
                  style={{
                    width: "clamp(290px, min(76vh, 46vw), 580px)",
                    height: "clamp(290px, min(76vh, 46vw), 580px)",
                  }}
                >
                  {/* Bezel SVG Dial yang muncul di Bab 01-04 & memudar halus saat Terurai 05 */}
                  <svg
                    ref={stageDialSvgRef}
                    viewBox="0 0 500 500"
                    style={{ opacity: 0.09, transform: "scale(0.93)" }}
                    className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
                  >
                    <circle
                      cx="250"
                      cy="250"
                      r="242"
                      fill="none"
                      stroke="rgba(28, 25, 23, 0.08)"
                      strokeWidth="12"
                    />
                    <circle
                      cx="250"
                      cy="250"
                      r="248"
                      fill="none"
                      stroke="rgba(28, 25, 23, 0.10)"
                      strokeWidth="1"
                    />
                    <circle
                      cx="250"
                      cy="250"
                      r="235"
                      fill="none"
                      stroke="rgba(28, 25, 23, 0.08)"
                      strokeWidth="1"
                    />

                    <g ref={outerRingGroupRef}>
                      <circle
                        cx="250"
                        cy="250"
                        r="242"
                        fill="none"
                        stroke="#D97706"
                        strokeWidth="6.5"
                        strokeLinecap="round"
                        strokeDasharray="315 1205"
                        strokeDashoffset="0"
                        strokeOpacity="0.92"
                      />
                      <circle
                        cx="250"
                        cy="250"
                        r="242"
                        fill="none"
                        stroke="#1D4ED8"
                        strokeWidth="6.5"
                        strokeLinecap="round"
                        strokeDasharray="315 1205"
                        strokeDashoffset="-380"
                        strokeOpacity="0.88"
                      />
                      <circle
                        cx="250"
                        cy="250"
                        r="242"
                        fill="none"
                        stroke="#9F1239"
                        strokeWidth="6.5"
                        strokeLinecap="round"
                        strokeDasharray="315 1205"
                        strokeDashoffset="-760"
                        strokeOpacity="0.92"
                      />
                      <circle
                        cx="250"
                        cy="250"
                        r="242"
                        fill="none"
                        stroke="#15803D"
                        strokeWidth="6.5"
                        strokeLinecap="round"
                        strokeDasharray="315 1205"
                        strokeDashoffset="-1140"
                        strokeOpacity="0.88"
                      />
                    </g>

                    {DIAL_TICKS.map((i) => {
                      const ang = (i / 144) * Math.PI * 2 - Math.PI / 2;
                      const isMajor = i % 12 === 0;
                      const isMid = i % 6 === 0;
                      const r1 = isMajor ? 206 : isMid ? 211 : 215;
                      const r2 = 229;
                      return (
                        <line
                          key={i}
                          x1={250 + Math.cos(ang) * r1}
                          y1={250 + Math.sin(ang) * r1}
                          x2={250 + Math.cos(ang) * r2}
                          y2={250 + Math.sin(ang) * r2}
                          stroke={isMajor ? activeChapter.accent : "#78716C"}
                          strokeOpacity={isMajor ? 0.72 : isMid ? 0.42 : 0.24}
                          strokeWidth={isMajor ? 1.8 : 0.95}
                          className="k-tick"
                        />
                      );
                    })}

                    <circle
                      cx="250"
                      cy="250"
                      r="196"
                      fill="none"
                      stroke="rgba(28, 25, 23, 0.10)"
                      strokeWidth="1.8"
                    />
                    <circle
                      ref={innerProgressArcRef}
                      cx="250"
                      cy="250"
                      r="196"
                      fill="none"
                      stroke={activeChapter.accent}
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={innerCirc}
                      strokeDashoffset={innerCirc * 0.96}
                      transform="rotate(-90 250 250)"
                    />

                    <g ref={sweepArcRef}>
                      <circle
                        cx="250"
                        cy="250"
                        r="186"
                        fill="none"
                        stroke={activeChapter.accent}
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeDasharray="125 1100"
                        strokeOpacity="0.65"
                      />
                      <circle
                        cx="250"
                        cy="250"
                        r="178"
                        fill="none"
                        stroke={activeChapter.accent}
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeDasharray="85 1100"
                        strokeDashoffset="-15"
                        strokeOpacity="0.35"
                      />
                    </g>
                  </svg>

                  {/* Satu Kanvas 60fps Terpadu (Bisa diseret 360° pada Hero, Bola 3D, & Terurai) */}
                  <canvas
                    ref={stageCanvasRef}
                    onPointerDown={onStageDown}
                    onPointerMove={onStageMove}
                    onPointerUp={onStageUp}
                    onPointerLeave={onStageUp}
                    className="w-[94%] h-[94%] block cursor-grab active:cursor-grabbing touch-none"
                  />

                  {stageIdx === 0 && (
                    <span className="pointer-events-none absolute -bottom-2 font-mono text-[10.5px] text-stone-400 tracking-wider">
                      • SERET 360° • GULIR KE BAWAH
                    </span>
                  )}

                  {stageIdx === 5 && (
                    <span className="pointer-events-none absolute -bottom-2 font-mono text-[10.5px] text-stone-400 tracking-wider">
                      {hoveredModIdx !== null
                        ? `FOKUS: ${MODULES_DATA[hoveredModIdx].layerLabel.toUpperCase()}`
                        : "• POROS PIPELINE TERURAI (01 → 04) • SERET 360°"}
                    </span>
                  )}
                </div>
              </div>

              {/* KANAN-BAWAH: Kartu Kode (00-04) ATAU 4 Kartu Modul Interaktif (05) + Scrubber 6 Fase */}
              <div className="lg:col-span-3 lg:self-end lg:pb-[6vh] space-y-2.5 max-w-[320px] lg:ml-auto w-full">
                <div ref={stageRightRef}>
                  {activeChapter.isExploded ? (
                    <div className="space-y-2">
                      {MODULES_DATA.map(({ num, tab, title, accent, metric, desc, Icon }, idx) => {
                        const isHover = hoveredModIdx === idx;
                        return (
                          <button
                            key={tab}
                            type="button"
                            onMouseEnter={() => setHoveredModIdx(idx)}
                            onMouseLeave={() => setHoveredModIdx(null)}
                            onClick={() => onEnterApp(tab)}
                            className={`group w-full text-left rounded-xl bg-white/95 border px-3 py-2.5 shadow-sm transition duration-200 flex items-center gap-3 ${
                              isHover
                                ? "border-[#9F1239]/55 -translate-x-1 shadow-md"
                                : "border-stone-200/90 hover:border-stone-300"
                            }`}
                          >
                            <div
                              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-110"
                              style={{ backgroundColor: `${accent}14`, color: accent }}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#1C1917] group-hover:text-[#9F1239] transition truncate">
                                  {num} · {title}
                                </span>
                                <span
                                  className="font-mono text-[9.5px] font-bold px-1.5 py-0.5 rounded shrink-0"
                                  style={{ backgroundColor: `${accent}12`, color: accent }}
                                >
                                  {metric}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#57534E] truncate mt-0.5">{desc}</p>
                            </div>
                            <ArrowRight
                              className="w-3.5 h-3.5 shrink-0 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition"
                              style={{ color: accent }}
                            />
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-xl bg-white/95 border border-stone-200/90 px-4 py-3.5 shadow-sm font-mono text-[11.5px] leading-[1.65]">
                      {activeChapter.codeLines.map((line, i) => (
                        <div key={i} className={`whitespace-pre ${line.cls}`}>
                          {line.text}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Scrubber 48-Tick + 6 Tombol Fase (00 .. 05) */}
                <div className="rounded-xl bg-white/95 border border-stone-200/90 px-3.5 py-2.5 shadow-sm space-y-2">
                  <div className="flex items-center justify-between gap-[1.5px] h-4">
                    {SCRUB_TICKS.map((tk) => {
                      const isPlayhead = tk === activeScrubTick;
                      const isMajor = tk % 12 === 0;
                      const isPassed = tk < activeScrubTick;
                      return (
                        <span
                          key={tk}
                          className={`block rounded-full transition-all duration-100 ${
                            isPlayhead
                              ? "w-[3px] h-4 bg-[#9F1239]"
                              : isMajor
                                ? "w-[1.5px] h-3 bg-stone-400"
                                : isPassed
                                  ? "w-[1px] h-2 bg-stone-500/80"
                                  : "w-[1px] h-2 bg-stone-300/80"
                          }`}
                        />
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-6 gap-1">
                    {STAGE_CHAPTERS.map((ch, i) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => scrollToStageChapter(i)}
                        className={`py-0.5 rounded-md font-mono text-[10px] font-bold transition ${
                          i === stageIdx
                            ? "bg-[#9F1239]/10 text-[#9F1239]"
                            : "text-stone-400 hover:bg-stone-100 hover:text-[#1C1917]"
                        }`}
                      >
                        {ch.num}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================== */}
        {/* SECTION PENUTUP: CLOSING CONVERGENCE LAUNCHPAD + TIM KELOMPOK 8     */}
        {/* =================================================================== */}
        <section
          id="sec-start"
          ref={startRef}
          className="w-full max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-14 py-14 border-t border-stone-200/80"
        >
          <div className="sec-reveal opacity-0 relative overflow-hidden rounded-3xl bg-white border border-stone-200/90 p-7 sm:p-10 shadow-sm">
            <div className="hidden sm:block absolute right-0 top-0 bottom-0 w-2 bg-gradient-to-b from-[#9F1239] via-[#D97706] via-[#15803D] to-[#1D4ED8]" />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-5">
                <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-[#9F1239] font-bold">
                  <BrandLogo size={22} className="rounded-md" />
                  Siap Menguji Model?
                </div>

                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.15] text-[#1C1917]">
                  Semua Lapisan Menyatu.{" "}
                  <span className="text-[#9F1239]">Mulai Eksplorasi Sekarang.</span>
                </h2>

                <div className="space-y-2.5 pt-1">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-stone-400">
                    Tim Pengembang • Kelompok 8 • S1 PTI Universitas Negeri Surabaya
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {TEAM_MEMBERS.map((name, i) => (
                      <div
                        key={name}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200/80 text-[#1C1917] font-medium"
                      >
                        <span className="font-mono text-[10px] font-bold text-[#9F1239]">
                          0{i + 1}
                        </span>
                        <span className="truncate">{name}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-[#57534E] pt-0.5">
                    Dosen Pengampu:{" "}
                    <span className="text-[#1C1917] font-semibold">
                      Muhammad Sonhaji Akbar, S.Pd., M.Kom.
                    </span>
                  </p>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col items-center justify-center gap-4 sm:pr-4">
                <div className="relative w-[190px] h-[190px] sm:w-[220px] sm:h-[220px] flex items-center justify-center">
                  <canvas
                    ref={closingCanvasRef}
                    className="w-full h-full block"
                  />
                </div>

                <div className="w-full max-w-[300px] flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => onEnterApp("search")}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#9F1239] hover:bg-[#BE123C] text-white text-sm font-extrabold transition shadow-sm"
                  >
                    Masuk ke Workspace Komparasi
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEnterApp("analytics")}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#FAF9F6] hover:bg-stone-100 border border-stone-200 text-[#1C1917] text-xs font-bold transition"
                  >
                    Buka Analitik Visual
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200/80 py-5">
        <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-14 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-stone-500">
          <span>STKI Kelompok 8 • S1 Pendidikan Teknologi Informasi, Universitas Negeri Surabaya</span>
          <span>TF-IDF + Cosine vs Okapi BM25 • 3.291 Profil</span>
        </div>
      </footer>
    </div>
  );
}
