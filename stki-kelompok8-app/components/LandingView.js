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
      "DEVIASI BIAS TURUN 89,46% → 12,54%",
      "KLASTER LOYAL NAIK 14% → 41%",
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
      "KLASTER 1 LOYAL: 853 PROFIL (25,9%)",
      "KLASTER 2 REGULER: 1.636 PROFIL (49,7%)",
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

const DIAL_TICKS = Array.from({ length: 72 }, (_, i) => i);
const SCRUB_TICKS = Array.from({ length: 36 }, (_, i) => i);

// Pembangkit deterministik partikel 3D untuk 3 klaster K-Means
function createClusterNodes() {
  const nodes = [];
  const centers = [
    { cid: 1, color: "#15803D", cx: -0.58, cy: 0.28, cz: 0.22 },
    { cid: 2, color: "#1D4ED8", cx: 0.54, cy: 0.3, cz: -0.2 },
    { cid: 3, color: "#D97706", cx: 0.04, cy: -0.58, cz: 0.14 },
  ];
  let seed = 88;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (const c of centers) {
    for (let i = 0; i < 42; i++) {
      const u = rand() * Math.PI * 2;
      const v = Math.acos(2 * rand() - 1);
      const r = 0.12 + rand() * 0.34;
      nodes.push({
        cid: c.cid,
        color: c.color,
        bx: c.cx + r * Math.sin(v) * Math.cos(u),
        by: c.cy + r * Math.sin(v) * Math.sin(u),
        bz: c.cz + r * Math.cos(v),
        size: 1.8 + rand() * 2.1,
        phase: rand() * Math.PI * 2,
      });
    }
  }
  return { nodes, centers };
}

