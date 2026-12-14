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
    color: "#D95F02",
    pendek: 87,
    sedang: 11,
    panjang: 2,
    deviation: 89.46,
    ndcg: 0.5921,
    p10: 0.8,
    loyal: 14,
    // Parameter bentuk 3D Sphere saat model ini dipilih
    sphereScale: 0.82,
    clusterSpread: 0.52,
    ringTilt: 0.68,
    note: "Dominasi kuat dokumen pendek (87%) akibat normalisasi vektor L2.",
  },
  {
    id: "bm25_75",
    label: "BM25 (b=0,75)",
    color: "#7570B3",
    pendek: 55,
    sedang: 41,
    panjang: 4,
    deviation: 27.12,
    ndcg: 0.8036,
    p10: 0.92,
    loyal: 24,
    sphereScale: 0.94,
    clusterSpread: 0.78,
    ringTilt: 0.42,
    note: "Bias panjang berkurang tajam, namun profil panjang masih kurang terwakili.",
  },
  {
    id: "bm25_50",
    label: "BM25 (b=0,50)*",
    color: "#1B9E77",
    pendek: 36,
    sedang: 42,
    panjang: 22,
    deviation: 12.54,
    ndcg: 0.8878,
    p10: 1.0,
    loyal: 41,
    sphereScale: 1.06,
    clusterSpread: 1.0,
    ringTilt: 0.24,
    note: "Titik keseimbangan optimal: deviasi terendah sekaligus mengangkat segmen Loyal.",
  },
];

const TEAM_MEMBERS = [
  "Mochammad Zakky Wildan Firdaus",
  "Dennis Kiftirul Aziz",
  "Rania Devi Vianitasari",
  "Sathiul Inayah",
];

