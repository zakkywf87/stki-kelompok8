"use client";

import { useEffect, useMemo, useRef } from "react";
import * as echarts from "echarts";

const CLUSTER_META = {
  1: { name: "Klaster 1 (Loyal / High-Value)", short: "Klaster 1\n(Loyal)", color: "#2CA02C" },
  2: { name: "Klaster 2 (Reguler / Aktif)", short: "Klaster 2\n(Reguler)", color: "#1F77B4" },
  3: { name: "Klaster 3 (Berisiko / Dorman)", short: "Klaster 3\n(Dorman)", color: "#FF7F0E" },
};

// Eigendecomposition simetris 3x3 (metode Jacobi) untuk proyeksi PCA 2D
function eigenSymmetric3x3(mat) {
  const A = mat.map((row) => [...row]);
  const V = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];

  for (let iter = 0; iter < 40; iter++) {
    let p = 0;
    let q = 1;
    let maxVal = Math.abs(A[0][1]);
    if (Math.abs(A[0][2]) > maxVal) {
      p = 0;
      q = 2;
      maxVal = Math.abs(A[0][2]);
    }
    if (Math.abs(A[1][2]) > maxVal) {
      p = 1;
      q = 2;
      maxVal = Math.abs(A[1][2]);
    }
    if (maxVal < 1e-10) break;

    const app = A[p][p];
    const aqq = A[q][q];
    const apq = A[p][q];
    const tau = (aqq - app) / (2 * apq);
    const t = tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
    const c = 1 / Math.sqrt(1 + t * t);
    const s = t * c;

    A[p][p] = app - t * apq;
    A[q][q] = aqq + t * apq;
    A[p][q] = 0;
    A[q][p] = 0;

    for (let r = 0; r < 3; r++) {
      if (r !== p && r !== q) {
        const arp = A[r][p];
        const arq = A[r][q];
        A[r][p] = c * arp - s * arq;
        A[p][r] = A[r][p];
        A[r][q] = s * arp + c * arq;
        A[q][r] = A[r][q];
      }
      const vrp = V[r][p];
      const vrq = V[r][q];
      V[r][p] = c * vrp - s * vrq;
      V[r][q] = s * vrp + c * vrq;
    }
  }

  const pairs = [0, 1, 2]
    .map((i) => ({
      val: Math.max(0, A[i][i]),
      vec: [V[0][i], V[1][i], V[2][i]],
    }))
    .sort((a, b) => b.val - a.val);

  return pairs;
}

function computeTukeyBox(values) {
  if (!values.length) return { stats: [0, 0, 0, 0, 0], outliers: [] };
  const sorted = [...values].sort((a, b) => a - b);
  const quantile = (arr, q) => {
    const pos = (arr.length - 1) * q;
    const base = Math.floor(pos);
    const rest = pos - base;
    return arr[base + 1] !== undefined ? arr[base] + rest * (arr[base + 1] - arr[base]) : arr[base];
  };

  const q1 = quantile(sorted, 0.25);
  const med = quantile(sorted, 0.5);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const lowFence = q1 - 1.5 * iqr;
  const highFence = q3 + 1.5 * iqr;

  const inliers = sorted.filter((v) => v >= lowFence && v <= highFence);
  const minW = inliers.length ? inliers[0] : sorted[0];
  const maxW = inliers.length ? inliers[inliers.length - 1] : sorted[sorted.length - 1];
  const outliers = sorted.filter((v) => v < lowFence || v > highFence);

  return {
    stats: [Number(minW.toFixed(2)), Number(q1.toFixed(2)), Number(med.toFixed(2)), Number(q3.toFixed(2)), Number(maxW.toFixed(2))],
    outliers,
  };
}

