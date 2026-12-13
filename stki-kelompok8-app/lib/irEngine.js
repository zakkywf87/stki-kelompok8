import { getSupabaseClient } from "./supabase";

export const BENCHMARK_QUERIES = [
  {
    id: "Q01",
    term_count: 1,
    query: "brand_nike",
    description: "Pencarian preferensi pelanggan merek Nike",
  },
  {
    id: "Q02",
    term_count: 1,
    query: "item_running_shoes",
    description: "Pencarian pembeli produk spesifik sepatu lari",
  },
  {
    id: "Q03",
    term_count: 2,
    query: "brand_puma category_footwear",
    description: "Pencarian alas kaki bermerek Puma",
  },
  {
    id: "Q04",
    term_count: 2,
    query: "item_kurta payment_upi",
    description: "Pencarian busana Kurta dengan pembayaran UPI",
  },
  {
    id: "Q05",
    term_count: 2,
    query: "brand_levis item_jeans",
    description: "Pencarian celana jeans bermerek Levis",
  },
  {
    id: "Q06",
    term_count: 3,
    query: "brand_zara item_dress store_amazon",
    description: "Pencarian gaun Zara melalui Amazon",
  },
  {
    id: "Q07",
    term_count: 3,
    query: "category_footwear item_sneakers delivery_express",
    description: "Pencarian sneakers kirim kilat Express",
  },
  {
    id: "Q08",
    term_count: 3,
    query: "brand_max item_trousers payment_credit_card",
    description: "Pencarian celana Max bayar kartu kredit",
  },
  {
    id: "Q09",
    term_count: 4,
    query: "brand_adidas category_footwear item_running_shoes store_myntra",
    description: "Pencarian sepatu lari Adidas di Myntra",
  },
  {
    id: "Q10",
    term_count: 4,
    query: "brand_biba item_saree store_in_store_purchase festival_in_store_festival_offer",
    description: "Pencarian saree Biba saat promo festival toko",
  },
];

let corpusCache = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 10 * 60 * 1000;

export async function loadCorpusFromSupabase(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && corpusCache && now - cacheTimestamp < CACHE_TTL_MS) {
    return corpusCache;
  }

  const supabase = getSupabaseClient();
  const pageSize = 1000;
  let allRows = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("customer_profiles")
      .select(
        "customer_id, recency_days, frequency, monetary, age, gender, location, subscription_status, cluster_id, cluster_label, doc_length, length_category, profile_text"
      )
      .order("customer_id", { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) {
      throw new Error(`Gagal memuat data dari Supabase: ${error.message}`);
    }
    if (!data || data.length === 0) break;

    allRows = allRows.concat(data);
    if (data.length < pageSize) break;
    from += pageSize;
  }

  if (allRows.length === 0) {
    throw new Error(
      "Tabel customer_profiles di Supabase masih kosong. Silakan impor file supabase/customer_profiles.csv terlebih dahulu."
    );
  }

  const N = allRows.length;
  let totalTokens = 0;
  const dfCounts = new Map();
  const docs = new Array(N);
  const docsById = new Map();

  for (let i = 0; i < N; i++) {
    const row = allRows[i];
    const tokens = (row.profile_text || "").trim().split(/\s+/).filter(Boolean);
    const dl = tokens.length;
    totalTokens += dl;

    const tf = new Map();
    for (let j = 0; j < dl; j++) {
      const t = tokens[j];
      tf.set(t, (tf.get(t) || 0) + 1);
    }
    for (const term of tf.keys()) {
      dfCounts.set(term, (dfCounts.get(term) || 0) + 1);
    }

    const docObj = { meta: row, dl, tf };
    docs[i] = docObj;
    docsById.set(row.customer_id, docObj);
  }

  const avgdl = totalTokens / N;

  const tfidfIdf = new Map();
  const bm25Idf = new Map();

  for (const [term, df] of dfCounts.entries()) {
    tfidfIdf.set(term, Math.log((1 + N) / (1 + df)) + 1.0);
    bm25Idf.set(term, Math.log((N - df + 0.5) / (df + 0.5) + 1.0));
  }

  for (let i = 0; i < N; i++) {
    let sumSq = 0;
    for (const [term, count] of docs[i].tf.entries()) {
      const w = count * (tfidfIdf.get(term) || 0);
      sumSq += w * w;
    }
    docs[i].l2Norm = Math.sqrt(sumSq) || 1.0;
  }

  const clusterCounts = { 1: 0, 2: 0, 3: 0 };
  const lengthCounts = { Pendek: 0, Sedang: 0, Panjang: 0 };
  for (const d of docs) {
    clusterCounts[d.meta.cluster_id] = (clusterCounts[d.meta.cluster_id] || 0) + 1;
    lengthCounts[d.meta.length_category] = (lengthCounts[d.meta.length_category] || 0) + 1;
  }

  const vocabulary = Array.from(dfCounts.keys()).sort();

  corpusCache = {
    N,
    avgdl,
    docs,
    docsById,
    dfCounts,
    tfidfIdf,
    bm25Idf,
    vocabulary,
    stats: {
      totalCustomers: N,
      vocabSize: vocabulary.length,
      avgDocLength: Number(avgdl.toFixed(2)),
      clusterCounts,
      lengthCounts,
      baselineLengthPct: {
        Pendek: Number(((lengthCounts.Pendek / N) * 100).toFixed(2)),
        Sedang: Number(((lengthCounts.Sedang / N) * 100).toFixed(2)),
        Panjang: Number(((lengthCounts.Panjang / N) * 100).toFixed(2)),
      },
    },
  };
  cacheTimestamp = now;
  return corpusCache;
}

