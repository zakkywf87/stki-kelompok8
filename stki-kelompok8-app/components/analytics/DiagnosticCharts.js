"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as echarts from "echarts";
import { Activity, BarChart2 } from "lucide-react";

const FALLBACK_KMEANS_EVAL = [
  { k: 1, inertia: 9873.0, silhouette: null, dbi: null },
  { k: 2, inertia: 6052.67, silhouette: 0.3468, dbi: 1.115 },
  { k: 3, inertia: 4162.9, silhouette: 0.3554, dbi: 0.9879, optimal: true },
  { k: 4, inertia: 3364.9, silhouette: 0.3343, dbi: 1.0394 },
  { k: 5, inertia: 2925.02, silhouette: 0.3272, dbi: 1.0825 },
  { k: 6, inertia: 2571.95, silhouette: 0.3028, dbi: null },
  { k: 7, inertia: 2252.93, silhouette: 0.3143, dbi: null },
  { k: 8, inertia: 2053.55, silhouette: 0.2982, dbi: null },
  { k: 9, inertia: 1880.75, silhouette: 0.2989, dbi: null },
  { k: 10, inertia: 1747.37, silhouette: 0.2974, dbi: 1.0351 },
];

const HIST_COLORS = {
  Pendek: "#4E79A7",
  Sedang: "#6B7E8C",
  Panjang: "#6F79A8",
};

const BOX_COLORS = {
  Pendek: { fill: "#7FB3D5", border: "#1C1917" },
  Sedang: { fill: "#E0A96D", border: "#1C1917" },
  Panjang: { fill: "#DC7F7F", border: "#1C1917" },
};

function computeCategoryBoxplot(histogram, category) {
  const items = histogram
    .filter((d) => d.category === category && d.count > 0)
    .sort((a, b) => a.length - b.length);

  const expanded = [];
  for (const it of items) {
    for (let i = 0; i < it.count; i++) expanded.push(it.length);
  }
  if (!expanded.length) {
    return { stats: [0, 0, 0, 0, 0], outliers: [], n: 0 };
  }

  const quantile = (arr, q) => {
    const pos = (arr.length - 1) * q;
    const base = Math.floor(pos);
    const rest = pos - base;
    if (arr[base + 1] !== undefined) {
      return arr[base] + rest * (arr[base + 1] - arr[base]);
    }
    return arr[base];
  };

  const q1 = quantile(expanded, 0.25);
  const med = quantile(expanded, 0.5);
  const q3 = quantile(expanded, 0.75);
  const iqr = q3 - q1;
  const lowFence = q1 - 1.5 * iqr;
  const highFence = q3 + 1.5 * iqr;

  const inliers = expanded.filter((v) => v >= lowFence && v <= highFence);
  const whiskerMin = inliers.length ? inliers[0] : expanded[0];
  const whiskerMax = inliers.length ? inliers[inliers.length - 1] : expanded[expanded.length - 1];

  const outliers = items
    .filter((it) => it.length < lowFence || it.length > highFence)
    .map((it) => ({ length: it.length, count: it.count }));

  return {
    stats: [whiskerMin, q1, med, q3, whiskerMax],
    outliers,
    n: expanded.length,
  };
}

