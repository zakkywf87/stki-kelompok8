/**
 * Utilitas murni & konstanta domain IR (STKI Kelompok 8).
 * Dipisahkan untuk memenuhi prinsip SRP, DRY, dan menghindari magic numbers.
 */

export const DEFAULT_IR_PARAMS = Object.freeze({
  query: "brand_nike",
  k1: 1.5,
  b: 0.5,
  topK: 10,
  avgDocLength: 21.27,
  sliderDebounceMs: 220,
});

export const RANGE_LIMITS = Object.freeze({
  b: { min: 0, max: 1, step: 0.05 },
  k1: { min: 0.5, max: 3.0, step: 0.1 },
});

export const PREFIX_META = Object.freeze({
  brand: { label: "Merek" },
  item: { label: "Produk" },
  category: { label: "Kategori" },
  store: { label: "Toko" },
  payment: { label: "Bayar" },
  delivery: { label: "Kirim" },
  festival: { label: "Promo" },
});

export const POPULAR_QUERY_IDS = Object.freeze(["Q01", "Q05", "Q07", "Q09"]);

export const TAB_TITLES = Object.freeze({
  search: "Komparasi TF-IDF & BM25 - STKI Kelompok 8",
  analytics: "Analitik Visual - STKI Kelompok 8",
  customers: "Database Profil - STKI Kelompok 8",
  logs: "Riwayat Pencarian - STKI Kelompok 8",
});

const CLUSTER_META_MAP = Object.freeze({
  1: {
    short: "Loyal",
    full: "Klaster 1 (Loyal)",
    dot: "bg-[#15803D]",
    text: "text-[#15803D]",
    softBg: "bg-green-50 border-green-200 text-[#15803D]",
  },
  2: {
    short: "Reguler",
    full: "Klaster 2 (Reguler)",
    dot: "bg-[#1D4ED8]",
    text: "text-[#1D4ED8]",
    softBg: "bg-blue-50 border-blue-200 text-[#1D4ED8]",
  },
  3: {
    short: "Berisiko",
    full: "Klaster 3 (Berisiko)",
    dot: "bg-[#B45309]",
    text: "text-[#B45309]",
    softBg: "bg-amber-50 border-amber-200 text-[#B45309]",
  },
});

const LENGTH_DOT_MAP = Object.freeze({
  Pendek: "bg-amber-600",
  Sedang: "bg-[#1D4ED8]",
  Panjang: "bg-[#9F1239]",
});

export function formatTokenHuman(token) {
  const idx = token.indexOf("_");
  if (idx === -1) {
    return { prefix: "other", group: "Token", human: token };
  }
  const prefix = token.slice(0, idx);
  const rawVal = token.slice(idx + 1);
  const meta = PREFIX_META[prefix] || { label: prefix };
  const human = rawVal
    .split("_")
    .map((word) => {
      if (word === "upi") return "UPI";
      if (word === "n") return "N/A";
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
  return { prefix, group: meta.label, human };
}

export function clusterMeta(clusterId) {
  return CLUSTER_META_MAP[clusterId] || CLUSTER_META_MAP[3];
}

export function lengthDotColor(lengthCategory) {
  return LENGTH_DOT_MAP[lengthCategory] || LENGTH_DOT_MAP.Panjang;
}

export function getMatchedTokenCounts(profileText, queryTerms) {
  if (!profileText || !queryTerms?.length) return [];
  const counts = {};
  const querySet = new Set(queryTerms);
  for (const token of profileText.split(/\s+/)) {
    if (querySet.has(token)) {
      counts[token] = (counts[token] || 0) + 1;
    }
  }
  return Object.entries(counts).map(([token, count]) => ({
    token,
    count,
    ...formatTokenHuman(token),
  }));
}

/**
 * Menghasilkan inline style linear-gradient untuk track aktif slider .nordic-range (DRY).
 */
export function buildRangeFillStyle(value, min, max, activeColor = "#9F1239", trackColor = "#E7E5E4") {
  const span = max - min || 1;
  const pct = Math.max(0, Math.min(100, ((value - min) / span) * 100));
  return {
    background: `linear-gradient(to right, ${activeColor} 0%, ${activeColor} ${pct}%, ${trackColor} ${pct}%, ${trackColor} 100%)`,
  };
}

/**
 * Menghitung rincian pembobotan Okapi BM25 & TF-IDF per token untuk Calculation Inspector.
 */
export function computeInspectorAudit({
  customer,
  searchResult,
  stats,
  k1,
  b,
  activeTokens,
}) {
  if (!customer) return null;

  const dl = Number(customer.doc_length || 0);
  const avgdl = searchResult?.corpusMeta?.avgdl || stats?.avgDocLength || DEFAULT_IR_PARAMS.avgDocLength;
  const activeK1 = searchResult?.params?.k1 ?? k1;
  const activeB = searchResult?.params?.b ?? b;
  const lengthNorm = 1 - activeB + activeB * (dl / avgdl);

  const tokens = (customer.profile_text || "").split(/\s+/).filter(Boolean);
  const tfMap = {};
  for (const tok of tokens) {
    tfMap[tok] = (tfMap[tok] || 0) + 1;
  }

  const queryTerms = searchResult?.queryTerms || activeTokens;
  const termStats = searchResult?.termStats || {};
  const breakdown = [];
  let totalBm25 = 0;

  for (const term of queryTerms) {
    const tf = tfMap[term] || 0;
    const st = termStats[term];
    const df = st?.df ?? null;
    const tfidfIdf = st?.tfidfIdf ?? null;
    const bm25Idf = st?.bm25Idf ?? null;
    const bm25Contrib =
      tf > 0 && bm25Idf !== null
        ? (bm25Idf * (tf * (activeK1 + 1))) / (tf + activeK1 * lengthNorm)
        : 0;
    const rawTfidfWeight = tf > 0 && tfidfIdf !== null ? tf * tfidfIdf : 0;

    totalBm25 += bm25Contrib;
    breakdown.push({
      term,
      ...formatTokenHuman(term),
      tf,
      df,
      tfidfIdf,
      bm25Idf,
      rawTfidfWeight: Number(rawTfidfWeight.toFixed(4)),
      bm25Contrib: Number(bm25Contrib.toFixed(4)),
    });
  }

  const maxContrib = Math.max(0.0001, ...breakdown.map((item) => item.bm25Contrib));
  const contribMap = {};
  for (const item of breakdown) {
    contribMap[item.term] = item.bm25Contrib / maxContrib;
  }

  return {
    dl,
    avgdl,
    lengthRatio: Number((dl / avgdl).toFixed(2)),
    lengthNorm: Number(lengthNorm.toFixed(4)),
    activeK1,
    activeB,
    breakdown,
    totalBm25: Number(totalBm25.toFixed(4)),
    contribMap,
  };
}