function evaluateDocumentRelevance(docTf, uniqueQueryTerms) {
  let matched = 0;
  let hasRepeat = false;
  for (let i = 0; i < uniqueQueryTerms.length; i++) {
    const f = docTf.get(uniqueQueryTerms[i]) || 0;
    if (f > 0) {
      matched++;
      if (f > 1) hasRepeat = true;
    }
  }
  const binary = matched === uniqueQueryTerms.length ? 1 : 0;
  let grade = 0;
  if (matched === 0) grade = 0;
  else if (matched < uniqueQueryTerms.length) grade = 1;
  else grade = hasRepeat ? 3 : 2;

  return { binary, grade };
}

function buildQueryGroundTruth(corpus, uniqueQueryTerms, k) {
  let totalRelevant = 0;
  const gradeCounts = [0, 0, 0, 0];

  for (let i = 0; i < corpus.N; i++) {
    const { binary, grade } = evaluateDocumentRelevance(corpus.docs[i].tf, uniqueQueryTerms);
    if (binary === 1) totalRelevant++;
    gradeCounts[grade]++;
  }

  let idcg = 0;
  let pos = 0;
  for (let g = 3; g >= 1 && pos < k; g--) {
    const take = Math.min(gradeCounts[g], k - pos);
    for (let j = 0; j < take; j++) {
      pos++;
      idcg += (Math.pow(2, g) - 1) / Math.log2(pos + 1);
    }
  }

  return { totalRelevant, idcg };
}

function computeRelevanceMetrics(corpus, uniqueQueryTerms, rankedResults, groundTruth, k) {
  const effectiveK = Math.max(1, k);
  const { totalRelevant, idcg } = groundTruth;

  let relFound = 0;
  let apSum = 0;
  let dcg = 0;

  for (let i = 0; i < rankedResults.length && i < effectiveK; i++) {
    const item = rankedResults[i];
    const docObj = corpus.docsById?.get(item.customer_id);
    const { binary, grade } = docObj
      ? evaluateDocumentRelevance(docObj.tf, uniqueQueryTerms)
      : { binary: 0, grade: 0 };

    const rankPos = i + 1;
    if (binary === 1) {
      relFound++;
      apSum += relFound / rankPos;
    }
    if (grade > 0) {
      dcg += (Math.pow(2, grade) - 1) / Math.log2(rankPos + 1);
    }
  }

  const precisionAtK = Number((relFound / effectiveK).toFixed(4));
  const recallAtK = totalRelevant > 0 ? Number((relFound / totalRelevant).toFixed(4)) : 0;
  const apDenom = Math.min(totalRelevant, effectiveK);
  const apAtK = apDenom > 0 ? Number((apSum / apDenom).toFixed(4)) : 0;
  const ndcgAtK = idcg > 0 ? Number((dcg / idcg).toFixed(4)) : 0;

  return { precisionAtK, recallAtK, apAtK, ndcgAtK, totalRelevant };
}