export default function DiagnosticCharts({ data }) {
  const kmeansElRef = useRef(null);
  const kmeansInstRef = useRef(null);
  const histElRef = useRef(null);
  const histInstRef = useRef(null);

  const [kmeansMode, setKmeansMode] = useState("dual"); // "dual" | "elbow" | "silhouette"
  const [distMode, setDistMode] = useState("histogram"); // "histogram" | "boxplot"
  const [kmeansInView, setKmeansInView] = useState(false);
  const [histInView, setHistInView] = useState(false);

  const kmeansEval = data?.kmeansEval?.length ? data.kmeansEval : FALLBACK_KMEANS_EVAL;
  const lengthHistogram = data?.lengthHistogram || [];
  const docStats = data?.docLengthStats || null;

  // Tunda pengisian data hingga panel benar-benar masuk viewport (42%) dan stabil (220ms)
  useEffect(() => {
    const elK = kmeansElRef.current;
    const elH = histElRef.current;
    if (!elK && !elH) return;
    const timers = [];

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          if (entry.target === elK) {
            io.unobserve(elK);
            timers.push(setTimeout(() => setKmeansInView(true), 220));
          }
          if (entry.target === elH) {
            io.unobserve(elH);
            timers.push(setTimeout(() => setHistInView(true), 220));
          }
        }
      },
      { threshold: 0.42 }
    );

    if (elK) io.observe(elK);
    if (elH) io.observe(elH);
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, []);

  // Hitung avgdl akurat langsung dari histogram jika field avgdl dari API belum terisi
  const computedAvgdl = useMemo(() => {
    if (docStats?.avgdl && docStats.avgdl > 0) return docStats.avgdl;
    const totalTok = lengthHistogram.reduce((acc, d) => acc + d.length * d.count, 0);
    const totalN = lengthHistogram.reduce((acc, d) => acc + d.count, 0);
    return totalN > 0 ? Number((totalTok / totalN).toFixed(2)) : 21.27;
  }, [docStats, lengthHistogram]);

  // 1. ECharts: Evaluasi Klaster Optimal K-Means (Stage Sumbu Kosong -> Cascade legendSelect)
  useEffect(() => {
    const el = kmeansElRef.current;
    if (!el || !kmeansEval.length) return;

    const chart = echarts.getInstanceByDom(el) || echarts.init(el, null, { renderer: "svg" });
    kmeansInstRef.current = chart;

    const isDual = kmeansMode === "dual";
    const isElbow = kmeansMode === "elbow";
    const isSil = kmeansMode === "silhouette";

    const filtered = isSil ? kmeansEval.filter((d) => d.k >= 2) : kmeansEval;
    const xLabels = filtered.map((d) => `k=${d.k}`);

    const inertiaSeries = {
      name: "WCSS / Inertia",
      type: "line",
      animationDuration: 2000,
      animationEasing: "cubicInOut",
      animationDelay: 120,
      yAxisIndex: 0,
      symbol: "circle",
      symbolSize: (_, params) => (filtered[params.dataIndex]?.k === 3 ? 12 : 7),
      data: filtered.map((d) => ({
        value: d.inertia,
        itemStyle:
          d.k === 3
            ? { color: "#D62728", borderColor: "#FFFFFF", borderWidth: 2 }
            : { color: "#1F77B4", borderColor: "#FFFFFF", borderWidth: 1.5 },
      })),
      lineStyle: { width: 2.5, color: "#1F77B4" },
      itemStyle: { color: "#1F77B4" },
      emphasis: { scale: 1.3 },
      markLine: {
        silent: true,
        animation: true,
        animationDelay: 1450,
        animationDuration: 750,
        symbol: ["none", "none"],
        lineStyle: { color: "#D62728", width: 1.6, type: "dashed" },
        label: {
          show: true,
          formatter: "Optimal (k = 3)",
          color: "#D62728",
          fontSize: 10,
          fontWeight: 700,
          backgroundColor: "#FEF2F2",
          padding: [2, 6],
          borderRadius: 6,
          distance: 6,
        },
        data: [{ xAxis: "k=3" }],
      },
    };

    const silhouetteSeries = {
      name: "Silhouette Score",
      type: "line",
      animationDuration: 2100,
      animationEasing: "cubicInOut",
      animationDelay: isDual ? 420 : 120,
      yAxisIndex: isDual ? 1 : 0,
      symbol: "rect",
      symbolSize: (_, params) => (filtered[params.dataIndex]?.k === 3 ? 12 : 7),
      data: filtered.map((d) => ({
        value: d.silhouette,
        itemStyle:
          d.k === 3
            ? { color: "#D62728", borderColor: "#FFFFFF", borderWidth: 2 }
            : { color: "#2CA02C", borderColor: "#FFFFFF", borderWidth: 1.5 },
      })),
      lineStyle: { width: 2.5, color: "#2CA02C" },
      itemStyle: { color: "#2CA02C" },
      emphasis: { scale: 1.3 },
      ...(isSil
        ? {
            markLine: {
              silent: true,
              animation: true,
              animationDelay: 1450,
              animationDuration: 750,
              symbol: ["none", "none"],
              lineStyle: { color: "#D62728", width: 1.6, type: "dashed" },
              label: {
                show: true,
                formatter: "Tertinggi (0,3554)",
                color: "#D62728",
                fontSize: 10,
                fontWeight: 700,
                backgroundColor: "#FEF2F2",
                padding: [2, 6],
                borderRadius: 6,
                distance: 6,
              },
              data: [{ xAxis: "k=3" }],
            },
          }
        : {}),
    };

    const option = {
      animation: true,
      animationDuration: 2100,
      animationEasing: "cubicInOut",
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
            name: "evaluasi_kmeans_elbow_silhouette",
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
        itemWidth: 14,
        itemHeight: 9,
        itemGap: 14,
        textStyle: { color: "#1C1917", fontSize: 11, fontWeight: 600 },
        selected: {
          "WCSS / Inertia": false,
          "Silhouette Score": false,
        },
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(255, 255, 255, 0.97)",
        borderColor: "#E7E5E4",
        borderWidth: 1,
        padding: [10, 12],
        textStyle: { color: "#1C1917", fontSize: 11.5 },
        extraCssText: "box-shadow: 0 10px 25px -5px rgba(28, 25, 23, 0.12); border-radius: 12px;",
        formatter: (params) => {
          if (!Array.isArray(params) || !params.length) return "";
          const row = filtered[params[0].dataIndex];
          if (!row) return "";
          return `
            <div style="min-width:200px;">
              <div style="font-weight:700;color:#1C1917;border-bottom:1px solid #F5F5F4;padding-bottom:4px;margin-bottom:5px;display:flex;justify-content:space-between;align-items:center;">
                <span>Jumlah Klaster k = ${row.k}</span>
                ${row.k === 3 ? `<span style="background:#D62728;color:#fff;font-size:9.5px;padding:1px 6px;border-radius:6px;">Optimal</span>` : ""}
              </div>
              <div style="display:flex;justify-content:space-between;gap:12px;margin-top:3px;">
                <span style="color:#57534E;">WCSS / Inertia:</span>
                <span style="font-family:var(--font-mono),monospace;font-weight:700;color:#1F77B4;">${row.inertia.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div style="display:flex;justify-content:space-between;gap:12px;margin-top:3px;">
                <span style="color:#57534E;">Silhouette Score:</span>
                <span style="font-family:var(--font-mono),monospace;font-weight:700;color:#2CA02C;">${row.silhouette !== null ? row.silhouette.toFixed(4) : "—"}</span>
              </div>
              ${
                row.dbi !== null
                  ? `<div style="display:flex;justify-content:space-between;gap:12px;margin-top:3px;">
                      <span style="color:#57534E;">Davies-Bouldin (DBI):</span>
                      <span style="font-family:var(--font-mono),monospace;font-weight:700;color:#9F1239;">${row.dbi.toFixed(4)}</span>
                    </div>`
                  : ""
              }
            </div>
          `;
        },
      },
      grid: {
        top: 48,
        right: isDual ? 48 : 18,
        bottom: 32,
        left: 50,
      },
      xAxis: {
        type: "category",
        data: xLabels,
        axisLine: { lineStyle: { color: "#D6D3D1" } },
        axisTick: { show: false },
        axisLabel: {
          margin: 10,
          formatter: (val) => (val === "k=3" ? `{opt|${val}}` : `{norm|${val}}`),
          rich: {
            opt: {
              color: "#D62728",
              fontWeight: 700,
              fontSize: 11,
              fontFamily: "var(--font-mono), monospace",
            },
            norm: {
              color: "#57534E",
              fontWeight: 500,
              fontSize: 10.5,
              fontFamily: "var(--font-mono), monospace",
            },
          },
        },
      },
      yAxis: isDual
        ? [
            {
              type: "value",
              name: "Inertia",
              nameTextStyle: { color: "#1F77B4", fontSize: 10, fontWeight: 700 },
              min: 1000,
              max: 10500,
              axisLabel: {
                color: "#57534E",
                fontSize: 10,
                formatter: (v) => `${(v / 1000).toFixed(0)}k`,
              },
              splitLine: { lineStyle: { color: "#E7E5E4", type: "dashed" } },
            },
            {
              type: "value",
              name: "Silhouette",
              nameTextStyle: { color: "#2CA02C", fontSize: 10, fontWeight: 700 },
              min: 0.28,
              max: 0.37,
              axisLabel: {
                color: "#2CA02C",
                fontSize: 10,
                fontFamily: "var(--font-mono), monospace",
                formatter: (v) => v.toFixed(2),
              },
              splitLine: { show: false },
            },
          ]
        : isElbow
          ? [
              {
                type: "value",
                name: "Inertia (WCSS)",
                nameTextStyle: { color: "#1F77B4", fontSize: 10, fontWeight: 700 },
                min: 1000,
                max: 10500,
                axisLabel: {
                  color: "#57534E",
                  fontSize: 10,
                  formatter: (v) => v.toLocaleString("id-ID"),
                },
                splitLine: { lineStyle: { color: "#E7E5E4", type: "dashed" } },
              },
            ]
          : [
              {
                type: "value",
                name: "Silhouette",
                nameTextStyle: { color: "#2CA02C", fontSize: 10, fontWeight: 700 },
                min: 0.29,
                max: 0.365,
                axisLabel: {
                  color: "#2CA02C",
                  fontSize: 10,
                  fontFamily: "var(--font-mono), monospace",
                  formatter: (v) => v.toFixed(2),
                },
                splitLine: { lineStyle: { color: "#E7E5E4", type: "dashed" } },
              },
            ],
      series: isDual ? [inertiaSeries, silhouetteSeries] : isElbow ? [inertiaSeries] : [silhouetteSeries],
    };

    chart.setOption(option, true);

    const revealTimers = [];
    if (kmeansInView) {
      const seq = isDual
        ? ["WCSS / Inertia", "Silhouette Score"]
        : isElbow
          ? ["WCSS / Inertia"]
          : ["Silhouette Score"];
      seq.forEach((seriesName, idx) => {
        revealTimers.push(
          setTimeout(() => {
            if (!chart.isDisposed()) {
              chart.dispatchAction({ type: "legendSelect", name: seriesName });
            }
          }, 90 + idx * 420)
        );
      });
    }

    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      revealTimers.forEach(clearTimeout);
    };
  }, [kmeansEval, kmeansMode, kmeansInView]);

  // 2. ECharts: Distribusi Panjang Dokumen (Stage Sumbu Kosong -> Tumbuh Bertahap dari 0)
  useEffect(() => {
    const el = histElRef.current;
    if (!el || !lengthHistogram.length) return;

    const chart = echarts.getInstanceByDom(el) || echarts.init(el, null, { renderer: "svg" });
    histInstRef.current = chart;

    if (distMode === "boxplot") {
      const cats = ["Pendek", "Sedang", "Panjang"];
      const boxResults = cats.map((cat) => ({
        cat,
        ...computeCategoryBoxplot(lengthHistogram, cat),
      }));

      const outlierPoints = [];
      boxResults.forEach((b, idx) => {
        b.outliers.forEach((o) => {
          outlierPoints.push({
            value: [idx, o.length],
            count: o.count,
            cat: b.cat,
          });
        });
      });

      const option = {
        animation: true,
        animationDuration: 1450,
        animationEasing: "cubicOut",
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
              name: "boxplot_panjang_dokumen_per_kategori",
              pixelRatio: 2,
              backgroundColor: "#FFFFFF",
            },
          },
          iconStyle: { borderColor: "#78716C" },
          emphasis: { iconStyle: { borderColor: "#9F1239" } },
        },
        tooltip: {
          trigger: "item",
          backgroundColor: "rgba(255, 255, 255, 0.97)",
          borderColor: "#E7E5E4",
          borderWidth: 1,
          padding: [10, 12],
          textStyle: { color: "#1C1917", fontSize: 11.5 },
          extraCssText: "box-shadow: 0 10px 25px -5px rgba(28, 25, 23, 0.12); border-radius: 12px;",
          formatter: (params) => {
            if (params.seriesType === "scatter") {
              return `
                <div style="min-width:175px;">
                  <div style="font-weight:700;color:#BE123C;border-bottom:1px solid #F5F5F4;padding-bottom:4px;margin-bottom:4px;">
                    Outlier Kategori ${params.data.cat}
                  </div>
                  <div style="display:flex;justify-content:space-between;gap:12px;">
                    <span style="color:#57534E;">Panjang Dokumen:</span>
                    <span style="font-family:var(--font-mono),monospace;font-weight:700;">${params.data.value[1]} token</span>
                  </div>
                  <div style="display:flex;justify-content:space-between;gap:12px;margin-top:3px;">
                    <span style="color:#57534E;">Jumlah Pelanggan:</span>
                    <span style="font-family:var(--font-mono),monospace;font-weight:700;color:#9F1239;">${params.data.count}</span>
                  </div>
                </div>
              `;
            }
            const b = boxResults[params.dataIndex];
            if (!b) return "";
            const [minV, q1, med, q3, maxV] = b.stats;
            return `
              <div style="min-width:195px;">
                <div style="font-weight:700;color:#1C1917;border-bottom:1px solid #F5F5F4;padding-bottom:4px;margin-bottom:5px;display:flex;justify-content:space-between;">
                  <span>Kategori ${b.cat}</span>
                  <span style="font-size:10px;color:#57534E;">n = ${b.n.toLocaleString("id-ID")}</span>
                </div>
                <div style="display:flex;justify-content:space-between;gap:12px;">
                  <span style="color:#57534E;">Whisker Bawah / Min:</span>
                  <span style="font-family:var(--font-mono),monospace;font-weight:700;">${minV} tok</span>
                </div>
                <div style="display:flex;justify-content:space-between;gap:12px;margin-top:2px;">
                  <span style="color:#57534E;">Kuartil 1 (Q₁):</span>
                  <span style="font-family:var(--font-mono),monospace;font-weight:700;">${q1} tok</span>
                </div>
                <div style="display:flex;justify-content:space-between;gap:12px;margin-top:2px;">
                  <span style="color:#57534E;">Median (Q₂):</span>
                  <span style="font-family:var(--font-mono),monospace;font-weight:700;color:#9F1239;">${med} tok</span>
                </div>
                <div style="display:flex;justify-content:space-between;gap:12px;margin-top:2px;">
                  <span style="color:#57534E;">Kuartil 3 (Q₃):</span>
                  <span style="font-family:var(--font-mono),monospace;font-weight:700;">${q3} tok</span>
                </div>
                <div style="display:flex;justify-content:space-between;gap:12px;margin-top:2px;">
                  <span style="color:#57534E;">Whisker Atas:</span>
                  <span style="font-family:var(--font-mono),monospace;font-weight:700;">${maxV} tok</span>
                </div>
              </div>
            `;
          },
        },
        grid: {
          top: 38,
          right: 18,
          bottom: 40,
          left: 48,
        },
        xAxis: {
          type: "category",
          name: "Kategori Panjang Dokumen",
          nameLocation: "middle",
          nameGap: 25,
          nameTextStyle: { color: "#57534E", fontSize: 10.5, fontWeight: 600 },
          data: cats,
          axisLine: { lineStyle: { color: "#D6D3D1" } },
          axisTick: { show: false },
          axisLabel: { color: "#1C1917", fontSize: 11, fontWeight: 600 },
        },
        yAxis: {
          type: "value",
          name: "Token",
          nameTextStyle: { color: "#57534E", fontSize: 10, fontWeight: 600 },
          min: 0,
          max: 77,
          interval: 7,
          axisLabel: {
            color: "#57534E",
            fontSize: 10,
            fontFamily: "var(--font-mono), monospace",
            formatter: (v) => (v > 0 && v <= 70 ? String(v) : ""),
          },
          splitLine: { lineStyle: { color: "#E7E5E4", type: "dashed" } },
        },
        series: [
          {
            name: "Sebaran Kuartil",
            type: "boxplot",
            boxWidth: [26, 48],
            animationDelay: (idx) => 160 + idx * 240,
            data: boxResults.map((b) => ({
              value: b.stats,
              itemStyle: {
                color: BOX_COLORS[b.cat].fill,
                borderColor: BOX_COLORS[b.cat].border,
                borderWidth: 1.5,
              },
            })),
          },
          {
            name: "Outlier",
            type: "scatter",
            symbol: "circle",
            symbolSize: 8,
            animationDelay: (idx) => 980 + idx * 140,
            data: outlierPoints,
            itemStyle: {
              color: "#FFFFFF",
              borderColor: "#BE123C",
              borderWidth: 1.8,
            },
          },
        ],
      };

      const emptyBoxOption = {
        ...option,
        series: [
          { ...option.series[0], data: [] },
          { ...option.series[1], data: [] },
        ],
      };
      chart.setOption(emptyBoxOption, true);

      const boxTimers = [];
      if (histInView) {
        boxTimers.push(
          setTimeout(() => {
            if (!chart.isDisposed()) {
              chart.setOption({ series: [option.series[0]] });
            }
          }, 80)
        );
        boxTimers.push(
          setTimeout(() => {
            if (!chart.isDisposed()) {
              chart.setOption({ series: [option.series[0], option.series[1]] });
            }
          }, 720)
        );
      }

      const ro = new ResizeObserver(() => chart.resize());
      ro.observe(el);
      return () => {
        ro.disconnect();
        boxTimers.forEach(clearTimeout);
      };
    }

    // Mode default: Histogram Distribusi Panjang Dokumen (7..70 token)
    const xLabels = lengthHistogram.map((d) => String(d.length));
    const maxCount = Math.max(...lengthHistogram.map((d) => d.count), 800);
    const yMax = Math.ceil((maxCount + 100) / 200) * 200;

    const pendekItems = lengthHistogram.filter((d) => d.category === "Pendek");
    const sedangItems = lengthHistogram.filter((d) => d.category === "Sedang");
    const panjangItems = lengthHistogram.filter((d) => d.category === "Panjang");

    const markAreas = [];
    if (pendekItems.length) {
      markAreas.push([
        {
          name: "Pendek (≤14)",
          xAxis: String(pendekItems[0].length),
          itemStyle: { color: "rgba(14, 165, 233, 0.08)" },
          label: { show: true, position: "insideTop", color: "#0369A1", fontSize: 10, fontWeight: 700 },
        },
        { xAxis: String(pendekItems[pendekItems.length - 1].length) },
      ]);
    }
    if (sedangItems.length) {
      markAreas.push([
        {
          name: "Sedang (15–28)",
          xAxis: String(sedangItems[0].length),
          itemStyle: { color: "rgba(245, 158, 11, 0.09)" },
          label: { show: true, position: "insideTop", color: "#B45309", fontSize: 10, fontWeight: 700 },
        },
        { xAxis: String(sedangItems[sedangItems.length - 1].length) },
      ]);
    }
    if (panjangItems.length) {
      markAreas.push([
        {
          name: "Panjang (>28)",
          xAxis: String(panjangItems[0].length),
          itemStyle: { color: "rgba(244, 63, 94, 0.08)" },
          label: { show: true, position: "insideTop", color: "#BE123C", fontSize: 10, fontWeight: 700 },
        },
        { xAxis: String(panjangItems[panjangItems.length - 1].length) },
      ]);
    }

    const option = {
      animation: true,
      animationDuration: 1450,
      animationEasing: "cubicOut",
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
            name: "distribusi_panjang_dokumen",
            pixelRatio: 2,
            backgroundColor: "#FFFFFF",
          },
        },
        iconStyle: { borderColor: "#78716C" },
        emphasis: { iconStyle: { borderColor: "#9F1239" } },
      },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow", shadowStyle: { color: "rgba(159, 18, 57, 0.04)" } },
        backgroundColor: "rgba(255, 255, 255, 0.97)",
        borderColor: "#E7E5E4",
        borderWidth: 1,
        padding: [10, 12],
        textStyle: { color: "#1C1917", fontSize: 11.5 },
        extraCssText: "box-shadow: 0 10px 25px -5px rgba(28, 25, 23, 0.12); border-radius: 12px;",
        formatter: (params) => {
          if (!Array.isArray(params) || !params.length) return "";
          const row = lengthHistogram[params[0].dataIndex];
          if (!row) return "";
          return `
            <div style="min-width:195px;">
              <div style="font-weight:700;color:#1C1917;border-bottom:1px solid #F5F5F4;padding-bottom:4px;margin-bottom:5px;display:flex;justify-content:space-between;">
                <span>Panjang ${row.length} Token</span>
                <span style="font-size:10px;color:#57534E;">${row.category}</span>
              </div>
              <div style="display:flex;justify-content:space-between;gap:12px;">
                <span style="color:#57534E;">Jumlah Pelanggan:</span>
                <span style="font-family:var(--font-mono),monospace;font-weight:700;">${row.count.toLocaleString("id-ID")}</span>
              </div>
              <div style="display:flex;justify-content:space-between;gap:12px;margin-top:3px;">
                <span style="color:#57534E;">Proporsi Korpus:</span>
                <span style="font-family:var(--font-mono),monospace;font-weight:700;color:#9F1239;">${row.pct.toFixed(2)}%</span>
              </div>
            </div>
          `;
        },
      },
      grid: {
        top: 42,
        right: 16,
        bottom: 42,
        left: 46,
      },
      xAxis: {
        type: "category",
        name: "Panjang Dokumen (Token)",
        nameLocation: "middle",
        nameGap: 26,
        nameTextStyle: { color: "#57534E", fontSize: 10.5, fontWeight: 600 },
        data: xLabels,
        axisLine: { lineStyle: { color: "#D6D3D1" } },
        axisTick: { show: false },
        axisLabel: {
          color: "#1C1917",
          fontSize: 10.5,
          fontWeight: 600,
          fontFamily: "var(--font-mono), monospace",
        },
      },
      yAxis: {
        type: "value",
        min: 0,
        max: yMax,
        axisLabel: { color: "#57534E", fontSize: 10.5 },
        splitLine: { lineStyle: { color: "#E7E5E4", type: "dashed" } },
      },
      series: [
        {
          name: "Jumlah Pelanggan",
          type: "bar",
          barWidth: "66%",
          animationDelay: (idx) => 120 + idx * 115,
          data: lengthHistogram.map((d) => ({
            value: d.count,
            itemStyle: {
              color: HIST_COLORS[d.category] || "#4E79A7",
              borderColor: "#1C1917",
              borderWidth: 0.7,
              borderRadius: [4, 4, 0, 0],
            },
          })),
          label: {
            show: true,
            position: "top",
            distance: 4,
            fontSize: 9.5,
            fontWeight: 700,
            color: "#1C1917",
            fontFamily: "var(--font-mono), monospace",
          },
          markArea: {
            silent: true,
            data: markAreas,
          },
        },
      ],
    };

    const zeroSeries = {
      ...option.series[0],
      label: { ...option.series[0].label, show: false },
      data: lengthHistogram.map((d) => ({
        value: 0,
        itemStyle: {
          color: HIST_COLORS[d.category] || "#4E79A7",
          borderColor: "#1C1917",
          borderWidth: 0.7,
          borderRadius: [4, 4, 0, 0],
        },
      })),
    };

    chart.setOption(
      {
        ...option,
        animationDurationUpdate: 1350,
        animationEasingUpdate: "cubicOut",
        animationDelayUpdate: (idx) => idx * 95,
        series: [zeroSeries],
      },
      true
    );

    const histTimers = [];
    if (histInView) {
      histTimers.push(
        setTimeout(() => {
          if (!chart.isDisposed()) {
            chart.setOption({
              series: [
                {
                  ...option.series[0],
                  animationDurationUpdate: 1350,
                  animationEasingUpdate: "cubicOut",
                  animationDelayUpdate: (idx) => idx * 95,
                },
              ],
            });
          }
        }, 90)
      );
    }

    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      histTimers.forEach(clearTimeout);
    };
  }, [lengthHistogram, distMode, histInView]);

  // Cleanup saat unmount
  useEffect(() => {
    return () => {
      kmeansInstRef.current?.dispose();
      histInstRef.current?.dispose();
    };
  }, []);

  const totalDocs = docStats?.totalDocs || 3291;
  const counts = docStats?.categoryCounts || { Pendek: 1391, Sedang: 1322, Panjang: 578 };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* KIRI: Evaluasi Klaster Optimal K-Means (k = 1..10) */}
      <div className="bento-card p-4 sm:p-5 flex flex-col justify-between space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#1C1917] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#9F1239]" />
              Evaluasi Klaster Optimal K-Means (k = 1–10)
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              Kurva Metode Elbow (WCSS) dan Silhouette Score untuk validasi jumlah segmen pelanggan.
            </p>
          </div>

          <div className="flex items-center bg-stone-100 p-0.5 rounded-lg border border-stone-200/80 text-[11px]">
            {[
              { id: "dual", label: "Dual Axis" },
              { id: "elbow", label: "Elbow" },
              { id: "silhouette", label: "Silhouette" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKmeansMode(tab.id)}
                className={`px-2 py-1 rounded-md font-semibold transition ${
                  kmeansMode === tab.id
                    ? "bg-white text-[#9F1239] shadow-sm"
                    : "text-[#57534E] hover:text-[#1C1917]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div ref={kmeansElRef} className="w-full h-[265px] sm:h-[280px]" />

        <div className="grid grid-cols-3 gap-2 text-center text-[11px] pt-1">
          <div className="rounded-xl bg-[#FAF9F6] border border-stone-200/90 p-2">
            <span className="block text-[#57534E] font-medium">Titik Siku Optimal</span>
            <span className="block font-mono font-extrabold text-sm text-[#D62728] mt-0.5">k = 3</span>
          </div>
          <div className="rounded-xl bg-[#FAF9F6] border border-stone-200/90 p-2">
            <span className="block text-[#57534E] font-medium">Silhouette Tertinggi</span>
            <span className="block font-mono font-extrabold text-sm text-[#2CA02C] mt-0.5">0,3554</span>
          </div>
          <div className="rounded-xl bg-[#FAF9F6] border border-stone-200/90 p-2">
            <span className="block text-[#57534E] font-medium">DBI Terendah</span>
            <span className="block font-mono font-extrabold text-sm text-[#1F77B4] mt-0.5">0,9879</span>
          </div>
        </div>
      </div>

      {/* KANAN: Distribusi Panjang Dokumen (Histogram | Boxplot per Kategori) */}
      <div className="bento-card p-4 sm:p-5 flex flex-col justify-between space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#1C1917] flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-[#9F1239]" />
              {distMode === "boxplot"
                ? "Sebaran & Variasi Panjang Dokumen per Kategori"
                : "Distribusi Panjang Dokumen Profil Pelanggan"}
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              {distMode === "boxplot"
                ? `Boxplot kuartil (Q₁, Median, Q₃) beserta outlier 56–70 token • avgdl = ${computedAvgdl.toFixed(2)} tok.`
                : `Sebaran jumlah token (${docStats?.min ?? 7}–${docStats?.max ?? 70} token) • avgdl = ${computedAvgdl.toFixed(2)} tok.`}
            </p>
          </div>

          <div className="flex items-center bg-stone-100 p-0.5 rounded-lg border border-stone-200/80 text-[11px]">
            {[
              { id: "histogram", label: "Histogram" },
              { id: "boxplot", label: "Boxplot" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDistMode(tab.id)}
                className={`px-2.5 py-1 rounded-md font-semibold transition ${
                  distMode === tab.id
                    ? "bg-white text-[#9F1239] shadow-sm"
                    : "text-[#57534E] hover:text-[#1C1917]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div ref={histElRef} className="w-full h-[265px] sm:h-[280px]" />

        <div className="grid grid-cols-3 gap-2 text-center text-[11px] pt-1">
          {[
            { label: "Pendek (≤14 tok)", count: counts.Pendek, color: "#0369A1" },
            { label: "Sedang (15–28 tok)", count: counts.Sedang, color: "#B45309" },
            { label: "Panjang (>28 tok)", count: counts.Panjang, color: "#BE123C" },
          ].map((item) => {
            const pct = ((item.count / (totalDocs || 1)) * 100).toFixed(2);
            return (
              <div key={item.label} className="rounded-xl bg-[#FAF9F6] border border-stone-200/90 p-2">
                <span className="block text-[#57534E] font-medium truncate">{item.label}</span>
                <span className="block font-mono font-extrabold text-sm mt-0.5 tabular-nums" style={{ color: item.color }}>
                  {item.count.toLocaleString("id-ID")}
                </span>
                <span className="block text-[10px] font-mono text-[#57534E]">{pct}% korpus</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
