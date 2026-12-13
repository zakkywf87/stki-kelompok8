"use client";

import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import {
  RotateCcw,
  Play,
  Pause,
  RefreshCw,
  Box,
  BarChart3,
  TrendingUp,
  Info,
} from "lucide-react";

const CLUSTER_STYLE = {
  1: { name: "Klaster 1 (Loyal)", color: "#10b981", pill: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  2: { name: "Klaster 2 (Reguler)", color: "#3b82f6", pill: "bg-blue-100 text-blue-800 border-blue-300" },
  3: { name: "Klaster 3 (Berisiko)", color: "#f43f5e", pill: "bg-rose-100 text-rose-800 border-rose-300" },
};

function project3D(x, y, z, yaw, pitch, width, height, scale) {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const y2 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;

  const camDist = 3.4;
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
  const [autoRotate, setAutoRotate] = useState(true);
  const [visibleClusters, setVisibleClusters] = useState({ 1: true, 2: true, 3: true });
  const [hoveredPoint, setHoveredPoint] = useState(null);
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
        setRotation((prev) => ({ ...prev, yaw: prev.yaw + 0.0045 }));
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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 640;
    const height = canvas.clientHeight || 380;

    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, "#0f172a");
    bg.addColorStop(1, "#1e293b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const scale = Math.min(width, height) * 0.34;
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

    ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    ctx.lineWidth = 1;
    for (const [i, j] of edges) {
      ctx.beginPath();
      ctx.moveTo(projCorners[i].sx, projCorners[i].sy);
      ctx.lineTo(projCorners[j].sx, projCorners[j].sy);
      ctx.stroke();
    }

    const origin = projCorners[0];
    const axes = [
      { to: projCorners[1], label: "Recency (Hari)", color: "#fbbf24" },
      { to: projCorners[3], label: "Frequency (Transaksi)", color: "#38bdf8" },
      { to: projCorners[4], label: "Monetary (Nilai)", color: "#a78bfa" },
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

    const projected = [];
    for (const pt of normalizedPoints) {
      if (!visibleClusters[pt.c]) continue;
      const p = project3D(pt.nx, pt.ny, pt.nz, yaw, pitch, width, height, scale);
      projected.push({ ...pt, ...p });
    }
    projected.sort((a, b) => a.depth - b.depth);
    projectedRef.current = projected;

    for (const pt of projected) {
      const alpha = Math.max(0.28, Math.min(0.95, 0.45 + (pt.depth + 1.2) * 0.25));
      const radius = Math.max(2.3, Math.min(5.2, 3.2 * pt.persp));
      const isHovered = hoveredPoint && hoveredPoint.id === pt.id;

      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, isHovered ? radius + 2.5 : radius, 0, Math.PI * 2);
      ctx.fillStyle = CLUSTER_STYLE[pt.c]?.color || "#cbd5e1";
      ctx.globalAlpha = isHovered ? 1 : alpha;
      ctx.fill();

      if (isHovered) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }, [data, normalizedPoints, rotation, visibleClusters, hoveredPoint]);

  const handlePointerDown = (e) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    setAutoRotate(false);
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
        pitch: Math.max(-1.25, Math.min(1.25, prev.pitch + dy * 0.008)),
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

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500 shadow-sm">
        <RefreshCw className="w-6 h-6 animate-spin text-indigo-600 mx-auto mb-2.5" />
        Menghitung visualisasi 3D RFM dan kurva sensitivitas 10 kueri uji dari Supabase PostgreSQL...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-5 text-sm text-rose-800">
        <p className="font-semibold">Gagal Memuat Visualisasi Analitik</p>
        <p className="mt-1">{error}</p>
        <button
          type="button"
          onClick={fetchAnalytics}
          className="mt-3 px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const bm25Opt = data.sensitivityCurve.find((x) => x.b === 0.5) || data.sensitivityCurve[2];
  const bm25Base = data.sensitivityCurve.find((x) => x.b === 0.75) || data.sensitivityCurve[3];
  const activePoint = data.sensitivityCurve[activeBIdx] || bm25Opt;

  const lengthRows = [
    {
      label: "Baseline Korpus (3.291 Profil)",
      sub: "Distribusi riil database",
      pendek: data.baseline.Pendek,
      sedang: data.baseline.Sedang,
      panjang: data.baseline.Panjang,
      dev: 0,
      loyal: 25.92,
      highlight: false,
      isBaseline: true,
    },
    {
      label: "TF-IDF + Cosine Similarity",
      sub: "Rata-rata 10 kueri (Top-10)",
      pendek: data.tfidfAgg.pendekPct,
      sedang: data.tfidfAgg.sedangPct,
      panjang: data.tfidfAgg.panjangPct,
      dev: data.tfidfAgg.deviationPct,
      loyal: data.tfidfAgg.loyalPct,
      highlight: false,
    },
    {
      label: "Okapi BM25 (b = 0.75 Standar)",
      sub: "Rata-rata 10 kueri (Top-10)",
      pendek: bm25Base.pendekPct,
      sedang: bm25Base.sedangPct,
      panjang: bm25Base.panjangPct,
      dev: bm25Base.deviationPct,
      loyal: bm25Base.loyalPct,
      highlight: false,
    },
    {
      label: "Okapi BM25 (b = 0.50 Optimal)",
      sub: "Setelan terbaik artikel JDMSI",
      pendek: bm25Opt.pendekPct,
      sedang: bm25Opt.sedangPct,
      panjang: bm25Opt.panjangPct,
      dev: bm25Opt.deviationPct,
      loyal: bm25Opt.loyalPct,
      highlight: true,
    },
  ];

  const svgW = 560;
  const svgH = 250;
  const pad = { top: 20, right: 24, bottom: 36, left: 44 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;
  const maxY = Math.max(
    100,
    ...data.sensitivityCurve.map((d) => Math.max(d.deviationPct, d.pendekPct, d.loyalPct))
  );
  const yCeiling = Math.ceil(maxY / 20) * 20;

  const xPos = (idx) => pad.left + (idx / (data.sensitivityCurve.length - 1)) * plotW;
  const yPos = (val) => pad.top + plotH - (val / yCeiling) * plotH;

  const buildPath = (key) =>
    data.sensitivityCurve
      .map((d, i) => `${i === 0 ? "M" : "L"} ${xPos(i).toFixed(1)} ${yPos(d[key]).toFixed(1)}`)
      .join(" ");

  return (
    <div className="space-y-5">
      {/* 1. Scatter Plot 3D RFM K-Means */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <Box className="w-4 h-4 text-indigo-600" />
              Scatter Plot 3D Interaktif Klaster K-Means (Recency × Frequency × Monetary)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Seret grafik untuk memutar 360° • arahkan kursor ke titik untuk detail pelanggan ({data.rfmPoints.length} sampel terstratifikasi dari 3.291 profil)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
            >
              {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {autoRotate ? "Jeda Putar" : "Putar Otomatis"}
            </button>
            <button
              type="button"
              onClick={() => setRotation({ yaw: 0.65, pitch: 0.42 })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Sudut
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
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
                        : "bg-slate-100 text-slate-400 border-slate-200 line-through"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: active ? CLUSTER_STYLE[cid].color : "#94a3b8" }}
                    />
                    {CLUSTER_STYLE[cid].name} ({data.centroids[cid]?.count?.toLocaleString("id-ID")})
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] text-slate-500">
              Inertia: <b>4.162,90</b> • Silhouette: <b>0,3554</b> • DBI: <b>0,9879</b>
            </span>
          </div>

          <div className="relative rounded-xl overflow-hidden border border-slate-800 select-none">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={() => {
                handlePointerUp();
                setHoveredPoint(null);
              }}
              className="w-full h-[360px] sm:h-[400px] block cursor-grab active:cursor-grabbing touch-none"
            />

            {hoveredPoint && (
              <div className="absolute top-3 right-3 bg-slate-900/95 text-white border border-slate-700 rounded-xl p-3 text-xs shadow-xl pointer-events-none min-w-[200px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm">{hoveredPoint.id}</span>
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: CLUSTER_STYLE[hoveredPoint.c]?.color }}
                  />
                </div>
                <p className="text-slate-300 text-[11px] mt-0.5">
                  {CLUSTER_STYLE[hoveredPoint.c]?.name}
                </p>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 mt-2 pt-2 border-t border-slate-700 text-[11px]">
                  <span className="text-slate-400">Recency:</span>
                  <span className="font-semibold text-right">{hoveredPoint.r} hari</span>
                  <span className="text-slate-400">Frequency:</span>
                  <span className="font-semibold text-right">{hoveredPoint.f}x</span>
                  <span className="text-slate-400">Monetary:</span>
                  <span className="font-semibold text-right">
                    {Number(hoveredPoint.m).toLocaleString("id-ID")}
                  </span>
                  <span className="text-slate-400">Panjang Profil:</span>
                  <span className="font-semibold text-right">
                    {hoveredPoint.len} tok ({hoveredPoint.cat})
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border border-slate-200 rounded-lg overflow-hidden">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 font-semibold">Segmen Klaster K-Means</th>
                  <th className="px-3 py-2 font-semibold text-right">Jumlah Pelanggan</th>
                  <th className="px-3 py-2 font-semibold text-right">Rata-rata Recency</th>
                  <th className="px-3 py-2 font-semibold text-right">Rata-rata Frequency</th>
                  <th className="px-3 py-2 font-semibold text-right">Rata-rata Monetary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[1, 2, 3].map((cid) => {
                  const c = data.centroids[cid];
                  return (
                    <tr key={cid} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-semibold text-slate-800 flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full inline-block"
                          style={{ backgroundColor: CLUSTER_STYLE[cid].color }}
                        />
                        {CLUSTER_STYLE[cid].name}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">{c.count.toLocaleString("id-ID")}</td>
                      <td className="px-3 py-2 text-right font-mono">{c.meanR} hari</td>
                      <td className="px-3 py-2 text-right font-mono">{c.meanF}x</td>
                      <td className="px-3 py-2 text-right font-mono">{c.meanM.toLocaleString("id-ID")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 2 & 3. Grafik 2D Length Bias & Kurva Sensitivitas b */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              Perbandingan Length Bias (Agregat 10 Kueri Uji)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Semakin mendekati Baseline Korpus, semakin adil model temu kembali terhadap dokumen pendek maupun panjang.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 text-[11px] font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-amber-400" /> Pendek (7–14 tok)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-sky-500" /> Sedang (15–28 tok)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-indigo-600" /> Panjang (29–70 tok)
            </span>
          </div>

          <div className="space-y-3.5">
            {lengthRows.map((row) => (
              <div
                key={row.label}
                className={`p-3 rounded-xl border ${
                  row.highlight
                    ? "border-emerald-300 bg-emerald-50/40"
                    : "border-slate-200 bg-slate-50/50"
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div>
                    <p className="text-xs font-bold text-slate-800">{row.label}</p>
                    <p className="text-[11px] text-slate-500">{row.sub}</p>
                  </div>
                  <div className="text-right">
                    {row.isBaseline ? (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                        Acuan (0%)
                      </span>
                    ) : (
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          row.highlight
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        Deviasi: {row.dev}%
                      </span>
                    )}
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Klaster Loyal: <b>{row.loyal}%</b>
                    </p>
                  </div>
                </div>

                <div className="w-full h-5 rounded-lg overflow-hidden flex text-[10px] font-bold text-white shadow-inner">
                  {row.pendek > 0 && (
                    <div
                      style={{ width: `${row.pendek}%` }}
                      className="bg-amber-400 text-amber-950 flex items-center justify-center overflow-hidden"
                      title={`Pendek: ${row.pendek}%`}
                    >
                      {row.pendek >= 10 ? `${row.pendek}%` : ""}
                    </div>
                  )}
                  {row.sedang > 0 && (
                    <div
                      style={{ width: `${row.sedang}%` }}
                      className="bg-sky-500 flex items-center justify-center overflow-hidden"
                      title={`Sedang: ${row.sedang}%`}
                    >
                      {row.sedang >= 10 ? `${row.sedang}%` : ""}
                    </div>
                  )}
                  {row.panjang > 0 && (
                    <div
                      style={{ width: `${row.panjang}%` }}
                      className="bg-indigo-600 flex items-center justify-center overflow-hidden"
                      title={`Panjang: ${row.panjang}%`}
                    >
                      {row.panjang >= 10 ? `${row.panjang}%` : ""}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              Kurva Sensitivitas Parameter b Okapi BM25
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik titik pada kurva untuk melihat rincian metrik pada nilai <i>b</i> tertentu (<i>k₁</i> = 1,5).
            </p>
          </div>

          <div className="flex flex-wrap gap-3 text-[11px] font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-rose-600 inline-block" /> Total Deviasi Bias (%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-amber-500 inline-block" /> Dokumen Pendek (%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-emerald-600 inline-block" /> Klaster Loyal (%)
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto">
              <rect
                x={xPos(2) - 24}
                y={pad.top}
                width={48}
                height={plotH}
                fill="#ecfdf5"
                rx={6}
              />
              <text
                x={xPos(2)}
                y={pad.top + 12}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill="#047857"
              >
                Optimal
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
                      stroke="#e2e8f0"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={pad.left - 8}
                      y={y + 3}
                      textAnchor="end"
                      fontSize="10"
                      fill="#64748b"
                    >
                      {val}%
                    </text>
                  </g>
                );
              })}

              <path d={buildPath("pendekPct")} fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeDasharray="5 3" />
              <path d={buildPath("loyalPct")} fill="none" stroke="#10b981" strokeWidth="2.5" />
              <path d={buildPath("deviationPct")} fill="none" stroke="#e11d48" strokeWidth="3" />

              {data.sensitivityCurve.map((pt, idx) => {
                const cx = xPos(idx);
                const isSelected = idx === activeBIdx;
                return (
                  <g
                    key={pt.b}
                    onClick={() => setActiveBIdx(idx)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <line
                        x1={cx}
                        y1={pad.top}
                        x2={cx}
                        y2={pad.top + plotH}
                        stroke="#6366f1"
                        strokeWidth="1.5"
                        strokeDasharray="3 2"
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={yPos(pt.deviationPct)}
                      r={isSelected ? 6 : 4.5}
                      fill="#e11d48"
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <circle
                      cx={cx}
                      cy={yPos(pt.loyalPct)}
                      r={isSelected ? 5.5 : 4}
                      fill="#10b981"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx={cx}
                      cy={yPos(pt.pendekPct)}
                      r={isSelected ? 5 : 3.5}
                      fill="#f59e0b"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <text
                      x={cx}
                      y={svgH - 12}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isSelected ? "700" : "500"}
                      fill={isSelected ? "#4338ca" : "#475569"}
                    >
                      b={pt.b.toFixed(2)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-slate-800 inline-flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-indigo-600" />
                Detail Titik b = {activePoint.b.toFixed(2)}
                {activePoint.b === 0.5 && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px]">
                    Optimal Artikel
                  </span>
                )}
              </span>
              <span className="font-bold text-rose-600">
                Deviasi: {activePoint.deviationPct}%
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="bg-white border border-slate-200 rounded-lg py-1.5">
                <p className="text-[10px] text-slate-500">Pendek</p>
                <p className="font-bold text-amber-700">{activePoint.pendekPct}%</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg py-1.5">
                <p className="text-[10px] text-slate-500">Sedang</p>
                <p className="font-bold text-sky-700">{activePoint.sedangPct}%</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg py-1.5">
                <p className="text-[10px] text-slate-500">Panjang</p>
                <p className="font-bold text-indigo-700">{activePoint.panjangPct}%</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg py-1.5">
                <p className="text-[10px] text-slate-500">Loyal</p>
                <p className="font-bold text-emerald-700">{activePoint.loyalPct}%</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