const CLUSTER_3D = createClusterNodes();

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
  const [stageProgress, setStageProgress] = useState(0);

  const heroWrapRef = useRef(null);
  const heroCanvasRef = useRef(null);
  const stageTrackRef = useRef(null);
  const stageCanvasRef = useRef(null);
  const stageDialRef = useRef(null);
  const stageTextRef = useRef(null);
  const stageCodeRef = useRef(null);
  const modulesRef = useRef(null);
  const startRef = useRef(null);

  const stageProgressRef = useRef(0);
  const stageIdxRef = useRef(0);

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
  // 1. HERO ENTRANCE (ANIME.JS) + 3D TECHNICAL WIREFRAME PIPELINE ENGINE
  // =========================================================================
  useEffect(() => {
    const cleanups = [];

    if (heroWrapRef.current) {
      const items = heroWrapRef.current.querySelectorAll(".hero-in");
      const anim = anime({
        targets: items,
        translateY: [22, 0],
        opacity: [0, 1],
        delay: anime.stagger(75, { start: 50 }),
        duration: 780,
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
        if (!st.dragging) st.yaw += 0.004;

        const dpr = window.devicePixelRatio || 1;
        const w = canvas.clientWidth || 760;
        const h = canvas.clientHeight || 290;
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const cx = w / 2;
        const cy = h / 2;
        const scale = Math.min(w * 0.24, h * 0.52) * st.reveal;
        const yaw = st.yaw;
        const pitch = st.pitch + Math.sin(t * 0.6) * 0.04;

        // Ambient light mist
        const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.min(w, h) * 0.56);
        glow.addColorStop(0, "rgba(159, 18, 57, 0.07)");
        glow.addColorStop(0.55, "rgba(29, 78, 216, 0.03)");
        glow.addColorStop(1, "rgba(250, 249, 246, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);

        // 3D Coaxial Blueprint Turbine / IR Pipeline Rings (homage 00:00 & 00:16)
        const rings = [
          { x: -1.35, r: 0.52, color: "rgba(28, 25, 23, 0.24)", accent: "#D97706", segs: 32 },
          { x: -0.92, r: 0.72, color: "rgba(28, 25, 23, 0.28)", accent: "#1D4ED8", segs: 36 },
          { x: -0.42, r: 0.86, color: "rgba(159, 18, 57, 0.35)", accent: "#9F1239", segs: 42 },
          { x: 0.0, r: 0.94, color: "rgba(159, 18, 57, 0.55)", accent: "#9F1239", segs: 48 },
          { x: 0.42, r: 0.86, color: "rgba(21, 128, 61, 0.35)", accent: "#15803D", segs: 42 },
          { x: 0.92, r: 0.72, color: "rgba(28, 25, 23, 0.28)", accent: "#15803D", segs: 36 },
          { x: 1.35, r: 0.52, color: "rgba(28, 25, 23, 0.24)", accent: "#1D4ED8", segs: 32 },
        ];

        // Struts penghubung longitudinal (rangka mesin blueprint)
        for (let k = 0; k < 12; k++) {
          const ang = (k / 12) * Math.PI * 2 + t * 0.4;
          ctx.beginPath();
          rings.forEach((rg, idx) => {
            const py = Math.cos(ang) * rg.r;
            const pz = Math.sin(ang) * rg.r;
            const p = project3D(rg.x, py, pz, yaw, pitch, cx, cy, scale);
            if (idx === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
          });
          ctx.strokeStyle = k % 3 === 0 ? "rgba(159, 18, 57, 0.22)" : "rgba(28, 25, 23, 0.10)";
          ctx.lineWidth = k % 3 === 0 ? 1.1 : 0.75;
          ctx.stroke();
        }

        // Gambar setiap cincin koaksial + titik node aktif
        rings.forEach((rg, rIdx) => {
          ctx.beginPath();
          for (let s = 0; s <= rg.segs; s++) {
            const ang = (s / rg.segs) * Math.PI * 2 + t * (rIdx % 2 === 0 ? 0.4 : -0.35);
            const p = project3D(rg.x, Math.cos(ang) * rg.r, Math.sin(ang) * rg.r, yaw, pitch, cx, cy, scale);
            if (s === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
          }
          ctx.strokeStyle = rg.color;
          ctx.lineWidth = rIdx === 3 ? 1.8 : 1.15;
          ctx.stroke();

          for (let d = 0; d < 6; d++) {
            const ang = (d / 6) * Math.PI * 2 + t * (rIdx % 2 === 0 ? 0.9 : -0.75);
            const p = project3D(rg.x, Math.cos(ang) * rg.r, Math.sin(ang) * rg.r, yaw, pitch, cx, cy, scale);
            ctx.beginPath();
            ctx.arc(p.sx, p.sy, Math.max(1.5, 2.3 * p.persp), 0, Math.PI * 2);
            ctx.fillStyle = rg.accent;
            ctx.globalAlpha = Math.max(0.25, Math.min(0.95, 0.6 + p.depth * 0.25));
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        });

        // Poros pusat (central IR axis)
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
  // 2. SCROLL ENGINE: KONTROL PROGRES STAGE STICKY + NAVIGASI AKTIF
  // =========================================================================
  useEffect(() => {
    const handleScroll = () => {
      // A. Hitung progres sticky stage (0..1)
      if (stageTrackRef.current) {
        const rect = stageTrackRef.current.getBoundingClientRect();
        const totalScrollable = Math.max(1, rect.height - window.innerHeight);
        const raw = -rect.top / totalScrollable;
        const clamped = Math.max(0, Math.min(1, raw));
        stageProgressRef.current = clamped;
        setStageProgress(clamped);

        const nextIdx = Math.min(
          STAGE_CHAPTERS.length - 1,
          Math.floor(clamped * STAGE_CHAPTERS.length * 0.999)
        );
        if (nextIdx !== stageIdxRef.current) {
          stageIdxRef.current = nextIdx;
          setStageIdx(nextIdx);
        }
      }

      // B. Update navigasi aktif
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
        translateY: [18, 0],
        opacity: [0, 1],
        delay: anime.stagger(55),
        duration: 540,
        easing: "easeOutExpo",
      });
    }

    if (stageCodeRef.current) {
      anime.remove(stageCodeRef.current);
      anime({
        targets: stageCodeRef.current,
        translateY: [10, 0],
        opacity: [0.35, 1],
        duration: 460,
        easing: "easeOutExpo",
      });
    }

    if (stageDialRef.current) {
      const ticks = stageDialRef.current.querySelectorAll(".k-tick");
      anime.remove(ticks);
      anime({
        targets: ticks,
        opacity: [
          { value: 0.95, duration: 150, easing: "easeOutQuad" },
          { value: 0.32, duration: 420, easing: "easeOutSine" },
        ],
        delay: anime.stagger(8),
      });
    }
  }, [stageIdx]);

  // =========================================================================
  // 4. PERSISTENT CENTERED APERTURE CANVAS (4 VISUALISASI MORPHING 60FPS)
  // =========================================================================
  useEffect(() => {
    const canvas = stageCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let rafId;
    let t = 0;

    const renderAperture = () => {
      t += 0.018;
      const prog = stageProgressRef.current;
      const idx = stageIdxRef.current;

      const dpr = window.devicePixelRatio || 1;
      const size = canvas.clientWidth || 320;
      if (canvas.width !== Math.round(size * dpr) || canvas.height !== Math.round(size * dpr)) {
        canvas.width = Math.round(size * dpr);
        canvas.height = Math.round(size * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const R = size * 0.44;

      // Clip lingkaran dalam aperture dial
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();

      // Latar halus aperture
      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      ctx.fillRect(0, 0, size, size);

      if (idx === 0) {
        // ---- CHAPTER 0: CLOCKWORK CHRONOGRAPH (Homage 00:02) ----
        const subDials = [
          { x: cx - R * 0.42, y: cy + R * 0.06, color: "#9F1239", spd: 1.1 },
          { x: cx + R * 0.42, y: cy + R * 0.06, color: "#1D4ED8", spd: -0.9 },
          { x: cx, y: cy + R * 0.46, color: "#15803D", spd: 1.4 },
        ];
        for (const sd of subDials) {
          const sr = R * 0.24;
          ctx.beginPath();
          ctx.arc(sd.x, sd.y, sr, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(28, 25, 23, 0.14)";
          ctx.lineWidth = 1;
          ctx.stroke();

          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(sd.x + Math.cos(a) * (sr - 4), sd.y + Math.sin(a) * (sr - 4));
            ctx.lineTo(sd.x + Math.cos(a) * sr, sd.y + Math.sin(a) * sr);
            ctx.strokeStyle = "rgba(180, 83, 9, 0.35)";
            ctx.stroke();
          }

          const handA = t * sd.spd + prog * Math.PI * 4;
          ctx.beginPath();
          ctx.moveTo(sd.x, sd.y);
          ctx.lineTo(sd.x + Math.cos(handA) * (sr * 0.72), sd.y + Math.sin(handA) * (sr * 0.72));
          ctx.strokeStyle = sd.color;
          ctx.lineWidth = 1.8;
          ctx.lineCap = "round";
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(sd.x, sd.y, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = sd.color;
          ctx.fill();
        }

        // Jarum Utama Kronograf
        const mainA1 = -Math.PI / 2 + prog * Math.PI * 6 + t * 0.5;
        const mainA2 = -Math.PI / 2 + prog * Math.PI * 2.4 - t * 0.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(mainA2) * (R * 0.56), cy + Math.sin(mainA2) * (R * 0.56));
        ctx.strokeStyle = "#1C1917";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(mainA1) * (R * 0.82), cy + Math.sin(mainA1) * (R * 0.82));
        ctx.strokeStyle = "#B45309";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#B45309";
        ctx.fill();
      } else if (idx === 1) {
        // ---- CHAPTER 1: STAGGERING RADIAL DOT-MATRIX (Homage 00:03) ----
        const grid = 13;
        const half = (grid - 1) / 2;
        const step = (R * 1.48) / grid;

        for (let r = 0; r < grid; r++) {
          for (let c = 0; c < grid; c++) {
            const dx = c - half;
            const dy = r - half;
            const dist = Math.hypot(dx, dy);
            if (dist > half + 0.35) continue;

            const wave = Math.sin(dist * 0.85 - t * 2.6 + prog * 12);
            const dotR = Math.max(1.4, 3.2 + wave * 1.6);
            const px = cx + dx * step;
            const py = cy + dy * step;

            ctx.beginPath();
            ctx.arc(px, py, dotR, 0, Math.PI * 2);
            if (dist < 2.6) ctx.fillStyle = "#15803D";
            else if (dist < 4.5) ctx.fillStyle = "#1D4ED8";
            else ctx.fillStyle = "#D97706";
            ctx.globalAlpha = 0.35 + (wave + 1) * 0.3;
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      } else if (idx === 2) {
        // ---- CHAPTER 2: 3D WIREFRAME SPHERE + K-MEANS CLUSTERS (Homage 00:05 & 00:10) ----
        const yaw = t * 0.55 + prog * Math.PI * 3;
        const pitch = 0.28 + Math.sin(t * 0.7) * 0.14;
        const rad = R * 0.78;

        ctx.lineWidth = 0.9;
        for (const lat of [-0.7, -0.35, 0, 0.35, 0.7]) {
          const rL = Math.cos(lat);
          const yL = Math.sin(lat);
          ctx.beginPath();
          for (let s = 0; s <= 48; s++) {
            const lon = (s / 48) * Math.PI * 2;
            const p = project3D(rL * Math.cos(lon), yL, rL * Math.sin(lon), yaw, pitch, cx, cy, rad);
            if (s === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
          }
          ctx.strokeStyle = lat === 0 ? "rgba(159, 18, 57, 0.35)" : "rgba(28, 25, 23, 0.11)";
          ctx.stroke();
        }

        const pts = CLUSTER_3D.nodes.map((n) => ({
          ...n,
          ...project3D(n.bx, n.by, n.bz, yaw, pitch, cx, cy, rad),
        }));
        pts.sort((a, b) => a.depth - b.depth);
        for (const pt of pts) {
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, Math.max(1.3, pt.size * pt.persp), 0, Math.PI * 2);
          ctx.fillStyle = pt.color;
          ctx.globalAlpha = Math.max(0.28, Math.min(0.95, 0.58 + pt.depth * 0.3));
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        const cPts = CLUSTER_3D.centers.map((c) => ({
          ...c,
          ...project3D(c.cx, c.cy, c.cz, yaw, pitch, cx, cy, rad),
        }));
        ctx.beginPath();
        ctx.moveTo(cPts[0].sx, cPts[0].sy);
        ctx.lineTo(cPts[1].sx, cPts[1].sy);
        ctx.lineTo(cPts[2].sx, cPts[2].sy);
        ctx.closePath();
        ctx.strokeStyle = "rgba(159, 18, 57, 0.4)";
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        for (const c of cPts) {
          const s = 4.8;
          ctx.strokeStyle = "#9F1239";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(c.sx - s, c.sy - s);
          ctx.lineTo(c.sx + s, c.sy + s);
          ctx.moveTo(c.sx + s, c.sy - s);
          ctx.lineTo(c.sx - s, c.sy + s);
          ctx.stroke();
        }
      } else {
        // ---- CHAPTER 3: COORDINATE GRID + TOP-10 METRIC PILLARS (Homage 00:12–00:13) ----
        const box = R * 1.18;
        const x0 = cx - box / 2;
        const y0 = cy - box / 2;

        ctx.strokeStyle = "rgba(21, 128, 61, 0.22)";
        ctx.lineWidth = 1;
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
        const colors = ["#D95F02", "#7570B3", "#15803D"];
        const groupW = box / 3;
        groups.forEach((gr, gIdx) => {
          const baseX = x0 + gIdx * groupW + 10;
          const barW = (groupW - 26) / 3;
          gr.vals.forEach((v, bIdx) => {
            const pulse = 0.96 + Math.sin(t * 2 + gIdx + bIdx) * 0.04;
            const bh = v * (box * 0.72) * pulse;
            const bx = baseX + bIdx * (barW + 3);
            const by = y0 + box - 18 - bh;
            ctx.fillStyle = colors[bIdx];
            ctx.beginPath();
            ctx.roundRect(bx, by, barW, bh, [4, 4, 0, 0]);
            ctx.fill();
          });

          ctx.fillStyle = "#57534E";
          ctx.font = "600 10px monospace";
          ctx.textAlign = "center";
          ctx.fillText(gr.label, x0 + gIdx * groupW + groupW / 2, y0 + box - 5);
        });
      }

      ctx.restore();
      rafId = requestAnimationFrame(renderAperture);
    };

    rafId = requestAnimationFrame(renderAperture);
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

  // Lompat ke bab tertentu saat mengklik tombol scrubber
  const scrollToStageChapter = (index) => {
    if (!stageTrackRef.current) return;
    const rect = stageTrackRef.current.getBoundingClientRect();
    const top = window.scrollY + rect.top;
    const scrollable = Math.max(1, rect.height - window.innerHeight);
    const targetY = top + ((index + 0.15) / STAGE_CHAPTERS.length) * scrollable;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  // Drag 3D Hero Pipeline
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

  const ringRotateDeg = stageProgress * 220;
  const activeScrubTick = Math.round(stageProgress * (SCRUB_TICKS.length - 1));

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917] selection:bg-[#9F1239] selection:text-white">
      {/* Light Topbar Konsisten dengan Workspace Utama */}
      <header className="fixed top-0 inset-x-0 z-40 bg-[#FAF9F6]/85 backdrop-blur-md border-b border-stone-200/80">
        <div className="w-full max-w-[1320px] mx-auto px-5 sm:px-8 h-[60px] flex items-center justify-between gap-4">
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

          <nav aria-label="Navigasi beranda" className="hidden md:flex items-center gap-6 text-xs font-mono">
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
          className="min-h-[calc(100vh-60px)] w-full max-w-[1280px] mx-auto px-5 sm:px-8 py-7 flex flex-col justify-center items-center text-center"
        >
          <p className="hero-in opacity-0 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9F1239]">
            Sistem Temu Kembali Informasi • Kelompok 8 UNESA
          </p>

          <h1 className="hero-in opacity-0 mt-3 text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.15] text-[#1C1917] max-w-3xl">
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

          {/* 3D Technical Wireframe Pipeline (Borderless Light Blueprint) */}
          <div className="hero-in opacity-0 w-full max-w-[820px] mt-4 relative">
            <canvas
              ref={heroCanvasRef}
              onPointerDown={onHeroDown}
              onPointerMove={onHeroMove}
              onPointerUp={onHeroUp}
              onPointerLeave={onHeroUp}
              className="w-full h-[230px] sm:h-[275px] block cursor-grab active:cursor-grabbing touch-none"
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
        {/* SECTION 2: STICKY SCROLL-DRIVEN KINETIC DIAL STAGE (ANIMEJS HOMAGE) */}
        {/* =================================================================== */}
        <section
          id="sec-stage"
          ref={stageTrackRef}
          className="relative h-[380vh] border-t border-stone-200/80"
        >
          <div className="sticky top-[60px] h-[calc(100vh-60px)] w-full max-w-[1320px] mx-auto px-5 sm:px-8 flex items-center">
            <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              {/* Kolom Kiri: Judul & Penjelasan Bab Aktif */}
              <div ref={stageTextRef} className="lg:col-span-4 space-y-4">
                <span
                  className="st-in inline-block font-mono text-[11px] font-bold uppercase tracking-widest"
                  style={{ color: activeChapter.accent }}
                >
                  BAB {activeChapter.num} / 04
                </span>

                <h2 className="st-in text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.18]">
                  <span style={{ color: activeChapter.accent }}>{activeChapter.titleTop}</span>
                  <span className="block text-[#1C1917]">{activeChapter.titleBottom}</span>
                </h2>

                <p className="st-in text-sm sm:text-[15px] text-[#57534E] leading-[1.68]">
                  {activeChapter.desc}
                </p>

                <div className="st-in w-24 h-px bg-stone-300" />

                <ul className="st-in space-y-2 font-mono text-xs text-[#57534E]">
                  {activeChapter.bullets.map((bText) => (
                    <li key={bText} className="flex items-center gap-2">
                      <span style={{ color: activeChapter.accent }} className="font-bold">
                        →
                      </span>
                      <span>{bText}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Kolom Tengah: Persistent Centered Kinetic Dial + Morphing 3D/2D Aperture */}
              <div className="lg:col-span-5 flex items-center justify-center">
                <div className="relative w-[300px] h-[300px] sm:w-[390px] sm:h-[390px] flex items-center justify-center">
                  {/* Outer Multi-Arc Precision SVG Ring (Berputar halus mengikuti scroll) */}
                  <svg
                    ref={stageDialRef}
                    viewBox="0 0 400 400"
                    className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
                  >
                    <g transform={`rotate(${ringRotateDeg} 200 200)`}>
                      <circle
                        cx="200"
                        cy="200"
                        r="190"
                        fill="none"
                        stroke="#B45309"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray="240 960"
                        strokeDashoffset="0"
                        strokeOpacity="0.85"
                      />
                      <circle
                        cx="200"
                        cy="200"
                        r="190"
                        fill="none"
                        stroke="#1D4ED8"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray="240 960"
                        strokeDashoffset="-300"
                        strokeOpacity="0.85"
                      />
                      <circle
                        cx="200"
                        cy="200"
                        r="190"
                        fill="none"
                        stroke="#9F1239"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray="240 960"
                        strokeDashoffset="-600"
                        strokeOpacity="0.9"
                      />
                      <circle
                        cx="200"
                        cy="200"
                        r="190"
                        fill="none"
                        stroke="#15803D"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray="240 960"
                        strokeDashoffset="-900"
                        strokeOpacity="0.85"
                      />
                    </g>

                    {/* 72 Radial Precision Ticks */}
                    {DIAL_TICKS.map((i) => {
                      const ang = (i / 72) * Math.PI * 2 - Math.PI / 2;
                      const isMajor = i % 6 === 0;
                      const r1 = isMajor ? 168 : 173;
                      const r2 = 181;
                      return (
                        <line
                          key={i}
                          x1={200 + Math.cos(ang) * r1}
                          y1={200 + Math.sin(ang) * r1}
                          x2={200 + Math.cos(ang) * r2}
                          y2={200 + Math.sin(ang) * r2}
                          stroke={isMajor ? activeChapter.accent : "#78716C"}
                          strokeOpacity={isMajor ? 0.65 : 0.24}
                          strokeWidth={isMajor ? 1.6 : 0.9}
                          className="k-tick"
                        />
                      );
                    })}

                    {/* Cincin Progres Scroll Dalam */}
                    <circle
                      cx="200"
                      cy="200"
                      r="160"
                      fill="none"
                      stroke="rgba(28, 25, 23, 0.08)"
                      strokeWidth="2"
                    />
                    <circle
                      cx="200"
                      cy="200"
                      r="160"
                      fill="none"
                      stroke={activeChapter.accent}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 160}
                      strokeDashoffset={2 * Math.PI * 160 * (1 - Math.max(0.06, stageProgress))}
                      transform="rotate(-90 200 200)"
                    />
                  </svg>

                  {/* Aperture Canvas 60fps di dalam cincin */}
                  <canvas
                    ref={stageCanvasRef}
                    className="w-[240px] h-[240px] sm:w-[310px] sm:h-[310px] rounded-full"
                  />
                </div>
              </div>

              {/* Kolom Kanan: Floating Code Card + Live Tick Scrubber (Homage 00:02–00:14) */}
              <div className="lg:col-span-3 space-y-3">
                <div
                  ref={stageCodeRef}
                  className="rounded-2xl bg-white/95 border border-stone-200/90 p-4 shadow-sm font-mono text-[11.5px] leading-relaxed"
                >
                  {activeChapter.codeLines.map((line, i) => (
                    <div key={i} className={`whitespace-pre ${line.cls}`}>
                      {line.text}
                    </div>
                  ))}
                </div>

                {/* Live Scroll Tick Scrubber Bar */}
                <div className="rounded-xl bg-white/95 border border-stone-200/90 px-3 py-2.5 shadow-sm space-y-2">
                  <div className="flex items-center justify-between gap-[2px] h-4">
                    {SCRUB_TICKS.map((tk) => {
                      const isPlayhead = tk === activeScrubTick;
                      const isPassed = tk < activeScrubTick;
                      return (
                        <span
                          key={tk}
                          className={`block rounded-full transition-all duration-150 ${
                            isPlayhead
                              ? "w-[3px] h-4 bg-[#9F1239]"
                              : isPassed
                                ? "w-[1.5px] h-2.5 bg-stone-500"
                                : "w-[1.5px] h-2 bg-stone-200"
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
                        className={`py-1 rounded-md font-mono text-[10px] font-bold transition ${
                          i === stageIdx
                            ? "bg-[#9F1239] text-white"
                            : "text-stone-500 hover:bg-stone-100 hover:text-[#1C1917]"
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
        {/* SECTION 3: ARSITEKTUR MODULAR + KOMPOSISI KORPUS (HOMAGE 00:16)     */}
        {/* =================================================================== */}
        <section
          id="sec-modules"
          ref={modulesRef}
          className="w-full max-w-[1320px] mx-auto px-5 sm:px-8 py-16 border-t border-stone-200/80 space-y-10"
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

            {/* Corpus Composition Bar (Homage 00:16 Bundle Size Bar) */}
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
        {/* SECTION 4: CLOSING LAUNCHPAD CARD (HOMAGE 00:24) + TIM KELOMPOK 8   */}
        {/* =================================================================== */}
        <section
          id="sec-start"
          ref={startRef}
          className="w-full max-w-[1320px] mx-auto px-5 sm:px-8 py-14 border-t border-stone-200/80"
        >
          <div className="sec-reveal opacity-0 relative overflow-hidden rounded-3xl bg-white border border-stone-200/90 p-7 sm:p-10 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            {/* Vertical Spectrum Accent Strip (Homage 00:24) */}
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
        <div className="w-full max-w-[1320px] mx-auto px-5 sm:px-8 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-stone-500">
          <span>STKI Kelompok 8 • S1 Pendidikan Teknologi Informasi, Universitas Negeri Surabaya</span>
          <span>TF-IDF + Cosine vs Okapi BM25 • 3.291 Profil</span>
        </div>
      </footer>
    </div>
  );
}
