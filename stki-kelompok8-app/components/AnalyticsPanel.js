"use client";

import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import {
  Play,
  Pause,
  Box,
  BarChart3,
  TrendingUp,
  Info,
  Crosshair,
} from "lucide-react";

// Pewarnaan Klaster K-Means disamakan persis dengan Gambar 2 Artikel JDMSI (Matplotlib tab10)
const CLUSTER_STYLE = {
  1: {
    name: "Klaster 1 (Loyal / High-Value)",
    short: "Loyal",
    color: "#2CA02C",
    pill: "bg-green-50 text-[#1E7E1E] border-green-300",
  },
  2: {
    name: "Klaster 2 (Reguler / Aktif)",
    short: "Reguler",
    color: "#1F77B4",
    pill: "bg-sky-50 text-[#155A8A] border-sky-300",
  },
  3: {
    name: "Klaster 3 (Berisiko / Dorman)",
    short: "Berisiko",
    color: "#FF7F0E",
    pill: "bg-orange-50 text-[#C25E00] border-orange-300",
  },
};

// Pewarnaan Model disamakan persis dengan Gambar 6 Artikel JDMSI
const MODEL_COLORS = {
  baseline: "#7F7F7F",
  tfidf: "#D95F02",
  bm25_75: "#7570B3",
  bm25_50: "#1B9E77",
};

// Pewarnaan Kurva Sensitivitas disamakan persis dengan Gambar 7 Artikel JDMSI
const CURVE_COLORS = {
  pendek: "#E7298A",
  sedang: "#386CB0",
  panjang: "#1B9E77",
  deviation: "#D95F02",
};

const VIEW_PRESETS = [
  { id: "3d", label: "3D Bebas", yaw: 0.65, pitch: 0.42 },
  { id: "fm", label: "F × M (Artikel)", yaw: 0, pitch: 0 },
  { id: "rf", label: "R × F", yaw: -Math.PI / 2, pitch: 0 },
  { id: "rm", label: "R × M", yaw: 0, pitch: Math.PI / 2 },
];

function project3D(x, y, z, yaw, pitch, width, height, scale) {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const y2 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;

  const camDist = 3.8;
  const persp = camDist / (camDist - z2);
  return {
    sx: width / 2 + x1 * scale * persp,
    sy: height / 2 - y2 * scale * persp,
    depth: z2,
    persp,
  };
}

