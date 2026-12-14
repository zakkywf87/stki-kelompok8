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
import BrandLogo from "@/components/BrandLogo";

const STAGE_CHAPTERS = [
  {
    id: "clockwork",
    num: "01",
    accent: "#B45309",
    titleTop: "Presisi Normalisasi",
    titleBottom: "Parameter b",
    desc: "Mengatur penalti panjang dokumen b secara presisi agar profil pelanggan pendek, sedang, dan panjang tampil proporsional.",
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
    accent: "#1D4ED8",
    titleTop: "Distribusi Korpus",
    titleBottom: "3.291 Profil",
    desc: "10.000 transaksi e-commerce diagregasi menjadi 3.291 profil dokumen terstruktur dengan 71 token fitur berprefiks.",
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
    accent: "#9F1239",
    titleTop: "Segmentasi 3D",
    titleBottom: "K-Means RFM",
    desc: "Pemetaan pelanggan ke dalam tiga klaster nilai (Loyal, Reguler, Berisiko) berbasis Recency, Frequency, dan Monetary.",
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
    accent: "#15803D",
    titleTop: "Terbukti Unggul",
    titleBottom: "di 10 Kueri Uji",
    desc: "Pengujian deterministik pada metrik utama Information Retrieval menunjukkan lonjakan stabil pada BM25 (b = 0,50).",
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

// 144 fine ticks di bezel dial (seperti kepadatan kronograf animejs.com)
const DIAL_TICKS = Array.from({ length: 144 }, (_, i) => i);
const SCRUB_TICKS = Array.from({ length: 48 }, (_, i) => i);

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

// ===========================================================================
// PEMBANGKIT 126 PARTIKEL PERSISTEN YANG BERTRANSFORMASI HALUS DI 4 BAB SCROLL
// ===========================================================================
function createMorphParticles() {
  const centers3D = [
    { cid: 1, color: "#15803D", cx: -0.58, cy: 0.28, cz: 0.22 },
    { cid: 2, color: "#1D4ED8", cx: 0.54, cy: 0.3, cz: -0.2 },
    { cid: 3, color: "#D97706", cx: 0.04, cy: -0.58, cz: 0.14 },
  ];

  // 126 titik grid lingkaran untuk Bab 02 (Staggering Dot-Matrix)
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

  // 9 kolom metrik untuk Bab 04 (P@10, MAP, NDCG x 3 model)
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
      // State 0 (Clockwork): tersebar pada 3 sub-dial kronograf
      const subCenters = [
        { x: -0.43, y: 0.05 },
        { x: 0.43, y: 0.05 },
        { x: 0.0, y: 0.47 },
      ];
      const sc = subCenters[cIdx];
      const subAng = (i / 42) * Math.PI * 2;
      const isInner = i % 2 === 0;
      const subRad = isInner ? 0.235 : 0.265;
      const s0x = sc.x + Math.cos(subAng) * subRad;
      const s0y = sc.y + Math.sin(subAng) * subRad;

      // State 1 (Dot-Matrix): slot dari gridSlots
      const slot = gridSlots[idx % gridSlots.length];

      // State 2 (3D K-Means Sphere): koordinat bola 3D
      const u = rand() * Math.PI * 2;
      const v = Math.acos(2 * rand() - 1);
      const r3 = 0.11 + rand() * 0.34;
      const bx = c.cx + r3 * Math.sin(v) * Math.cos(u);
      const by = c.cy + r3 * Math.sin(v) * Math.sin(u);
      const bz = c.cz + r3 * Math.cos(v);

      // State 3 (Metric Bar Pillars): 126 / 9 = 14 partikel per batang
      const barIdx = idx % 9;
      const gIdx = Math.floor(barIdx / 3);
      const mIdx = barIdx % 3;
      const stackRank = Math.floor(idx / 9);
      const barHeight = metricGroups[gIdx].vals[mIdx];
      const groupLeft = -0.56 + gIdx * 0.41;
      const barCenterX = groupLeft + mIdx * 0.115 + 0.04;
      const colOffset = stackRank % 2 === 0 ? -0.022 : 0.022;
      const rowFrac = Math.floor(stackRank / 2) / 6.5;
      const s3x = barCenterX + colOffset;
      const s3y = 0.44 - rowFrac * (barHeight * 0.88);

      particles.push({
        idx,
        cid: c.cid,
        color: c.color,
        barColor: barColors[mIdx],
        s0x,
        s0y,
        subAng,
        subIdx: cIdx,
        s1x: slot.gx,
        s1y: slot.gy,
        s1Dist: slot.dist,
        bx,
        by,
        bz,
        s3x,
        s3y,
        size: 1.9 + rand() * 1.9,
        phase: rand() * Math.PI * 2,
      });
      idx++;
    }
  }

  return { particles, centers3D };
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

  const dist = 3.5;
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

  const heroWrapRef = useRef(null);
  const heroCanvasRef = useRef(null);
  const stageTrackRef = useRef(null);
  const stageCanvasRef = useRef(null);
  const outerRingGroupRef = useRef(null);
  const innerProgressArcRef = useRef(null);
  const sweepArcRef = useRef(null);
  const stageDialRef = useRef(null);
  const stageTextRef = useRef(null);
  const stageCodeRef = useRef(null);
  const modulesRef = useRef(null);
  const startRef = useRef(null);

  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const stageIdxRef = useRef(0);
  const lastScrubTickRef = useRef(0);
  const heroScrollRef = useRef(0);

  const heroEngineRef = useRef({
    reveal: 0.12,
    yaw: 0.55,
    pitch: 0.24,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const totalCustomers = stats?.totalCustomers
    ? stats.totalCustomers.toLocaleString("id-ID")
    : "3.291";

  const activeChapter = STAGE_CHAPTERS[stageIdx] || STAGE_CHAPTERS[0];

  // =========================================================================
  // 1. HERO ENTRANCE (ANIME.JS) + 3D COAXIAL WIREFRAME ENGINE (SCROLL-REACTIVE)
  // =========================================================================
  useEffect(() => {
    const cleanups = [];

    if (heroWrapRef.current) {
      const items = heroWrapRef.current.querySelectorAll(".hero-in");
      const anim = anime({
        targets: items,
        translateY: [20, 0],
        opacity: [0, 1],
        delay: anime.stagger(70, { start: 40 }),
        duration: 760,
        easing: "easeOutExpo",
      });
      cleanups.push(() => anim.pause());
    }

    const engineEntry = anime({
      targets: heroEngineRef.current,
      reveal: [0.12, 1],
      duration: 1350,
      easing: "easeOutElastic(1, .75)",
    });
    cleanups.push(() => engineEntry.pause());

    const canvas = heroCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      let rafId;
      let t = 0;

      const drawHeroEngine = () => {
        t += 0.011;
        const st = heroEngineRef.current;
        const hScroll = heroScrollRef.current;
        if (!st.dragging) st.yaw += 0.0038;

        const dpr = window.devicePixelRatio || 1;
        const w = canvas.clientWidth || 820;
        const h = canvas.clientHeight || 300;
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const cx = w / 2;
        const cy = h / 2;
        const scrollScale = 1 - hScroll * 0.16;
        const scale = Math.min(w * 0.25, h * 0.54) * st.reveal * scrollScale;
        const yaw = st.yaw + hScroll * 1.45;
        const pitch = st.pitch + Math.sin(t * 0.55) * 0.04 + hScroll * 0.35;

        const glow = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.min(w, h) * 0.58);
        glow.addColorStop(0, "rgba(159, 18, 57, 0.07)");
        glow.addColorStop(0.55, "rgba(29, 78, 216, 0.03)");
        glow.addColorStop(1, "rgba(250, 249, 246, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);

        const rings = [
          { x: -1.35, r: 0.52, color: "rgba(28, 25, 23, 0.24)", accent: "#D97706", segs: 36 },
          { x: -0.92, r: 0.72, color: "rgba(28, 25, 23, 0.28)", accent: "#1D4ED8", segs: 40 },
          { x: -0.42, r: 0.87, color: "rgba(159, 18, 57, 0.38)", accent: "#9F1239", segs: 46 },
          { x: 0.0, r: 0.96, color: "rgba(159, 18, 57, 0.58)", accent: "#9F1239", segs: 52 },
          { x: 0.42, r: 0.87, color: "rgba(21, 128, 61, 0.38)", accent: "#15803D", segs: 46 },
          { x: 0.92, r: 0.72, color: "rgba(28, 25, 23, 0.28)", accent: "#15803D", segs: 40 },
          { x: 1.35, r: 0.52, color: "rgba(28, 25, 23, 0.24)", accent: "#1D4ED8", segs: 36 },
        ];

        for (let k = 0; k < 12; k++) {
          const ang = (k / 12) * Math.PI * 2 + t * 0.38;
          ctx.beginPath();
          rings.forEach((rg, idx) => {
            const p = project3D(
              rg.x * (1 - hScroll * 0.25),
              Math.cos(ang) * rg.r,
              Math.sin(ang) * rg.r,
              yaw,
              pitch,
              cx,
              cy,
              scale
            );
            if (idx === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
          });
          ctx.strokeStyle = k % 3 === 0 ? "rgba(159, 18, 57, 0.22)" : "rgba(28, 25, 23, 0.10)";
          ctx.lineWidth = k % 3 === 0 ? 1.1 : 0.75;
          ctx.stroke();
        }

        rings.forEach((rg, rIdx) => {
          const rx = rg.x * (1 - hScroll * 0.25);
          ctx.beginPath();
          for (let s = 0; s <= rg.segs; s++) {
            const ang = (s / rg.segs) * Math.PI * 2 + t * (rIdx % 2 === 0 ? 0.4 : -0.35);
            const p = project3D(rx, Math.cos(ang) * rg.r, Math.sin(ang) * rg.r, yaw, pitch, cx, cy, scale);
            if (s === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
          }
          ctx.strokeStyle = rg.color;
          ctx.lineWidth = rIdx === 3 ? 1.85 : 1.15;
          ctx.stroke();

          for (let d = 0; d < 6; d++) {
            const ang = (d / 6) * Math.PI * 2 + t * (rIdx % 2 === 0 ? 0.9 : -0.75);
            const p = project3D(rx, Math.cos(ang) * rg.r, Math.sin(ang) * rg.r, yaw, pitch, cx, cy, scale);
            ctx.beginPath();
            ctx.arc(p.sx, p.sy, Math.max(1.6, 2.35 * p.persp), 0, Math.PI * 2);
            ctx.fillStyle = rg.accent;
            ctx.globalAlpha = Math.max(0.25, Math.min(0.95, 0.6 + p.depth * 0.25));
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        });

        const pL = project3D(-1.6, 0, 0, yaw, pitch, cx, cy, scale);
        const pR = project3D(1.6, 0, 0, yaw, pitch, cx, cy, scale);
        ctx.beginPath();
        ctx.moveTo(pL.sx, pL.sy);
        ctx.lineTo(pR.sx, pR.sy);
        ctx.strokeStyle = "rgba(159, 18, 57, 0.35)";
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.setLineDash([]);

        rafId = requestAnimationFrame(drawHeroEngine);
      };

      rafId = requestAnimationFrame(drawHeroEngine);
      cleanups.push(() => cancelAnimationFrame(rafId));
    }

    return () => cleanups.forEach((fn) => fn());
  }, []);

  // =========================================================================
  // 2. SCROLL ENGINE: TANGKAP TARGET PROGRES TANPA MEMBUAT REACT LAG
  // =========================================================================
  useEffect(() => {
    const handleScroll = () => {
      heroScrollRef.current = clamp01(window.scrollY / Math.max(1, window.innerHeight * 0.85));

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
        }

        const nextTick = Math.round(clamped * (SCRUB_TICKS.length - 1));
        if (nextTick !== lastScrubTickRef.current) {
          lastScrubTickRef.current = nextTick;
          setActiveScrubTick(nextTick);
        }
      }

      if (window.scrollY < 120) {
        setActiveNav("sec-hero");
        return;
      }
      const triggerY = window.innerHeight * 0.38;
      let current = "sec-hero";
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= triggerY) {
          current = item.id;
        }
      }
      setActiveNav(current);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // =========================================================================
  // 3. ANIME.JS TRANSITION SAAT BERPINDAH BAB DI STICKY STAGE
  // =========================================================================
  useEffect(() => {
    if (stageTextRef.current) {
      const items = stageTextRef.current.querySelectorAll(".st-in");
      anime.remove(items);
      anime({
        targets: items,
        translateY: [16, 0],
        opacity: [0, 1],
        delay: anime.stagger(50),
        duration: 520,
        easing: "easeOutExpo",
      });
    }

    if (stageCodeRef.current) {
      anime.remove(stageCodeRef.current);
      anime({
        targets: stageCodeRef.current,
        translateY: [10, 0],
        opacity: [0.35, 1],
        duration: 440,
        easing: "easeOutExpo",
      });
    }

    if (stageDialRef.current) {
      const ticks = stageDialRef.current.querySelectorAll(".k-tick");
      anime.remove(ticks);
      anime({
        targets: ticks,
        opacity: [
          { value: 0.95, duration: 140, easing: "easeOutQuad" },
          { value: 0.34, duration: 420, easing: "easeOutSine" },
        ],
        delay: anime.stagger(4),
      });
    }
  }, [stageIdx]);

  // =========================================================================
  // 4. CONTINUOUS 60FPS MORPHING ENGINE (SILKY LERP DI SETIAP PIXEL SCROLL)
  //    u = 0.0 (Kronograf) -> u = 1.0 (Dot-Matrix) -> u = 2.0 (3D K-Means) -> u = 3.0 (Bar Metrik)
  // =========================================================================
  useEffect(() => {
    const canvas = stageCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let rafId;
    let t = 0;

    const innerCirc = 2 * Math.PI * 196;

    const renderMorphStage = () => {
      t += 0.016;

      // Damped lerp agar perubahan objek di setiap scroll selalu halus seperti animejs.com
      const targetP = targetProgressRef.current;
      smoothProgressRef.current += (targetP - smoothProgressRef.current) * 0.095;
      const p = smoothProgressRef.current;
      const u = p * 3; // 0.00 .. 3.00 kontinu

      // Sinkronkan cincin SVG luar & busur progres dengan p yang sama (zero React jitter)
      if (outerRingGroupRef.current) {
        outerRingGroupRef.current.setAttribute(
          "transform",
          `rotate(${(p * 300 + t * 4).toFixed(2)} 250 250)`
        );
      }
      if (sweepArcRef.current) {
        sweepArcRef.current.setAttribute(
          "transform",
          `rotate(${(p * 720 - t * 28).toFixed(2)} 250 250)`
        );
      }
      if (innerProgressArcRef.current) {
        innerProgressArcRef.current.setAttribute(
          "stroke-dashoffset",
          String((innerCirc * (1 - Math.max(0.05, p))).toFixed(2))
        );
      }

      const dpr = window.devicePixelRatio || 1;
      const size = canvas.clientWidth || 460;
      if (canvas.width !== Math.round(size * dpr) || canvas.height !== Math.round(size * dpr)) {
        canvas.width = Math.round(size * dpr);
        canvas.height = Math.round(size * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const R = size * 0.46;

      // Bobot kehadiran kontinu tiap fase (0..1)
      const wClock = 1 - smoothstep(u / 0.85);
      const wGrid = smoothstep((u - 0.2) / 0.65) * (1 - smoothstep((u - 1.2) / 0.65));
      const wSphere = smoothstep((u - 1.15) / 0.7) * (1 - smoothstep((u - 2.15) / 0.65));
      const wBars = smoothstep((u - 2.15) / 0.7);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();

      // Latar aperture terang halus + specular glass highlight (homage lensa animejs.com)
      const bgGrad = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.25, R * 0.08, cx, cy, R);
      bgGrad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
      bgGrad.addColorStop(1, "rgba(247, 245, 240, 0.88)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, size, size);

      // Kilau lengkung halus di kiri atas lensa
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.91, Math.PI * 1.08, Math.PI * 1.42);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
      ctx.lineWidth = R * 0.055;
      ctx.lineCap = "round";
      ctx.stroke();

      // =====================================================================
      // LAYER A: GEOMETRI KRONOGRAF (FADE & SCALE HALUS SAAT u: 0 -> 0.85)
      // =====================================================================
      if (wClock > 0.01) {
        ctx.save();
        ctx.globalAlpha = wClock;
        const scClock = 0.88 + 0.12 * wClock;
        const subDials = [
          { x: cx - R * 0.43 * scClock, y: cy + R * 0.05 * scClock, color: "#9F1239", spd: 1.1 },
          { x: cx + R * 0.43 * scClock, y: cy + R * 0.05 * scClock, color: "#1D4ED8", spd: -0.95 },
          { x: cx, y: cy + R * 0.47 * scClock, color: "#15803D", spd: 1.35 },
        ];

        for (const sd of subDials) {
          const sr = R * 0.24 * scClock;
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

        // Jarum Utama Kronograf
        const mainA1 = -Math.PI / 2 + p * Math.PI * 8 + t * 0.45;
        const mainA2 = -Math.PI / 2 + p * Math.PI * 3.2 - t * 0.18;
        const mainA3 = -Math.PI / 2 - p * Math.PI * 4.5 + t * 0.25;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(mainA3) * (R * 0.48 * scClock), cy + Math.sin(mainA3) * (R * 0.48 * scClock));
        ctx.strokeStyle = "rgba(28, 25, 23, 0.35)";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(mainA2) * (R * 0.64 * scClock), cy + Math.sin(mainA2) * (R * 0.64 * scClock));
        ctx.strokeStyle = "#1C1917";
        ctx.lineWidth = 3.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(mainA1) * (R * 0.86 * scClock), cy + Math.sin(mainA1) * (R * 0.86 * scClock));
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
      // LAYER B: WIREFRAME 3D SPHERE (SMOOTH FADE u ~ 2)
      // =====================================================================
      const yaw = t * 0.48 + p * Math.PI * 4.2;
      const pitch = 0.26 + Math.sin(t * 0.65) * 0.12 + (u - 2) * 0.15;
      const rad3D = R * 0.82;

      if (wSphere > 0.01) {
        ctx.save();
        ctx.globalAlpha = wSphere;
        ctx.lineWidth = 0.95;
        for (const lat of [-0.72, -0.36, 0, 0.36, 0.72]) {
          const rL = Math.cos(lat);
          const yL = Math.sin(lat);
          ctx.beginPath();
          for (let s = 0; s <= 54; s++) {
            const lon = (s / 54) * Math.PI * 2;
            const pt = project3D(rL * Math.cos(lon), yL, rL * Math.sin(lon), yaw, pitch, cx, cy, rad3D);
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
              yaw,
              pitch,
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
      // LAYER C: COORDINATE GRID + METRIC BARS BACKDROP (SMOOTH FADE u ~ 3)
      // =====================================================================
      if (wBars > 0.01) {
        ctx.save();
        ctx.globalAlpha = wBars;
        const box = R * 1.24;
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
      // LAYER D: 126 PARTIKEL PERSISTEN YANG BERTRANSFORMASI HALUS ANTAR BAB!
      // =====================================================================
      const drawList = MORPH_DATA.particles.map((pt) => {
        const p0x = cx + pt.s0x * R;
        const p0y = cy + pt.s0y * R;

        const wave1 = Math.sin(pt.s1Dist * 0.85 - t * 2.5 + p * 14);
        const p1x = cx + pt.s1x * R;
        const p1y = cy + pt.s1y * R;

        const proj = project3D(pt.bx, pt.by, pt.bz, yaw, pitch, cx, cy, rad3D);
        const p2x = proj.sx;
        const p2y = proj.sy;

        const p3x = cx + pt.s3x * R;
        const p3y = cy + pt.s3y * R;

        let x, y, rDot, alpha, fill;

        if (u <= 1) {
          const m = smoothstep(u);
          const swirl = Math.sin(m * Math.PI) * 18 * Math.sin(pt.phase + t);
          x = lerp(p0x, p1x, m) + swirl * 0.4;
          y = lerp(p0y, p1y, m) + swirl * 0.4;
          rDot = lerp(1.6, Math.max(1.8, 3.6 + wave1 * 1.6), m);
          alpha = lerp(0.5, 0.42 + (wave1 + 1) * 0.28, m);
          fill = pt.color;
        } else if (u <= 2) {
          const m = smoothstep(u - 1);
          x = lerp(p1x, p2x, m);
          y = lerp(p1y, p2y, m);
          const rGrid = Math.max(1.8, 3.6 + wave1 * 1.6);
          const rSphere = Math.max(1.6, pt.size * proj.persp * 1.15);
          rDot = lerp(rGrid, rSphere, m);
          const aGrid = 0.42 + (wave1 + 1) * 0.28;
          const aSphere = Math.max(0.28, Math.min(0.95, 0.6 + proj.depth * 0.3));
          alpha = lerp(aGrid, aSphere, m);
          fill = pt.color;
        } else {
          const m = smoothstep(u - 2);
          x = lerp(p2x, p3x, m);
          y = lerp(p2y, p3y, m);
          const rSphere = Math.max(1.6, pt.size * proj.persp * 1.15);
          rDot = lerp(rSphere, 3.4, m);
          const aSphere = Math.max(0.28, Math.min(0.95, 0.6 + proj.depth * 0.3));
          alpha = lerp(aSphere, 0.9, m);
          fill = m > 0.5 ? pt.barColor : pt.color;
        }

        return { x, y, rDot, alpha, fill, depth: proj.depth };
      });

      if (wSphere > 0.1) {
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

      // Segitiga & Centroid X Merah (muncul halus di Bab 03)
      if (wSphere > 0.05) {
        ctx.save();
        ctx.globalAlpha = wSphere;
        const cPts = MORPH_DATA.centers3D.map((c) =>
          project3D(c.cx, c.cy, c.cz, yaw, pitch, cx, cy, rad3D)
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

      // Ring indikator halus saat Dot-Matrix aktif (u ~ 1)
      if (wGrid > 0.05) {
        ctx.save();
        ctx.globalAlpha = wGrid * 0.25;
        ctx.beginPath();
        ctx.arc(cx, cy, R * (0.3 + ((t * 0.25) % 0.65)), 0, Math.PI * 2);
        ctx.strokeStyle = "#1D4ED8";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(renderMorphStage);
    };

    rafId = requestAnimationFrame(renderMorphStage);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // =========================================================================
  // 5. SCROLL REVEAL UNTUK SECTION MODULAR & CLOSING CARD
  // =========================================================================
  useEffect(() => {
    const targets = [modulesRef.current, startRef.current].filter(Boolean);
    const done = new Set();

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || done.has(entry.target)) continue;
          done.add(entry.target);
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

    targets.forEach((el) => io.observe(el));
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

  const onHeroDown = (e) => {
    heroEngineRef.current.dragging = true;
    heroEngineRef.current.lastX = e.clientX;
    heroEngineRef.current.lastY = e.clientY;
  };
  const onHeroMove = (e) => {
    const st = heroEngineRef.current;
    if (!st.dragging) return;
    const dx = e.clientX - st.lastX;
    const dy = e.clientY - st.lastY;
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    st.yaw += dx * 0.008;
    st.pitch = Math.max(-0.9, Math.min(0.9, st.pitch + dy * 0.008));
  };
  const onHeroUp = () => {
    heroEngineRef.current.dragging = false;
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
        {/* SECTION 1: HERO CENTERED + 3D TECHNICAL WIREFRAME ENGINE            */}
        {/* =================================================================== */}
        <section
          id="sec-hero"
          ref={heroWrapRef}
          className="min-h-[calc(100vh-60px)] w-full max-w-[1320px] mx-auto px-5 sm:px-10 py-6 flex flex-col justify-center items-center text-center"
        >
          <p className="hero-in opacity-0 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9F1239]">
            Sistem Temu Kembali Informasi • Kelompok 8 UNESA
          </p>

          <h1 className="hero-in opacity-0 mt-2.5 text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.14] text-[#1C1917] max-w-3xl">
            Komparasi Pemeringkatan{" "}
            <span className="text-[#9F1239]">TF-IDF vs Okapi BM25</span>
          </h1>

          <p className="hero-in opacity-0 mt-3 text-sm sm:text-base text-[#57534E] leading-[1.65] max-w-2xl">
            Uji akurasi temu kembali pada <b className="text-[#1C1917]">{totalCustomers} profil pelanggan</b> berbasis
            klasterisasi K-Means, atur normalisasi panjang <i>b</i> secara real-time, dan audit setiap bobot token.
          </p>

          <div className="hero-in opacity-0 mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onEnterApp("search")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#9F1239] hover:bg-[#BE123C] text-white text-sm font-bold transition shadow-sm"
            >
              Mulai Eksplorasi Ranking
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="#sec-stage"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-stone-200 hover:border-stone-300 text-stone-700 hover:text-[#1C1917] text-sm font-semibold transition shadow-sm"
            >
              Gulir Animasi Interaktif
              <ArrowDown className="w-4 h-4" />
            </a>
          </div>

          {/* 3D Technical Wireframe Pipeline (Scroll-Reactive & Draggable 360°) */}
          <div className="hero-in opacity-0 w-full max-w-[880px] mt-4 relative">
            <canvas
              ref={heroCanvasRef}
              onPointerDown={onHeroDown}
              onPointerMove={onHeroMove}
              onPointerUp={onHeroUp}
              onPointerLeave={onHeroUp}
              className="w-full h-[240px] sm:h-[300px] block cursor-grab active:cursor-grabbing touch-none"
            />
            <div className="pointer-events-none flex flex-wrap items-center justify-center gap-5 text-[11px] font-mono text-[#57534E] -mt-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#D97706]" /> 10.000 Transaksi
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#9F1239]" /> Normalisasi BM25 (b=0,50)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#15803D]" /> 3 Klaster K-Means
              </span>
              <span className="text-stone-400">• Seret 360°</span>
            </div>
          </div>
        </section>

        {/* =================================================================== */}
        {/* SECTION 2: STICKY SCROLL-DRIVEN KINETIC DIAL STAGE                  */}
        {/* Proporsi & Komposisi Diagonal Persis animejs.com:                   */}
        {/* Kiri-Atas (3 col) | Tengah Dial Besar 76vh (6 col) | Kanan-Bawah (3)*/}
        {/* =================================================================== */}
        <section
          id="sec-stage"
          ref={stageTrackRef}
          className="relative h-[440vh] border-t border-stone-200/80"
        >
          <div className="sticky top-[60px] h-[calc(100vh-60px)] w-full max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-14 flex items-center">
            <div className="w-full h-full py-6 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-center">
              {/* KIRI-ATAS: Judul Display & Penjelasan Bab (Persis animejs.com) */}
              <div
                ref={stageTextRef}
                className="lg:col-span-3 lg:self-start lg:pt-[7vh] space-y-3.5 max-w-[310px]"
              >
                <span
                  className="st-in inline-block font-mono text-[10.5px] font-bold uppercase tracking-[0.16em]"
                  style={{ color: activeChapter.accent }}
                >
                  BAB {activeChapter.num} / 04
                </span>

                <h2 className="st-in text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.08]">
                  <span style={{ color: activeChapter.accent }}>{activeChapter.titleTop}</span>
                  <span className="block text-[#1C1917] mt-0.5">{activeChapter.titleBottom}</span>
                </h2>

                <p className="st-in text-[13.5px] sm:text-[14.5px] text-[#57534E] leading-[1.6]">
                  {activeChapter.desc}
                </p>

                <div className="st-in w-full max-w-[230px] h-px bg-stone-300/90" />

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
              </div>

              {/* TENGAH: GIANT PERSISTENT KINETIC DIAL (~76vh, Persis animejs.com) */}
              <div className="lg:col-span-6 flex items-center justify-center">
                <div
                  className="relative flex items-center justify-center"
                  style={{
                    width: "clamp(290px, min(76vh, 46vw), 580px)",
                    height: "clamp(290px, min(76vh, 46vw), 580px)",
                  }}
                >
                  {/* Outer Multi-Arc Precision SVG Ring (144 Ticks + 4 Color Arcs + Sweep) */}
                  <svg
                    ref={stageDialRef}
                    viewBox="0 0 500 500"
                    className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
                  >
                    {/* Subtle Outer Bezel Track */}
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

                    {/* 4 Segmen Busur Warna Luar (Berputar 60fps via ref) */}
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

                    {/* 144 Radial Precision Ticks (Rapat & Presisi seperti animejs.com) */}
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

                    {/* Cincin Dalam + Busur Progres Scroll Aktif */}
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
                      strokeDashoffset={innerCirc * 0.95}
                      transform="rotate(-90 250 250)"
                    />

                    {/* Busur Sapuan Ganda Aktif */}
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

                  {/* Aperture Canvas 60fps yang mengisi ~77% diameter dial */}
                  <canvas
                    ref={stageCanvasRef}
                    className="w-[77%] h-[77%] rounded-full"
                  />
                </div>
              </div>

              {/* KANAN-BAWAH: Floating Code Card + Sleek 48-Tick Scrubber (Persis animejs.com) */}
              <div className="lg:col-span-3 lg:self-end lg:pb-[7vh] space-y-2.5 max-w-[300px] lg:ml-auto w-full">
                <div
                  ref={stageCodeRef}
                  className="rounded-xl bg-white/95 border border-stone-200/90 px-4 py-3.5 shadow-sm font-mono text-[11.5px] leading-[1.65]"
                >
                  {activeChapter.codeLines.map((line, i) => (
                    <div key={i} className={`whitespace-pre ${line.cls}`}>
                      {line.text}
                    </div>
                  ))}
                </div>

                {/* Live 48-Tick Scrubber Bar + Navigasi Bab Halus */}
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

                  <div className="grid grid-cols-4 gap-1">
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
        {/* SECTION 3: ARSITEKTUR MODULAR + KOMPOSISI KORPUS                    */}
        {/* =================================================================== */}
        <section
          id="sec-modules"
          ref={modulesRef}
          className="w-full max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-14 py-16 border-t border-stone-200/80 space-y-10"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-3">
              <p className="sec-reveal opacity-0 font-mono text-[11px] font-semibold uppercase tracking-widest text-[#9F1239]">
                Arsitektur Modular Aplikasi
              </p>
              <h2 className="sec-reveal opacity-0 text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.2] text-[#1C1917]">
                Empat Modul Eksplorasi dalam Satu Workspace
              </h2>
              <p className="sec-reveal opacity-0 text-sm sm:text-[15px] text-[#57534E] leading-relaxed max-w-xl">
                Pilih modul yang ingin Anda buka secara langsung — mulai dari uji kueri real-time,
                analitik visual 3D/2D, penjelajah database, hingga log eksperimen.
              </p>
            </div>

            <div className="lg:col-span-5 sec-reveal opacity-0 rounded-2xl bg-white border border-stone-200/90 p-4 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-semibold text-[#1C1917]">Komposisi Korpus Aktif</span>
                <span className="font-bold text-[#9F1239]">{totalCustomers} Profil</span>
              </div>
              <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-stone-100">
                <div style={{ width: "25.92%" }} className="bg-[#15803D]" title="Klaster 1 Loyal: 25,92%" />
                <div style={{ width: "49.71%" }} className="bg-[#1D4ED8]" title="Klaster 2 Reguler: 49,71%" />
                <div style={{ width: "24.37%" }} className="bg-[#D97706]" title="Klaster 3 Berisiko: 24,37%" />
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px] font-mono text-[#57534E]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#15803D]" /> K1 25,9%
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#1D4ED8]" /> K2 49,7%
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#D97706]" /> K3 24,4%
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                num: "01",
                tab: "search",
                title: "Komparasi IR",
                desc: "Uji kueri pelanggan, geser slider b & k₁, lalu audit skor token via Calculation Inspector.",
                Icon: Search,
              },
              {
                num: "02",
                tab: "analytics",
                title: "Analitik Visual",
                desc: "Scatter 3D RFM, PCA 2D, Boxplot RFM, Elbow-Silhouette, dan Sweep sensitivitas b.",
                Icon: BarChart3,
              },
              {
                num: "03",
                tab: "customers",
                title: "Database Profil",
                desc: "Telusuri 3.291 profil pelanggan berdasarkan klaster K-Means dan panjang dokumen.",
                Icon: Database,
              },
              {
                num: "04",
                tab: "logs",
                title: "Riwayat Pencarian",
                desc: "Log eksperimen pencarian real-time yang tersimpan pada Supabase PostgreSQL.",
                Icon: History,
              },
            ].map(({ num, tab, title, desc, Icon }) => (
              <button
                key={tab}
                type="button"
                onClick={() => onEnterApp(tab)}
                className="sec-reveal opacity-0 group text-left rounded-2xl bg-white hover:bg-rose-50/40 border border-stone-200/90 hover:border-[#9F1239]/45 p-5 shadow-sm flex flex-col justify-between gap-4 transition"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-8 h-8 rounded-xl bg-rose-50 text-[#9F1239] flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="font-mono text-[11px] text-stone-400">{num}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#1C1917] group-hover:text-[#9F1239] transition">
                    {title}
                  </h3>
                  <p className="text-xs text-[#57534E] leading-relaxed">{desc}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#9F1239]">
                  Buka Modul
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* =================================================================== */}
        {/* SECTION 4: CLOSING LAUNCHPAD CARD + TIM KELOMPOK 8                  */}
        {/* =================================================================== */}
        <section
          id="sec-start"
          ref={startRef}
          className="w-full max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-14 py-14 border-t border-stone-200/80"
        >
          <div className="sec-reveal opacity-0 relative overflow-hidden rounded-3xl bg-white border border-stone-200/90 p-7 sm:p-10 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="hidden sm:block absolute right-0 top-0 bottom-0 w-2 bg-gradient-to-b from-[#9F1239] via-[#D97706] via-[#15803D] to-[#1D4ED8]" />

            <div className="space-y-4 max-w-2xl">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-[#9F1239] font-bold">
                <BrandLogo size={22} className="rounded-md" />
                Siap Menguji Model?
              </div>

              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.18] text-[#1C1917]">
                Mulai Eksplorasi Pemeringkatan Sekarang.
              </h2>

              <div className="space-y-2 pt-1">
                <p className="font-mono text-[11px] uppercase tracking-wider text-stone-400">
                  Tim Pengembang • Kelompok 8 • S1 PTI Universitas Negeri Surabaya
                </p>
                <div className="flex flex-wrap gap-2 text-xs">
                  {TEAM_MEMBERS.map((name) => (
                    <span
                      key={name}
                      className="px-3 py-1 rounded-lg bg-[#FAF9F6] border border-stone-200/90 text-[#1C1917] font-medium"
                    >
                      {name}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-[#57534E]">
                  Dosen Pengampu:{" "}
                  <span className="text-[#1C1917] font-semibold">
                    Muhammad Sonhaji Akbar, S.Pd., M.Kom.
                  </span>
                </p>
              </div>
            </div>

            <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col gap-3 sm:pr-4">
              <button
                type="button"
                onClick={() => onEnterApp("search")}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#9F1239] hover:bg-[#BE123C] text-white text-sm font-extrabold transition shadow-sm"
              >
                Masuk ke Workspace Komparasi
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onEnterApp("analytics")}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FAF9F6] hover:bg-stone-100 border border-stone-200 text-[#1C1917] text-xs font-bold transition"
              >
                Buka Analitik Visual
              </button>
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
