"use client";

import { useEffect, useRef, useState } from "react";
import anime from "animejs";
import * as echarts from "echarts";
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  Database,
  History,
  Search,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const B_STEPS = [
  {
    b: 0.0,
    label: "0.00",
    pendek: 1,
    sedang: 17,
    panjang: 82,
    deviation: 128.88,
    ndcg: 0.9672,
    p10: 1.0,
    loyal: 58,
    note: "Tanpa penalti panjang — profil panjang mendominasi 82%.",
  },
  {
    b: 0.25,
    label: "0.25",
    pendek: 12,
    sedang: 37,
    panjang: 51,
    deviation: 66.88,
    ndcg: 0.9553,
    p10: 1.0,
    loyal: 52,
    note: "Penalti ringan — profil panjang mulai turun ke 51%.",
  },
  {
    b: 0.5,
    label: "0.50*",
    pendek: 36,
    sedang: 42,
    panjang: 22,
    deviation: 12.54,
    ndcg: 0.8878,
    p10: 1.0,
    loyal: 41,
    note: "Titik keseimbangan optimal — deviasi terendah & Loyal 41%.",
  },
  {
    b: 0.75,
    label: "0.75",
    pendek: 55,
    sedang: 41,
    panjang: 4,
    deviation: 27.12,
    ndcg: 0.8036,
    p10: 0.92,
    loyal: 24,
    note: "Standar BM25 — profil panjang mulai tertekan hingga 4%.",
  },
  {
    b: 1.0,
    label: "1.00",
    pendek: 89,
    sedang: 11,
    panjang: 0,
    deviation: 93.46,
    ndcg: 0.5111,
    p10: 0.78,
    loyal: 12,
    note: "Penalti penuh — bias ekstrem dokumen pendek (89%).",
  },
];

const TEAM_MEMBERS = [
  "Mochammad Zakky Wildan Firdaus",
  "Dennis Kiftirul Aziz",
  "Rania Devi Vianitasari",
  "Sathiul Inayah",
];

const CHAPTERS = [
  { id: "ch-hero", label: "01 Ruang 3D" },
  { id: "ch-dial", label: "02 Parameter b" },
  { id: "ch-chart", label: "03 Kinerja IR" },
  { id: "ch-modules", label: "04 Modul & Tim" },
];

// Pembangkit deterministik 135 partikel 3D untuk 3 klaster K-Means
function generateClusterParticles() {
  const nodes = [];
  const centers = [
    { cid: 1, color: "#34D399", cx: -0.62, cy: 0.26, cz: 0.24 }, // Loyal
    { cid: 2, color: "#60A5FA", cx: 0.56, cy: 0.34, cz: -0.2 }, // Reguler
    { cid: 3, color: "#FB923C", cx: 0.04, cy: -0.62, cz: 0.14 }, // Berisiko
  ];
  let seed = 88;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (const c of centers) {
    for (let i = 0; i < 45; i++) {
      const u = rand() * Math.PI * 2;
      const v = Math.acos(2 * rand() - 1);
      const r = 0.14 + rand() * 0.36;
      nodes.push({
        cid: c.cid,
        color: c.color,
        bx: c.cx + r * Math.sin(v) * Math.cos(u),
        by: c.cy + r * Math.sin(v) * Math.sin(u),
        bz: c.cz + r * Math.cos(v),
        size: 1.8 + rand() * 2.3,
        phase: rand() * Math.PI * 2,
      });
    }
  }
  return { nodes, centers };
}