export default function KMeans2DViews({
  mode, // "pca" | "boxplot"
  rfmPoints = [],
  centroids = {},
  visibleClusters = { 1: true, 2: true, 3: true },
  showCentroids = true,
}) {
  const pcaElRef = useRef(null);
  const pcaInstRef = useRef(null);
  const boxRefs = useRef([null, null, null]);
  const boxInsts = useRef([null, null, null]);
  const pcaRevealedRef = useRef(false);
  const boxRevealedRef = useRef(false);

  // Hitung PCA 2D (StandardScaler + Kovariansi 3x3) langsung dari sampel RFM
  const pcaData = useMemo(() => {
    if (!rfmPoints.length) return null;
    const n = rfmPoints.length;
    const mean = [0, 0, 0];
    for (const p of rfmPoints) {
      mean[0] += p.r;
      mean[1] += p.f;
      mean[2] += p.m;
    }
    mean[0] /= n;
    mean[1] /= n;
    mean[2] /= n;

    const std = [0, 0, 0];
    for (const p of rfmPoints) {
      std[0] += (p.r - mean[0]) ** 2;
      std[1] += (p.f - mean[1]) ** 2;
      std[2] += (p.m - mean[2]) ** 2;
    }
    std[0] = Math.sqrt(std[0] / n) || 1;
    std[1] = Math.sqrt(std[1] / n) || 1;
    std[2] = Math.sqrt(std[2] / n) || 1;

    const standardized = rfmPoints.map((p) => [
      (p.r - mean[0]) / std[0],
      (p.f - mean[1]) / std[1],
      (p.m - mean[2]) / std[2],
    ]);

    const cov = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    for (const z of standardized) {
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          cov[i][j] += z[i] * z[j];
        }
      }
    }
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) cov[i][j] /= n;
    }

    const eig = eigenSymmetric3x3(cov);
    const totalVar = eig[0].val + eig[1].val + eig[2].val || 1;
    const var1Pct = Number(((eig[0].val / totalVar) * 100).toFixed(1));
    const var2Pct = Number(((eig[1].val / totalVar) * 100).toFixed(1));
    let v1 = [...eig[0].vec];
    let v2 = [...eig[1].vec];

    const projectVec = (r, f, m) => {
      const zr = (r - mean[0]) / std[0];
      const zf = (f - mean[1]) / std[1];
      const zm = (m - mean[2]) / std[2];
      return [
        zr * v1[0] + zf * v1[1] + zm * v1[2],
        zr * v2[0] + zf * v2[1] + zm * v2[2],
      ];
    };

    // Samakan orientasi sumbu: Klaster 1 (Loyal) di kiri, Klaster 2 (Reguler) di atas
    if (centroids[1] && centroids[3]) {
      const c1 = projectVec(centroids[1].meanR, centroids[1].meanF, centroids[1].meanM);
      const c3 = projectVec(centroids[3].meanR, centroids[3].meanF, centroids[3].meanM);
      if (c1[0] > c3[0]) v1 = v1.map((x) => -x);
    }
    if (centroids[2] && centroids[3]) {
      const c2 = projectVec(centroids[2].meanR, centroids[2].meanF, centroids[2].meanM);
      const c3 = projectVec(centroids[3].meanR, centroids[3].meanF, centroids[3].meanM);
      if (c2[1] < c3[1]) v2 = v2.map((x) => -x);
    }

    const byCluster = { 1: [], 2: [], 3: [] };
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const p of rfmPoints) {
      const [pc1, pc2] = projectVec(p.r, p.f, p.m);
      if (pc1 < minX) minX = pc1;
      if (pc1 > maxX) maxX = pc1;
      if (pc2 < minY) minY = pc2;
      if (pc2 > maxY) maxY = pc2;
      if (byCluster[p.c]) {
        byCluster[p.c].push({
          value: [Number(pc1.toFixed(3)), Number(pc2.toFixed(3))],
          meta: p,
        });
      }
    }

    const centroidPts = [1, 2, 3]
      .filter((cid) => centroids[cid])
      .map((cid) => {
        const c = centroids[cid];
        const [pc1, pc2] = projectVec(c.meanR, c.meanF, c.meanM);
        return {
          cid,
          value: [Number(pc1.toFixed(3)), Number(pc2.toFixed(3))],
          meta: c,
        };
      });

    return {
      byCluster,
      centroidPts,
      var1Pct,
      var2Pct,
      totalPct: Number((var1Pct + var2Pct).toFixed(1)),
      bounds: {
        xMin: Math.floor(minX - 0.3),
        xMax: Math.ceil(maxX + 0.3),
        yMin: Math.floor(minY - 0.3),
        yMax: Math.ceil(maxY + 0.3),
      },
    };
  }, [rfmPoints, centroids]);

  // Render ECharts PCA 2D dengan Stage & Reveal (panggung sumbu kosong -> klaster mekar berantai -> centroid ✕)
  useEffect(() => {
    if (mode !== "pca" || !pcaElRef.current || !pcaData) return;

    const el = pcaElRef.current;
    const chart = echarts.getInstanceByDom(el) || echarts.init(el, null, { renderer: "svg" });
    pcaInstRef.current = chart;

    const activeCids = [1, 2, 3].filter((cid) => visibleClusters[cid]);

    const fullClusterSeries = activeCids.map((cid) => ({
      id: `cluster-${cid}`,
      name: CLUSTER_META[cid].name,
      type: "scatter",
      symbolSize: 6.5,
      animation: true,
      animationDuration: 760,
      animationEasing: "cubicOut",
      animationDelay: (idx) => (idx % 36) * 14,
      animationDurationUpdate: 480,
      data: pcaData.byCluster[cid],
      itemStyle: {
        color: CLUSTER_META[cid].color,
        opacity: 0.78,
      },
      emphasis: {
        scale: 1.7,
        itemStyle: { opacity: 1, borderColor: "#1C1917", borderWidth: 1.5 },
      },
    }));

    const centroidSeries = showCentroids
      ? {
          id: "cluster-centroids",
          name: "Centroid Klaster",
          type: "scatter",
          symbol: "path://M-6.4,-10 L0,-3.6 L6.4,-10 L10,-6.4 L3.6,0 L10,6.4 L6.4,10 L0,3.6 L-6.4,10 L-10,6.4 L-3.6,0 L-10,-6.4 Z",
          symbolSize: 16,
          z: 10,
          animation: true,
          animationDuration: 620,
          animationEasing: "backOut",
          animationDelay: (idx) => idx * 120,
          data: pcaData.centroidPts.filter((c) => visibleClusters[c.cid]),
          itemStyle: {
            color: "#D62728",
            borderColor: "#1C1917",
            borderWidth: 1.5,
            opacity: 1,
          },
        }
      : null;

    const allSeries = centroidSeries ? [...fullClusterSeries, centroidSeries] : fullClusterSeries;

    const baseOption = {
      animation: true,
      animationDuration: 760,
      animationEasing: "cubicOut",
      textStyle: {
        fontFamily: "var(--font-sans), ui-sans-serif, system-ui, sans-serif",
      },
      toolbox: {
        right: 10,
        top: 2,
        itemSize: 13,
        feature: {
          saveAsImage: {
            title: "Unduh PNG",
            name: "visualisasi_klaster_pca_2d",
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
          const [pc1, pc2] = params.data.value;
          if (params.seriesName === "Centroid Klaster") {
            const c = params.data.meta;
            const cm = CLUSTER_META[params.data.cid];
            return `
              <div style="min-width:205px;">
                <div style="font-weight:700;color:#D62728;border-bottom:1px solid #F5F5F4;padding-bottom:4px;margin-bottom:4px;">
                  Centroid ${cm.name}
                </div>
                <div style="display:flex;justify-content:space-between;gap:12px;"><span>Rata-rata Recency:</span><b>${c.meanR} hari</b></div>
                <div style="display:flex;justify-content:space-between;gap:12px;"><span>Rata-rata Frequency:</span><b>${c.meanF}x</b></div>
                <div style="display:flex;justify-content:space-between;gap:12px;"><span>Rata-rata Monetary:</span><b>₹${c.meanM.toLocaleString("id-ID")}</b></div>
                <div style="margin-top:4px;font-size:10px;color:#78716C;font-family:var(--font-mono),monospace;">PC1: ${pc1} • PC2: ${pc2}</div>
              </div>
            `;
          }
          const m = params.data.meta;
          return `
            <div style="min-width:205px;">
              <div style="font-weight:700;color:#1C1917;border-bottom:1px solid #F5F5F4;padding-bottom:4px;margin-bottom:4px;display:flex;justify-content:space-between;">
                <span style="font-family:var(--font-mono),monospace;">${m.id}</span>
                <span style="font-size:10px;color:${CLUSTER_META[m.c]?.color};">${CLUSTER_META[m.c]?.name.split(" ")[0]} ${m.c}</span>
              </div>
              <div style="display:flex;justify-content:space-between;gap:12px;"><span style="color:#57534E;">Recency:</span><b>${m.r} hari</b></div>
              <div style="display:flex;justify-content:space-between;gap:12px;"><span style="color:#57534E;">Frequency:</span><b>${m.f}x</b></div>
              <div style="display:flex;justify-content:space-between;gap:12px;"><span style="color:#57534E;">Monetary:</span><b>₹${Number(m.m).toLocaleString("id-ID")}</b></div>
              <div style="display:flex;justify-content:space-between;gap:12px;"><span style="color:#57534E;">Panjang Profil:</span><b>${m.len} tok (${m.cat})</b></div>
              <div style="margin-top:4px;font-size:10px;color:#78716C;font-family:var(--font-mono),monospace;">PC1: ${pc1} • PC2: ${pc2}</div>
            </div>
          `;
        },
      },
      grid: {
        top: 34,
        right: 24,
        bottom: 48,
        left: 58,
      },
      xAxis: {
        type: "value",
        min: pcaData.bounds.xMin,
        max: pcaData.bounds.xMax,
        name: `Principal Component 1 (${pcaData.var1Pct}% varians)`,
        nameLocation: "middle",
        nameGap: 30,
        nameTextStyle: { color: "#1C1917", fontSize: 11, fontWeight: 600 },
        axisLine: { lineStyle: { color: "#D6D3D1" } },
        axisLabel: { color: "#57534E", fontSize: 10.5, fontFamily: "var(--font-mono), monospace" },
        splitLine: { lineStyle: { color: "#E7E5E4", type: "dashed" } },
      },
      yAxis: {
        type: "value",
        min: pcaData.bounds.yMin,
        max: pcaData.bounds.yMax,
        name: `Principal Component 2 (${pcaData.var2Pct}% varians)`,
        nameLocation: "middle",
        nameGap: 42,
        nameTextStyle: { color: "#1C1917", fontSize: 11, fontWeight: 600 },
        axisLine: { lineStyle: { color: "#D6D3D1" } },
        axisLabel: { color: "#57534E", fontSize: 10.5, fontFamily: "var(--font-mono), monospace" },
        splitLine: { lineStyle: { color: "#E7E5E4", type: "dashed" } },
      },
    };

    const timers = [];

    if (!pcaRevealedRef.current) {
      pcaRevealedRef.current = true;
      // Tahap 1: Tampilkan panggung sumbu PC1 & PC2 kosong terlebih dahulu
      chart.setOption(
        {
          ...baseOption,
          series: allSeries.map((ser) => ({ ...ser, data: [] })),
        },
        true
      );

      // Tahap 2: Mekarkan titik tiap klaster secara berantai (Klaster 1 -> 2 -> 3)
      fullClusterSeries.forEach((ser, idx) => {
        timers.push(
          setTimeout(() => {
            if (!chart.isDisposed()) {
              chart.setOption({ series: [ser] });
            }
          }, 110 + idx * 280)
        );
      });

      // Tahap 3: Munculkan simbol Centroid ✕ merah paling akhir dengan efek pop halus
      if (centroidSeries) {
        timers.push(
          setTimeout(() => {
            if (!chart.isDisposed()) {
              chart.setOption({ series: [centroidSeries] });
            }
          }, 110 + fullClusterSeries.length * 280 + 140)
        );
      }
    } else {
      chart.setOption({ ...baseOption, series: allSeries }, true);
    }

    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [mode, pcaData, visibleClusters, showCentroids]);

  // Render 3 Panel ECharts Boxplot RFM dengan Stage & Reveal (panggung kosong -> kotak muncul berantai kiri ke kanan -> outlier)
  useEffect(() => {
    if (mode !== "boxplot" || !rfmPoints.length) return;

    const metrics = [
      { key: "r", title: "Recency (Hari sejak Transaksi)", unit: "hari", fmt: (v) => `${Math.round(v)} hr` },
      { key: "f", title: "Frequency (Jumlah Transaksi)", unit: "x", fmt: (v) => `${Number(v).toFixed(0)}x` },
      { key: "m", title: "Monetary (Total Belanja, ₹)", unit: "₹", fmt: (v) => `₹${Math.round(v).toLocaleString("id-ID")}` },
    ];

    const observers = [];
    const timers = [];
    const activeCids = [1, 2, 3].filter((cid) => visibleClusters[cid]);
    const shouldStageReveal = !boxRevealedRef.current;
    if (shouldStageReveal) {
      boxRevealedRef.current = true;
    }

    metrics.forEach((metric, mIdx) => {
      const el = boxRefs.current[mIdx];
      if (!el) return;

      const chart = echarts.getInstanceByDom(el) || echarts.init(el, null, { renderer: "svg" });
      boxInsts.current[mIdx] = chart;

      const allVals = rfmPoints.map((p) => Number(p[metric.key]));
      const rawMax = Math.max(1, ...allVals);
      const yMax =
        metric.key === "m"
          ? Math.ceil((rawMax * 1.06) / 10000) * 10000
          : metric.key === "r"
            ? Math.ceil((rawMax * 1.06) / 100) * 100
            : Math.ceil(rawMax + 1);

      const boxItems = activeCids.map((cid) => {
        const vals = rfmPoints.filter((p) => p.c === cid).map((p) => Number(p[metric.key]));
        return { cid, ...computeTukeyBox(vals) };
      });

      const outlierDots = [];
      boxItems.forEach((b, idx) => {
        b.outliers.forEach((val) => {
          outlierDots.push({ value: [idx, val], cid: b.cid });
        });
      });

      const boxSeries = {
        id: `rfm-box-${metric.key}`,
        name: metric.title,
        type: "boxplot",
        boxWidth: [22, 40],
        animation: true,
        animationDuration: 920,
        animationEasing: "cubicOut",
        animationDelay: (idx) => idx * 140,
        animationDurationUpdate: 520,
        data: boxItems.map((b) => ({
          value: b.stats,
          itemStyle: {
            color: CLUSTER_META[b.cid].color,
            opacity: 0.78,
            borderColor: "#1C1917",
            borderWidth: 1.4,
          },
        })),
      };

      const outlierSeries = {
        id: `rfm-outlier-${metric.key}`,
        name: "Outlier",
        type: "scatter",
        symbolSize: 5,
        animation: true,
        animationDuration: 520,
        animationEasing: "cubicOut",
        animationDelay: (idx) => Math.min(idx * 16, 300),
        data: outlierDots,
        itemStyle: {
          color: "#FFFFFF",
          borderColor: "#57534E",
          borderWidth: 1.2,
        },
      };

      const baseOption = {
        animation: true,
        animationDuration: 920,
        animationEasing: "cubicOut",
        textStyle: {
          fontFamily: "var(--font-sans), ui-sans-serif, system-ui, sans-serif",
        },
        title: {
          text: metric.title,
          left: "center",
          top: 4,
          textStyle: { color: "#1C1917", fontSize: 12, fontWeight: 700 },
        },
        toolbox: {
          right: 6,
          top: 0,
          itemSize: 12,
          feature: {
            saveAsImage: {
              title: "Unduh PNG",
              name: `boxplot_rfm_${metric.key}`,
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
          padding: [9, 11],
          textStyle: { color: "#1C1917", fontSize: 11 },
          extraCssText: "box-shadow: 0 10px 25px -5px rgba(28, 25, 23, 0.12); border-radius: 10px;",
          formatter: (params) => {
            if (params.seriesType === "scatter") {
              const cm = CLUSTER_META[params.data.cid];
              return `<b>Outlier ${cm.name}</b><br/>Nilai: <span style="font-family:var(--font-mono),monospace;font-weight:700;">${metric.fmt(params.data.value[1])}</span>`;
            }
            const b = boxItems[params.dataIndex];
            if (!b) return "";
            const [minV, q1, med, q3, maxV] = b.stats;
            return `
              <div style="min-width:175px;">
                <div style="font-weight:700;color:${CLUSTER_META[b.cid].color};border-bottom:1px solid #F5F5F4;padding-bottom:3px;margin-bottom:4px;">
                  ${CLUSTER_META[b.cid].name}
                </div>
                <div style="display:flex;justify-content:space-between;"><span>Min:</span><b>${metric.fmt(minV)}</b></div>
                <div style="display:flex;justify-content:space-between;"><span>Q₁:</span><b>${metric.fmt(q1)}</b></div>
                <div style="display:flex;justify-content:space-between;"><span>Median:</span><b style="color:#9F1239;">${metric.fmt(med)}</b></div>
                <div style="display:flex;justify-content:space-between;"><span>Q₃:</span><b>${metric.fmt(q3)}</b></div>
                <div style="display:flex;justify-content:space-between;"><span>Whisker Atas:</span><b>${metric.fmt(maxV)}</b></div>
              </div>
            `;
          },
        },
        grid: {
          top: 38,
          right: 14,
          bottom: 42,
          left: metric.key === "m" ? 56 : 42,
        },
        xAxis: {
          type: "category",
          data: activeCids.map((cid) => CLUSTER_META[cid].short),
          axisLine: { lineStyle: { color: "#D6D3D1" } },
          axisTick: { show: false },
          axisLabel: { color: "#1C1917", fontSize: 10, fontWeight: 600, lineHeight: 13 },
        },
        yAxis: {
          type: "value",
          min: 0,
          max: yMax,
          axisLabel: {
            color: "#57534E",
            fontSize: 9.5,
            fontFamily: "var(--font-mono), monospace",
            formatter: (v) => (metric.key === "m" ? `${Math.round(v / 1000)}k` : String(v)),
          },
          splitLine: { lineStyle: { color: "#E7E5E4", type: "dashed" } },
        },
      };

      if (shouldStageReveal) {
        // Tahap 1: Tampilkan panggung sumbu kosong terlebih dahulu
        chart.setOption(
          {
            ...baseOption,
            series: [
              { ...boxSeries, data: [] },
              { ...outlierSeries, data: [] },
            ],
          },
          true
        );

        // Tahap 2: Munculkan kotak boxplot berantai dari panel kiri ke kanan (Recency -> Frequency -> Monetary)
        const baseDelay = 110 + mIdx * 200;
        timers.push(
          setTimeout(() => {
            if (!chart.isDisposed()) {
              chart.setOption({ series: [boxSeries] });
            }
          }, baseDelay)
        );

        // Tahap 3: Susul dengan titik outlier setelah kotak terbentuk
        timers.push(
          setTimeout(() => {
            if (!chart.isDisposed()) {
              chart.setOption({ series: [outlierSeries] });
            }
          }, baseDelay + 560)
        );
      } else {
        chart.setOption({ ...baseOption, series: [boxSeries, outlierSeries] }, true);
      }

      const ro = new ResizeObserver(() => chart.resize());
      ro.observe(el);
      observers.push(ro);
    });

    return () => {
      observers.forEach((ro) => ro.disconnect());
      timers.forEach(clearTimeout);
    };
  }, [mode, rfmPoints, visibleClusters]);

  // Cleanup dan reset status reveal saat unmount atau ganti mode
  useEffect(() => {
    return () => {
      pcaRevealedRef.current = false;
      boxRevealedRef.current = false;
      pcaInstRef.current?.dispose();
      pcaInstRef.current = null;
      boxInsts.current.forEach((inst) => inst?.dispose());
      boxInsts.current = [null, null, null];
    };
  }, [mode]);

  if (mode === "pca") {
    return (
      <div className="relative rounded-xl overflow-hidden border border-stone-200 bg-white p-2 sm:p-3">
        {pcaData && (
          <div className="flex items-center justify-between px-2 pb-1 text-[11px] text-[#57534E]">
            <span>
              Proyeksi Ruang <b>PCA 2D</b> (Total varians dijelaskan: <b className="text-[#9F1239]">{pcaData.totalPct}%</b>)
            </span>
            <span className="font-mono text-[10.5px]">PC1 ({pcaData.var1Pct}%) + PC2 ({pcaData.var2Pct}%)</span>
          </div>
        )}
        <div ref={pcaElRef} className="w-full h-[360px] sm:h-[395px]" />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-3">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[0, 1, 2].map((idx) => (
          <div key={idx} className="rounded-xl border border-stone-200/80 bg-white p-2.5">
            <div
              ref={(el) => {
                boxRefs.current[idx] = el;
              }}
              className="w-full h-[330px] sm:h-[360px]"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