export default function AnalyticsPanel() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const canvasRef = useRef(null);
  const projectedRef = useRef([]);
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });

  const [rotation, setRotation] = useState({ yaw: 0.65, pitch: 0.42 });
  const [activeView, setActiveView] = useState("3d");
  const [autoRotate, setAutoRotate] = useState(true);
  const [showCentroids, setShowCentroids] = useState(true);
  const [visibleClusters, setVisibleClusters] = useState({ 1: true, 2: true, 3: true });
  const [hoveredPoint, setHoveredPoint] = useState(null);

  // Toggle Grafik 2: Tampilan identik Artikel (Grouped Bar) vs Deviasi vs Baseline
  const [lengthChartMode, setLengthChartMode] = useState("article");

  // Titik aktif pada Kurva Sensitivitas b (default b = 0.50)
  const [activeBIdx, setActiveBIdx] = useState(2);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/analytics");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat data analitik.");
      setData(json);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  useEffect(() => {
    if (!autoRotate || !data) return;
    let frameId;
    const tick = () => {
      if (!dragRef.current.active) {
        setRotation((prev) => ({ ...prev, yaw: prev.yaw + 0.004 }));
      }
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [autoRotate, data]);

  const normalizedPoints = useMemo(() => {
    if (!data?.rfmPoints || !data?.bounds) return [];
    const { maxR, maxF, maxM } = data.bounds;
    return data.rfmPoints.map((pt) => ({
      ...pt,
      nx: (pt.r / (maxR || 1)) * 1.7 - 0.85,
      ny: (pt.f / (maxF || 1)) * 1.7 - 0.85,
      nz: (pt.m / (maxM || 1)) * 1.7 - 0.85,
    }));
  }, [data]);

  const normalizedCentroids = useMemo(() => {
    if (!data?.centroids || !data?.bounds) return [];
    const { maxR, maxF, maxM } = data.bounds;
    return [1, 2, 3].map((cid) => {
      const c = data.centroids[cid];
      return {
        cid,
        ...c,
        nx: (c.meanR / (maxR || 1)) * 1.7 - 0.85,
        ny: (c.meanF / (maxF || 1)) * 1.7 - 0.85,
        nz: (c.meanM / (maxM || 1)) * 1.7 - 0.85,
      };
    });
  }, [data]);

  // Render Kanvas 3D dengan latar kertas putih bersih (Academic Paper Ink + Gambar 2 Artikel)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 640;
    const height = canvas.clientHeight || 400;

    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, "#FFFFFF");
    bg.addColorStop(1, "#FAF9F6");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const scale = Math.min(width, height) * 0.39;
    const { yaw, pitch } = rotation;

    const b = 0.85;
    const corners = [
      [-b, -b, -b], [b, -b, -b], [b, b, -b], [-b, b, -b],
      [-b, -b, b], [b, -b, b], [b, b, b], [-b, b, b],
    ];
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];
    const projCorners = corners.map(([x, y, z]) =>
      project3D(x, y, z, yaw, pitch, width, height, scale)
    );

    ctx.strokeStyle = "#E7E5E4";
    ctx.lineWidth = 1;
    for (const [i, j] of edges) {
      ctx.beginPath();
      ctx.moveTo(projCorners[i].sx, projCorners[i].sy);
      ctx.lineTo(projCorners[j].sx, projCorners[j].sy);
      ctx.stroke();
    }

    // Sumbu RFM
    const origin = projCorners[0];
    const axes = [
      { to: projCorners[1], label: "Recency (Hari)", color: "#78716C" },
      { to: projCorners[3], label: "Frequency (Transaksi)", color: "#1F77B4" },
      { to: projCorners[4], label: "Monetary (₹)", color: "#9F1239" },
    ];
    ctx.font = "600 11px ui-sans-serif, system-ui, sans-serif";
    for (const ax of axes) {
      ctx.strokeStyle = ax.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(origin.sx, origin.sy);
      ctx.lineTo(ax.to.sx, ax.to.sy);
      ctx.stroke();

      ctx.fillStyle = ax.color;
      ctx.fillText(ax.label, ax.to.sx + 6, ax.to.sy + 4);
    }

    // Proyeksikan titik sampel
    const projected = [];
    for (const pt of normalizedPoints) {
      if (!visibleClusters[pt.c]) continue;
      const p = project3D(pt.nx, pt.ny, pt.nz, yaw, pitch, width, height, scale);
      projected.push({ ...pt, ...p });
    }
    projected.sort((a, b) => a.depth - b.depth);
    projectedRef.current = projected;

    for (const pt of projected) {
      const alpha = Math.max(0.42, Math.min(0.88, 0.55 + (pt.depth + 1.2) * 0.18));
      const radius = Math.max(2.6, Math.min(5.2, 3.4 * pt.persp));
      const isHovered = hoveredPoint && hoveredPoint.id === pt.id;

      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, isHovered ? radius + 2.8 : radius, 0, Math.PI * 2);
      ctx.fillStyle = CLUSTER_STYLE[pt.c]?.color || "#78716C";
      ctx.globalAlpha = isHovered ? 1 : alpha;
      ctx.fill();

      if (isHovered) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = "#1C1917";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // Gambar Centroid Klaster (X merah dengan outline gelap, identik Gambar 2 Artikel)
    if (showCentroids) {
      for (const c of normalizedCentroids) {
        if (!visibleClusters[c.cid]) continue;
        const cp = project3D(c.nx, c.ny, c.nz, yaw, pitch, width, height, scale);
        const s = 6.5;
        ctx.save();
        ctx.translate(cp.sx, cp.sy);
        ctx.lineCap = "round";

        ctx.strokeStyle = "#1C1917";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-s, -s);
        ctx.lineTo(s, s);
        ctx.moveTo(s, -s);
        ctx.lineTo(-s, s);
        ctx.stroke();

        ctx.strokeStyle = "#D62728";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-s, -s);
        ctx.lineTo(s, s);
        ctx.moveTo(s, -s);
        ctx.lineTo(-s, s);
        ctx.stroke();
        ctx.restore();
      }
    }
  }, [data, normalizedPoints, normalizedCentroids, rotation, visibleClusters, hoveredPoint, showCentroids]);

  const handlePointerDown = (e) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    setAutoRotate(false);
    setActiveView("custom");
  };

  const handlePointerMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      setRotation((prev) => ({
        yaw: prev.yaw + dx * 0.008,
        pitch: Math.max(-1.45, Math.min(1.45, prev.pitch + dy * 0.008)),
      }));
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let closest = null;
    let minDist = 11;
    const pts = projectedRef.current;
    for (let i = pts.length - 1; i >= 0; i--) {
      const pt = pts[i];
      const dist = Math.hypot(pt.sx - mx, pt.sy - my);
      if (dist < minDist) {
        minDist = dist;
        closest = pt;
      }
    }
    setHoveredPoint(closest);
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const applyViewPreset = (preset) => {
    setActiveView(preset.id);
    setAutoRotate(preset.id === "3d");
    setRotation({ yaw: preset.yaw, pitch: preset.pitch });
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="bento-card p-5 space-y-4">
          <div className="h-5 w-72 rounded-lg skeleton-shimmer" />
          <div className="h-[380px] w-full rounded-xl skeleton-shimmer" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bento-card p-5 h-80 skeleton-shimmer" />
          <div className="bento-card p-5 h-80 skeleton-shimmer" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bento-card border-amber-200 bg-amber-50/70 p-5 text-sm text-[#B45309]">
        <p className="font-semibold">Gagal Memuat Visualisasi Analitik</p>
        <p className="mt-1 text-xs">{error}</p>
        <button
          type="button"
          onClick={fetchAnalytics}
          className="btn-tactile-primary mt-3 px-3.5 py-1.5 rounded-xl text-xs font-semibold"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const bm25Opt = data.sensitivityCurve.find((x) => x.b === 0.5) || data.sensitivityCurve[2];
  const bm25Base = data.sensitivityCurve.find((x) => x.b === 0.75) || data.sensitivityCurve[3];
  const activePoint = data.sensitivityCurve[activeBIdx] || bm25Opt;

  const modelSeries = [
    {
      key: "baseline",
      label: "Baseline Korpus",
      color: MODEL_COLORS.baseline,
      Pendek: data.baseline.Pendek,
      Sedang: data.baseline.Sedang,
      Panjang: data.baseline.Panjang,
      dev: 0,
      loyal: 25.92,
    },
    {
      key: "tfidf",
      label: "TF-IDF + Cosine",
      color: MODEL_COLORS.tfidf,
      Pendek: data.tfidfAgg.pendekPct,
      Sedang: data.tfidfAgg.sedangPct,
      Panjang: data.tfidfAgg.panjangPct,
      dev: data.tfidfAgg.deviationPct,
      loyal: data.tfidfAgg.loyalPct,
    },
    {
      key: "bm25_75",
      label: "BM25 (b=0.75)",
      color: MODEL_COLORS.bm25_75,
      Pendek: bm25Base.pendekPct,
      Sedang: bm25Base.sedangPct,
      Panjang: bm25Base.panjangPct,
      dev: bm25Base.deviationPct,
      loyal: bm25Base.loyalPct,
    },
    {
      key: "bm25_50",
      label: "BM25 (b=0.50)*",
      color: MODEL_COLORS.bm25_50,
      Pendek: bm25Opt.pendekPct,
      Sedang: bm25Opt.sedangPct,
      Panjang: bm25Opt.panjangPct,
      dev: bm25Opt.deviationPct,
      loyal: bm25Opt.loyalPct,
    },
  ];

  const g2W = 560;
  const g2H = 260;
  const g2Pad = { top: 24, right: 16, bottom: 40, left: 40 };
  const g2PlotW = g2W - g2Pad.left - g2Pad.right;
  const g2PlotH = g2H - g2Pad.top - g2Pad.bottom;
  const categories = [
    { id: "Pendek", sub: "(≤14 tok)" },
    { id: "Sedang", sub: "(15–28 tok)" },
    { id: "Panjang", sub: "(>28 tok)" },
  ];

  const svgW = 560;
  const svgH = 260;
  const pad = { top: 24, right: 24, bottom: 36, left: 44 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;
  const maxY = Math.max(
    100,
    ...data.sensitivityCurve.map((d) => Math.max(d.deviationPct, d.pendekPct, d.sedangPct, d.panjangPct))
  );
  const yCeiling = Math.ceil(maxY / 20) * 20;

  const xPos = (idx) => pad.left + (idx / (data.sensitivityCurve.length - 1)) * plotW;
  const yPos = (val) => pad.top + plotH - (val / yCeiling) * plotH;

  const buildPath = (key) =>
    data.sensitivityCurve
      .map((d, i) => `${i === 0 ? "M" : "L"} ${xPos(i).toFixed(1)} ${yPos(d[key]).toFixed(1)}`)
      .join(" ");

  return (
    <div className="space-y-4">
      {/* SECTION 1: 3D RFM K-MEANS SCATTER PLOT (Selaras Gambar 2 Artikel JDMSI) */}
      <div className="bento-card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-stone-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#1C1917] flex items-center gap-2">
              <Box className="w-4 h-4 text-[#9F1239]" />
              Scatter Plot 3D Klaster K-Means (Recency × Frequency × Monetary)
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              Seret grafik untuk memutar 360°, arahkan kursor ke titik untuk inspeksi profil ({data.rfmPoints.length} sampel dari 3.291 profil)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-stone-100 p-0.5 rounded-lg border border-stone-200/80 text-[11px]">
              {VIEW_PRESETS.map((vp) => (
                <button
                  key={vp.id}
                  type="button"
                  onClick={() => applyViewPreset(vp)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition ${
                    activeView === vp.id
                      ? "bg-white text-[#9F1239] shadow-sm"
                      : "text-[#57534E] hover:text-[#1C1917]"
                  }`}
                >
                  {vp.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowCentroids((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                showCentroids
                  ? "bg-rose-50 text-[#D62728] border-rose-200"
                  : "bg-white text-stone-500 border-stone-200"
              }`}
              title="Tampilkan / sembunyikan posisi Centroid Klaster (✕)"
            >
              <Crosshair className="w-3.5 h-3.5" />
              Centroid ✕
            </button>

            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className="btn-tactile-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
            >
              {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {autoRotate ? "Jeda" : "Putar"}
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {[1, 2, 3].map((cid) => {
                const active = visibleClusters[cid];
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() =>
                      setVisibleClusters((prev) => ({ ...prev, [cid]: !prev[cid] }))
                    }
                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border transition ${
                      active
                        ? CLUSTER_STYLE[cid].pill
                        : "bg-stone-100 text-stone-400 border-stone-200 line-through"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: active ? CLUSTER_STYLE[cid].color : "#a8a29e" }}
                    />
                    {CLUSTER_STYLE[cid].name} ({data.centroids[cid]?.count?.toLocaleString("id-ID")})
                  </button>
                );
              })}
              {showCentroids && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-white border border-stone-200 text-[#1C1917]">
                  <span className="text-[#D62728] font-black leading-none">✕</span> Centroid Klaster
                </span>
              )}
            </div>
            <span className="text-[11px] font-mono text-[#57534E]">
              Inertia: <b className="text-[#1C1917]">4.162,90</b> • Silhouette: <b className="text-[#1C1917]">0,3554</b> • DBI: <b className="text-[#1C1917]">0,9879</b>
            </span>
          </div>

          <div className="relative rounded-xl overflow-hidden border border-stone-200 bg-white select-none shadow-inner">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={() => {
                handlePointerUp();
                setHoveredPoint(null);
              }}
              className="w-full h-[380px] sm:h-[420px] block cursor-grab active:cursor-grabbing touch-none"
            />

            {hoveredPoint && (
              <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm text-[#1C1917] border border-stone-200 rounded-xl p-3 text-xs shadow-lg pointer-events-none min-w-[210px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-sm">{hoveredPoint.id}</span>
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: CLUSTER_STYLE[hoveredPoint.c]?.color }}
                  />
                </div>
                <p className="text-[#57534E] text-[11px] mt-0.5 font-medium">
                  {CLUSTER_STYLE[hoveredPoint.c]?.name}
                </p>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 mt-2 pt-2 border-t border-stone-100 text-[11px] tabular-nums">
                  <span className="text-[#57534E]">Recency:</span>
                  <span className="font-mono font-semibold text-right">{hoveredPoint.r} hari</span>
                  <span className="text-[#57534E]">Frequency:</span>
                  <span className="font-mono font-semibold text-right">{hoveredPoint.f}x</span>
                  <span className="text-[#57534E]">Monetary:</span>
                  <span className="font-mono font-semibold text-right">
                    ₹{Number(hoveredPoint.m).toLocaleString("id-ID")}
                  </span>
                  <span className="text-[#57534E]">Panjang Profil:</span>
                  <span className="font-mono font-semibold text-right">
                    {hoveredPoint.len} tok ({hoveredPoint.cat})
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="overflow-x-auto border border-stone-200/80 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-stone-50 text-[#57534E] border-b border-stone-200">
                <tr>
                  <th className="px-3 py-2 font-semibold">Segmen Klaster K-Means</th>
                  <th className="px-3 py-2 font-semibold text-right">Jumlah Pelanggan</th>
                  <th className="px-3 py-2 font-semibold text-right">Rata-rata Recency</th>
                  <th className="px-3 py-2 font-semibold text-right">Rata-rata Frequency</th>
                  <th className="px-3 py-2 font-semibold text-right">Rata-rata Monetary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {[1, 2, 3].map((cid) => {
                  const c = data.centroids[cid];
                  return (
                    <tr key={cid} className="hover:bg-stone-50/80">
                      <td className="px-3 py-2 font-semibold text-[#1C1917] flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full inline-block"
                          style={{ backgroundColor: CLUSTER_STYLE[cid].color }}
                        />
                        {CLUSTER_STYLE[cid].name}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{c.count.toLocaleString("id-ID")}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{c.meanR} hari</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{c.meanF}x</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">₹{c.meanM.toLocaleString("id-ID")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* SECTION 2 & 3: GRAFIK 6 (LENGTH BIAS) & GRAFIK 7 (KURVA SENSITIVITAS b) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* GRAFIK 2: Sebaran Kategori Panjang Dokumen (Selaras Gambar 6 Artikel JDMSI) */}
        <div className="bento-card p-4 sm:p-5 flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#1C1917] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#9F1239]" />
                Sebaran Kategori Panjang Dokumen Top-10
              </h2>
              <p className="text-xs text-[#57534E] mt-0.5">
                Agregat 10 kueri uji terhadap Baseline Korpus (3.291 profil).
              </p>
            </div>

            <div className="flex items-center bg-stone-100 p-0.5 rounded-lg border border-stone-200/80 text-[11px]">
              <button
                type="button"
                onClick={() => setLengthChartMode("article")}
                className={`px-2 py-1 rounded-md font-semibold transition ${
                  lengthChartMode === "article"
                    ? "bg-white text-[#9F1239] shadow-sm"
                    : "text-[#57534E] hover:text-[#1C1917]"
                }`}
              >
                Grafik Artikel
              </button>
              <button
                type="button"
                onClick={() => setLengthChartMode("deviation")}
                className={`px-2 py-1 rounded-md font-semibold transition ${
                  lengthChartMode === "deviation"
                    ? "bg-white text-[#9F1239] shadow-sm"
                    : "text-[#57534E] hover:text-[#1C1917]"
                }`}
              >
                Deviasi (+/-)
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-[11px] font-medium text-[#1C1917]">
            {modelSeries.map((m) => (
              <span key={m.key} className="inline-flex items-center gap-1.5">
                <span className="w-3 h-2.5 rounded-sm inline-block" style={{ backgroundColor: m.color }} />
                {m.label}
              </span>
            ))}
          </div>

          {lengthChartMode === "article" ? (
            <div className="w-full overflow-x-auto">
              <svg viewBox={`0 0 ${g2W} ${g2H}`} className="w-full h-auto">
                {[0, 20, 40, 60, 80, 100].map((tick) => {
                  const y = g2Pad.top + g2PlotH - (tick / 100) * g2PlotH;
                  return (
                    <g key={tick}>
                      <line
                        x1={g2Pad.left}
                        y1={y}
                        x2={g2W - g2Pad.right}
                        y2={y}
                        stroke="#E7E5E4"
                        strokeDasharray="3 3"
                      />
                      <text x={g2Pad.left - 8} y={y + 3} textAnchor="end" fontSize="10" fill="#57534E">
                        {tick}%
                      </text>
                    </g>
                  );
                })}

                {categories.map((cat, ci) => {
                  const groupW = g2PlotW / categories.length;
                  const groupX = g2Pad.left + ci * groupW;
                  const barW = Math.min(28, (groupW - 28) / modelSeries.length);
                  const totalBarsW = barW * modelSeries.length;
                  const startX = groupX + (groupW - totalBarsW) / 2;

                  return (
                    <g key={cat.id}>
                      {modelSeries.map((m, mi) => {
                        const val = m[cat.id];
                        const barH = (val / 100) * g2PlotH;
                        const bx = startX + mi * barW;
                        const by = g2Pad.top + g2PlotH - barH;
                        return (
                          <g key={m.key}>
                            <rect
                              x={bx}
                              y={by}
                              width={barW - 2}
                              height={Math.max(2, barH)}
                              fill={m.color}
                              rx={2}
                            />
                            <text
                              x={bx + (barW - 2) / 2}
                              y={by - 4}
                              textAnchor="middle"
                              fontSize="8.5"
                              fontWeight="600"
                              fill="#1C1917"
                            >
                              {val.toFixed(1)}%
                            </text>
                          </g>
                        );
                      })}
                      <text
                        x={groupX + groupW / 2}
                        y={g2H - 20}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill="#1C1917"
                      >
                        {cat.id}
                      </text>
                      <text
                        x={groupX + groupW / 2}
                        y={g2H - 7}
                        textAnchor="middle"
                        fontSize="9.5"
                        fill="#57534E"
                      >
                        {cat.sub}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          ) : (
            <div className="space-y-3">
              {modelSeries
                .filter((m) => m.key !== "baseline")
                .map((m) => (
                  <div key={m.key} className="p-3 rounded-xl border border-stone-200/80 bg-[#FAF9F6] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#1C1917] flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: m.color }} />
                        {m.label}
                      </span>
                      <span
                        className="font-mono font-bold text-[11px] px-2 py-0.5 rounded-md text-white"
                        style={{ backgroundColor: m.color }}
                      >
                        Total Deviasi: {m.dev}% • Loyal {m.loyal}%
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums">
                      {["Pendek", "Sedang", "Panjang"].map((cat) => {
                        const diff = Number((m[cat] - data.baseline[cat]).toFixed(2));
                        const sign = diff > 0 ? "+" : "";
                        return (
                          <div key={cat} className="bg-white border border-stone-200/80 rounded-lg px-2.5 py-1.5">
                            <span className="font-sans text-[10px] text-[#57534E] block">{cat}</span>
                            <span className={`font-bold ${Math.abs(diff) <= 7 ? "text-[#1B9E77]" : "text-[#D95F02]"}`}>
                              {sign}{diff}%
                            </span>
                            <span className="text-[10px] text-[#57534E] block">({m[cat]}%)</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 text-center text-[11px] pt-1">
            {modelSeries
              .filter((m) => m.key !== "baseline")
              .map((m) => (
                <div key={m.key} className="bg-[#FAF9F6] border border-stone-200/90 rounded-xl p-2">
                  <span className="block font-semibold text-[#57534E] truncate">{m.label}</span>
                  <span className="font-mono font-extrabold text-sm" style={{ color: m.color }}>
                    {m.dev}%
                  </span>
                  <span className="block text-[10px] text-[#57534E] font-mono">Loyal {m.loyal}%</span>
                </div>
              ))}
          </div>
        </div>

        {/* GRAFIK 3: Kurva Sensitivitas Parameter b (Selaras Gambar 7 Artikel JDMSI) */}
        <div className="bento-card p-4 sm:p-5 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#1C1917] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#9F1239]" />
              Kurva Sensitivitas Parameter b (k₁ = 1,5)
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              Klik titik pada kurva untuk memeriksa proporsi panjang dokumen & total deviasi pada nilai <i>b</i>.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 text-[11px] font-medium text-[#1C1917]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: CURVE_COLORS.pendek }} />
              Pendek (%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-none inline-block" style={{ backgroundColor: CURVE_COLORS.sedang }} />
              Sedang (%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-0 h-0 inline-block border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-b-[9px]"
                style={{ borderBottomColor: CURVE_COLORS.panjang }}
              />
              Panjang (%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rotate-45 inline-block" style={{ backgroundColor: CURVE_COLORS.deviation }} />
              Total Deviasi Bias (%)
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto">
              <rect
                x={xPos(2) - 24}
                y={pad.top}
                width={48}
                height={plotH}
                fill="#ECFDF5"
                rx={6}
              />
              <line
                x1={xPos(2)}
                y1={pad.top}
                x2={xPos(2)}
                y2={pad.top + plotH}
                stroke="#44403C"
                strokeWidth="1.5"
                strokeDasharray="2 3"
              />
              <text
                x={xPos(2)}
                y={pad.top - 7}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill="#1B9E77"
              >
                Titik Keseimbangan (b=0,50)
              </text>

              {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                const val = Math.round(yCeiling * frac);
                const y = yPos(val);
                return (
                  <g key={frac}>
                    <line
                      x1={pad.left}
                      y1={y}
                      x2={svgW - pad.right}
                      y2={y}
                      stroke="#E7E5E4"
                      strokeDasharray="3 3"
                    />
                    <text x={pad.left - 8} y={y + 3} textAnchor="end" fontSize="10" fill="#57534E">
                      {val}%
                    </text>
                  </g>
                );
              })}

              <path d={buildPath("pendekPct")} fill="none" stroke={CURVE_COLORS.pendek} strokeWidth="2.5" />
              <path d={buildPath("sedangPct")} fill="none" stroke={CURVE_COLORS.sedang} strokeWidth="2.5" />
              <path d={buildPath("panjangPct")} fill="none" stroke={CURVE_COLORS.panjang} strokeWidth="2.5" />
              <path
                d={buildPath("deviationPct")}
                fill="none"
                stroke={CURVE_COLORS.deviation}
                strokeWidth="2.6"
                strokeDasharray="6 3"
              />

              {data.sensitivityCurve.map((pt, idx) => {
                const cx = xPos(idx);
                const isSelected = idx === activeBIdx;
                const yP = yPos(pt.pendekPct);
                const yS = yPos(pt.sedangPct);
                const yPj = yPos(pt.panjangPct);
                const yD = yPos(pt.deviationPct);

                return (
                  <g key={pt.b} onClick={() => setActiveBIdx(idx)} className="cursor-pointer">
                    {isSelected && (
                      <line
                        x1={cx}
                        y1={pad.top}
                        x2={cx}
                        y2={pad.top + plotH}
                        stroke="#9F1239"
                        strokeWidth="1.2"
                        strokeDasharray="3 2"
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={yP}
                      r={isSelected ? 5.5 : 4}
                      fill={CURVE_COLORS.pendek}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <rect
                      x={cx - (isSelected ? 5 : 3.5)}
                      y={yS - (isSelected ? 5 : 3.5)}
                      width={isSelected ? 10 : 7}
                      height={isSelected ? 10 : 7}
                      fill={CURVE_COLORS.sedang}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <polygon
                      points={`${cx},${yPj - (isSelected ? 6 : 4.5)} ${cx - (isSelected ? 5.5 : 4)},${yPj + (isSelected ? 4.5 : 3.5)} ${cx + (isSelected ? 5.5 : 4)},${yPj + (isSelected ? 4.5 : 3.5)}`}
                      fill={CURVE_COLORS.panjang}
                      stroke="#ffffff"
                      strokeWidth="1.4"
                    />
                    <polygon
                      points={`${cx},${yD - (isSelected ? 6.5 : 5)} ${cx + (isSelected ? 6.5 : 5)},${yD} ${cx},${yD + (isSelected ? 6.5 : 5)} ${cx - (isSelected ? 6.5 : 5)},${yD}`}
                      fill={CURVE_COLORS.deviation}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />

                    <text
                      x={cx}
                      y={svgH - 12}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isSelected ? "700" : "500"}
                      fill={isSelected ? "#9F1239" : "#57534E"}
                    >
                      b={pt.b.toFixed(2)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="bg-[#FAF9F6] border border-stone-200/90 rounded-xl p-3 text-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-[#1C1917] inline-flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[#9F1239]" />
                Detail Titik b = {activePoint.b.toFixed(2)}
                {activePoint.b === 0.5 && (
                  <span className="px-1.5 py-0.5 rounded bg-[#1B9E77] text-white text-[10px]">
                    Optimal Artikel
                  </span>
                )}
              </span>
              <span className="font-mono font-bold" style={{ color: CURVE_COLORS.deviation }}>
                Deviasi: {activePoint.deviationPct}%
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center font-mono tabular-nums">
              <div className="bg-white border border-stone-200/80 rounded-lg py-1.5">
                <p className="text-[10px] font-sans text-[#57534E]">Pendek</p>
                <p className="font-bold" style={{ color: CURVE_COLORS.pendek }}>{activePoint.pendekPct}%</p>
              </div>
              <div className="bg-white border border-stone-200/80 rounded-lg py-1.5">
                <p className="text-[10px] font-sans text-[#57534E]">Sedang</p>
                <p className="font-bold" style={{ color: CURVE_COLORS.sedang }}>{activePoint.sedangPct}%</p>
              </div>
              <div className="bg-white border border-stone-200/80 rounded-lg py-1.5">
                <p className="text-[10px] font-sans text-[#57534E]">Panjang</p>
                <p className="font-bold" style={{ color: CURVE_COLORS.panjang }}>{activePoint.panjangPct}%</p>
              </div>
              <div className="bg-white border border-stone-200/80 rounded-lg py-1.5">
                <p className="text-[10px] font-sans text-[#57534E]">Klaster Loyal</p>
                <p className="font-bold" style={{ color: CLUSTER_STYLE[1].color }}>{activePoint.loyalPct}%</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