const ORBITAL_DATA = generateClusterParticles();
const DIAL_TICKS = Array.from({ length: 60 }, (_, i) => i);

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
  const [activeChapter, setActiveChapter] = useState("ch-hero");
  const [bIdx, setBIdx] = useState(2); // Default b = 0.50*
  const [chartVisible, setChartVisible] = useState(false);

  const [dialNums, setDialNums] = useState({
    dev: 12.54,
    ndcg: 0.8878,
    pendek: 36,
    sedang: 42,
    panjang: 22,
    loyal: 41,
  });

  const heroCanvasRef = useRef(null);
  const heroTextRef = useRef(null);
  const dialSecRef = useRef(null);
  const dialSvgRef = useRef(null);
  const chartSecRef = useRef(null);
  const echartElRef = useRef(null);
  const echartInstRef = useRef(null);
  const modulesSecRef = useRef(null);

  const prevDialRef = useRef({
    dev: 12.54,
    ndcg: 0.8878,
    pendek: 36,
    sedang: 42,
    panjang: 22,
    loyal: 41,
  });

  const sphereRef = useRef({
    reveal: 0.08,
    yaw: 0.45,
    pitch: 0.25,
    hoverYaw: 0,
    hoverPitch: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const activeB = B_STEPS[bIdx] || B_STEPS[2];
  const totalCustomers = stats?.totalCustomers
    ? stats.totalCustomers.toLocaleString("id-ID")
    : "3.291";
  const avgDocLength = stats?.avgDocLength ?? 21.27;

  // =========================================================================
  // 1. HERO ENTRANCE TIMELINE (ANIME.JS) + BORDERLESS 3D ORBITAL CANVAS
  // =========================================================================
  useEffect(() => {
    const cleanups = [];

    if (heroTextRef.current) {
      const items = heroTextRef.current.querySelectorAll(".hero-stagger");
      const textAnim = anime({
        targets: items,
        translateY: [24, 0],
        opacity: [0, 1],
        delay: anime.stagger(85, { start: 80 }),
        duration: 820,
        easing: "easeOutExpo",
      });
      cleanups.push(() => textAnim.pause());
    }

    const sphereEntry = anime({
      targets: sphereRef.current,
      reveal: [0.08, 1],
      duration: 1350,
      easing: "easeOutElastic(1, .7)",
    });
    cleanups.push(() => sphereEntry.pause());

    const canvas = heroCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      let frameId;
      let t = 0;

      const draw = () => {
        t += 0.012;
        const st = sphereRef.current;
        if (!st.dragging) st.yaw += 0.0045;

        const dpr = window.devicePixelRatio || 1;
        const w = canvas.clientWidth || 620;
        const h = canvas.clientHeight || 480;
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const cx = w / 2;
        const cy = h / 2;
        const radius = Math.min(w, h) * 0.38 * st.reveal;

        // Ambient glow halus tanpa kotak
        const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.min(w, h) * 0.48);
        glow.addColorStop(0, "rgba(244, 63, 94, 0.16)");
        glow.addColorStop(0.55, "rgba(159, 18, 57, 0.05)");
        glow.addColorStop(1, "rgba(20, 18, 18, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);

        const yaw = st.yaw + st.hoverYaw;
        const pitch = st.pitch + st.hoverPitch + Math.sin(t * 0.7) * 0.05;

        // Cincin Presisi Luar (gaya dial animejs.com)
        ctx.save();
        ctx.translate(cx, cy);
        const outerR = Math.min(w, h) * 0.45 * st.reveal;
        for (let i = 0; i < 72; i++) {
          const ang = (i / 72) * Math.PI * 2 + t * 0.15;
          const isMajor = i % 6 === 0;
          const r1 = outerR - (isMajor ? 10 : 5);
          const r2 = outerR;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
          ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
          ctx.strokeStyle = isMajor ? "rgba(251, 113, 133, 0.42)" : "rgba(255, 255, 255, 0.10)";
          ctx.lineWidth = isMajor ? 1.4 : 0.9;
          ctx.stroke();
        }
        ctx.restore();

        // Bola Wireframe 3D (latitude & longitude)
        ctx.lineWidth = 1;
        for (const lat of [-0.8, -0.4, 0, 0.4, 0.8]) {
          const rLat = Math.cos(lat);
          const yLat = Math.sin(lat);
          ctx.beginPath();
          for (let s = 0; s <= 56; s++) {
            const lon = (s / 56) * Math.PI * 2;
            const p = project3D(rLat * Math.cos(lon), yLat, rLat * Math.sin(lon), yaw, pitch, cx, cy, radius);
            if (s === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
          }
          ctx.strokeStyle = lat === 0 ? "rgba(251, 113, 133, 0.28)" : "rgba(255, 255, 255, 0.07)";
          ctx.stroke();
        }

        for (let m = 0; m < 6; m++) {
          const lon = (m / 6) * Math.PI;
          ctx.beginPath();
          for (let s = 0; s <= 56; s++) {
            const th = (s / 56) * Math.PI * 2;
            const p = project3D(Math.cos(th) * Math.cos(lon), Math.sin(th), Math.cos(th) * Math.sin(lon), yaw, pitch, cx, cy, radius);
            if (s === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
          }
          ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
          ctx.stroke();
        }

        // Cincin Orbital Miring Emas
        ctx.beginPath();
        for (let s = 0; s <= 72; s++) {
          const ang = (s / 72) * Math.PI * 2;
          const p = project3D(Math.cos(ang) * 1.24, Math.sin(ang) * 0.42, Math.sin(ang) * 1.16, yaw * 1.15, pitch, cx, cy, radius);
          if (s === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.strokeStyle = "rgba(251, 191, 36, 0.34)";
        ctx.lineWidth = 1.25;
        ctx.stroke();

        // 135 Partikel 3D Klaster K-Means
        const pts = ORBITAL_DATA.nodes.map((n) => {
          const w1 = Math.sin(t * 1.6 + n.phase) * 0.04;
          const w2 = Math.cos(t * 1.3 + n.phase) * 0.04;
          return {
            ...n,
            ...project3D(n.bx + w1, n.by + w2, n.bz, yaw, pitch, cx, cy, radius),
          };
        });
        pts.sort((a, b) => a.depth - b.depth);

        for (const pt of pts) {
          const alpha = Math.max(0.24, Math.min(0.95, 0.55 + pt.depth * 0.32)) * st.reveal;
          const rad = Math.max(1.2, pt.size * pt.persp);
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, rad, 0, Math.PI * 2);
          ctx.fillStyle = pt.color;
          ctx.globalAlpha = alpha;
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // 3 Centroid Beacon + Garis Segitiga Koneksi
        const cPts = ORBITAL_DATA.centers.map((c) => ({
          ...c,
          ...project3D(c.cx, c.cy, c.cz, yaw, pitch, cx, cy, radius),
        }));

        ctx.beginPath();
        ctx.moveTo(cPts[0].sx, cPts[0].sy);
        ctx.lineTo(cPts[1].sx, cPts[1].sy);
        ctx.lineTo(cPts[2].sx, cPts[2].sy);
        ctx.closePath();
        ctx.strokeStyle = "rgba(251, 191, 36, 0.25)";
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);

        for (const c of cPts) {
          const pulseR = 8 + Math.sin(t * 3 + c.cid) * 3;
          ctx.beginPath();
          ctx.arc(c.sx, c.sy, pulseR, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(244, 63, 94, 0.22)";
          ctx.fill();

          const s = 5;
          ctx.strokeStyle = "#FDE68A";
          ctx.lineWidth = 2.1;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(c.sx - s, c.sy - s);
          ctx.lineTo(c.sx + s, c.sy + s);
          ctx.moveTo(c.sx + s, c.sy - s);
          ctx.lineTo(c.sx - s, c.sy + s);
          ctx.stroke();
        }

        frameId = requestAnimationFrame(draw);
      };

      frameId = requestAnimationFrame(draw);
      cleanups.push(() => cancelAnimationFrame(frameId));
    }

    return () => cleanups.forEach((fn) => fn());
  }, []);

  // =========================================================================
  // 2. SCROLL OBSERVER UNTUK AKTIFKAN BAB + ANIMASI ANIME.JS PER CHAPTER
  // =========================================================================
  useEffect(() => {
    const sections = CHAPTERS.map((c) => document.getElementById(c.id)).filter(Boolean);
    const revealed = new Set();

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = entry.target.id;
          setActiveChapter(id);

          if (!revealed.has(id)) {
            revealed.add(id);
            const els = entry.target.querySelectorAll(".ch-reveal");
            if (els.length) {
              anime({
                targets: els,
                translateY: [26, 0],
                opacity: [0, 1],
                delay: anime.stagger(85),
                duration: 760,
                easing: "easeOutExpo",
              });
            }
            if (id === "ch-chart") {
              setTimeout(() => setChartVisible(true), 180);
            }
          }
        }
      },
      { threshold: 0.2 }
    );

    sections.forEach((sec) => io.observe(sec));
    return () => io.disconnect();
  }, []);

  // =========================================================================
  // 3. CHAPTER 2: ANIME.JS KINETIC DIAL TICK RIPPLE + TWEEN ANGKA PARAMETER b
  // =========================================================================
  useEffect(() => {
    if (dialSvgRef.current) {
      const ticks = dialSvgRef.current.querySelectorAll(".dial-tick");
      anime.remove(ticks);
      anime({
        targets: ticks,
        opacity: [
          { value: 0.95, duration: 180, easing: "easeOutQuad" },
          { value: 0.35, duration: 480, easing: "easeOutSine" },
        ],
        scale: [
          { value: 1.04, duration: 180 },
          { value: 1, duration: 480 },
        ],
        delay: anime.stagger(10),
      });
    }

    const animObj = { ...prevDialRef.current };
    const numAnim = anime({
      targets: animObj,
      dev: activeB.deviation,
      ndcg: activeB.ndcg,
      pendek: activeB.pendek,
      sedang: activeB.sedang,
      panjang: activeB.panjang,
      loyal: activeB.loyal,
      duration: 620,
      easing: "easeOutExpo",
      update: () => {
        setDialNums({
          dev: Number(animObj.dev.toFixed(2)),
          ndcg: Number(animObj.ndcg.toFixed(4)),
          pendek: Math.round(animObj.pendek),
          sedang: Math.round(animObj.sedang),
          panjang: Math.round(animObj.panjang),
          loyal: Math.round(animObj.loyal),
        });
      },
      complete: () => {
        prevDialRef.current = {
          dev: activeB.deviation,
          ndcg: activeB.ndcg,
          pendek: activeB.pendek,
          sedang: activeB.sedang,
          panjang: activeB.panjang,
          loyal: activeB.loyal,
        };
      },
    });

    return () => numAnim.pause();
  }, [activeB]);

  // =========================================================================
  // 4. CHAPTER 3: BORDERLESS DARK ECHARTS (STAGE & REVEAL DARI KOSONG)
  // =========================================================================
  useEffect(() => {
    const el = echartElRef.current;
    if (!el) return;

    const chart = echarts.getInstanceByDom(el) || echarts.init(el, null, { renderer: "svg" });
    echartInstRef.current = chart;

    const realSeries = [
      {
        name: "TF-IDF + Cosine",
        type: "bar",
        barGap: "18%",
        barMaxWidth: 36,
        data: [0.8, 0.73, 0.5921],
        itemStyle: { color: "#D95F02", borderRadius: [6, 6, 0, 0] },
        label: {
          show: true,
          position: "top",
          color: "#D6D3D1",
          fontSize: 11,
          fontFamily: "var(--font-mono), monospace",
          formatter: ({ value }) => Number(value).toFixed(2),
        },
      },
      {
        name: "BM25 (b=0.75)",
        type: "bar",
        barMaxWidth: 36,
        data: [0.92, 0.8727, 0.8036],
        itemStyle: { color: "#8B5CF6", borderRadius: [6, 6, 0, 0] },
        label: {
          show: true,
          position: "top",
          color: "#D6D3D1",
          fontSize: 11,
          fontFamily: "var(--font-mono), monospace",
          formatter: ({ value }) => Number(value).toFixed(2),
        },
      },
      {
        name: "BM25 (b=0.50)*",
        type: "bar",
        barMaxWidth: 36,
        data: [1.0, 1.0, 0.8878],
        itemStyle: { color: "#34D399", borderRadius: [6, 6, 0, 0] },
        label: {
          show: true,
          position: "top",
          color: "#FFFFFF",
          fontWeight: 700,
          fontSize: 11,
          fontFamily: "var(--font-mono), monospace",
          formatter: ({ value }) => Number(value).toFixed(2),
        },
      },
    ];

    const option = {
      backgroundColor: "transparent",
      animation: true,
      animationDurationUpdate: 1250,
      animationEasingUpdate: "cubicOut",
      textStyle: { fontFamily: "var(--font-sans), ui-sans-serif, system-ui, sans-serif" },
      legend: {
        top: 0,
        left: 0,
        itemWidth: 12,
        itemHeight: 9,
        itemGap: 18,
        textStyle: { color: "#D6D3D1", fontSize: 12, fontWeight: 600 },
      },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow", shadowStyle: { color: "rgba(255,255,255,0.04)" } },
        backgroundColor: "#1C1917",
        borderColor: "rgba(255,255,255,0.12)",
        textStyle: { color: "#FAF9F6", fontSize: 12 },
      },
      grid: { top: 48, right: 16, bottom: 36, left: 44 },
      xAxis: {
        type: "category",
        data: ["Precision@10", "MAP@10", "NDCG@10"],
        axisLine: { lineStyle: { color: "rgba(255,255,255,0.16)" } },
        axisTick: { show: false },
        axisLabel: { color: "#E7E5E4", fontSize: 12, fontWeight: 600, margin: 12 },
      },
      yAxis: {
        type: "value",
        min: 0,
        max: 1.12,
        axisLabel: {
          color: "#A8A29E",
          fontSize: 11,
          fontFamily: "var(--font-mono), monospace",
          formatter: (v) => (v <= 1.01 ? v.toFixed(1) : ""),
        },
        splitLine: { lineStyle: { color: "rgba(255,255,255,0.08)", type: "dashed" } },
      },
      series: chartVisible
        ? realSeries.map((ser, sIdx) => ({
            ...ser,
            animationDelayUpdate: (idx) => idx * 140 + sIdx * 130,
          }))
        : realSeries.map((ser) => ({
            ...ser,
            label: { ...ser.label, show: false },
            data: [0, 0, 0],
          })),
    };

    chart.setOption(option, true);
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    return () => ro.disconnect();
  }, [chartVisible]);

  useEffect(() => {
    return () => {
      echartInstRef.current?.dispose();
    };
  }, []);

  // Pointer drag/hover untuk 3D Canvas Hero
  const onPointerDown = (e) => {
    sphereRef.current.dragging = true;
    sphereRef.current.lastX = e.clientX;
    sphereRef.current.lastY = e.clientY;
  };

  const onPointerMove = (e) => {
    const st = sphereRef.current;
    if (st.dragging) {
      const dx = e.clientX - st.lastX;
      const dy = e.clientY - st.lastY;
      st.lastX = e.clientX;
      st.lastY = e.clientY;
      st.yaw += dx * 0.009;
      st.pitch = Math.max(-1.2, Math.min(1.2, st.pitch + dy * 0.009));
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    st.hoverYaw = ((e.clientX - rect.left) / rect.width - 0.5) * 0.4;
    st.hoverPitch = ((e.clientY - rect.top) / rect.height - 0.5) * 0.32;
  };

  const onPointerUp = () => {
    sphereRef.current.dragging = false;
  };

  // Hitungan keliling lingkaran untuk 3 cincin dial SVG (Chapter 2)
  const rPendek = 132;
  const rSedang = 112;
  const rPanjang = 92;
  const cPendek = 2 * Math.PI * rPendek;
  const cSedang = 2 * Math.PI * rSedang;
  const cPanjang = 2 * Math.PI * rPanjang;
  const needleAngle = -135 + (bIdx / (B_STEPS.length - 1)) * 270;

  return (
    <div className="min-h-screen bg-[#141212] text-[#FAF9F6] selection:bg-[#9F1239] selection:text-white overflow-x-hidden">
      {/* Minimal Frameless Dark Topbar */}
      <header className="fixed top-0 inset-x-0 z-40 bg-[#141212]/80 backdrop-blur-md border-b border-white/5">
        <div className="w-full max-w-[1320px] mx-auto px-5 sm:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo size={34} className="shrink-0 rounded-xl shadow-sm" />
            <div>
              <span className="block text-sm font-bold text-white leading-tight tracking-tight">
                STKI Kelompok 8
              </span>
              <span className="block text-[11px] text-stone-400 leading-tight">
                S1 Pendidikan Teknologi Informasi • UNESA
              </span>
            </div>
          </div>

          <nav
            aria-label="Navigasi bab"
            className="hidden md:flex items-center gap-6 text-xs font-mono"
          >
            {CHAPTERS.map((ch) => (
              <a
                key={ch.id}
                href={`#${ch.id}`}
                className={`transition ${
                  activeChapter === ch.id
                    ? "text-[#FB7185] font-bold"
                    : "text-stone-400 hover:text-white"
                }`}
              >
                {ch.label}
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

      {/* Right Scroll-Progress Rail */}
      <aside
        aria-label="Indikator progres gulir"
        className="fixed right-5 top-1/2 -translate-y-1/2 z-30 hidden xl:flex flex-col items-center gap-3"
      >
        {CHAPTERS.map((ch) => {
          const active = activeChapter === ch.id;
          return (
            <a
              key={ch.id}
              href={`#${ch.id}`}
              title={ch.label}
              className={`block rounded-full transition-all duration-300 ${
                active ? "w-2 h-7 bg-[#FB7185]" : "w-1.5 h-1.5 bg-white/25 hover:bg-white/60"
              }`}
            />
          );
        })}
      </aside>

      <main className="pt-16">
        {/* =================================================================== */}
        {/* CHAPTER 1: HERO — BORDERLESS 3D K-MEANS ORBITAL STAGE              */}
        {/* =================================================================== */}
        <section
          id="ch-hero"
          className="min-h-[90vh] w-full max-w-[1320px] mx-auto px-5 sm:px-8 py-12 flex items-center"
        >
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
            {/* Kolom Kiri: Tipografi Lega & Rapi (Zero Cramped Lines) */}
            <div ref={heroTextRef} className="lg:col-span-5 space-y-6">
              <p className="hero-stagger opacity-0 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FB7185]">
                Sistem Temu Kembali Informasi • UNESA
              </p>

              <h1 className="hero-stagger opacity-0 text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.2] text-white">
                Temu Kembali
                <span className="block text-[#FB7185]">TF-IDF vs BM25</span>
                Berbasis K-Means
              </h1>

              <p className="hero-stagger opacity-0 text-sm sm:text-base text-stone-400 leading-[1.7] max-w-md">
                Evaluasi pemeringkatan <b className="text-stone-200">{totalCustomers} profil pelanggan</b> secara
                real-time untuk menekan bias panjang dokumen dan mengangkat segmen pelanggan bernilai tinggi.
              </p>

              <div className="hero-stagger opacity-0 w-28 h-px bg-white/15" />

              <ul className="hero-stagger opacity-0 space-y-2.5 font-mono text-xs text-stone-400">
                <li className="flex items-center gap-2.5">
                  <span className="text-[#FB7185]">→</span> 10.000 TRANSAKSI → {totalCustomers} PROFIL RFM
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="text-[#FB7185]">→</span> 3 KLASTER K-MEANS (SILHOUETTE 0,3554)
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="text-[#FB7185]">→</span> LIVE SUPABASE POSTGRESQL & RUMUS KATEX
                </li>
              </ul>

              <div className="hero-stagger opacity-0 flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onEnterApp("search")}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#9F1239] hover:bg-[#BE123C] text-white text-sm font-bold transition shadow-sm"
                >
                  Mulai Eksplorasi Ranking
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#ch-dial"
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-white/15 hover:border-white/35 text-stone-300 hover:text-white text-sm font-semibold transition"
                >
                  Gulir Eksplorasi
                  <ArrowDown className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Kolom Kanan: Kanvas 3D Tanpa Kotak (Borderless Floating Stage) */}
            <div className="lg:col-span-7 relative">
              <canvas
                ref={heroCanvasRef}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerLeave={() => {
                  onPointerUp();
                  sphereRef.current.hoverYaw = 0;
                  sphereRef.current.hoverPitch = 0;
                }}
                className="w-full h-[380px] sm:h-[470px] lg:h-[520px] block cursor-grab active:cursor-grabbing touch-none"
              />
              <div className="pointer-events-none flex flex-wrap items-center justify-center gap-5 text-[11px] font-mono text-stone-400 -mt-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#34D399]" /> Klaster 1 Loyal (853)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#60A5FA]" /> Klaster 2 Reguler (1.636)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#FB923C]" /> Klaster 3 Berisiko (802)
                </span>
                <span className="text-stone-500">• Seret 360°</span>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================== */}
        {/* CHAPTER 2: KINETIC CLOCKWORK DIAL — SENSITIVITAS PARAMETER b        */}
        {/* =================================================================== */}
        <section
          id="ch-dial"
          ref={dialSecRef}
          className="min-h-[90vh] w-full max-w-[1320px] mx-auto px-5 sm:px-8 py-16 flex items-center border-t border-white/5"
        >
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Kiri: Penjelasan Ringkas Gaya animejs.com */}
            <div className="lg:col-span-4 space-y-5">
              <h2 className="ch-reveal opacity-0 text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.2] text-[#FBBF24]">
                Presisi Normalisasi
                <span className="block">Parameter b</span>
              </h2>

              <p className="ch-reveal opacity-0 text-sm sm:text-[15px] text-stone-400 leading-[1.7]">
                Atur penalti panjang dokumen <i>b</i> dari <span className="font-mono text-stone-200">0.00</span> hingga{" "}
                <span className="font-mono text-stone-200">1.00</span> untuk melihat bagaimana BM25 menyeimbangkan
                profil pendek, sedang, dan panjang.
              </p>

              <div className="ch-reveal opacity-0 w-24 h-px bg-white/15" />

              <ul className="ch-reveal opacity-0 space-y-2.5 font-mono text-xs text-stone-400">
                <li className="flex items-center gap-2">
                  <span className="text-[#FBBF24]">→</span> DEVIASI TURUN 89,46% → 12,54%
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#FBBF24]">→</span> KLASTER LOYAL NAIK 14% → 41%
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#FBBF24]">→</span> TITIK OPTIMAL b = 0,50 (k₁ = 1,5)
                </li>
              </ul>
            </div>

            {/* Tengah: Kinetic SVG Chronograph Dial (Borderless) */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center ch-reveal opacity-0">
              <div className="relative w-[310px] h-[310px] sm:w-[360px] sm:h-[360px]">
                <svg
                  ref={dialSvgRef}
                  viewBox="0 0 360 360"
                  className="w-full h-full overflow-visible"
                >
                  {/* 60 Radial Ticks yang beriak via Anime.js */}
                  {DIAL_TICKS.map((i) => {
                    const ang = (i / 60) * Math.PI * 2 - Math.PI / 2;
                    const isMajor = i % 5 === 0;
                    const r1 = isMajor ? 154 : 160;
                    const r2 = 168;
                    return (
                      <line
                        key={i}
                        x1={180 + Math.cos(ang) * r1}
                        y1={180 + Math.sin(ang) * r1}
                        x2={180 + Math.cos(ang) * r2}
                        y2={180 + Math.sin(ang) * r2}
                        stroke={isMajor ? "#FBBF24" : "#FFFFFF"}
                        strokeOpacity={isMajor ? 0.65 : 0.2}
                        strokeWidth={isMajor ? 1.8 : 1}
                        className="dial-tick origin-center"
                      />
                    );
                  })}

                  {/* Track Cincin Kosong */}
                  <circle cx="180" cy="180" r={rPendek} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                  <circle cx="180" cy="180" r={rSedang} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                  <circle cx="180" cy="180" r={rPanjang} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />

                  {/* 3 Cincin Proporsi Dokumen (Pendek / Sedang / Panjang) */}
                  <circle
                    cx="180"
                    cy="180"
                    r={rPendek}
                    fill="none"
                    stroke="#F43F5E"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={cPendek}
                    strokeDashoffset={cPendek * (1 - dialNums.pendek / 100)}
                    transform="rotate(-90 180 180)"
                    className="transition-all duration-500 ease-out"
                  />
                  <circle
                    cx="180"
                    cy="180"
                    r={rSedang}
                    fill="none"
                    stroke="#60A5FA"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={cSedang}
                    strokeDashoffset={cSedang * (1 - dialNums.sedang / 100)}
                    transform="rotate(-90 180 180)"
                    className="transition-all duration-500 ease-out"
                  />
                  <circle
                    cx="180"
                    cy="180"
                    r={rPanjang}
                    fill="none"
                    stroke="#34D399"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={cPanjang}
                    strokeDashoffset={cPanjang * (1 - dialNums.panjang / 100)}
                    transform="rotate(-90 180 180)"
                    className="transition-all duration-500 ease-out"
                  />

                  {/* Jarum Penunjuk Parameter b */}
                  <g
                    transform={`rotate(${needleAngle} 180 180)`}
                    className="transition-transform duration-500 ease-out"
                  >
                    <line
                      x1="180"
                      y1="180"
                      x2="180"
                      y2="38"
                      stroke="#FBBF24"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeOpacity="0.8"
                    />
                    <circle cx="180" cy="38" r="4" fill="#FBBF24" />
                  </g>
                </svg>

                {/* Readout Tengah Dial */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-stone-400">
                    Okapi BM25
                  </span>
                  <span className="font-mono text-2xl sm:text-3xl font-extrabold text-white mt-0.5 tabular-nums">
                    b = {activeB.b.toFixed(2)}
                  </span>
                  <span className="font-mono text-xs text-[#FBBF24] font-semibold mt-1 tabular-nums">
                    Dev {dialNums.dev.toFixed(2).replace(".", ",")}%
                  </span>
                  <span className="font-mono text-[11px] text-[#34D399] mt-0.5 tabular-nums">
                    NDCG {dialNums.ndcg.toFixed(4).replace(".", ",")}
                  </span>
                </div>
              </div>

              {/* Legenda Ringkas Cincin */}
              <div className="flex items-center gap-4 text-[11px] font-mono text-stone-400 mt-3 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#F43F5E]" /> Pendek {dialNums.pendek}%
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#60A5FA]" /> Sedang {dialNums.sedang}%
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#34D399]" /> Panjang {dialNums.panjang}%
                </span>
              </div>
            </div>

            {/* Kanan: Floating Formula Card + Tick Scrubber (Homage animejs.com) */}
            <div className="lg:col-span-3 space-y-3 ch-reveal opacity-0">
              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 font-mono text-[11.5px] leading-relaxed text-stone-300">
                <div className="text-stone-500 mb-1">// Konfigurasi aktif</div>
                <div>
                  <span className="text-[#60A5FA]">evaluateBM25</span>
                  <span className="text-stone-400">({"{"}</span>
                </div>
                <div className="pl-3">
                  k1: <span className="text-[#FBBF24]">1.5</span>,
                </div>
                <div className="pl-3">
                  b: <span className="text-[#FB7185] font-bold">{activeB.b.toFixed(2)}</span>,
                </div>
                <div className="pl-3">
                  avgdl: <span className="text-[#FBBF24]">{avgDocLength}</span>,
                </div>
                <div className="pl-3">
                  loyalPct: <span className="text-[#34D399]">{dialNums.loyal}%</span>,
                </div>
                <div className="pl-3">
                  ndcg10: <span className="text-[#34D399]">{dialNums.ndcg.toFixed(4)}</span>
                </div>
                <div className="text-stone-400">{"})"}</div>
              </div>

              {/* Scrubber Interaktif Parameter b */}
              <div className="rounded-xl bg-white/[0.04] border border-white/10 p-1.5 grid grid-cols-5 gap-1">
                {B_STEPS.map((st, idx) => {
                  const active = idx === bIdx;
                  return (
                    <button
                      key={st.label}
                      type="button"
                      onClick={() => setBIdx(idx)}
                      className={`py-1.5 rounded-lg font-mono text-[11px] font-bold transition ${
                        active
                          ? st.b === 0.5
                            ? "bg-[#34D399] text-[#141212]"
                            : "bg-[#FBBF24] text-[#141212]"
                          : "text-stone-400 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-stone-400 leading-relaxed">{activeB.note}</p>
            </div>
          </div>
        </section>

        {/* =================================================================== */}
        {/* CHAPTER 3: BORDERLESS ECHARTS — KOMPARASI KINERJA IR TOP-10         */}
        {/* =================================================================== */}
        <section
          id="ch-chart"
          ref={chartSecRef}
          className="min-h-[85vh] w-full max-w-[1320px] mx-auto px-5 sm:px-8 py-16 flex items-center border-t border-white/5"
        >
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-4 space-y-5">
              <h2 className="ch-reveal opacity-0 text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.2] text-[#34D399]">
                Terbukti Unggul
                <span className="block">di 10 Kueri Uji</span>
              </h2>

              <p className="ch-reveal opacity-0 text-sm sm:text-[15px] text-stone-400 leading-[1.7]">
                Evaluasi deterministik pada tiga metrik utama Information Retrieval menunjukkan
                lonjakan konsisten saat normalisasi panjang <i>b</i> disetel ke <b className="text-white">0,50</b>.
              </p>

              <div className="ch-reveal opacity-0 w-24 h-px bg-white/15" />

              <ul className="ch-reveal opacity-0 space-y-2.5 font-mono text-xs text-stone-400">
                <li className="flex items-center gap-2">
                  <span className="text-[#34D399]">→</span> PRECISION@10: 0,80 → 1,00
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#34D399]">→</span> MAP@10: 0,73 → 1,00
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#34D399]">→</span> NDCG@10: 0,5921 → 0,8878
                </li>
              </ul>

              <div className="ch-reveal opacity-0 pt-2">
                <button
                  type="button"
                  onClick={() => onEnterApp("analytics")}
                  className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#34D399] hover:text-emerald-300 transition"
                >
                  BUKA ANALITIK VISUAL LENGKAP
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Kanan: ECharts Transparan Tanpa Kotak */}
            <div className="lg:col-span-8 ch-reveal opacity-0">
              <div ref={echartElRef} className="w-full h-[340px] sm:h-[390px]" />
            </div>
          </div>
        </section>

        {/* =================================================================== */}
        {/* CHAPTER 4: 4 MODUL LANGSUNG KLIK + TIM KELOMPOK 8 + CLOSING CTA     */}
        {/* =================================================================== */}
        <section
          id="ch-modules"
          ref={modulesSecRef}
          className="w-full max-w-[1320px] mx-auto px-5 sm:px-8 py-16 border-t border-white/5 space-y-12"
        >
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
                className="ch-reveal opacity-0 group text-left rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 hover:border-[#FB7185]/45 p-5 flex flex-col justify-between gap-4 transition"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Icon className="w-4 h-4 text-[#FB7185]" />
                    <span className="font-mono text-[11px] text-stone-500">{num}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white group-hover:text-[#FB7185] transition">
                    {title}
                  </h3>
                  <p className="text-xs text-stone-400 leading-relaxed">{desc}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#FB7185]">
                  Buka Modul
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </button>
            ))}
          </div>

          {/* Tim Peneliti + Final CTA */}
          <div className="ch-reveal opacity-0 flex flex-col lg:flex-row lg:items-end justify-between gap-8 pt-6 border-t border-white/10">
            <div className="space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-widest text-stone-500">
                Tim Pengembang • Kelompok 8 • S1 PTI UNESA
              </p>
              <div className="flex flex-wrap gap-2 text-xs">
                {TEAM_MEMBERS.map((name) => (
                  <span
                    key={name}
                    className="px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-stone-200 font-medium"
                  >
                    {name}
                  </span>
                ))}
              </div>
              <p className="text-xs text-stone-500">
                Dosen Pengampu: <span className="text-stone-300 font-medium">Muhammad Sonhaji Akbar, S.Pd., M.Kom.</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => onEnterApp("search")}
              className="shrink-0 inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#9F1239] hover:bg-[#BE123C] text-white text-sm font-extrabold transition shadow-sm"
            >
              Masuk ke Workspace Komparasi
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/5 py-5">
        <div className="w-full max-w-[1320px] mx-auto px-5 sm:px-8 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-stone-500">
          <span>STKI Kelompok 8 • S1 Pendidikan Teknologi Informasi, Universitas Negeri Surabaya</span>
          <span>TF-IDF + Cosine vs Okapi BM25 • 3.291 Profil</span>
        </div>
      </footer>
    </div>
  );
}