function summarizeResults(results, baselineLengthPct, relevanceMetrics = null) {
  const total = results.length;
  const baseRel = relevanceMetrics || {
    precisionAtK: 0,
    recallAtK: 0,
    apAtK: 0,
    ndcgAtK: 0,
    totalRelevant: 0,
  };

  if (total === 0) {
    return {
      pendekPct: 0,
      sedangPct: 0,
      panjangPct: 0,
      loyalPct: 0,
      regulerPct: 0,
      berisikoPct: 0,
      totalDeviationPct: 0,
      avgDocLength: 0,
      ...baseRel,
    };
  }

  let p = 0, s = 0, pj = 0;
  let c1 = 0, c2 = 0, c3 = 0;
  let sumLen = 0;

  for (const r of results) {
    if (r.length_category === "Pendek") p++;
    else if (r.length_category === "Sedang") s++;
    else pj++;

    if (r.cluster_id === 1) c1++;
    else if (r.cluster_id === 2) c2++;
    else c3++;

    sumLen += r.doc_length;
  }

  const pendekPct = Number(((p / total) * 100).toFixed(2));
  const sedangPct = Number(((s / total) * 100).toFixed(2));
  const panjangPct = Number(((pj / total) * 100).toFixed(2));
  const totalDeviationPct = Number(
    (
      Math.abs(pendekPct - baselineLengthPct.Pendek) +
      Math.abs(sedangPct - baselineLengthPct.Sedang) +
      Math.abs(panjangPct - baselineLengthPct.Panjang)
    ).toFixed(2)
  );

  return {
    pendekPct,
    sedangPct,
    panjangPct,
    loyalPct: Number(((c1 / total) * 100).toFixed(2)),
    regulerPct: Number(((c2 / total) * 100).toFixed(2)),
    berisikoPct: Number(((c3 / total) * 100).toFixed(2)),
    totalDeviationPct,
    avgDocLength: Number((sumLen / total).toFixed(2)),
    ...baseRel,
  };
}

export function runComparativeSearch(corpus, queryText, k1 = 1.5, b = 0.5, topK = 10) {
  const rawTerms = (queryText || "").trim().split(/\s+/).filter(Boolean);
  if (rawTerms.length === 0) {
    return {
      queryTerms: [],
      matchedCount: 0,
      tfidfResults: [],
      bm25Results: [],
      tfidfSummary: summarizeResults([], corpus.stats.baselineLengthPct),
      bm25Summary: summarizeResults([], corpus.stats.baselineLengthPct),
    };
  }

  const uniqueTerms = Array.from(new Set(rawTerms));

  const qVec = new Map();
  for (const t of rawTerms) {
    const idf = corpus.tfidfIdf.get(t);
    if (idf !== undefined) {
      qVec.set(t, (qVec.get(t) || 0) + idf);
    }
  }
  let qNormSq = 0;
  for (const val of qVec.values()) qNormSq += val * val;
  const qNorm = Math.sqrt(qNormSq) || 1.0;

  const tfidfAll = [];
  const bm25All = [];

  for (let i = 0; i < corpus.N; i++) {
    const d = corpus.docs[i];

    let dot = 0;
    for (const [term, qWeight] of qVec.entries()) {
      const f = d.tf.get(term);
      if (f) {
        dot += f * (corpus.tfidfIdf.get(term) || 0) * qWeight;
      }
    }
    if (dot > 0) {
      const cosScore = dot / (d.l2Norm * qNorm);
      tfidfAll.push({
        score: Number(cosScore.toFixed(4)),
        ...d.meta,
      });
    }

    let bm25Score = 0;
    for (const term of rawTerms) {
      const f = d.tf.get(term);
      if (!f) continue;
      const idf = corpus.bm25Idf.get(term) || 0;
      const denom = f + k1 * (1.0 - b + b * (d.dl / corpus.avgdl));
      bm25Score += idf * ((f * (k1 + 1.0)) / denom);
    }
    if (bm25Score > 0) {
      bm25All.push({
        score: Number(bm25Score.toFixed(4)),
        ...d.meta,
      });
    }
  }

  tfidfAll.sort((a, c) => c.score - a.score || a.customer_id.localeCompare(c.customer_id));
  bm25All.sort((a, c) => c.score - a.score || a.customer_id.localeCompare(c.customer_id));

  const tfidfTop = tfidfAll.slice(0, topK).map((item, idx) => ({ rank: idx + 1, ...item }));
  const bm25Top = bm25All.slice(0, topK).map((item, idx) => ({ rank: idx + 1, ...item }));

  const groundTruth = buildQueryGroundTruth(corpus, uniqueTerms, topK);
  const tfidfRel = computeRelevanceMetrics(corpus, uniqueTerms, tfidfTop, groundTruth, topK);
  const bm25Rel = computeRelevanceMetrics(corpus, uniqueTerms, bm25Top, groundTruth, topK);

  return {
    queryTerms: rawTerms,
    matchedCount: Math.max(tfidfAll.length, bm25All.length),
    tfidfResults: tfidfTop,
    bm25Results: bm25Top,
    tfidfSummary: summarizeResults(tfidfTop, corpus.stats.baselineLengthPct, tfidfRel),
    bm25Summary: summarizeResults(bm25Top, corpus.stats.baselineLengthPct, bm25Rel),
  };
}
