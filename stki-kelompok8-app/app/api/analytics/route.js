import { NextResponse } from "next/server";
import { loadCorpusFromSupabase, runComparativeSearch, BENCHMARK_QUERIES } from "@/lib/irEngine";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const corpus = await loadCorpusFromSupabase();
    const baseline = corpus.stats.baselineLengthPct;

    // 1. Sampel terstratifikasi (~600 titik) untuk Scatter Plot 3D RFM K-Means
    const byCluster = { 1: [], 2: [], 3: [] };
    let maxR = 1, maxF = 1, maxM = 1;
    for (const d of corpus.docs) {
      const m = d.meta;
      if (m.recency_days > maxR) maxR = m.recency_days;
      if (m.frequency > maxF) maxF = m.frequency;
      if (m.monetary > maxM) maxM = m.monetary;
      if (byCluster[m.cluster_id]) byCluster[m.cluster_id].push(m);
    }

    const rfmPoints = [];
    const centroids = {};
    for (const cid of [1, 2, 3]) {
      const list = byCluster[cid];
      const n = list.length || 1;
      const sumR = list.reduce((a, c) => a + Number(c.recency_days), 0);
      const sumF = list.reduce((a, c) => a + Number(c.frequency), 0);
      const sumM = list.reduce((a, c) => a + Number(c.monetary), 0);
      centroids[cid] = {
        count: list.length,
        meanR: Number((sumR / n).toFixed(1)),
        meanF: Number((sumF / n).toFixed(2)),
        meanM: Math.round(sumM / n),
      };

      const step = Math.max(1, Math.floor(list.length / 200));
      for (let i = 0; i < list.length && rfmPoints.length < 650; i += step) {
        const c = list[i];
        rfmPoints.push({
          id: c.customer_id,
          r: Number(c.recency_days),
          f: Number(c.frequency),
          m: Number(c.monetary),
          c: c.cluster_id,
          len: c.doc_length,
          cat: c.length_category,
        });
      }
    }

    // 2. Agregasi langsung 10 kueri uji untuk TF-IDF dan Kurva Sensitivitas BM25 (b = 0.00..1.00)
    const bValues = [0.0, 0.25, 0.5, 0.75, 1.0];
    const qCount = BENCHMARK_QUERIES.length || 1;
    let tfidfP = 0, tfidfS = 0, tfidfPj = 0, tfidfLoyal = 0, tfidfTotal = 0;
    let tfSumP10 = 0, tfSumR10 = 0, tfSumMap10 = 0, tfSumNdcg10 = 0;
    const sensitivityCurve = [];

    for (let bi = 0; bi < bValues.length; bi++) {
      const bVal = bValues[bi];
      let p = 0, s = 0, pj = 0, loyal = 0, total = 0;
      let sumP10 = 0, sumR10 = 0, sumMap10 = 0, sumNdcg10 = 0;

      for (const bq of BENCHMARK_QUERIES) {
        const res = runComparativeSearch(corpus, bq.query, 1.5, bVal, 10);
        sumP10 += res.bm25Summary.precisionAtK;
        sumR10 += res.bm25Summary.recallAtK;
        sumMap10 += res.bm25Summary.apAtK;
        sumNdcg10 += res.bm25Summary.ndcgAtK;

        for (const r of res.bm25Results) {
          total++;
          if (r.length_category === "Pendek") p++;
          else if (r.length_category === "Sedang") s++;
          else pj++;
          if (r.cluster_id === 1) loyal++;
        }

        if (bi === 0) {
          tfSumP10 += res.tfidfSummary.precisionAtK;
          tfSumR10 += res.tfidfSummary.recallAtK;
          tfSumMap10 += res.tfidfSummary.apAtK;
          tfSumNdcg10 += res.tfidfSummary.ndcgAtK;

          for (const r of res.tfidfResults) {
            tfidfTotal++;
            if (r.length_category === "Pendek") tfidfP++;
            else if (r.length_category === "Sedang") tfidfS++;
            else tfidfPj++;
            if (r.cluster_id === 1) tfidfLoyal++;
          }
        }
      }

      const pendekPct = Number(((p / (total || 1)) * 100).toFixed(2));
      const sedangPct = Number(((s / (total || 1)) * 100).toFixed(2));
      const panjangPct = Number(((pj / (total || 1)) * 100).toFixed(2));
      const loyalPct = Number(((loyal / (total || 1)) * 100).toFixed(2));
      const deviationPct = Number(
        (
          Math.abs(pendekPct - baseline.Pendek) +
          Math.abs(sedangPct - baseline.Sedang) +
          Math.abs(panjangPct - baseline.Panjang)
        ).toFixed(2)
      );

      sensitivityCurve.push({
        b: bVal,
        pendekPct,
        sedangPct,
        panjangPct,
        loyalPct,
        deviationPct,
        precisionAt10: Number((sumP10 / qCount).toFixed(4)),
        recallAt10: Number((sumR10 / qCount).toFixed(4)),
        mapAt10: Number((sumMap10 / qCount).toFixed(4)),
        ndcgAt10: Number((sumNdcg10 / qCount).toFixed(4)),
      });
    }

    const tfPendek = Number(((tfidfP / (tfidfTotal || 1)) * 100).toFixed(2));
    const tfSedang = Number(((tfidfS / (tfidfTotal || 1)) * 100).toFixed(2));
    const tfPanjang = Number(((tfidfPj / (tfidfTotal || 1)) * 100).toFixed(2));
    const tfLoyal = Number(((tfidfLoyal / (tfidfTotal || 1)) * 100).toFixed(2));
    const tfDeviation = Number(
      (
        Math.abs(tfPendek - baseline.Pendek) +
        Math.abs(tfSedang - baseline.Sedang) +
        Math.abs(tfPanjang - baseline.Panjang)
      ).toFixed(2)
    );

    return NextResponse.json({
      baseline,
      bounds: { maxR, maxF, maxM },
      centroids,
      rfmPoints,
      tfidfAgg: {
        pendekPct: tfPendek,
        sedangPct: tfSedang,
        panjangPct: tfPanjang,
        loyalPct: tfLoyal,
        deviationPct: tfDeviation,
        precisionAt10: Number((tfSumP10 / qCount).toFixed(4)),
        recallAt10: Number((tfSumR10 / qCount).toFixed(4)),
        mapAt10: Number((tfSumMap10 / qCount).toFixed(4)),
        ndcgAt10: Number((tfSumNdcg10 / qCount).toFixed(4)),
      },
      sensitivityCurve,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal memuat data analitik." },
      { status: 500 }
    );
  }
}