// Pembangkit deterministik 108 partikel 3D untuk 3 klaster K-Means pada panggung Hero
function generateOrbitalNodes() {
  const nodes = [];
  const centers = [
    { cid: 1, color: "#4ADE80", cx: -0.62, cy: 0.28, cz: 0.22 }, // Loyal
    { cid: 2, color: "#60A5FA", cx: 0.58, cy: 0.34, cz: -0.18 }, // Reguler
    { cid: 3, color: "#FB923C", cx: 0.04, cy: -0.62, cz: 0.14 }, // Berisiko
  ];
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (const c of centers) {
    for (let i = 0; i < 36; i++) {
      const u = rand() * Math.PI * 2;
      const v = Math.acos(2 * rand() - 1);
      const r = 0.16 + rand() * 0.36;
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

const ORBITAL_DATA = generateOrbitalNodes();
const GRID_COLS = 12;
const GRID_ROWS = 6;
const GRID_DOTS = Array.from({ length: GRID_COLS * GRID_ROWS }, (_, i) => i);

function project3DPoint(x, y, z, yaw, pitch, cx, cy, scale) {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const y2 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;

  const dist = 3.4;
  const persp = dist / (dist - z2);
  return {
    sx: cx + x1 * scale * persp,
    sy: cy - y2 * scale * persp,
    depth: z2,
    persp,
  };
}

// Efek 3D Tilt halus saat kursor melintas di atas kartu
function applyCardTilt(e) {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  const px = (e.clientX - rect.left) / rect.width - 0.5;
  const py = (e.clientY - rect.top) / rect.height - 0.5;
  el.style.transform = `perspective(900px) rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(px * 7).toFixed(2)}deg) translateY(-3px)`;
}

function resetCardTilt(e) {
  e.currentTarget.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)";
}

export default function LandingView({ onEnterApp, stats }) {
  const [previewId, setPreviewId] = useState("bm25_50");
  const [tweenVals, setTweenVals] = useState({
    deviation: 12.54,
    ndcg: 0.8878,
    p10: 1.0,
    loyal: 41,
  });
  const [proofNums, setProofNums] = useState({
    devEnd: 0,
    ndcg: 0,
    loyalEnd: 0,
    sil: 0,
  });

  const heroRef = useRef(null);
  const gridRef = useRef(null);
  const proofRef = useRef(null);
  const flowRef = useRef(null);
  const canvasRef = useRef(null);

  // State animasi 3D yang dikendalikan langsung oleh Anime.js
  const sphereStateRef = useRef({
    scale: 0.25,
    spread: 0.35,
    ringTilt: 0.24,
    pulse: 0,
    yaw: 0.4,
    pitch: 0.28,
    targetYawOffset: 0,
    targetPitchOffset: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const prevMetricRef = useRef({
    deviation: 12.54,
    ndcg: 0.8878,
    p10: 1.0,
    loyal: 41,
  });

  const activePreview =
    PREVIEW_MODELS.find((m) => m.id === previewId) || PREVIEW_MODELS[2];

  // =========================================================================
  // 1. ANIME.JS TIMELINE: KINETIC HERO REVEAL + SVG LINE DRAWING + DOT GRID
  // =========================================================================
  useEffect(() => {
    if (!heroRef.current) return;

    const words = heroRef.current.querySelectorAll(".lp-word");
    const fades = heroRef.current.querySelectorAll(".lp-fade");
    const underlinePath = heroRef.current.querySelector(".lp-svg-underline");

    const tl = anime.timeline({ autoplay: true });

    tl.add({
      targets: words,
      translateY: ["115%", "0%"],
      opacity: [0, 1],
      duration: 780,
      delay: anime.stagger(55),
      easing: "easeOutExpo",
    }).add(
      {
        targets: fades,
        translateY: [18, 0],
        opacity: [0, 1],
        duration: 640,
        delay: anime.stagger(75),
        easing: "easeOutExpo",
      },
      "-=480"
    );

    if (underlinePath) {
      tl.add(
        {
          targets: underlinePath,
          strokeDashoffset: [anime.setDashoffset, 0],
          duration: 850,
          easing: "easeInOutSine",
        },
        "-=520"
      );
    }

    // Staggered Dot-Grid Ripple khas animejs.com
    let gridAnim = null;
    if (gridRef.current) {
      const dots = gridRef.current.querySelectorAll(".lp-grid-dot");
      gridAnim = anime({
        targets: dots,
        scale: [
          { value: 0.35, easing: "easeOutSine", duration: 600 },
          { value: 1.15, easing: "easeInOutQuad", duration: 1100 },
          { value: 0.55, easing: "easeInOutSine", duration: 900 },
        ],
        opacity: [
          { value: 0.18, duration: 600 },
          { value: 0.62, duration: 1100 },
          { value: 0.22, duration: 900 },
        ],
        delay: anime.stagger(90, { grid: [GRID_COLS, GRID_ROWS], from: "center" }),
        loop: true,
        direction: "alternate",
      });
    }

    // Morph awal 3D sphere dari kecil ke penuh saat halaman terbuka
    const entrySphereAnim = anime({
      targets: sphereStateRef.current,
      scale: activePreview.sphereScale,
      spread: activePreview.clusterSpread,
      ringTilt: activePreview.ringTilt,
      duration: 1250,
      easing: "easeOutElastic(1, .65)",
    });

    return () => {
      tl.pause();
      if (gridAnim) gridAnim.pause();
      entrySphereAnim.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // =========================================================================
  // 2. ANIME.JS MORPHING 3D SPHERE + TWEEN ANGKA SAAT GANTI MODEL PREVIEW
  // =========================================================================
  useEffect(() => {
    const morphAnim = anime({
      targets: sphereStateRef.current,
      scale: activePreview.sphereScale,
      spread: activePreview.clusterSpread,
      ringTilt: activePreview.ringTilt,
      duration: 920,
      easing: "easeOutElastic(1, .7)",
    });

    // Ripple 2D dot grid setiap ganti model
    if (gridRef.current) {
      const dots = gridRef.current.querySelectorAll(".lp-grid-dot");
      anime({
        targets: dots,
        translateY: [
          { value: -6, duration: 280, easing: "easeOutQuad" },
          { value: 0, duration: 520, easing: "easeOutElastic(1, .6)" },
        ],
        delay: anime.stagger(28, { grid: [GRID_COLS, GRID_ROWS], from: "center" }),
      });
    }

    const animObj = { ...prevMetricRef.current };
    const numAnim = anime({
      targets: animObj,
      deviation: activePreview.deviation,
      ndcg: activePreview.ndcg,
      p10: activePreview.p10,
      loyal: activePreview.loyal,
      duration: 620,
      easing: "easeOutExpo",
      update: () => {
        setTweenVals({
          deviation: Number(animObj.deviation.toFixed(2)),
          ndcg: Number(animObj.ndcg.toFixed(4)),
          p10: Number(animObj.p10.toFixed(2)),
          loyal: Math.round(animObj.loyal),
        });
      },
      complete: () => {
        prevMetricRef.current = {
          deviation: activePreview.deviation,
          ndcg: activePreview.ndcg,
          p10: activePreview.p10,
          loyal: activePreview.loyal,
        };
      },
    });

    return () => {
      morphAnim.pause();
      numAnim.pause();
    };
  }, [activePreview]);

  // =========================================================================
  // 3. INTERACTIVE 3D WIREFRAME SPHERE + K-MEANS ORBITAL CANVAS (60 FPS)
  // =========================================================================
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let frameId;
    let time = 0;

    const render = () => {
      time += 0.014;
      const st = sphereStateRef.current;
      if (!st.dragging) {
        st.yaw += 0.0055;
      }

      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth || 520;
      const height = canvas.clientHeight || 290;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Latar panggung 3D bernuansa obsidian-burgundy kontras tinggi
      const bgGrad = ctx.createRadialGradient(
        width * 0.52,
        height * 0.45,
        12,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.72
      );
      bgGrad.addColorStop(0, "#2B141C");
      bgGrad.addColorStop(0.55, "#191516");
      bgGrad.addColorStop(1, "#121010");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const baseRadius = Math.min(width, height) * 0.37 * st.scale;
      const yaw = st.yaw + st.targetYawOffset;
      const pitch = st.pitch + st.targetPitchOffset + Math.sin(time * 0.8) * 0.06;

      // A. Gambar 3D Wireframe Sphere (latitude & longitude rings khas animejs.com)
      ctx.lineWidth = 1;
      const latAngles = [-0.75, -0.35, 0, 0.35, 0.75];
      for (const lat of latAngles) {
        const rLat = Math.cos(lat);
        const yLat = Math.sin(lat);
        ctx.beginPath();
        for (let step = 0; step <= 48; step++) {
          const lon = (step / 48) * Math.PI * 2;
          const p = project3DPoint(
            rLat * Math.cos(lon),
            yLat,
            rLat * Math.sin(lon),
            yaw,
            pitch,
            cx,
            cy,
            baseRadius
          );
          if (step === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.strokeStyle = lat === 0 ? "rgba(251, 113, 133, 0.32)" : "rgba(255, 255, 255, 0.09)";
        ctx.stroke();
      }

      for (let m = 0; m < 6; m++) {
        const lon = (m / 6) * Math.PI;
        ctx.beginPath();
        for (let step = 0; step <= 48; step++) {
          const theta = (step / 48) * Math.PI * 2;
          const x = Math.cos(theta) * Math.cos(lon);
          const y = Math.sin(theta);
          const z = Math.cos(theta) * Math.sin(lon);
          const p = project3DPoint(x, y, z, yaw, pitch, cx, cy, baseRadius);
          if (step === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
        ctx.stroke();
      }

      // B. Cincin Orbital Miring (reaktif terhadap parameter b)
      ctx.beginPath();
      for (let step = 0; step <= 64; step++) {
        const ang = (step / 64) * Math.PI * 2;
        const ox = Math.cos(ang) * 1.28;
        const oy = Math.sin(ang) * Math.sin(st.ringTilt) * 1.28;
        const oz = Math.sin(ang) * Math.cos(st.ringTilt) * 1.28;
        const p = project3DPoint(ox, oy, oz, yaw * 1.2, pitch, cx, cy, baseRadius);
        if (step === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.strokeStyle = "rgba(253, 230, 138, 0.38)";
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // C. Proyeksi & Urutkan Kedalaman 108 Partikel Klaster K-Means 3D
      const projected = ORBITAL_DATA.nodes.map((node) => {
        const wobble = Math.sin(time * 1.8 + node.phase) * 0.045;
        const px = node.bx * st.spread + wobble;
        const py = node.by * st.spread + Math.cos(time * 1.5 + node.phase) * 0.045;
        const pz = node.bz * st.spread;
        return {
          ...node,
          ...project3DPoint(px, py, pz, yaw, pitch, cx, cy, baseRadius),
        };
      });
      projected.sort((a, b) => a.depth - b.depth);

      for (const pt of projected) {
        const alpha = Math.max(0.28, Math.min(0.95, 0.55 + pt.depth * 0.32));
        const rad = Math.max(1.3, pt.size * pt.persp);
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, rad, 0, Math.PI * 2);
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // D. 3 Centroid Beacon Berdenyut + Garis Koneksi Pusat
      const projCenters = ORBITAL_DATA.centers.map((c) => ({
        ...c,
        ...project3DPoint(
          c.cx * st.spread,
          c.cy * st.spread,
          c.cz * st.spread,
          yaw,
          pitch,
          cx,
          cy,
          baseRadius
        ),
      }));

      ctx.beginPath();
      ctx.moveTo(projCenters[0].sx, projCenters[0].sy);
      ctx.lineTo(projCenters[1].sx, projCenters[1].sy);
      ctx.lineTo(projCenters[2].sx, projCenters[2].sy);
      ctx.closePath();
      ctx.strokeStyle = "rgba(253, 230, 138, 0.26)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);

      for (const c of projCenters) {
        const halo = 7 + Math.sin(time * 3 + c.cid) * 2.5;
        ctx.beginPath();
        ctx.arc(c.sx, c.sy, halo, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(244, 63, 94, 0.22)";
        ctx.fill();

        const s = 4.5;
        ctx.strokeStyle = "#FDE68A";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(c.sx - s, c.sy - s);
        ctx.lineTo(c.sx + s, c.sy + s);
        ctx.moveTo(c.sx + s, c.sy - s);
        ctx.lineTo(c.sx - s, c.sy + s);
        ctx.stroke();
      }

      frameId = requestAnimationFrame(render);
    };

    frameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frameId);
  }, []);

  // =========================================================================
  // 4. SCROLL-TRIGGERED ANIME.JS: COUNT-UP BUKTI EMPIRIS & 3D CARD STAGGER
  // =========================================================================
  useEffect(() => {
    const cleanups = [];

    if (proofRef.current) {
      const el = proofRef.current;
      const ioProof = new IntersectionObserver(
        (entries) => {
          if (!entries[0]?.isIntersecting) return;
          ioProof.disconnect();

          const countObj = { devEnd: 89.46, ndcg: 0, loyalEnd: 14, sil: 0 };
          const cAnim = anime({
            targets: countObj,
            devEnd: 12.54,
            ndcg: 0.8878,
            loyalEnd: 41,
            sil: 0.3554,
            duration: 1350,
            easing: "easeOutExpo",
            update: () => {
              setProofNums({
                devEnd: Number(countObj.devEnd.toFixed(2)),
                ndcg: Number(countObj.ndcg.toFixed(4)),
                loyalEnd: Math.round(countObj.loyalEnd),
                sil: Number(countObj.sil.toFixed(4)),
              });
            },
          });
          cleanups.push(() => cAnim.pause());
        },
        { threshold: 0.3 }
      );
      ioProof.observe(el);
      cleanups.push(() => ioProof.disconnect());
    }

    if (flowRef.current) {
      const el = flowRef.current;
      const cards = el.querySelectorAll(".lp-3d-card");
      const line = el.querySelector(".lp-flow-line");

      const ioFlow = new IntersectionObserver(
        (entries) => {
          if (!entries[0]?.isIntersecting) return;
          ioFlow.disconnect();

          const cardAnim = anime({
            targets: cards,
            translateY: [28, 0],
            rotateX: [16, 0],
            opacity: [0, 1],
            delay: anime.stagger(85),
            duration: 780,
            easing: "easeOutExpo",
          });
          cleanups.push(() => cardAnim.pause());

          if (line) {
            const lineAnim = anime({
              targets: line,
              strokeDashoffset: [anime.setDashoffset, 0],
              duration: 1200,
              easing: "easeInOutQuad",
            });
            cleanups.push(() => lineAnim.pause());
          }
        },
        { threshold: 0.18 }
      );
      ioFlow.observe(el);
      cleanups.push(() => ioFlow.disconnect());
    }

    return () => cleanups.forEach((fn) => fn());
  }, []);

  // Pointer drag / hover interaksi untuk 3D Sphere Canvas
  const handleCanvasPointerDown = (e) => {
    sphereStateRef.current.dragging = true;
    sphereStateRef.current.lastX = e.clientX;
    sphereStateRef.current.lastY = e.clientY;
  };

  const handleCanvasPointerMove = (e) => {
    const st = sphereStateRef.current;
    if (st.dragging) {
      const dx = e.clientX - st.lastX;
      const dy = e.clientY - st.lastY;
      st.lastX = e.clientX;
      st.lastY = e.clientY;
      st.yaw += dx * 0.01;
      st.pitch = Math.max(-1.2, Math.min(1.2, st.pitch + dy * 0.01));
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    st.targetYawOffset = nx * 0.45;
    st.targetPitchOffset = ny * 0.35;
  };

  const handleCanvasPointerUp = () => {
    sphereStateRef.current.dragging = false;
  };

  const totalCustomers = stats?.totalCustomers
    ? stats.totalCustomers.toLocaleString("id-ID")
    : "3.291";
  const avgDocLength = stats?.avgDocLength ?? 21.27;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1C1917] overflow-x-hidden">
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
        {/* SECTION 1: KINETIC HERO + 3D ORBITAL STAGE + STAGGERED DOT GRID */}
        <section className="relative w-full max-w-[1280px] mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
          {/* Background Anime.js Staggered 2D Dot-Grid Ripple */}
          <div
            ref={gridRef}
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-6 hidden lg:grid grid-cols-12 gap-5 opacity-60 -z-0"
          >
            {GRID_DOTS.map((i) => (
              <span
                key={i}
                className="lp-grid-dot w-1.5 h-1.5 rounded-full bg-[#9F1239]/50 block"
              />
            ))}
          </div>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Kolom Kiri: Split-Word Kinetic Headline + SVG Line Draw + Primary CTA */}
            <div className="lg:col-span-6 space-y-5">
              <div className="lp-fade opacity-0 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 border border-rose-200/90 text-[#9F1239] text-[11px] font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Sistem Temu Kembali Informasi • Profil Pelanggan E-Commerce
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#1C1917] tracking-tight leading-[1.15]">
                <span className="inline-block overflow-hidden align-bottom mr-2">
                  <span className="lp-word inline-block opacity-0">Uji</span>
                </span>
                <span className="inline-block overflow-hidden align-bottom mr-2">
                  <span className="lp-word inline-block opacity-0">Akurasi</span>
                </span>
                <span className="relative inline-block mr-2">
                  <span className="inline-block overflow-hidden align-bottom">
                    <span className="lp-word inline-block opacity-0 text-[#9F1239]">
                      TF-IDF vs Okapi BM25
                    </span>
                  </span>
                  <svg
                    viewBox="0 0 320 14"
                    fill="none"
                    aria-hidden="true"
                    className="w-full h-3 -mt-1 block"
                  >
                    <path
                      d="M4 10 C82 2, 215 2, 316 9"
                      stroke="#9F1239"
                      strokeWidth="3"
                      strokeLinecap="round"
                      className="lp-svg-underline"
                    />
                  </svg>
                </span>
                <span className="inline-block overflow-hidden align-bottom mr-2">
                  <span className="lp-word inline-block opacity-0">Berbasis</span>
                </span>
                <span className="inline-block overflow-hidden align-bottom">
                  <span className="lp-word inline-block opacity-0">Klaster K-Means</span>
                </span>
              </h1>

              <p className="lp-fade opacity-0 text-sm sm:text-[15px] text-[#57534E] leading-relaxed max-w-xl">
                Bandingkan pemeringkatan <b className="text-[#1C1917]">{totalCustomers} profil pelanggan</b> secara
                real-time, atur parameter normalisasi panjang <i>b</i> dan saturasi <i>k₁</i>, serta audit
                kontribusi setiap token kueri secara transparan langsung dari database PostgreSQL.
              </p>

              {/* Click-Through CTA Kontras Tinggi + Sekunder Ringan */}
              <div className="lp-fade opacity-0 flex flex-wrap items-center gap-3 pt-1">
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
              <div className="lp-fade opacity-0 flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-[#57534E]">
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

            {/* Kolom Kanan: 3D Kinetic Orbital Sphere + Interactive Model Morphing Stage */}
            <div className="lg:col-span-6 lp-fade opacity-0">
              <div className="rounded-2xl overflow-hidden border border-stone-200/90 bg-white shadow-sm">
                {/* Panggung 3D Interaktif */}
                <div className="relative">
                  <canvas
                    ref={canvasRef}
                    onPointerDown={handleCanvasPointerDown}
                    onPointerMove={handleCanvasPointerMove}
                    onPointerUp={handleCanvasPointerUp}
                    onPointerLeave={() => {
                      handleCanvasPointerUp();
                      sphereStateRef.current.targetYawOffset = 0;
                      sphereStateRef.current.targetPitchOffset = 0;
                    }}
                    className="w-full h-[250px] sm:h-[275px] block cursor-grab active:cursor-grabbing touch-none"
                  />

                  <div className="pointer-events-none absolute top-3 left-3.5 right-3.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/45 backdrop-blur-sm border border-white/10 text-[10.5px] font-mono text-rose-100">
                      <span className="w-2 h-2 rounded-full bg-[#4ADE80] animate-pulse" />
                      3D K-Means Orbital • Seret untuk putar
                    </span>
                    <span className="px-2 py-1 rounded-lg bg-black/45 backdrop-blur-sm border border-white/10 text-[10px] font-mono text-stone-200">
                      avgdl = {avgDocLength}
                    </span>
                  </div>

                  <div className="pointer-events-none absolute bottom-2.5 left-3.5 flex items-center gap-3 text-[10px] font-mono text-stone-300">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[#4ADE80]" /> K1 Loyal
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[#60A5FA]" /> K2 Reguler
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[#FB923C]" /> K3 Berisiko
                    </span>
                  </div>
                </div>

                {/* Panel Kontrol Interaktif "Try Before You Buy" */}
                <div className="p-4 sm:p-5 space-y-3.5">
                  <div className="grid grid-cols-3 gap-1.5 bg-stone-100 p-1 rounded-xl border border-stone-200/80">
                    {PREVIEW_MODELS.map((m) => {
                      const active = m.id === previewId;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPreviewId(m.id)}
                          className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold transition text-center ${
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

                  {/* Stacked Bar Proporsi Panjang */}
                  <div className="space-y-1.5">
                    <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-stone-100">
                      <div
                        style={{ width: `${activePreview.pendek}%` }}
                        className="bg-amber-600 h-full transition-all duration-500 ease-out"
                      />
                      <div
                        style={{ width: `${activePreview.sedang}%` }}
                        className="bg-[#1D4ED8] h-full transition-all duration-500 ease-out"
                      />
                      <div
                        style={{ width: `${activePreview.panjang}%` }}
                        className="bg-[#9F1239] h-full transition-all duration-500 ease-out"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#57534E] tabular-nums">
                      <span>
                        Pendek <b className="text-[#1C1917]">{activePreview.pendek}%</b>
                      </span>
                      <span>
                        Sedang <b className="text-[#1C1917]">{activePreview.sedang}%</b>
                      </span>
                      <span>
                        Panjang <b className="text-[#1C1917]">{activePreview.panjang}%</b>
                      </span>
                    </div>
                  </div>

                  {/* 4 Angka Kunci Ter-tween Anime.js */}
                  <div className="grid grid-cols-4 gap-2 text-center">
                    {[
                      { label: "Deviasi", val: `${tweenVals.deviation.toFixed(2).replace(".", ",")}%`, accent: activePreview.color },
                      { label: "NDCG@10", val: tweenVals.ndcg.toFixed(4).replace(".", ","), accent: "#1C1917" },
                      { label: "P@10", val: tweenVals.p10.toFixed(2).replace(".", ","), accent: "#1C1917" },
                      { label: "Loyal", val: `${tweenVals.loyal}%`, accent: "#15803D" },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-xl bg-[#FAF9F6] border border-stone-200/90 px-2 py-2"
                      >
                        <span className="block text-[10px] font-medium text-[#57534E]">
                          {item.label}
                        </span>
                        <span
                          className="block font-mono font-extrabold text-xs sm:text-sm mt-0.5 tabular-nums"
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
          </div>
        </section>

        {/* SECTION 2: SCROLL-TRIGGERED COUNT-UP EMPIRICAL PROOF STRIP */}
        <section
          id="ringkasan"
          ref={proofRef}
          className="border-y border-stone-200/90 bg-white/90 py-8"
        >
          <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {[
                {
                  value: `89,46% → ${proofNums.devEnd.toFixed(2).replace(".", ",")}%`,
                  label: "Penurunan Total Deviasi",
                  sub: "Bias panjang dokumen ditekan 86% oleh BM25 (b=0,50)",
                },
                {
                  value: proofNums.ndcg.toFixed(4).replace(".", ","),
                  label: "Skor NDCG@10 Optimal",
                  sub: "Precision@10 1,0000 & MAP@10 1,0000 pada 10 kueri uji",
                },
                {
                  value: `14% → ${proofNums.loyalEnd}%`,
                  label: "Keterwakilan Klaster Loyal",
                  sub: "Pelanggan bernilai tinggi tidak lagi tergeser dokumen pendek",
                },
                {
                  value: `Silhouette ${proofNums.sil.toFixed(4).replace(".", ",")}`,
                  label: "3 Klaster RFM K-Means",
                  sub: "DBI 0,9879 • 853 Loyal, 1.636 Reguler, 802 Berisiko",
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

        {/* SECTION 3: ALUR SISTEM & 4 MODUL (3D PERSPECTIVE REVEAL + HOVER TILT) */}
        <section
          id="alur"
          ref={flowRef}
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

          {/* 3 Tahap Alur Metodologi + Garis Konektor SVG Anime.js */}
          <div className="relative">
            <svg
              viewBox="0 0 1000 24"
              fill="none"
              aria-hidden="true"
              className="hidden md:block absolute top-11 left-12 right-12 w-[calc(100%-6rem)] h-6 pointer-events-none"
            >
              <path
                d="M0 12 L1000 12"
                stroke="#F43F5E"
                strokeOpacity="0.35"
                strokeWidth="2"
                strokeDasharray="6 6"
                className="lp-flow-line"
              />
            </svg>

            <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-4">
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
                <div
                  key={step}
                  onMouseMove={applyCardTilt}
                  onMouseLeave={resetCardTilt}
                  className="lp-3d-card opacity-0 bento-card p-5 space-y-2.5 bg-white transition-transform duration-200 will-change-transform"
                >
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
          </div>

          {/* 4 Kartu Modul Langsung Klik dengan 3D Tilt */}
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
                onMouseMove={applyCardTilt}
                onMouseLeave={resetCardTilt}
                className="lp-3d-card opacity-0 bento-card bento-card-interactive p-4 text-left flex flex-col justify-between gap-3 bg-white group transition-transform duration-200 will-change-transform"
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

        {/* SECTION 4: TIM PENELITI (TRUST SIGNAL) + CLOSING CTA */}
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
          <div className="rounded-2xl bg-gradient-to-br from-[#1C1917] via-[#2B141C] to-[#881337] text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-5 shadow-sm">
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
