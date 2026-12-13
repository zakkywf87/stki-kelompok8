"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import {
  Search,
  Database,
  SlidersHorizontal,
  History,
  Users,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Eye,
  X,
  BarChart3,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Sparkles,
  ArrowUp,
  ArrowDown,
  Minus,
  Filter,
  Tag,
  Layers,
  Sigma,
} from "lucide-react";
import AnalyticsPanel from "@/components/AnalyticsPanel";
import FormulaModal from "@/components/FormulaModal";

const PREFIX_META = {
  brand: { label: "Merek", badge: "bg-violet-50 text-violet-800 border-violet-200" },
  item: { label: "Produk", badge: "bg-indigo-50 text-indigo-800 border-indigo-200" },
  category: { label: "Kategori", badge: "bg-sky-50 text-sky-800 border-sky-200" },
  store: { label: "Toko", badge: "bg-teal-50 text-teal-800 border-teal-200" },
  payment: { label: "Bayar", badge: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  delivery: { label: "Kirim", badge: "bg-amber-50 text-amber-800 border-amber-200" },
  festival: { label: "Promo", badge: "bg-rose-50 text-rose-800 border-rose-200" },
};

const POPULAR_QUERY_IDS = ["Q01", "Q05", "Q07", "Q09"];

function formatTokenHuman(token) {
  const idx = token.indexOf("_");
  if (idx === -1) {
    return { prefix: "other", group: "Token", human: token, badge: "bg-slate-100 text-slate-700 border-slate-200" };
  }
  const prefix = token.slice(0, idx);
  const rawVal = token.slice(idx + 1);
  const meta = PREFIX_META[prefix] || { label: prefix, badge: "bg-slate-100 text-slate-700 border-slate-200" };
  const human = rawVal
    .split("_")
    .map((w) => (w === "upi" ? "UPI" : w === "n" ? "N/A" : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
  return { prefix, group: meta.label, human, badge: meta.badge };
}

function clusterBadgeClass(id) {
  if (id === 1) return "bg-emerald-50 text-emerald-800 border-emerald-200";
  if (id === 2) return "bg-blue-50 text-blue-800 border-blue-200";
  return "bg-rose-50 text-rose-800 border-rose-200";
}

function lengthBadgeClass(cat) {
  if (cat === "Pendek") return "bg-amber-50 text-amber-800 border-amber-200";
  if (cat === "Sedang") return "bg-sky-50 text-sky-800 border-sky-200";
  return "bg-indigo-50 text-indigo-800 border-indigo-200";
}

function shortClusterName(id) {
  if (id === 1) return "Klaster 1 (Loyal)";
  if (id === 2) return "Klaster 2 (Reguler)";
  return "Klaster 3 (Berisiko)";
}

function getMatchedTokenCounts(profileText, queryTerms) {
  if (!profileText || !queryTerms?.length) return [];
  const counts = {};
  const qSet = new Set(queryTerms);
  for (const t of profileText.split(/\s+/)) {
    if (qSet.has(t)) counts[t] = (counts[t] || 0) + 1;
  }
  return Object.entries(counts).map(([token, count]) => ({ token, count, ...formatTokenHuman(token) }));
}

export default function HomePage() {
  const [activeTab, setActiveTab] = useState("search");
  const [dbStatus, setDbStatus] = useState({ loading: true, connected: false, error: "" });
  const [stats, setStats] = useState(null);
  const [benchmarkQueries, setBenchmarkQueries] = useState([]);
  const [vocabulary, setVocabulary] = useState([]);

  const [query, setQuery] = useState("brand_nike");
  const [tokenFilterInput, setTokenFilterInput] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showFormula, setShowFormula] = useState(false);
  const [highlightCluster, setHighlightCluster] = useState(null);
  const [k1, setK1] = useState(1.5);
  const [b, setB] = useState(0.5);
  const [topK, setTopK] = useState(10);
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState("");

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [custItems, setCustItems] = useState([]);
  const [custPage, setCustPage] = useState(1);
  const [custTotalPages, setCustTotalPages] = useState(1);
  const [custTotal, setCustTotal] = useState(0);
  const [custCluster, setCustCluster] = useState("all");
  const [custLength, setCustLength] = useState("all");
  const [custSearch, setCustSearch] = useState("");
  const [custLoading, setCustLoading] = useState(false);

  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const activeTokens = useMemo(() => query.trim().split(/\s+/).filter(Boolean), [query]);

  const groupedVocab = useMemo(() => {
    const groups = {};
    for (const tok of vocabulary) {
      const info = formatTokenHuman(tok);
      if (!groups[info.prefix]) groups[info.prefix] = [];
      groups[info.prefix].push({ token: tok, ...info });
    }
    return groups;
  }, [vocabulary]);

  const tokenSuggestions = useMemo(() => {
    const q = tokenFilterInput.trim().toLowerCase();
    if (!q) return [];
    return vocabulary
      .map((tok) => ({ token: tok, ...formatTokenHuman(tok) }))
      .filter(
        (item) =>
          !activeTokens.includes(item.token) &&
          (item.human.toLowerCase().includes(q) ||
            item.group.toLowerCase().includes(q) ||
            item.token.toLowerCase().includes(q))
      )
      .slice(0, 7);
  }, [tokenFilterInput, vocabulary, activeTokens]);

  const executeSearch = useCallback(async (qText, k1Val, bVal, topKVal, saveLog = true) => {
    if (!qText.trim()) return;
    setSearching(true);
    setSearchError("");
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: qText, k1: k1Val, b: bVal, topK: topKVal, saveLog }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Pencarian gagal.");
      setSearchResult(data);
    } catch (e) {
      setSearchError(e.message);
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const res = await fetch("/api/stats");
        const data = await res.json();
        if (!res.ok || !data.connected) throw new Error(data.error || "Tidak dapat terhubung ke database.");
        setStats(data.stats);
        setBenchmarkQueries(data.benchmarkQueries || []);
        setVocabulary(data.vocabulary || []);
        setDbStatus({ loading: false, connected: true, error: "" });
        executeSearch("brand_nike", 1.5, 0.5, 10, false);
      } catch (e) {
        setDbStatus({ loading: false, connected: false, error: e.message });
      }
    }
    init();
  }, [executeSearch]);

  const fetchCustomers = useCallback(async () => {
    setCustLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(custPage),
        cluster: custCluster,
        length: custLength,
        q: custSearch,
      });
      const res = await fetch(`/api/customers?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setCustItems(data.items || []);
        setCustTotal(data.total || 0);
        setCustTotalPages(data.totalPages || 1);
      }
    } finally {
      setCustLoading(false);
    }
  }, [custPage, custCluster, custLength, custSearch]);

  useEffect(() => {
    if (activeTab === "customers" && dbStatus.connected) fetchCustomers();
  }, [activeTab, dbStatus.connected, fetchCustomers]);

  const fetchLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const res = await fetch("/api/logs");
      const data = await res.json();
      if (res.ok) setLogs(data.logs || []);
    } finally {
      setLogsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "logs" && dbStatus.connected) fetchLogs();
  }, [activeTab, dbStatus.connected, fetchLogs]);

  const handleDeleteLog = async (id) => {
    await fetch(id ? `/api/logs?id=${id}` : "/api/logs", { method: "DELETE" });
    fetchLogs();
  };

  const handleAddToken = (tok, autoRun = true) => {
    if (!tok || activeTokens.includes(tok)) return;
    const next = [...activeTokens, tok].join(" ");
    setQuery(next);
    setTokenFilterInput("");
    if (autoRun) executeSearch(next, k1, b, topK, true);
  };

  const handleRemoveToken = (tok) => {
    const next = activeTokens.filter((t) => t !== tok).join(" ");
    setQuery(next);
    if (next) executeSearch(next, k1, b, topK, true);
  };

  const handleSelectBenchmark = (qStr) => {
    setQuery(qStr);
    executeSearch(qStr, k1, b, topK, true);
  };

  const handleResetParams = () => {
    setK1(1.5);
    setB(0.5);
    setTopK(10);
    setHighlightCluster(null);
    if (query.trim()) executeSearch(query, 1.5, 0.5, 10, true);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (tokenFilterInput.trim() && tokenSuggestions.length > 0) {
      handleAddToken(tokenSuggestions[0].token, true);
      return;
    }
    executeSearch(query, k1, b, topK, true);
  };

  const tfidfRankMap = useMemo(() => {
    const map = new Map();
    if (searchResult?.tfidfResults) {
      for (const r of searchResult.tfidfResults) map.set(r.customer_id, r.rank);
    }
    return map;
  }, [searchResult]);

  const insightText = useMemo(() => {
    if (!searchResult || searchResult.tfidfResults.length === 0) return null;
    const tf = searchResult.tfidfSummary;
    const bm = searchResult.bm25Summary;
    const devDiff = Number((tf.totalDeviationPct - bm.totalDeviationPct).toFixed(2));
    const shortDiff = Number((tf.pendekPct - bm.pendekPct).toFixed(2));
    const loyalDiff = Number((bm.loyalPct - tf.loyalPct).toFixed(2));
    const headline =
      devDiff > 0
        ? `Okapi BM25 (b=${searchResult.params.b.toFixed(2)}) memangkas deviasi bias panjang sebesar ${devDiff}% dibanding TF-IDF (${tf.totalDeviationPct}% → ${bm.totalDeviationPct}%).`
        : devDiff < 0
        ? `Pada b=${searchResult.params.b.toFixed(2)}, deviasi BM25 (${bm.totalDeviationPct}%) lebih tinggi ${Math.abs(devDiff)}% dari TF-IDF — coba kembalikan ke b=0.50 (Optimal).`
        : `Deviasi panjang TF-IDF dan Okapi BM25 seimbang di ${bm.totalDeviationPct}%.`;
    const detail = `Dokumen pendek ${shortDiff >= 0 ? `turun ${shortDiff}%` : `naik ${Math.abs(shortDiff)}%`} (${tf.pendekPct}% → ${bm.pendekPct}%) • Klaster Loyal ${loyalDiff >= 0 ? `naik +${loyalDiff}%` : `berubah ${loyalDiff}%`} (${tf.loyalPct}% → ${bm.loyalPct}%).`;
    return { headline, detail, bm25Better: devDiff >= 0 };
  }, [searchResult]);

  const popularQueries = useMemo(
    () => benchmarkQueries.filter((q) => POPULAR_QUERY_IDS.includes(q.id)),
    [benchmarkQueries]
  );

  const maxTfidfScore = searchResult?.tfidfResults?.[0]?.score || 1;
  const maxBm25Score = searchResult?.bm25Results?.[0]?.score || 1;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Compact Sticky Navbar + Segmented Tabs */}
      <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-md text-white border-b border-slate-800/80 shadow-sm">
        <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-inner shrink-0">
              <Layers className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold leading-tight tracking-tight">
                STKI Kelompok 8 <span className="text-indigo-300 font-semibold hidden sm:inline">• TF-IDF vs Okapi BM25</span>
              </h1>
              <p className="text-[11px] text-slate-400 leading-tight">
                Temu Kembali Profil Pelanggan E-Commerce • S1 PTI UNESA
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800 overflow-x-auto">
            {[
              { id: "search", label: "Komparasi IR", Icon: Search },
              { id: "analytics", label: "Analitik 3D", Icon: BarChart3 },
              { id: "customers", label: "Database", Icon: Users },
              { id: "logs", label: "Riwayat", Icon: History },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  activeTab === id
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/80"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </nav>

          <div className="text-[11px] shrink-0">
            {dbStatus.loading ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                <RefreshCw className="w-3 h-3 animate-spin" /> Menghubungkan...
              </span>
            ) : dbStatus.connected ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/90 text-emerald-300 border border-emerald-700/60 font-medium tabular-nums">
                <CheckCircle2 className="w-3 h-3" />
                Supabase • {stats?.totalCustomers?.toLocaleString("id-ID")}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-950/90 text-rose-300 border border-rose-700/60 font-medium">
                <AlertCircle className="w-3 h-3" /> DB Offline
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Fluid Main Workspace */}
      <main className="w-full max-w-[1600px] mx-auto px-3 sm:px-5 py-3.5 space-y-3.5 flex-1">
        {!dbStatus.loading && !dbStatus.connected && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-rose-900 text-xs">
            <b>Koneksi Supabase Gagal:</b> {dbStatus.error}
          </div>
        )}

        {/* Compact 1-Row KPI Cluster Strip */}
        {stats && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => setHighlightCluster(null)}
              className={`flex items-center justify-between bg-white/95 rounded-xl border px-3.5 py-2.5 shadow-sm transition text-left ${
                highlightCluster === null ? "border-slate-400 ring-2 ring-slate-200/80" : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div>
                <p className="text-[11px] text-slate-500 font-medium">Total Profil Korpus</p>
                <p className="text-lg font-extrabold text-slate-900 tabular-nums leading-tight">
                  {stats.totalCustomers.toLocaleString("id-ID")}
                </p>
              </div>
              <div className="text-right text-[10px] text-slate-500 font-mono">
                <p>{stats.vocabSize} token</p>
                <p>avg {stats.avgDocLength}</p>
              </div>
            </button>

            {[
              { id: 1, label: "Klaster 1 • Loyal", count: stats.clusterCounts[1], accent: "border-l-emerald-500", active: "ring-2 ring-emerald-200 border-emerald-400 bg-emerald-50/40", text: "text-emerald-700" },
              { id: 2, label: "Klaster 2 • Reguler", count: stats.clusterCounts[2], accent: "border-l-blue-500", active: "ring-2 ring-blue-200 border-blue-400 bg-blue-50/40", text: "text-blue-700" },
              { id: 3, label: "Klaster 3 • Berisiko", count: stats.clusterCounts[3], accent: "border-l-rose-500", active: "ring-2 ring-rose-200 border-rose-400 bg-rose-50/40", text: "text-rose-700" },
            ].map((c) => {
              const selected = highlightCluster === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setHighlightCluster(selected ? null : c.id)}
                  title="Klik untuk menyorot klaster pada tabel hasil"
                  className={`flex items-center justify-between bg-white/95 rounded-xl border border-l-4 ${c.accent} px-3.5 py-2.5 shadow-sm transition text-left ${
                    selected ? c.active : "border-slate-200 hover:shadow"
                  }`}
                >
                  <div>
                    <p className={`text-[11px] font-semibold ${c.text}`}>{c.label}</p>
                    <p className="text-lg font-extrabold text-slate-900 tabular-nums leading-tight">
                      {c.count?.toLocaleString("id-ID")}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] font-mono font-semibold text-slate-600 tabular-nums">
                      {((c.count / stats.totalCustomers) * 100).toFixed(1)}%
                    </span>
                    <p className="text-[10px] text-slate-400">{selected ? "Disorot" : "Klik sorot"}</p>
                  </div>
                </button>
              );
            })}
          </section>
        )}

        {/* TAB 4: VISUALISASI ANALITIK */}
        {activeTab === "analytics" && <AnalyticsPanel />}

        {/* TAB 1: FLUID 2-COLUMN DASHBOARD */}
        {activeTab === "search" && (
          <div className="grid grid-cols-1 xl:grid-cols-[330px_1fr] gap-4 items-start">
            {/* LEFT STICKY CONTROL PANEL */}
            <aside className="bg-white/95 rounded-2xl border border-slate-200/90 p-3.5 shadow-sm space-y-3 xl:sticky xl:top-[68px]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 inline-flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-indigo-600" />
                  Query Builder
                </span>
                <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                  k₁={k1.toFixed(1)} • b={b.toFixed(2)} • Top-{topK}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                {activeTokens.length === 0 ? (
                  <span className="text-[11px] text-slate-400 italic">Pilih kriteria atau ketik kata kunci...</span>
                ) : (
                  activeTokens.map((tok) => {
                    const info = formatTokenHuman(tok);
                    return (
                      <span
                        key={tok}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-medium ${info.badge}`}
                      >
                        <span className="opacity-70">{info.group}:</span>
                        <b>{info.human}</b>
                        <button type="button" onClick={() => handleRemoveToken(tok)} className="hover:opacity-70">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleFormSubmit} className="space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={tokenFilterInput}
                    onChange={(e) => setTokenFilterInput(e.target.value)}
                    placeholder="Ketik: Nike, Running, Express, UPI..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/60 focus:bg-white"
                  />
                  {tokenSuggestions.length > 0 && (
                    <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
                      {tokenSuggestions.map((s) => (
                        <button
                          key={s.token}
                          type="button"
                          onClick={() => handleAddToken(s.token, true)}
                          className="w-full px-3 py-1.5 text-left text-xs hover:bg-indigo-50 flex items-center justify-between border-b border-slate-100 last:border-b-0"
                        >
                          <span className="flex items-center gap-1.5">
                            <span className={`px-1.5 py-0.5 rounded-full border text-[10px] font-medium ${s.badge}`}>
                              {s.group}
                            </span>
                            <span className="font-semibold text-slate-800">{s.human}</span>
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">{s.token}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={searching || !dbStatus.connected || activeTokens.length === 0}
                  className="w-full py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:from-slate-400 disabled:to-slate-400 text-white text-xs font-bold transition shadow-sm"
                >
                  {searching ? "Memproses Peringkat..." : "Bandingkan Ranking"}
                </button>
              </form>

              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Kueri Uji Populer</p>
                <div className="flex flex-wrap gap-1.5">
                  {popularQueries.map((bq) => (
                    <button
                      key={bq.id}
                      type="button"
                      onClick={() => handleSelectBenchmark(bq.query)}
                      title={bq.description}
                      className={`px-2 py-1 rounded-lg text-[11px] font-medium border transition text-left ${
                        query.trim() === bq.query
                          ? "bg-indigo-50 border-indigo-400 text-indigo-800"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <b>{bq.id}</b> • {bq.description.replace(/^Pencarian\s+/i, "").slice(0, 22)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-700">Parameter <i>b</i> BM25</span>
                  <span className="font-mono font-bold text-indigo-700">{b.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={b}
                  onChange={(e) => setB(Number(e.target.value))}
                  onMouseUp={() => executeSearch(query, k1, b, topK, true)}
                  onTouchEnd={() => executeSearch(query, k1, b, topK, true)}
                  className="w-full accent-indigo-600 h-1.5"
                />
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { label: "0.00", val: 0 },
                    { label: "0.50*", val: 0.5 },
                    { label: "0.75", val: 0.75 },
                    { label: "1.00", val: 1.0 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setB(p.val);
                        executeSearch(query, k1, p.val, topK, true);
                      }}
                      className={`py-1 text-[11px] font-mono rounded-lg border transition ${
                        Math.abs(b - p.val) < 0.001
                          ? "bg-indigo-600 text-white border-indigo-600 font-bold"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition"
              >
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
                  10 Preset, Kategori & k₁
                </span>
                {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showAdvanced && (
                <div className="pt-2 space-y-3 border-t border-slate-100 text-xs">
                  <div className="grid grid-cols-2 gap-1.5">
                    {Object.entries(PREFIX_META).map(([prefix, meta]) => (
                      <select
                        key={prefix}
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) {
                            handleAddToken(e.target.value, true);
                            e.target.value = "";
                          }
                        }}
                        className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-700"
                      >
                        <option value="">+ {meta.label}</option>
                        {(groupedVocab[prefix] || []).map((item) => (
                          <option key={item.token} value={item.token}>
                            {item.human}
                          </option>
                        ))}
                      </select>
                    ))}
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-600 font-medium">Saturasi <i>k₁</i></span>
                      <span className="font-mono font-bold text-indigo-700">{k1.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      min="0.5"
                      max="3.0"
                      step="0.1"
                      value={k1}
                      onChange={(e) => setK1(Number(e.target.value))}
                      onMouseUp={() => executeSearch(query, k1, b, topK, true)}
                      className="w-full accent-indigo-600 h-1.5"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {[10, 20].map((kVal) => (
                        <button
                          key={kVal}
                          type="button"
                          onClick={() => {
                            setTopK(kVal);
                            executeSearch(query, k1, b, kVal, true);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                            topK === kVal
                              ? "bg-slate-900 text-white border-slate-900"
                              : "bg-white text-slate-600 border-slate-200"
                          }`}
                        >
                          Top-{kVal}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleResetParams}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto pr-1">
                    {benchmarkQueries.map((bq) => (
                      <button
                        key={bq.id}
                        type="button"
                        onClick={() => handleSelectBenchmark(bq.query)}
                        title={bq.description}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                          query.trim() === bq.query
                            ? "bg-indigo-50 border-indigo-400 text-indigo-800 font-bold"
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {bq.id}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {highlightCluster !== null && (
                <button
                  type="button"
                  onClick={() => setHighlightCluster(null)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-slate-900 text-white hover:bg-slate-800"
                >
                  <Filter className="w-3 h-3" />
                  Menyorot {shortClusterName(highlightCluster)}
                  <X className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowFormula(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-800 transition"
              >
                <Sigma className="w-3.5 h-3.5" />
                Lihat Rumus Matematis (KaTeX)
              </button>
            </aside>

            {/* RIGHT MAIN RESULTS WORKSPACE */}
            <div className="space-y-3 min-w-0">
              {searchError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-xs">
                  {searchError}
                </div>
              )}

              {insightText && (
                <div
                  className={`rounded-2xl border px-4 py-2.5 shadow-sm flex items-center gap-3 ${
                    insightText.bm25Better
                      ? "bg-gradient-to-r from-indigo-50/90 via-white to-emerald-50/80 border-indigo-200/80"
                      : "bg-amber-50/90 border-amber-200"
                  }`}
                >
                  <div
                    className={`p-1.5 rounded-lg shrink-0 ${
                      insightText.bm25Better ? "bg-indigo-600 text-white" : "bg-amber-500 text-white"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 leading-snug">{insightText.headline}</p>
                    <p className="text-[11px] text-slate-600 leading-snug mt-0.5">{insightText.detail}</p>
                  </div>
                </div>
              )}

              {searchResult && (
                <div className="grid grid-cols-1 2xl:grid-cols-2 lg:grid-cols-2 gap-3.5">
                  {[
                    {
                      key: "tfidf",
                      label: "TF-IDF + Cosine Similarity",
                      rows: searchResult.tfidfResults,
                      summary: searchResult.tfidfSummary,
                      maxScore: maxTfidfScore,
                      headerBg: "bg-slate-900",
                      barColor: "bg-slate-700",
                    },
                    {
                      key: "bm25",
                      label: `Okapi BM25 (k₁=${searchResult.params.k1}, b=${searchResult.params.b.toFixed(2)})`,
                      rows: searchResult.bm25Results,
                      summary: searchResult.bm25Summary,
                      maxScore: maxBm25Score,
                      headerBg: "bg-gradient-to-r from-indigo-700 to-violet-700",
                      barColor: "bg-indigo-600",
                    },
                  ].map((panel) => (
                    <div
                      key={panel.key}
                      className="bg-white/95 rounded-2xl border border-slate-200/90 overflow-hidden shadow-sm flex flex-col"
                    >
                      <div className={`${panel.headerBg} text-white px-3.5 py-2.5 flex justify-between items-center gap-2`}>
                        <h3 className="text-xs sm:text-sm font-bold truncate">{panel.label}</h3>
                        <span className="text-[11px] font-mono bg-white/15 px-2 py-0.5 rounded-full whitespace-nowrap">
                          Deviasi {panel.summary.totalDeviationPct}%
                        </span>
                      </div>

                      <div className="px-3.5 py-2.5 bg-slate-50/80 border-b border-slate-200/80 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-2.5 text-slate-600 tabular-nums">
                            <span>Pendek <b className="text-amber-700">{panel.summary.pendekPct}%</b></span>
                            <span>Sedang <b className="text-sky-700">{panel.summary.sedangPct}%</b></span>
                            <span>Panjang <b className="text-indigo-700">{panel.summary.panjangPct}%</b></span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] font-semibold">
                            <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                              Loyal {panel.summary.loyalPct}%
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700 font-mono">
                              avg {panel.summary.avgDocLength} tok
                            </span>
                          </div>
                        </div>
                        <div className="w-full h-2 rounded-full overflow-hidden flex bg-slate-200/70">
                          <div style={{ width: `${panel.summary.pendekPct}%` }} className="bg-amber-400 h-full transition-all duration-300" />
                          <div style={{ width: `${panel.summary.sedangPct}%` }} className="bg-sky-500 h-full transition-all duration-300" />
                          <div style={{ width: `${panel.summary.panjangPct}%` }} className="bg-indigo-600 h-full transition-all duration-300" />
                        </div>
                      </div>

                      <div className="overflow-auto max-h-[540px]">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 sticky top-0 z-10 text-[11px]">
                            <tr>
                              <th className="py-2 px-2.5 font-semibold">#</th>
                              <th className="py-2 px-2.5 font-semibold">Pelanggan & Cocok</th>
                              <th className="py-2 px-2.5 font-semibold">Skor</th>
                              <th className="py-2 px-2.5 font-semibold">Panjang & Klaster</th>
                              <th className="py-2 px-2.5 text-right font-semibold">Detail</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {panel.rows.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="py-8 text-center text-slate-400">
                                  Tidak ada profil pelanggan yang cocok.
                                </td>
                              </tr>
                            ) : (
                              panel.rows.map((r) => {
                                const isDimmed = highlightCluster !== null && r.cluster_id !== highlightCluster;
                                const isHighlighted = highlightCluster !== null && r.cluster_id === highlightCluster;
                                const matched = getMatchedTokenCounts(r.profile_text, searchResult.queryTerms);
                                const scorePct = Math.min(100, Math.max(8, (r.score / panel.maxScore) * 100));

                                let deltaNode = null;
                                if (panel.key === "bm25") {
                                  const prevRank = tfidfRankMap.get(r.customer_id);
                                  if (prevRank === undefined) {
                                    deltaNode = (
                                      <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[9px] font-bold">
                                        Baru
                                      </span>
                                    );
                                  } else if (prevRank > r.rank) {
                                    deltaNode = (
                                      <span className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-bold">
                                        <ArrowUp className="w-2.5 h-2.5" />+{prevRank - r.rank}
                                      </span>
                                    );
                                  } else if (prevRank < r.rank) {
                                    deltaNode = (
                                      <span className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">
                                        <ArrowDown className="w-2.5 h-2.5" />-{r.rank - prevRank}
                                      </span>
                                    );
                                  } else {
                                    deltaNode = (
                                      <span className="inline-flex items-center px-1 py-0.5 rounded bg-slate-100 text-slate-500 text-[9px]">
                                        <Minus className="w-2.5 h-2.5" />
                                      </span>
                                    );
                                  }
                                }

                                return (
                                  <tr
                                    key={`${panel.key}-${r.customer_id}`}
                                    className={`transition ${
                                      isDimmed ? "opacity-35" : isHighlighted ? "bg-indigo-50/50" : "hover:bg-slate-50/80"
                                    }`}
                                  >
                                    <td className="py-2 px-2.5 align-top">
                                      <div className="flex flex-col items-start gap-0.5">
                                        <span className="font-mono font-bold text-slate-600">{r.rank}</span>
                                        {deltaNode}
                                      </div>
                                    </td>
                                    <td className="py-2 px-2.5 align-top">
                                      <div className="font-mono font-semibold text-slate-900 text-[11px]">
                                        {r.customer_id}
                                      </div>
                                      <div className="flex flex-wrap gap-1 mt-1">
                                        {matched.slice(0, 3).map((m) => (
                                          <span
                                            key={m.token}
                                            className="px-1.5 py-0.5 rounded bg-amber-100/90 text-amber-950 border border-amber-200 text-[10px] font-medium"
                                          >
                                            {m.human} <b>×{m.count}</b>
                                          </span>
                                        ))}
                                      </div>
                                    </td>
                                    <td className="py-2 px-2.5 align-top min-w-[74px]">
                                      <div className="font-mono font-bold text-indigo-700 text-[11px]">
                                        {r.score.toFixed(4)}
                                      </div>
                                      <div className="w-full h-1.5 rounded-full bg-slate-100 mt-1 overflow-hidden">
                                        <div style={{ width: `${scorePct}%` }} className={`h-full rounded-full ${panel.barColor}`} />
                                      </div>
                                    </td>
                                    <td className="py-2 px-2.5 align-top">
                                      <div className="flex flex-col items-start gap-1">
                                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-medium ${lengthBadgeClass(r.length_category)}`}>
                                          {r.length_category} ({r.doc_length})
                                        </span>
                                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-medium ${clusterBadgeClass(r.cluster_id)}`}>
                                          {shortClusterName(r.cluster_id)}
                                        </span>
                                      </div>
                                    </td>
                                    <td className="py-2 px-2.5 text-right align-top">
                                      <button
                                        onClick={() => setSelectedCustomer(r)}
                                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-600 hover:text-indigo-700 transition"
                                        title="Lihat profil lengkap"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: DATABASE EXPLORER */}
        {activeTab === "customers" && (
          <div className="bg-white/95 rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex flex-col md:flex-row gap-2.5 justify-between">
              <div className="flex flex-wrap gap-2">
                <select
                  value={custCluster}
                  onChange={(e) => {
                    setCustCluster(e.target.value);
                    setCustPage(1);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
                >
                  <option value="all">Semua Klaster K-Means</option>
                  <option value="1">Klaster 1 (Loyal / High-Value)</option>
                  <option value="2">Klaster 2 (Reguler / Aktif)</option>
                  <option value="3">Klaster 3 (Berisiko / Dorman)</option>
                </select>
                <select
                  value={custLength}
                  onChange={(e) => {
                    setCustLength(e.target.value);
                    setCustPage(1);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
                >
                  <option value="all">Semua Kategori Panjang</option>
                  <option value="Pendek">Pendek (7–14 token)</option>
                  <option value="Sedang">Sedang (15–28 token)</option>
                  <option value="Panjang">Panjang (29–70 token)</option>
                </select>
              </div>
              <input
                type="text"
                value={custSearch}
                onChange={(e) => {
                  setCustSearch(e.target.value);
                  setCustPage(1);
                }}
                placeholder="Cari Customer ID, Kota, atau token..."
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs w-full md:w-72"
              />
            </div>

            <div className="overflow-auto max-h-[540px] border border-slate-100 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
                  <tr>
                    <th className="py-2 px-3">Customer ID</th>
                    <th className="py-2 px-3">Lokasi</th>
                    <th className="py-2 px-3">Recency</th>
                    <th className="py-2 px-3">Freq</th>
                    <th className="py-2 px-3">Monetary</th>
                    <th className="py-2 px-3">Panjang</th>
                    <th className="py-2 px-3">Klaster</th>
                    <th className="py-2 px-3 text-right">Profil</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {custLoading ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        Memuat data dari Supabase PostgreSQL...
                      </td>
                    </tr>
                  ) : custItems.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        Data tidak ditemukan.
                      </td>
                    </tr>
                  ) : (
                    custItems.map((c) => (
                      <tr key={c.customer_id} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-mono font-semibold">{c.customer_id}</td>
                        <td className="py-2 px-3">{c.location}</td>
                        <td className="py-2 px-3 font-mono">{c.recency_days} hr</td>
                        <td className="py-2 px-3 font-mono">{c.frequency}x</td>
                        <td className="py-2 px-3 font-mono">₹{Number(c.monetary).toLocaleString("id-ID")}</td>
                        <td className="py-2 px-3">
                          <span className={`px-2 py-0.5 rounded-full border text-[11px] ${lengthBadgeClass(c.length_category)}`}>
                            {c.length_category} ({c.doc_length})
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          <span className={`px-2 py-0.5 rounded-full border text-[11px] ${clusterBadgeClass(c.cluster_id)}`}>
                            {shortClusterName(c.cluster_id)}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button
                            onClick={() => setSelectedCustomer(c)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-700"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>
                Halaman <b>{custPage}</b> / <b>{custTotalPages}</b> ({custTotal.toLocaleString("id-ID")} pelanggan)
              </span>
              <div className="flex gap-2">
                <button
                  disabled={custPage <= 1}
                  onClick={() => setCustPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1 rounded-lg border border-slate-300 disabled:opacity-40 bg-white hover:bg-slate-50"
                >
                  Sebelumnya
                </button>
                <button
                  disabled={custPage >= custTotalPages}
                  onClick={() => setCustPage((p) => p + 1)}
                  className="px-3 py-1 rounded-lg border border-slate-300 disabled:opacity-40 bg-white hover:bg-slate-50"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: LIVE SEARCH LOGS */}
        {activeTab === "logs" && (
          <div className="bg-white/95 rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-indigo-600" />
                  Tabel <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">search_logs</code> (Live DB)
                </h2>
                <p className="text-xs text-slate-500">Setiap pencarian otomatis tercatat ke Supabase PostgreSQL.</p>
              </div>
              {logs.length > 0 && (
                <button
                  onClick={() => handleDeleteLog(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Bersihkan Semua
                </button>
              )}
            </div>

            <div className="overflow-auto max-h-[540px] border border-slate-100 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
                  <tr>
                    <th className="py-2 px-3">Waktu</th>
                    <th className="py-2 px-3">Query</th>
                    <th className="py-2 px-3">BM25</th>
                    <th className="py-2 px-3">Top-K</th>
                    <th className="py-2 px-3">Pendek (TF-IDF vs BM25)</th>
                    <th className="py-2 px-3">Loyal (TF-IDF vs BM25)</th>
                    <th className="py-2 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logsLoading ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">Memuat riwayat...</td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">Belum ada riwayat pencarian.</td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50">
                        <td className="py-2 px-3 text-slate-500 whitespace-nowrap font-mono text-[11px]">
                          {new Date(log.created_at).toLocaleString("id-ID")}
                        </td>
                        <td className="py-2 px-3 font-mono font-medium text-slate-900">{log.query_text}</td>
                        <td className="py-2 px-3 font-mono">k₁={log.k1}, b={Number(log.b).toFixed(2)}</td>
                        <td className="py-2 px-3">Top-{log.top_k}</td>
                        <td className="py-2 px-3 font-mono">
                          <span className="text-amber-700 font-semibold">{log.tfidf_short_pct}%</span> vs{" "}
                          <span className="text-indigo-700 font-semibold">{log.bm25_short_pct}%</span>
                        </td>
                        <td className="py-2 px-3 font-mono">
                          <span className="text-slate-600">{log.tfidf_loyal_pct}%</span> vs{" "}
                          <span className="text-emerald-700 font-semibold">{log.bm25_loyal_pct}%</span>
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button
                            onClick={() => handleDeleteLog(log.id)}
                            className="p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
          
      <FormulaModal open={showFormula} onClose={() => setShowFormula(false)} k1={k1} b={b} avgdl={stats?.avgDocLength || 21.27} />

      {/* Customer Detail Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto border border-slate-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] text-slate-500 font-medium">Detail Profil Pelanggan (Supabase DB)</p>
                <h3 className="text-lg font-bold font-mono text-slate-900">{selectedCustomer.customer_id}</h3>
              </div>
              <button onClick={() => setSelectedCustomer(null)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <p className="text-[11px] text-slate-500">Recency</p>
                <p className="font-mono font-bold text-slate-900 mt-0.5">{selectedCustomer.recency_days} hari</p>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <p className="text-[11px] text-slate-500">Frequency</p>
                <p className="font-mono font-bold text-slate-900 mt-0.5">{selectedCustomer.frequency}x</p>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <p className="text-[11px] text-slate-500">Monetary</p>
                <p className="font-mono font-bold text-slate-900 mt-0.5">₹{Number(selectedCustomer.monetary).toLocaleString("id-ID")}</p>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <p className="text-[11px] text-slate-500">Panjang Profil</p>
                <p className="font-mono font-bold text-slate-900 mt-0.5">
                  {selectedCustomer.doc_length} tok ({selectedCustomer.length_category})
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              <span className={`px-2.5 py-1 rounded-full border font-medium ${clusterBadgeClass(selectedCustomer.cluster_id)}`}>
                {selectedCustomer.cluster_label}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">Lokasi: {selectedCustomer.location}</span>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                Usia: {selectedCustomer.age} th • {selectedCustomer.gender}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                Langganan: {selectedCustomer.subscription_status}
              </span>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">
                Dokumen Profil Berprefiks ({selectedCustomer.doc_length} token — token cocok disorot):
              </p>
              <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                {(selectedCustomer.profile_text || "")
                  .split(/\s+/)
                  .filter(Boolean)
                  .map((tok, i) => {
                    const isMatch = activeTokens.includes(tok);
                    return (
                      <span
                        key={`${tok}-${i}`}
                        className={`px-2 py-0.5 rounded border font-mono text-[11px] ${
                          isMatch
                            ? "bg-amber-200 border-amber-400 text-amber-950 font-bold"
                            : "bg-white border-slate-200 text-slate-700"
                        }`}
                      >
                        {tok}
                      </span>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
