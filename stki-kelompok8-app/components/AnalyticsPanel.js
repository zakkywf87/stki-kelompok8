"use client";

import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import * as echarts from "echarts";
import anime from "animejs";
import {
  Play,
  Pause,
  Box,
  BarChart3,
  TrendingUp,
  Info,
  Crosshair,
  Sparkles,
} from "lucide-react";
import DiagnosticCharts from "./DiagnosticCharts";
import KMeans2DViews from "./KMeans2DViews";

// Pewarnaan Klaster K-Means (Matplotlib tab10)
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

// Pewarnaan Model Komparasi
const MODEL_COLORS = {
  baseline: "#7F7F7F",
  tfidf: "#D95F02",
  bm25_75: "#7570B3",
  bm25_50: "#1B9E77",
};

// Pewarnaan Kurva Sensitivitas Parameter b
const CURVE_COLORS = {
  pendek: "#E7298A",
  sedang: "#386CB0",
  panjang: "#1B9E77",
  accent: "#D95F02",
};

const VIEW_PRESETS = [
  { id: "3d", label: "3D Bebas", yaw: 0.65, pitch: 0.42 },
  { id: "fm", label: "Proyeksi F × M", yaw: 0, pitch: 0 },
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

  // Refs Kanvas 3D
  const canvasRef = useRef(null);
  const projectedRef = useRef([]);
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });

  // Refs ECharts (Grafik 2 & Grafik 3)
  const lengthChartElRef = useRef(null);
  const lengthChartInstRef = useRef(null);
  const curveChartElRef = useRef(null);
  const curveChartInstRef = useRef(null);
  const prevLengthModeRef = useRef(null);
  const prevCurveModeRef = useRef(null);
  const lengthRevealedRef = useRef(false);
  const curveRevealedRef = useRef(false);

  // Refs Anime.js (KPI Cards & Animated Scorecard)
  const modelCardsWrapRef = useRef(null);
  const detailCardsWrapRef = useRef(null);
  const optimalBadgeRef = useRef(null);
  const prevMetricsRef = useRef({
    deviation: 0,
    ndcg: 0,
    p10: 0,
    map10: 0,
    pendek: 0,
    sedang: 0,
    panjang: 0,
    loyal: 0,
  });

  // State 3D Scatter
  const [rotation, setRotation] = useState({ yaw: 0.65, pitch: 0.42 });
  const [kmeansViewMode, setKmeansViewMode] = useState("3d"); // "3d" | "pca" | "boxplot"
  const [scatterProgress, setScatterProgress] = useState(0);
  const [lengthInView, setLengthInView] = useState(false);
  const [curveInView, setCurveInView] = useState(false);
  const [activeView, setActiveView] = useState("3d");
  const [autoRotate, setAutoRotate] = useState(true);
  const [showCentroids, setShowCentroids] = useState(true);
  const [visibleClusters, setVisibleClusters] = useState({ 1: true, 2: true, 3: true });
  const [hoveredPoint, setHoveredPoint] = useState(null);

  // State Grafik 2 (ECharts: Proporsi Panjang | Deviasi (+/-) | Kinerja IR)
  const [lengthChartMode, setLengthChartMode] = useState("article"); // "article" | "deviation" | "ir"
  const [focusedModel, setFocusedModel] = useState(null); // null | "tfidf" | "bm25_75" | "bm25_50"

  // State Grafik 3 (ECharts Sensitivity Curve: NDCG@10 sumbu kanan vs Deviasi Bias)
  const [curveRightMode, setCurveRightMode] = useState("ndcg"); // "ndcg" | "deviation"
  const [activeBIdx, setActiveBIdx] = useState(2); // default b = 0.50
  const [sweepPlaying, setSweepPlaying] = useState(false);

  // State angka teranimasi Anime.js untuk Scorecard Grafik 3
  const [displayMetrics, setDisplayMetrics] = useState({
    deviation: 0,
    ndcg: 0,
    p10: 0,
    map10: 0,
    pendek: 0,
    sedang: 0,
    panjang: 0,
    loyal: 0,
  });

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

  // Animasi masuk titik 3D Scatter (mengembang halus dari pusat) saat data dimuat atau mode kembali ke 3D
  useEffect(() => {
    if (!data || kmeansViewMode !== "3d") return;
    const animObj = { p: 0 };
    const anim = anime({
      targets: animObj,
      p: 1,
      duration: 950,
      easing: "easeOutExpo",
      update: () => setScatterProgress(animObj.p),
    });
    return () => anim.pause();
  }, [data, kmeansViewMode]);

  // Tunda animasi Grafik 2 & Grafik 3 hingga panel masuk viewport dan stabil (220ms) agar menggambar perlahan dari kosong
  useEffect(() => {
    if (!data) return;
    const elL = lengthChartElRef.current;
    const elC = curveChartElRef.current;
    if (!elL && !elC) return;
    const timers = [];

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          if (entry.target === elL) {
            io.unobserve(elL);
            timers.push(setTimeout(() => setLengthInView(true), 220));
          }
          if (entry.target === elC) {
            io.unobserve(elC);
            timers.push(setTimeout(() => setCurveInView(true), 220));
          }
        }
      },
      { threshold: 0.42 }
    );

    if (elL) io.observe(elL);
    if (elC) io.observe(elC);
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [data]);

  // Auto-rotate 3D Scatter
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

  // Sweep otomatis parameter b (0.00 -> 1.00)
  useEffect(() => {
    if (!sweepPlaying || !data?.sensitivityCurve?.length) return;
    const timer = setInterval(() => {
      setActiveBIdx((prev) => (prev + 1) % data.sensitivityCurve.length);
    }, 1500);
    return () => clearInterval(timer);
  }, [sweepPlaying, data]);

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

  const modelSeries = useMemo(() => {
    if (!data?.sensitivityCurve) return [];
    const bm25Opt = data.sensitivityCurve.find((x) => x.b === 0.5) || data.sensitivityCurve[2];
    const bm25Base = data.sensitivityCurve.find((x) => x.b === 0.75) || data.sensitivityCurve[3];
    return [
      {
        key: "baseline",
        label: "Baseline Korpus",
        color: MODEL_COLORS.baseline,
        Pendek: data.baseline.Pendek,
        Sedang: data.baseline.Sedang,
        Panjang: data.baseline.Panjang,
        dev: 0,
        loyal: 25.92,
        p10: 0,
        map10: 0,
        ndcg10: 0,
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
        p10: data.tfidfAgg.precisionAt10 ?? 0.8,
        map10: data.tfidfAgg.mapAt10 ?? 0.73,
        ndcg10: data.tfidfAgg.ndcgAt10 ?? 0.5921,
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
        p10: bm25Base.precisionAt10 ?? 0.92,
        map10: bm25Base.mapAt10 ?? 0.8727,
        ndcg10: bm25Base.ndcgAt10 ?? 0.8036,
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
        p10: bm25Opt.precisionAt10 ?? 1.0,
        map10: bm25Opt.mapAt10 ?? 1.0,
        ndcg10: bm25Opt.ndcgAt10 ?? 0.8878,
      },
    ];
  }, [data]);

  const activePoint = useMemo(() => {
    if (!data?.sensitivityCurve?.length) return null;
    const bm25Opt = data.sensitivityCurve.find((x) => x.b === 0.5) || data.sensitivityCurve[2];
    return data.sensitivityCurve[activeBIdx] || bm25Opt;
  }, [data, activeBIdx]);

  // =========================================================================
  // 1. RENDER KANVAS 3D RFM K-MEANS
  // =========================================================================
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

    const reveal = Math.max(0.05, scatterProgress);
    const projected = [];
    for (const pt of normalizedPoints) {
      if (!visibleClusters[pt.c]) continue;
      const p = project3D(pt.nx * reveal, pt.ny * reveal, pt.nz * reveal, yaw, pitch, width, height, scale);
      projected.push({ ...pt, ...p });
    }
    projected.sort((a, bPt) => a.depth - bPt.depth);
    projectedRef.current = projected;

    for (const pt of projected) {
      const alpha = Math.max(0.42, Math.min(0.88, 0.55 + (pt.depth + 1.2) * 0.18)) * reveal;
      const radius = Math.max(1.5, Math.min(5.2, 3.4 * pt.persp * reveal));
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
  }, [data, normalizedPoints, normalizedCentroids, rotation, visibleClusters, hoveredPoint, showCentroids, kmeansViewMode, scatterProgress]);

  // =========================================================================
  // 2. APACHE ECHARTS — GRAFIK 2 (PROPORSI PANJANG | DEVIASI | KINERJA IR)
  // =========================================================================
  useEffect(() => {
    const el = lengthChartElRef.current;
    if (!el || !data || !modelSeries.length) return;

    const chart = echarts.getInstanceByDom(el) || echarts.init(el, null, { renderer: "svg" });
    lengthChartInstRef.current = chart;

    const isArticle = lengthChartMode === "article";
    const isDeviation = lengthChartMode === "deviation";
    const isIR = lengthChartMode === "ir";

    const categories = isIR
      ? ["Precision@10", "MAP@10", "NDCG@10"]
      : ["Pendek\n(≤14 tok)", "Sedang\n(15–28 tok)", "Panjang\n(>28 tok)"];
    const catKeys = isIR ? ["p10", "map10", "ndcg10"] : ["Pendek", "Sedang", "Panjang"];

    const activeModels = isArticle ? modelSeries : modelSeries.filter((m) => m.key !== "baseline");

    const option = {
      animation: true,
      animationDuration: 1450,
      animationEasing: "cubicOut",
      animationDelay: (idx) => 120 + idx * 140,
      animationDurationUpdate: 520,
      animationEasingUpdate: "cubicInOut",
      textStyle: {
        fontFamily: "var(--font-sans), ui-sans-serif, system-ui, sans-serif",
      },
      toolbox: {
        right: 6,
        top: -4,
        itemSize: 13,
        feature: {
          saveAsImage: {
            title: "Unduh PNG",
            name: isIR
              ? "kinerja_pemeringkatan_top10"
              : isArticle
                ? "sebaran_panjang_dokumen_top10"
                : "deviasi_panjang_vs_baseline",
            pixelRatio: 2,
            backgroundColor: "#FFFFFF",
          },
        },
        iconStyle: { borderColor: "#78716C" },
        emphasis: { iconStyle: { borderColor: "#9F1239" } },
      },
      legend: {
        top: 2,
        left: 0,
        itemWidth: 12,
        itemHeight: 9,
        itemGap: 14,
        textStyle: {
          color: "#1C1917",
          fontSize: 11,
          fontWeight: 600,
        },
        selectedMode: true,
      },
      tooltip: {
        trigger: "axis",
        axisPointer: {
          type: "shadow",
          shadowStyle: { color: "rgba(159, 18, 57, 0.04)" },
        },
        backgroundColor: "rgba(255, 255, 255, 0.97)",
        borderColor: "#E7E5E4",
        borderWidth: 1,
        padding: [10, 12],
        textStyle: { color: "#1C1917", fontSize: 11.5 },
        extraCssText: "box-shadow: 0 10px 25px -5px rgba(28, 25, 23, 0.12); border-radius: 12px;",
        formatter: (params) => {
          if (!Array.isArray(params) || !params.length) return "";
          const idx = params[0].dataIndex;
          const catName = catKeys[idx];

          if (isIR) {
            const metricLabel = categories[idx];
            const tfVal = modelSeries.find((m) => m.key === "tfidf")?.[catName] || 0;
            const rows = params
              .map((p) => {
                const v = Number(p.value);
                const gain = tfVal > 0 && p.seriesName !== "TF-IDF + Cosine"
                  ? Number((((v - tfVal) / tfVal) * 100).toFixed(1))
                  : null;
                const gainTag = gain !== null
                  ? `<span style="color:#1B9E77;font-weight:700;font-size:10px;">(${gain >= 0 ? "+" : ""}${gain}%)</span>`
                  : `<span style="color:#78716C;font-size:10px;">Pembanding</span>`;
                return `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:4px;">
                    <span style="display:inline-flex;align-items:center;gap:6px;">
                      <span style="width:8px;height:8px;border-radius:2px;background:${p.color};display:inline-block;"></span>
                      <span style="color:#44403C;font-weight:500;">${p.seriesName}</span>
                    </span>
                    <span style="font-family:var(--font-mono),monospace;font-weight:700;">
                      ${v.toFixed(4)} ${gainTag}
                    </span>
                  </div>
                `;
              })
              .join("");

            return `
              <div style="min-width:220px;">
                <div style="font-weight:700;color:#1C1917;border-bottom:1px solid #F5F5F4;padding-bottom:4px;margin-bottom:4px;display:flex;justify-content:space-between;">
                  <span>Metrik ${metricLabel}</span>
                  <span style="font-weight:500;color:#78716C;font-size:10.5px;">Agregat 10 Kueri</span>
                </div>
                ${rows}
              </div>
            `;
          }

          const baseVal = data.baseline[catName];
          const rows = params
            .map((p) => {
              const rawVal = Number(p.value);
              const modelObj = modelSeries.find((m) => m.label === p.seriesName);
              const actualPct = isArticle ? rawVal : modelObj ? modelObj[catName] : rawVal;
              const diff = Number((actualPct - baseVal).toFixed(2));
              const diffText =
                p.seriesName === "Baseline Korpus"
                  ? `<span style="color:#78716C;font-size:10px;">Acuan</span>`
                  : `<span style="color:${Math.abs(diff) <= 7 ? "#1B9E77" : "#D95F02"};font-weight:700;font-size:10px;">(${diff > 0 ? "+" : ""}${diff}%)</span>`;

              return `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:4px;">
                  <span style="display:inline-flex;align-items:center;gap:6px;">
                    <span style="width:8px;height:8px;border-radius:2px;background:${p.color};display:inline-block;"></span>
                    <span style="color:#44403C;font-weight:500;">${p.seriesName}</span>
                  </span>
                  <span style="font-family:var(--font-mono),monospace;font-weight:700;">
                    ${isArticle ? `${actualPct.toFixed(1)}%` : `${rawVal > 0 ? "+" : ""}${rawVal.toFixed(1)}%`} ${diffText}
                  </span>
                </div>
              `;
            })
            .join("");

          return `
            <div style="min-width:215px;">
              <div style="font-weight:700;color:#1C1917;border-bottom:1px solid #F5F5F4;padding-bottom:4px;margin-bottom:4px;display:flex;justify-content:space-between;">
                <span>Kategori ${catName}</span>
                <span style="font-weight:500;color:#78716C;font-size:10.5px;">Baseline: ${baseVal}%</span>
              </div>
              ${rows}
            </div>
          `;
        },
      },
      grid: {
        top: 46,
        right: 16,
        bottom: 42,
        left: 44,
      },
      xAxis: {
        type: "category",
        data: categories,
        axisLine: { lineStyle: { color: "#D6D3D1" } },
        axisTick: { show: false },
        axisLabel: {
          color: "#1C1917",
          fontSize: 11,
          fontWeight: 600,
          lineHeight: 15,
          margin: 10,
        },
      },
      yAxis: {
        type: "value",
        min: isIR ? 0 : isArticle ? 0 : -45,
        max: isIR ? 1.1 : isArticle ? 100 : 55,
        axisLabel: {
          color: "#57534E",
          fontSize: 10.5,
          formatter: (val) =>
            isIR ? Number(val).toFixed(1) : isArticle ? `${val}%` : `${val > 0 ? "+" : ""}${val}%`,
        },
        splitLine: {
          lineStyle: { color: "#E7E5E4", type: "dashed" },
        },
      },
      series: activeModels.map((m, seriesIdx) => {
        const isDimmed = focusedModel && focusedModel !== m.key;
        const seriesData = catKeys.map((ck) => {
          const val = isIR
            ? Number(m[ck])
            : isArticle
              ? m[ck]
              : Number((m[ck] - data.baseline[ck]).toFixed(2));
          return {
            value: val,
            label: {
              position: isDeviation ? (val >= 0 ? "top" : "bottom") : "top",
            },
            itemStyle: {
              borderRadius: isDeviation
                ? val >= 0
                  ? [5, 5, 0, 0]
                  : [0, 0, 5, 5]
                : [5, 5, 0, 0],
            },
          };
        });

        return {
          name: m.label,
          type: "bar",
          barGap: "14%",
          barMaxWidth: isArticle ? 28 : 34,
          universalTransition: true,
          animationDuration: 1450,
          animationEasing: "cubicOut",
          animationDelay: (idx) => 120 + idx * 160 + seriesIdx * 130,
          data: seriesData,
          itemStyle: {
            color: m.color,
            opacity: isDimmed ? 0.24 : 0.96,
          },
          emphasis: {
            focus: "series",
            itemStyle: {
              opacity: 1,
              shadowBlur: 10,
              shadowColor: "rgba(28, 25, 23, 0.16)",
            },
          },
          label: {
            show: true,
            distance: 4,
            fontSize: 9.5,
            fontWeight: 700,
            color: isDimmed ? "#A8A29E" : "#1C1917",
            fontFamily: "var(--font-mono), monospace",
            formatter: ({ value }) => {
              const v = Number(value);
              if (isIR) return v.toFixed(2);
              return isArticle ? `${v.toFixed(1)}%` : `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;
            },
          },
          ...(isDeviation && m.key === "tfidf"
            ? {
                markLine: {
                  silent: true,
                  symbol: ["none", "none"],
                  lineStyle: { color: "#1C1917", width: 1.4, type: "solid" },
                  label: {
                    show: true,
                    position: "insideEndTop",
                    formatter: "Baseline 0%",
                    color: "#57534E",
                    fontSize: 10,
                    fontWeight: 600,
                  },
                  data: [{ yAxis: 0 }],
                },
              }
            : {}),
        };
      }),
    };

    const modeChanged = prevLengthModeRef.current !== lengthChartMode;
    const needsStageReveal = !lengthInView || !lengthRevealedRef.current || modeChanged;
    const timers = [];

    if (needsStageReveal) {
      const zeroSeries = option.series.map((ser) => ({
        ...ser,
        label: { ...ser.label, show: false },
        data: ser.data.map((d) => ({ ...d, value: 0 })),
      }));
      chart.setOption(
        {
          ...option,
          animationDurationUpdate: 1350,
          animationEasingUpdate: "cubicOut",
          series: zeroSeries,
        },
        true
      );
      prevLengthModeRef.current = lengthChartMode;

      if (lengthInView) {
        lengthRevealedRef.current = true;
        timers.push(
          setTimeout(() => {
            if (!chart.isDisposed()) {
              chart.setOption({
                series: option.series.map((ser, sIdx) => ({
                  ...ser,
                  animationDurationUpdate: 1350,
                  animationEasingUpdate: "cubicOut",
                  animationDelayUpdate: (idx) => idx * 140 + sIdx * 120,
                })),
              });
            }
          }, 90)
        );
      }
    } else {
      chart.setOption(option, true);
    }

    const ro = new ResizeObserver(() => {
      chart.resize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [data, modelSeries, lengthChartMode, focusedModel, lengthInView]);

  // =========================================================================
  // 3. APACHE ECHARTS — GRAFIK 3 (KURVA SENSITIVITAS b + DUAL AXIS NDCG@10)
  // =========================================================================
  useEffect(() => {
    const el = curveChartElRef.current;
    if (!el || !data?.sensitivityCurve?.length) return;

    const chart = echarts.getInstanceByDom(el) || echarts.init(el, null, { renderer: "svg" });
    curveChartInstRef.current = chart;

    const curve = data.sensitivityCurve;
    const xLabels = curve.map((d) => `b=${d.b.toFixed(2)}`);
    const isNdcg = curveRightMode === "ndcg";

    const maxLeft = isNdcg
      ? 100
      : Math.ceil(
          Math.max(
            100,
            ...curve.map((d) => Math.max(d.deviationPct, d.pendekPct, d.sedangPct, d.panjangPct))
          ) / 20
        ) * 20;

    const selectedLabel = xLabels[activeBIdx] || "b=0.50";
    const optPoint = curve.find((d) => d.b === 0.5) || curve[2];

    const option = {
      animation: true,
      animationDuration: 2100,
      animationEasing: "cubicInOut",
      animationDurationUpdate: 480,
      animationEasingUpdate: "cubicOut",
      textStyle: {
        fontFamily: "var(--font-sans), ui-sans-serif, system-ui, sans-serif",
      },
      toolbox: {
        right: 6,
        top: -4,
        itemSize: 13,
        feature: {
          saveAsImage: {
            title: "Unduh PNG",
            name: isNdcg ? "kurva_sensitivitas_b_ndcg10" : "kurva_sensitivitas_b_deviasi",
            pixelRatio: 2,
            backgroundColor: "#FFFFFF",
          },
        },
        iconStyle: { borderColor: "#78716C" },
        emphasis: { iconStyle: { borderColor: "#9F1239" } },
      },
      legend: {
        top: 2,
        left: 0,
        itemWidth: 16,
        itemHeight: 10,
        itemGap: 12,
        textStyle: {
          color: "#1C1917",
          fontSize: 11,
          fontWeight: 600,
        },
      },
      tooltip: {
        trigger: "axis",
        axisPointer: {
          type: "line",
          lineStyle: { color: "#9F1239", width: 1.4, type: "dashed" },
        },
        backgroundColor: "rgba(255, 255, 255, 0.97)",
        borderColor: "#E7E5E4",
        borderWidth: 1,
        padding: [10, 12],
        textStyle: { color: "#1C1917", fontSize: 11.5 },
        extraCssText: "box-shadow: 0 10px 25px -5px rgba(28, 25, 23, 0.12); border-radius: 12px;",
        formatter: (params) => {
          if (!Array.isArray(params) || !params.length) return "";
          const idx = params[0].dataIndex;
          const pt = curve[idx];
          const isOpt = pt?.b === 0.5;
          const rows = params
            .map((p) => {
              const isNdcgSeries = p.seriesName.includes("NDCG@10");
              const formattedVal = isNdcgSeries ? Number(p.value).toFixed(4) : `${p.value}%`;
              return `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:4px;">
                  <span style="display:inline-flex;align-items:center;gap:6px;">
                    <span style="width:8px;height:8px;border-radius:99px;background:${p.color};display:inline-block;"></span>
                    <span style="color:#44403C;font-weight:500;">${p.seriesName}</span>
                  </span>
                  <span style="font-family:var(--font-mono),monospace;font-weight:700;color:${p.color};">
                    ${formattedVal}
                  </span>
                </div>
              `;
            })
            .join("");

          return `
            <div style="min-width:225px;">
              <div style="font-weight:700;color:#1C1917;border-bottom:1px solid #F5F5F4;padding-bottom:4px;margin-bottom:4px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <span>Parameter b = ${pt.b.toFixed(2)}</span>
                ${
                  isOpt
                    ? `<span style="background:#1B9E77;color:#fff;font-size:9.5px;padding:1px 6px;border-radius:6px;">Optimal</span>`
                    : `<span style="color:#78716C;font-size:10px;">Klik untuk kunci</span>`
                }
              </div>
              ${rows}
              <div style="margin-top:6px;padding-top:5px;border-top:1px dashed #E7E5E4;display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;font-size:10.5px;">
                <span style="color:#57534E;">P@10 / MAP@10:</span>
                <span style="font-family:var(--font-mono),monospace;font-weight:700;text-align:right;color:#1C1917;">${(pt.precisionAt10 ?? 0).toFixed(2)} / ${(pt.mapAt10 ?? 0).toFixed(2)}</span>
                <span style="color:#57534E;">Total Deviasi:</span>
                <span style="font-family:var(--font-mono),monospace;font-weight:700;text-align:right;color:${CURVE_COLORS.accent};">${pt.deviationPct}%</span>
              </div>
            </div>
          `;
        },
      },
      grid: {
        top: 52,
        right: isNdcg ? 46 : 22,
        bottom: 34,
        left: 44,
      },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: xLabels,
        axisLine: { lineStyle: { color: "#D6D3D1" } },
        axisTick: { show: false },
        axisLabel: {
          margin: 12,
          formatter: (val) => (val === selectedLabel ? `{active|${val}}` : `{normal|${val}}`),
          rich: {
            active: {
              color: "#9F1239",
              fontWeight: 700,
              fontSize: 11,
              fontFamily: "var(--font-mono), monospace",
            },
            normal: {
              color: "#57534E",
              fontWeight: 500,
              fontSize: 11,
              fontFamily: "var(--font-mono), monospace",
            },
          },
        },
      },
      yAxis: isNdcg
        ? [
            {
              type: "value",
              min: 0,
              max: 100,
              axisLabel: { color: "#57534E", fontSize: 10.5, formatter: "{value}%" },
              splitLine: { lineStyle: { color: "#E7E5E4", type: "dashed" } },
            },
            {
              type: "value",
              name: "NDCG@10",
              nameTextStyle: { color: CURVE_COLORS.accent, fontSize: 10, fontWeight: 700, padding: [0, 0, 0, 12] },
              min: 0.4,
              max: 1.05,
              interval: 0.1,
              axisLabel: {
                color: CURVE_COLORS.accent,
                fontSize: 10,
                fontFamily: "var(--font-mono), monospace",
                formatter: (v) => (v <= 1.01 ? v.toFixed(1) : ""),
              },
              splitLine: { show: false },
            },
          ]
        : [
            {
              type: "value",
              min: 0,
              max: maxLeft,
              axisLabel: { color: "#57534E", fontSize: 10.5, formatter: "{value}%" },
              splitLine: { lineStyle: { color: "#E7E5E4", type: "dashed" } },
            },
          ],
      series: [
        {
          name: "Pendek (%)",
          type: "line",
          animationDuration: 1950,
          animationDelay: 100,
          yAxisIndex: 0,
          symbol: "circle",
          symbolSize: (_, params) => (params.dataIndex === activeBIdx ? 11 : 7),
          smooth: 0.14,
          data: curve.map((d) => d.pendekPct),
          itemStyle: { color: CURVE_COLORS.pendek, borderColor: "#FFFFFF", borderWidth: 1.8 },
          lineStyle: { width: 2.5, color: CURVE_COLORS.pendek },
          emphasis: { scale: 1.35 },
        },
        {
          name: "Sedang (%)",
          type: "line",
          animationDuration: 1950,
          animationDelay: 320,
          yAxisIndex: 0,
          symbol: "rect",
          symbolSize: (_, params) => (params.dataIndex === activeBIdx ? 11 : 7),
          smooth: 0.14,
          data: curve.map((d) => d.sedangPct),
          itemStyle: { color: CURVE_COLORS.sedang, borderColor: "#FFFFFF", borderWidth: 1.8 },
          lineStyle: { width: 2.5, color: CURVE_COLORS.sedang },
          emphasis: { scale: 1.35 },
        },
        {
          name: "Panjang (%)",
          type: "line",
          animationDuration: 1950,
          animationDelay: 540,
          yAxisIndex: 0,
          symbol: "triangle",
          symbolSize: (_, params) => (params.dataIndex === activeBIdx ? 12 : 8),
          smooth: 0.14,
          data: curve.map((d) => d.panjangPct),
          itemStyle: { color: CURVE_COLORS.panjang, borderColor: "#FFFFFF", borderWidth: 1.6 },
          lineStyle: { width: 2.5, color: CURVE_COLORS.panjang },
          emphasis: { scale: 1.35 },
        },
        {
          name: isNdcg ? "NDCG@10 (kanan)" : "Total Deviasi Bias (%)",
          type: "line",
          animationDuration: 2050,
          animationDelay: 780,
          yAxisIndex: isNdcg ? 1 : 0,
          symbol: "diamond",
          symbolSize: (_, params) => (params.dataIndex === activeBIdx ? 13 : 9),
          smooth: 0.14,
          data: curve.map((d) => (isNdcg ? d.ndcgAt10 ?? 0 : d.deviationPct)),
          itemStyle: { color: CURVE_COLORS.accent, borderColor: "#FFFFFF", borderWidth: 1.8 },
          lineStyle: { width: 2.8, type: "dashed", color: CURVE_COLORS.accent },
          areaStyle: isNdcg
            ? undefined
            : {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: "rgba(217, 95, 2, 0.14)" },
                  { offset: 1, color: "rgba(217, 95, 2, 0.01)" },
                ]),
              },
          emphasis: { scale: 1.35 },
          markPoint: isNdcg
            ? undefined
            : {
                symbol: "pin",
                symbolSize: 38,
                itemStyle: { color: "#1B9E77", borderColor: "#FFFFFF", borderWidth: 1.5 },
                label: { color: "#FFFFFF", fontSize: 9, fontWeight: 700, formatter: "Min" },
                data: [{ coord: ["b=0.50", optPoint.deviationPct] }],
              },
          markLine: {
            silent: true,
            animation: true,
            animationDelay: 1550,
            animationDuration: 700,
            symbol: ["none", "none"],
            data: [
              {
                xAxis: "b=0.50",
                lineStyle: { color: "#1B9E77", width: 1.6, type: "dotted" },
                label: {
                  show: true,
                  formatter: "Titik Keseimbangan (b=0,50)",
                  color: "#1B9E77",
                  fontSize: 10,
                  fontWeight: 700,
                  backgroundColor: "#ECFDF5",
                  padding: [3, 7],
                  borderRadius: 6,
                  distance: 6,
                },
              },
              ...(selectedLabel !== "b=0.50"
                ? [
                    {
                      xAxis: selectedLabel,
                      lineStyle: { color: "#9F1239", width: 1.4, type: "dashed" },
                      label: {
                        show: true,
                        formatter: `Aktif (${selectedLabel})`,
                        color: "#9F1239",
                        fontSize: 10,
                        fontWeight: 700,
                        backgroundColor: "#FFF1F2",
                        padding: [2, 6],
                        borderRadius: 6,
                        distance: 6,
                      },
                    },
                  ]
                : []),
            ],
          },
        },
      ],
    };

    const curveModeChanged = prevCurveModeRef.current !== curveRightMode;
    const needsCurveReveal = !curveInView || !curveRevealedRef.current || curveModeChanged;
    const curveTimers = [];
    const fourthName = isNdcg ? "NDCG@10 (kanan)" : "Total Deviasi Bias (%)";

    if (needsCurveReveal) {
      chart.setOption(
        {
          ...option,
          legend: {
            ...option.legend,
            selected: {
              "Pendek (%)": false,
              "Sedang (%)": false,
              "Panjang (%)": false,
              [fourthName]: false,
            },
          },
        },
        true
      );
      prevCurveModeRef.current = curveRightMode;

      if (curveInView) {
        curveRevealedRef.current = true;
        const seq = ["Pendek (%)", "Sedang (%)", "Panjang (%)", fourthName];
        seq.forEach((seriesName, idx) => {
          curveTimers.push(
            setTimeout(() => {
              if (!chart.isDisposed()) {
                chart.dispatchAction({ type: "legendSelect", name: seriesName });
              }
            }, 90 + idx * 320)
          );
        });
      }
    } else {
      chart.setOption(option, true);
    }

    const handleSeriesClick = (params) => {
      if (typeof params.dataIndex === "number") {
        setSweepPlaying(false);
        setActiveBIdx(params.dataIndex);
      }
    };
    const handleZrClick = (event) => {
      const pointInPixel = [event.offsetX, event.offsetY];
      if (chart.containPixel("grid", pointInPixel)) {
        const pointInGrid = chart.convertFromPixel({ seriesIndex: 0 }, pointInPixel);
        if (Array.isArray(pointInGrid) && typeof pointInGrid[0] === "number") {
          const idx = Math.max(0, Math.min(curve.length - 1, Math.round(pointInGrid[0])));
          setSweepPlaying(false);
          setActiveBIdx(idx);
        }
      }
    };

    chart.off("click");
    chart.on("click", handleSeriesClick);
    const zr = chart.getZr();
    zr.off("click");
    zr.on("click", handleZrClick);

    const ro = new ResizeObserver(() => {
      chart.resize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      curveTimers.forEach(clearTimeout);
      chart.off("click", handleSeriesClick);
      zr.off("click", handleZrClick);
    };
  }, [data, activeBIdx, curveRightMode, curveInView]);

  // Cleanup kedua instance ECharts saat komponen unmount
  useEffect(() => {
    return () => {
      lengthChartInstRef.current?.dispose();
      curveChartInstRef.current?.dispose();
    };
  }, []);

  // =========================================================================
  // 4. ANIME.JS — ANIMASI STAGGER KARTU MODEL (GRAFIK 2)
  // =========================================================================
  useEffect(() => {
    if (!modelCardsWrapRef.current || !data) return;
    const cards = modelCardsWrapRef.current.querySelectorAll(".anime-model-card");
    anime.remove(cards);
    anime({
      targets: cards,
      translateY: [10, 0],
      opacity: [0.4, 1],
      scale: [0.97, 1],
      delay: anime.stagger(70),
      duration: 480,
      easing: "easeOutExpo",
    });
  }, [data, lengthChartMode]);

  // =========================================================================
  // 5. ANIME.JS — TWEEN ANGKA & PROGRESS BAR SCORECARD (GRAFIK 3)
  // =========================================================================
  useEffect(() => {
    if (!activePoint) return;

    const animObj = { ...prevMetricsRef.current };
    const target = {
      deviation: Number(activePoint.deviationPct) || 0,
      ndcg: Number(activePoint.ndcgAt10) || 0,
      p10: Number(activePoint.precisionAt10) || 0,
      map10: Number(activePoint.mapAt10) || 0,
      pendek: Number(activePoint.pendekPct) || 0,
      sedang: Number(activePoint.sedangPct) || 0,
      panjang: Number(activePoint.panjangPct) || 0,
      loyal: Number(activePoint.loyalPct) || 0,
    };

    const numAnim = anime({
      targets: animObj,
      deviation: target.deviation,
      ndcg: target.ndcg,
      p10: target.p10,
      map10: target.map10,
      pendek: target.pendek,
      sedang: target.sedang,
      panjang: target.panjang,
      loyal: target.loyal,
      duration: 560,
      easing: "easeOutExpo",
      update: () => {
        setDisplayMetrics({
          deviation: Number(animObj.deviation.toFixed(2)),
          ndcg: Number(animObj.ndcg.toFixed(4)),
          p10: Number(animObj.p10.toFixed(4)),
          map10: Number(animObj.map10.toFixed(4)),
          pendek: Math.round(animObj.pendek),
          sedang: Math.round(animObj.sedang),
          panjang: Math.round(animObj.panjang),
          loyal: Math.round(animObj.loyal),
        });
      },
      complete: () => {
        prevMetricsRef.current = target;
      },
    });

    if (detailCardsWrapRef.current) {
      const tiles = detailCardsWrapRef.current.querySelectorAll(".anime-metric-tile");
      anime.remove(tiles);
      anime({
        targets: tiles,
        scale: [0.95, 1],
        translateY: [6, 0],
        delay: anime.stagger(45),
        duration: 420,
        easing: "easeOutBack",
      });
    }

    if (activePoint.b === 0.5 && optimalBadgeRef.current) {
      anime.remove(optimalBadgeRef.current);
      anime({
        targets: optimalBadgeRef.current,
        scale: [0.75, 1.06, 1],
        duration: 520,
        easing: "easeOutElastic(1, .6)",
      });
    }

    return () => {
      numAnim.pause();
    };
  }, [activePoint]);

  const handleToggleModelFocus = (modelKey, event) => {
    setFocusedModel((prev) => (prev === modelKey ? null : modelKey));
    if (event?.currentTarget) {
      anime.remove(event.currentTarget);
      anime({
        targets: event.currentTarget,
        scale: [0.96, 1.02, 1],
        duration: 340,
        easing: "easeOutQuad",
      });
    }
  };

  // Pointer handlers 3D Scatter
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
          <div className="bento-card p-5 h-96 skeleton-shimmer" />
          <div className="bento-card p-5 h-96 skeleton-shimmer" />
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

  return (
    <div className="space-y-4">
      {/* SECTION 1: 3D RFM K-MEANS SCATTER PLOT */}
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
            <div className="flex items-center bg-rose-50/70 p-0.5 rounded-lg border border-rose-200/80 text-[11px]">
              {[
                { id: "3d", label: "3D RFM" },
                { id: "pca", label: "PCA 2D" },
                { id: "boxplot", label: "Boxplot RFM" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setKmeansViewMode(m.id)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition ${
                    kmeansViewMode === m.id
                      ? "bg-[#9F1239] text-white shadow-sm"
                      : "text-[#9F1239]/80 hover:text-[#9F1239]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {kmeansViewMode === "3d" && (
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
            )}

            {kmeansViewMode !== "boxplot" && (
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
            )}

            {kmeansViewMode === "3d" && (
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                className="btn-tactile-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
              >
                {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {autoRotate ? "Jeda" : "Putar"}
              </button>
            )}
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

          {kmeansViewMode !== "3d" ? (
            <KMeans2DViews
              mode={kmeansViewMode}
              rfmPoints={data.rfmPoints}
              centroids={data.centroids}
              visibleClusters={visibleClusters}
              showCentroids={showCentroids}
            />
          ) : (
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
          )}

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

      {/* SECTION 1.5: DIAGNOSTIK DATA (ELBOW-SILHOUETTE K-MEANS & HISTOGRAM PANJANG DOKUMEN) */}
      <DiagnosticCharts data={data} />

      {/* SECTION 2 & 3: APACHE ECHARTS + ANIME.JS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* GRAFIK 2: Komparasi Top-10 (Proporsi Panjang | Deviasi | Kinerja IR) */}
        <div className="bento-card p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#1C1917] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#9F1239]" />
                {lengthChartMode === "ir"
                  ? "Perbandingan Kinerja Pemeringkatan (Top-10)"
                  : "Sebaran Kategori Panjang Dokumen Top-10"}
              </h2>
              <p className="text-xs text-[#57534E] mt-0.5">
                {lengthChartMode === "ir"
                  ? "Evaluasi deterministik Precision@10, MAP@10, dan NDCG@10 pada 10 kueri uji."
                  : "Arahkan kursor untuk rincian deviasi, klik kartu model di bawah untuk fokus seri."}
              </p>
            </div>

            <div className="flex items-center bg-stone-100 p-0.5 rounded-lg border border-stone-200/80 text-[11px]">
              {[
                { id: "article", label: "Proporsi (%)" },
                { id: "deviation", label: "Deviasi (+/-)" },
                { id: "ir", label: "Kinerja IR" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLengthChartMode(tab.id)}
                  className={`px-2 py-1 rounded-md font-semibold transition ${
                    lengthChartMode === tab.id
                      ? "bg-white text-[#9F1239] shadow-sm"
                      : "text-[#57534E] hover:text-[#1C1917]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Kanvas Apache ECharts */}
          <div ref={lengthChartElRef} className="w-full h-[300px] sm:h-[320px]" />

          {/* Kartu Ringkasan Interaktif (Sinkron ECharts Focus + Anime.js Stagger) */}
          <div ref={modelCardsWrapRef} className="grid grid-cols-3 gap-2 text-center text-[11px] pt-1">
            {modelSeries
              .filter((m) => m.key !== "baseline")
              .map((m) => {
                const isFocused = focusedModel === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={(e) => handleToggleModelFocus(m.key, e)}
                    className={`anime-model-card text-center rounded-xl p-2.5 border transition cursor-pointer ${
                      isFocused
                        ? "bg-white shadow-sm ring-1 ring-offset-1"
                        : "bg-[#FAF9F6] border-stone-200/90 hover:bg-white hover:border-stone-300"
                    }`}
                    style={
                      isFocused
                        ? { borderColor: m.color, ["--tw-ring-color"]: m.color }
                        : undefined
                    }
                    title="Klik untuk menyorot / melepas fokus model pada grafik"
                  >
                    <span className="flex items-center justify-center gap-1.5 font-semibold text-[#57534E] truncate">
                      <span className="w-2 h-2 rounded-sm shrink-0" style={{ backgroundColor: m.color }} />
                      <span className="truncate">{m.label}</span>
                    </span>
                    <span className="block font-mono font-extrabold text-sm mt-0.5 tabular-nums" style={{ color: m.color }}>
                      {lengthChartMode === "ir" ? `NDCG ${m.ndcg10.toFixed(4)}` : `${m.dev}%`}
                    </span>
                    <span className="block text-[10px] text-[#57534E] font-mono">
                      {lengthChartMode === "ir"
                        ? `P@10 ${m.p10.toFixed(2)} • MAP ${m.map10.toFixed(2)}`
                        : `Loyal ${m.loyal}%`}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>

        {/* GRAFIK 3: Kurva Sensitivitas Parameter b (Dual Axis NDCG@10 | Deviasi Bias) */}
        <div className="bento-card p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#1C1917] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#9F1239]" />
                Kurva Sensitivitas Parameter b (k₁ = 1,5)
              </h2>
              <p className="text-xs text-[#57534E] mt-0.5">
                Klik titik kurva atau jalankan simulasi sweep untuk melihat keseimbangan panjang & NDCG@10.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex items-center bg-stone-100 p-0.5 rounded-lg border border-stone-200/80 text-[11px]">
                <button
                  type="button"
                  onClick={() => setCurveRightMode("ndcg")}
                  className={`px-2 py-1 rounded-md font-semibold transition ${
                    curveRightMode === "ndcg"
                      ? "bg-white text-[#9F1239] shadow-sm"
                      : "text-[#57534E] hover:text-[#1C1917]"
                  }`}
                >
                  NDCG@10
                </button>
                <button
                  type="button"
                  onClick={() => setCurveRightMode("deviation")}
                  className={`px-2 py-1 rounded-md font-semibold transition ${
                    curveRightMode === "deviation"
                      ? "bg-white text-[#9F1239] shadow-sm"
                      : "text-[#57534E] hover:text-[#1C1917]"
                  }`}
                >
                  Deviasi (%)
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSweepPlaying((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                  sweepPlaying
                    ? "bg-[#9F1239] text-white border-[#9F1239] shadow-sm"
                    : "bg-white text-[#1C1917] border-stone-200 hover:border-stone-300"
                }`}
                title="Jalankan simulasi otomatis pergeseran parameter b dari 0.00 hingga 1.00"
              >
                {sweepPlaying ? <Pause className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5 text-[#9F1239]" />}
                {sweepPlaying ? "Jeda" : "Sweep"}
              </button>
            </div>
          </div>

          {/* Kanvas Apache ECharts */}
          <div ref={curveChartElRef} className="w-full h-[270px] sm:h-[290px]" />

          {/* Pemilih Cepat Nilai b */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 bg-stone-50 border border-stone-200/80 rounded-xl p-1.5">
            {data.sensitivityCurve.map((pt, idx) => {
              const active = idx === activeBIdx;
              const isOpt = pt.b === 0.5;
              return (
                <button
                  key={pt.b}
                  type="button"
                  onClick={() => {
                    setSweepPlaying(false);
                    setActiveBIdx(idx);
                  }}
                  className={`flex-1 min-w-[54px] py-1 px-1.5 rounded-lg text-[11px] font-mono font-semibold transition ${
                    active
                      ? isOpt
                        ? "bg-[#1B9E77] text-white shadow-sm"
                        : "bg-[#9F1239] text-white shadow-sm"
                      : "text-[#57534E] hover:bg-white hover:text-[#1C1917]"
                  }`}
                >
                  b={pt.b.toFixed(2)}
                  {isOpt ? "*" : ""}
                </button>
              );
            })}
          </div>

          {/* Scorecard Detail Teranimasi Anime.js */}
          {activePoint && (
            <div className="bg-[#FAF9F6] border border-stone-200/90 rounded-xl p-3 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#1C1917] inline-flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-[#9F1239]" />
                  Detail b = {activePoint.b.toFixed(2)}
                  {activePoint.b === 0.5 && (
                    <span
                      ref={optimalBadgeRef}
                      className="px-1.5 py-0.5 rounded bg-[#1B9E77] text-white text-[10px] font-semibold"
                    >
                      Optimal (b=0,50)
                    </span>
                  )}
                </span>
                <span className="font-mono text-[11px] tabular-nums flex items-center gap-2.5">
                  <span className="text-[#57534E]">
                    P@10 <b className="text-[#1C1917]">{displayMetrics.p10.toFixed(2)}</b>
                  </span>
                  <span className="text-[#57534E]">
                    NDCG@10 <b style={{ color: CURVE_COLORS.accent }}>{displayMetrics.ndcg.toFixed(4)}</b>
                  </span>
                  <span className="font-bold" style={{ color: CURVE_COLORS.accent }}>
                    Dev {displayMetrics.deviation.toFixed(2)}%
                  </span>
                </span>
              </div>

              <div ref={detailCardsWrapRef} className="grid grid-cols-4 gap-2 text-center font-mono tabular-nums">
                {[
                  { label: "Pendek", val: displayMetrics.pendek, raw: activePoint.pendekPct, color: CURVE_COLORS.pendek },
                  { label: "Sedang", val: displayMetrics.sedang, raw: activePoint.sedangPct, color: CURVE_COLORS.sedang },
                  { label: "Panjang", val: displayMetrics.panjang, raw: activePoint.panjangPct, color: CURVE_COLORS.panjang },
                  { label: "Klaster Loyal", val: displayMetrics.loyal, raw: activePoint.loyalPct, color: CLUSTER_STYLE[1].color },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="anime-metric-tile bg-white border border-stone-200/80 rounded-lg px-2 py-1.5"
                  >
                    <p className="text-[10px] font-sans text-[#57534E] truncate">{item.label}</p>
                    <p className="font-bold text-xs sm:text-sm" style={{ color: item.color }}>
                      {item.val}%
                    </p>
                    <div className="w-full h-1 bg-stone-100 rounded-full overflow-hidden mt-1">
                      <div
                        className="h-full rounded-full transition-all duration-500 ease-out"
                        style={{
                          width: `${Math.min(100, Math.max(0, item.raw))}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
