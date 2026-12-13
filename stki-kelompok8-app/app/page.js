"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import {
  Search, Database, SlidersHorizontal, History, Users, CheckCircle2,
  AlertCircle, Trash2, Eye, X, BarChart3, RefreshCw, ChevronDown,
  ChevronUp, RotateCcw, Sparkles, ArrowUp, ArrowDown, Minus, Filter, Tag,
} from "lucide-react";
import AnalyticsPanel from "@/components/AnalyticsPanel";

const PREFIX_META = {
  brand: { label: "Merek", badge: "bg-violet-100 text-violet-800 border-violet-200" },
  item: { label: "Produk", badge: "bg-indigo-100 text-indigo-800 border-indigo-200" },
  category: { label: "Kategori", badge: "bg-sky-100 text-sky-800 border-sky-200" },
  store: { label: "Toko", badge: "bg-teal-100 text-teal-800 border-teal-200" },
  payment: { label: "Bayar", badge: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  delivery: { label: "Kirim", badge: "bg-amber-100 text-amber-800 border-amber-200" },
  festival: { label: "Promo", badge: "bg-rose-100 text-rose-800 border-rose-200" },
};

const POPULAR_QUERY_IDS = ["Q01", "Q05", "Q07", "Q09"];

function formatTokenHuman(token) {
  const idx = token.indexOf("_");
  if (idx === -1) return { prefix: "other", group: "Token", human: token, badge: "bg-slate-100 text-slate-700 border-slate-200" };
  const prefix = token.slice(0, idx);
  const rawVal = token.slice(idx + 1);
  const meta = PREFIX_META[prefix] || { label: prefix, badge: "bg-slate-100 text-slate-700 border-slate-200" };
  const human = rawVal.split("_").map((w) => (w === "upi" ? "UPI" : w === "n" ? "N/A" : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");
  return { prefix, group: meta.label, human, badge: meta.badge };
}

function clusterBadgeClass(id) {
  if (id === 1) return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (id === 2) return "bg-blue-100 text-blue-800 border-blue-200";
  return "bg-rose-100 text-rose-800 border-rose-200";
}

function lengthBadgeClass(cat) {
  if (cat === "Pendek") return "bg-amber-100 text-amber-800 border-amber-200";
  if (cat === "Sedang") return "bg-sky-100 text-sky-800 border-sky-200";
  return "bg-indigo-100 text-indigo-800 border-indigo-200";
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
      .filter((item) => !activeTokens.includes(item.token) && (item.human.toLowerCase().includes(q) || item.group.toLowerCase().includes(q) || item.token.toLowerCase().includes(q)))
      .slice(0, 8);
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
      const params = new URLSearchParams({ page: String(custPage), cluster: custCluster, length: custLength, q: custSearch });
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
        ? `Pada setelan b=${searchResult.params.b.toFixed(2)}, deviasi panjang BM25 (${bm.totalDeviationPct}%) lebih tinggi ${Math.abs(devDiff)}% dibanding TF-IDF — coba kembalikan ke b=0.50 (Optimal).`
        : `Deviasi panjang TF-IDF dan Okapi BM25 seimbang di ${bm.totalDeviationPct}%.`;
    const detail = `Dominasi dokumen pendek ${shortDiff >= 0 ? `turun ${shortDiff}%` : `naik ${Math.abs(shortDiff)}%`} (${tf.pendekPct}% → ${bm.pendekPct}%), dan representasi Klaster Loyal ${loyalDiff >= 0 ? `naik +${loyalDiff}%` : `berubah ${loyalDiff}%`} (${tf.loyalPct}% → ${bm.loyalPct}%).`;
    return { headline, detail, bm25Better: devDiff >= 0 };
  }, [searchResult]);

  const popularQueries = useMemo(() => benchmarkQueries.filter((q) => POPULAR_QUERY_IDS.includes(q.id)), [benchmarkQueries]);
  const maxTfidfScore = searchResult?.tfidfResults?.[0]?.score || 1;
  const maxBm25Score = searchResult?.bm25Results?.[0]?.score || 1;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wider text-indigo-300 font-semibold">
              Proyek Akhir STKI • Kelompok 8 • S1 PTI Universitas Negeri Surabaya
            </p>
            <h1 className="text-lg sm:text-xl font-bold mt-0.5">
              Sistem Temu Kembali Profil Pelanggan E-Commerce (TF-IDF vs Okapi BM25)
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs">
            {dbStatus.loading ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Menghubungkan ke Supabase...
              </span>
            ) : dbStatus.connected ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" /> Supabase PostgreSQL Aktif • {stats?.totalCustomers?.toLocaleString("id-ID")} Profil
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-950/80 text-rose-300 border border-rose-700/60 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> Database Belum Terhubung
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
        {!dbStatus.loading && !dbStatus.connected && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-rose-900 text-sm">
            <p className="font-semibold">Koneksi Database Supabase Gagal</p>
            <p className="mt-1">{dbStatus.error}</p>
          </div>
        )}

        {stats && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <button type="button" onClick={() => setHighlightCluster(null)} className={`text-left bg-white rounded-xl border p-3.5 shadow-sm transition ${highlightCluster === null ? "border-slate-400 ring-2 ring-slate-200" : "border-slate-200 hover:border-slate-300"}`}>
              <p className="text-xs text-slate-500 font-medium">Total Profil di Database</p>
              <p className="text-2xl font-bold text-slate-900 mt-0.5">{stats.totalCustomers.toLocaleString("id-ID")}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{stats.vocabSize} token unik • rata-rata {stats.avgDocLength} token</p>
            </button>
            {[
              { id: 1, title: "Klaster 1 (Loyal / High-Value)", count: stats.clusterCounts[1], border: "border-emerald-200", activeRing: "border-emerald-500 ring-2 ring-emerald-200 bg-emerald-50/40", titleColor: "text-emerald-700", numColor: "text-emerald-800" },
              { id: 2, title: "Klaster 2 (Reguler / Aktif)", count: stats.clusterCounts[2], border: "border-blue-200", activeRing: "border-blue-500 ring-2 ring-blue-200 bg-blue-50/40", titleColor: "text-blue-700", numColor: "text-blue-800" },
              { id: 3, title: "Klaster 3 (Berisiko / Dorman)", count: stats.clusterCounts[3], border: "border-rose-200", activeRing: "border-rose-500 ring-2 ring-rose-200 bg-rose-50/40", titleColor: "text-rose-700", numColor: "text-rose-800" },
            ].map((card) => {
              const isSelected = highlightCluster === card.id;
              return (
                <button key={card.id} type="button" onClick={() => setHighlightCluster(isSelected ? null : card.id)} title="Klik untuk menyorot klaster ini di tabel hasil" className={`text-left bg-white rounded-xl border p-3.5 shadow-sm transition ${isSelected ? card.activeRing : `${card.border} hover:shadow-md`}`}>
                  <div className="flex items-center justify-between">
                    <p className={`text-xs font-medium ${card.titleColor}`}>{card.title}</p>
                    {isSelected && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-900 text-white">Disorot</span>}
                  </div>
                  <p className={`text-2xl font-bold mt-0.5 ${card.numColor}`}>{card.count?.toLocaleString("id-ID")}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{((card.count / stats.totalCustomers) * 100).toFixed(2)}% • klik untuk sorot</p>
                </button>
              );
            })}
          </section>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "search", label: "Pencarian & Komparasi IR", Icon: Search },
              { id: "customers", label: "Eksplorasi Database Pelanggan", Icon: Users },
              { id: "logs", label: "Riwayat Query (Live DB)", Icon: History },
              { id: "analytics", label: "Visualisasi Analitik", Icon: BarChart3 },
            ].map(({ id, label, Icon }) => (
              <button key={id} onClick={() => setActiveTab(id)} className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${activeTab === id ? "bg-indigo-600 text-white shadow-sm" : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"}`}>
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </div>
          {highlightCluster !== null && activeTab === "search" && (
            <button type="button" onClick={() => setHighlightCluster(null)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-slate-900 text-white hover:bg-slate-700 transition">
              <Filter className="w-3.5 h-3.5" /> Menyorot {shortClusterName(highlightCluster)} <X className="w-3.5 h-3.5 ml-0.5" />
            </button>
          )}
        </div>

        {activeTab === "analytics" && <AnalyticsPanel />}
        {activeTab === "search" && (
          <div className="space-y-5">
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1 mr-1">
                  <Tag className="w-3.5 h-3.5 text-indigo-600" /> Kriteria Aktif:
                </span>
                {activeTokens.length === 0 ? (
                  <span className="text-xs text-slate-400 italic">Belum ada kriteria—ketik kata kunci atau pilih contoh di bawah</span>
                ) : (
                  activeTokens.map((tok) => {
                    const info = formatTokenHuman(tok);
                    return (
                      <span key={tok} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${info.badge}`}>
                        <span className="opacity-75">{info.group}:</span>
                        <span className="font-semibold">{info.human}</span>
                        <button type="button" onClick={() => handleRemoveToken(tok)} className="hover:opacity-70"><X className="w-3 h-3" /></button>
                      </span>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleFormSubmit} className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={tokenFilterInput}
                    onChange={(e) => setTokenFilterInput(e.target.value)}
                    placeholder="Ketik kata biasa untuk menambah kriteria (misal: Nike, Running Shoes, Express, UPI)..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  {tokenSuggestions.length > 0 && (
                    <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
                      {tokenSuggestions.map((s) => (
                        <button key={s.token} type="button" onClick={() => handleAddToken(s.token, true)} className="w-full px-3.5 py-2 text-left text-xs hover:bg-indigo-50 flex items-center justify-between border-b border-slate-100 last:border-b-0">
                          <span className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${s.badge}`}>{s.group}</span>
                            <span className="font-semibold text-slate-800">{s.human}</span>
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">{s.token}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button type="submit" disabled={searching || !dbStatus.connected || activeTokens.length === 0} className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 text-white text-sm font-semibold transition shadow-sm whitespace-nowrap">
                  {searching ? "Memproses..." : "Bandingkan Ranking"}
                </button>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mr-1">Populer:</span>
                  {popularQueries.map((bq) => (
                    <button key={bq.id} type="button" onClick={() => handleSelectBenchmark(bq.query)} title={bq.description} className={`px-2.5 py-1 rounded-md text-xs font-medium border transition ${query.trim() === bq.query ? "bg-indigo-50 border-indigo-400 text-indigo-800" : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"}`}>
                      <span className="font-bold">{bq.id}</span> • {bq.description.replace(/^Pencarian\s+/i, "")}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="hidden md:inline-block text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-1 rounded">
                    BM25: k₁={k1.toFixed(1)} • b={b.toFixed(2)} • Top-{topK}
                  </span>
                  <button type="button" onClick={() => setShowAdvanced((v) => !v)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
                    Tuning & 10 Preset
                    {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {showAdvanced && (
                <div className="pt-4 mt-2 border-t border-slate-200 space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-600 mb-2">Pilih Kriteria per Kategori (71 Kosakata Korpus)</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                      {Object.entries(PREFIX_META).map(([prefix, meta]) => (
                        <select key={prefix} defaultValue="" onChange={(e) => { if (e.target.value) { handleAddToken(e.target.value, true); e.target.value = ""; } }} className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700">
                          <option value="">+ {meta.label}</option>
                          {(groupedVocab[prefix] || []).map((item) => (<option key={item.token} value={item.token}>{item.human}</option>))}
                        </select>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-600 mb-2">Seluruh 10 Kueri Uji Standar Artikel JDMSI (Q01–Q10)</p>
                    <div className="flex flex-wrap gap-1.5">
                      {benchmarkQueries.map((bq) => (
                        <button key={bq.id} type="button" onClick={() => handleSelectBenchmark(bq.query)} title={bq.description} className={`px-2.5 py-1 rounded-md text-xs font-medium border transition ${query.trim() === bq.query ? "bg-indigo-50 border-indigo-400 text-indigo-800" : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"}`}>
                          <span className="font-bold">{bq.id}:</span> {bq.query}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    <div>
                      <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                        <span>Parameter <i>k₁</i> (Saturasi TF)</span>
                        <span className="font-bold text-indigo-700">{k1.toFixed(1)}</span>
                      </div>
                      <input type="range" min="0.5" max="3.0" step="0.1" value={k1} onChange={(e) => setK1(Number(e.target.value))} className="w-full accent-indigo-600" />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                        <span>Parameter <i>b</i> (Normalisasi Panjang)</span>
                        <span className="font-bold text-indigo-700">{b.toFixed(2)}</span>
                      </div>
                      <input type="range" min="0" max="1" step="0.05" value={b} onChange={(e) => setB(Number(e.target.value))} className="w-full accent-indigo-600" />
                      <div className="flex gap-1.5 mt-1">
                        {[{ label: "0.00", val: 0 }, { label: "0.50 (Opt)", val: 0.5 }, { label: "0.75 (Base)", val: 0.75 }, { label: "1.00", val: 1.0 }].map((p) => (
                          <button key={p.label} type="button" onClick={() => { setB(p.val); executeSearch(query, k1, p.val, topK, true); }} className={`px-2 py-0.5 text-[11px] rounded border ${Math.abs(b - p.val) < 0.001 ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`}>
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between md:justify-end gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium text-slate-600">Top-K:</span>
                        {[10, 20].map((kVal) => (
                          <button key={kVal} type="button" onClick={() => { setTopK(kVal); executeSearch(query, k1, b, kVal, true); }} className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${topK === kVal ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`}>
                            Top-{kVal}
                          </button>
                        ))}
                      </div>
                      <button type="button" onClick={handleResetParams} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-300 bg-white hover:bg-slate-100 text-slate-700">
                        <RotateCcw className="w-3.5 h-3.5" /> Reset
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Token mesin aktif: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">{query || "(kosong)"}</code></span>
                    <button type="button" onClick={() => executeSearch(query, k1, b, topK, true)} className="text-indigo-600 font-semibold hover:underline">Terapkan Perubahan Slider</button>
                  </div>
                </div>
              )}
            </div>

            {searchError && <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-4 text-sm">{searchError}</div>}

            {insightText && (
              <div className={`rounded-xl border p-4 shadow-sm flex items-start gap-3 ${insightText.bm25Better ? "bg-gradient-to-r from-indigo-50 via-white to-emerald-50 border-indigo-200" : "bg-amber-50 border-amber-200"}`}>
                <div className={`p-2 rounded-lg shrink-0 ${insightText.bm25Better ? "bg-indigo-600 text-white" : "bg-amber-500 text-white"}`}>
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="text-xs sm:text-sm">
                  <p className="font-bold text-slate-900">{insightText.headline}</p>
                  <p className="text-slate-600 mt-0.5 text-xs">{insightText.detail}</p>
                </div>
              </div>
            )}

            {searchResult && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {[
                  { title: `Ringkasan TF-IDF + Cosine Similarity (Top-${searchResult.params.topK})`, summary: searchResult.tfidfSummary },
                  { title: `Ringkasan Okapi BM25 (k₁=${searchResult.params.k1}, b=${searchResult.params.b.toFixed(2)}, Top-${searchResult.params.topK})`, summary: searchResult.bm25Summary },
                ].map((box) => (
                  <div key={box.title} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                        <BarChart3 className="w-4 h-4 text-indigo-600" /> {box.title}
                      </h3>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium whitespace-nowrap">
                        Deviasi Bias: <b>{box.summary.totalDeviationPct}%</b>
                      </span>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                        <span>Pendek: <b>{box.summary.pendekPct}%</b></span>
                        <span>Sedang: <b>{box.summary.sedangPct}%</b></span>
                        <span>Panjang: <b>{box.summary.panjangPct}%</b></span>
                      </div>
                      <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-100">
                        <div style={{ width: `${box.summary.pendekPct}%` }} className="bg-amber-400 h-full transition-all duration-300" />
                        <div style={{ width: `${box.summary.sedangPct}%` }} className="bg-sky-500 h-full transition-all duration-300" />
                        <div style={{ width: `${box.summary.panjangPct}%` }} className="bg-indigo-600 h-full transition-all duration-300" />
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Baseline korpus: Pendek {searchResult.baselineLengthPct.Pendek}% • Sedang {searchResult.baselineLengthPct.Sedang}% • Panjang {searchResult.baselineLengthPct.Panjang}%
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center text-xs">
                      <div className="bg-emerald-50 rounded-lg p-2"><p className="text-[11px] text-emerald-700">Klaster Loyal</p><p className="font-bold text-emerald-900">{box.summary.loyalPct}%</p></div>
                      <div className="bg-blue-50 rounded-lg p-2"><p className="text-[11px] text-blue-700">Klaster Reguler</p><p className="font-bold text-blue-900">{box.summary.regulerPct}%</p></div>
                      <div className="bg-slate-50 rounded-lg p-2"><p className="text-[11px] text-slate-600">Rata-rata Token</p><p className="font-bold text-slate-900">{box.summary.avgDocLength}</p></div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {searchResult && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {[
                  { key: "tfidf", label: "TF-IDF + Cosine Similarity", rows: searchResult.tfidfResults, maxScore: maxTfidfScore, headerBg: "bg-slate-800", barColor: "bg-slate-600" },
                  { key: "bm25", label: `Okapi BM25 (k₁=${searchResult.params.k1}, b=${searchResult.params.b.toFixed(2)})`, rows: searchResult.bm25Results, maxScore: maxBm25Score, headerBg: "bg-indigo-700", barColor: "bg-indigo-600" },
                ].map((panel) => (
                  <div key={panel.key} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                    <div className={`${panel.headerBg} text-white px-4 py-3 flex justify-between items-center`}>
                      <h3 className="text-sm font-bold">{panel.label}</h3>
                      <span className="text-xs opacity-90">{searchResult.matchedCount.toLocaleString("id-ID")} dokumen cocok</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <tr>
                            <th className="py-2.5 px-3">#</th>
                            <th className="py-2.5 px-3">Pelanggan & Kecocokan</th>
                            <th className="py-2.5 px-3">Skor</th>
                            <th className="py-2.5 px-3">Panjang & Klaster</th>
                            <th className="py-2.5 px-3 text-right">Detail</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {panel.rows.length === 0 ? (
                            <tr><td colSpan={5} className="py-8 text-center text-slate-400">Tidak ada profil pelanggan yang cocok dengan kriteria ini.</td></tr>
                          ) : (
                            panel.rows.map((r) => {
                              const isDimmed = highlightCluster !== null && r.cluster_id !== highlightCluster;
                              const isHighlighted = highlightCluster !== null && r.cluster_id === highlightCluster;
                              const matched = getMatchedTokenCounts(r.profile_text, searchResult.queryTerms);
                              const scorePct = Math.min(100, Math.max(8, (r.score / panel.maxScore) * 100));
                              let deltaNode = null;
                              if (panel.key === "bm25") {
                                const prev = tfidfRankMap.get(r.customer_id);
                                if (prev === undefined) deltaNode = <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-bold">Baru</span>;
                                else if (prev > r.rank) deltaNode = <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold"><ArrowUp className="w-2.5 h-2.5" />+{prev - r.rank}</span>;
                                else if (prev < r.rank) deltaNode = <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold"><ArrowDown className="w-2.5 h-2.5" />-{r.rank - prev}</span>;
                                else deltaNode = <span className="inline-flex items-center px-1 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px]"><Minus className="w-2.5 h-2.5" /></span>;
                              }
                              return (
                                <tr key={`${panel.key}-${r.customer_id}`} className={`transition ${isDimmed ? "opacity-40" : isHighlighted ? "bg-indigo-50/50" : "hover:bg-slate-50"}`}>
                                  <td className="py-2.5 px-3 align-top"><div className="flex flex-col items-start gap-1"><span className="font-bold text-slate-600">{r.rank}</span>{deltaNode}</div></td>
                                  <td className="py-2.5 px-3 align-top">
                                    <div className="font-mono font-semibold text-slate-900">{r.customer_id}</div>
                                    <div className="flex flex-wrap gap-1 mt-1">
                                      {matched.slice(0, 4).map((m) => (
                                        <span key={m.token} className="px-1.5 py-0.5 rounded bg-amber-100/90 text-amber-950 border border-amber-200 text-[10px] font-medium">
                                          {m.human} <b>×{m.count}</b>
                                        </span>
                                      ))}
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-3 align-top min-w-[82px]">
                                    <div className="font-mono font-bold text-indigo-700">{r.score.toFixed(4)}</div>
                                    <div className="w-full h-1.5 rounded-full bg-slate-100 mt-1.5 overflow-hidden">
                                      <div style={{ width: `${scorePct}%` }} className={`h-full rounded-full ${panel.barColor}`} />
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-3 align-top">
                                    <div className="flex flex-col items-start gap-1">
                                      <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-medium ${lengthBadgeClass(r.length_category)}`}>{r.length_category} ({r.doc_length} tok)</span>
                                      <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-medium ${clusterBadgeClass(r.cluster_id)}`}>{shortClusterName(r.cluster_id)}</span>
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-3 text-right align-top">
                                    <button onClick={() => setSelectedCustomer(r)} className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-800 transition"><Eye className="w-3.5 h-3.5" /></button>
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
        )}

        {activeTab === "customers" && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row gap-3 justify-between">
              <div className="flex flex-wrap gap-2">
                <select value={custCluster} onChange={(e) => { setCustCluster(e.target.value); setCustPage(1); }} className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
                  <option value="all">Semua Klaster K-Means</option>
                  <option value="1">Klaster 1 (Loyal / High-Value)</option>
                  <option value="2">Klaster 2 (Reguler / Aktif)</option>
                  <option value="3">Klaster 3 (Berisiko / Dorman)</option>
                </select>
                <select value={custLength} onChange={(e) => { setCustLength(e.target.value); setCustPage(1); }} className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
                  <option value="all">Semua Kategori Panjang</option>
                  <option value="Pendek">Pendek (7–14 token)</option>
                  <option value="Sedang">Sedang (15–28 token)</option>
                  <option value="Panjang">Panjang (29–70 token)</option>
                </select>
              </div>
              <input type="text" value={custSearch} onChange={(e) => { setCustSearch(e.target.value); setCustPage(1); }} placeholder="Cari Customer ID, Kota, atau token..." className="px-3 py-2 rounded-lg border border-slate-300 text-xs w-full md:w-72" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-y border-slate-200 text-slate-600">
                  <tr><th className="py-2.5 px-3">Customer ID</th><th className="py-2.5 px-3">Lokasi</th><th className="py-2.5 px-3">Recency (hr)</th><th className="py-2.5 px-3">Freq</th><th className="py-2.5 px-3">Monetary (₹)</th><th className="py-2.5 px-3">Panjang</th><th className="py-2.5 px-3">Klaster</th><th className="py-2.5 px-3 text-right">Profil</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {custLoading ? (
                    <tr><td colSpan={8} className="py-8 text-center text-slate-400">Memuat data langsung dari Supabase PostgreSQL...</td></tr>
                  ) : custItems.length === 0 ? (
                    <tr><td colSpan={8} className="py-8 text-center text-slate-400">Data tidak ditemukan.</td></tr>
                  ) : (
                    custItems.map((c) => (
                      <tr key={c.customer_id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono font-semibold">{c.customer_id}</td>
                        <td className="py-2.5 px-3">{c.location}</td>
                        <td className="py-2.5 px-3">{c.recency_days}</td>
                        <td className="py-2.5 px-3">{c.frequency}x</td>
                        <td className="py-2.5 px-3 font-mono">₹{Number(c.monetary).toLocaleString("id-ID")}</td>
                        <td className="py-2.5 px-3"><span className={`inline-block px-2 py-0.5 rounded-full border text-[11px] ${lengthBadgeClass(c.length_category)}`}>{c.length_category} ({c.doc_length})</span></td>
                        <td className="py-2.5 px-3"><span className={`inline-block px-2 py-0.5 rounded-full border text-[11px] ${clusterBadgeClass(c.cluster_id)}`}>{shortClusterName(c.cluster_id)}</span></td>
                        <td className="py-2.5 px-3 text-right"><button onClick={() => setSelectedCustomer(c)} className="px-2 py-1 rounded bg-slate-100 hover:bg-indigo-100 text-slate-700"><Eye className="w-3.5 h-3.5" /></button></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
              <span>Menampilkan halaman <b>{custPage}</b> dari <b>{custTotalPages}</b> ({custTotal.toLocaleString("id-ID")} pelanggan)</span>
              <div className="flex gap-2">
                <button disabled={custPage <= 1} onClick={() => setCustPage((p) => Math.max(1, p - 1))} className="px-3 py-1.5 rounded border border-slate-300 disabled:opacity-40 bg-white hover:bg-slate-50">Sebelumnya</button>
                <button disabled={custPage >= custTotalPages} onClick={() => setCustPage((p) => p + 1)} className="px-3 py-1.5 rounded border border-slate-300 disabled:opacity-40 bg-white hover:bg-slate-50">Berikutnya</button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "logs" && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5"><Database className="w-4 h-4 text-indigo-600" /> Tabel <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">search_logs</code> (Supabase PostgreSQL)</h2>
                <p className="text-xs text-slate-500 mt-0.5">Setiap pencarian di Tab 1 otomatis tersimpan ke database sebagai bukti koneksi baca-tulis aktif.</p>
              </div>
              {logs.length > 0 && (
                <button onClick={() => handleDeleteLog(null)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100">
                  <Trash2 className="w-3.5 h-3.5" /> Bersihkan Semua
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-y border-slate-200 text-slate-600">
                  <tr><th className="py-2.5 px-3">Waktu</th><th className="py-2.5 px-3">Query</th><th className="py-2.5 px-3">BM25 (k₁, b)</th><th className="py-2.5 px-3">Top-K</th><th className="py-2.5 px-3">Pendek (TF-IDF vs BM25)</th><th className="py-2.5 px-3">Loyal (TF-IDF vs BM25)</th><th className="py-2.5 px-3 text-right">Aksi</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logsLoading ? (
                    <tr><td colSpan={7} className="py-8 text-center text-slate-400">Memuat riwayat dari Supabase...</td></tr>
                  ) : logs.length === 0 ? (
                    <tr><td colSpan={7} className="py-8 text-center text-slate-400">Belum ada riwayat pencarian.</td></tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">{new Date(log.created_at).toLocaleString("id-ID")}</td>
                        <td className="py-2.5 px-3 font-mono font-medium text-slate-900">{log.query_text}</td>
                        <td className="py-2.5 px-3">k₁={log.k1}, b={Number(log.b).toFixed(2)}</td>
                        <td className="py-2.5 px-3">Top-{log.top_k}</td>
                        <td className="py-2.5 px-3"><span className="text-amber-700 font-semibold">{log.tfidf_short_pct}%</span> vs <span className="text-indigo-700 font-semibold">{log.bm25_short_pct}%</span></td>
                        <td className="py-2.5 px-3"><span className="text-slate-600">{log.tfidf_loyal_pct}%</span> vs <span className="text-emerald-700 font-semibold">{log.bm25_loyal_pct}%</span></td>
                        <td className="py-2.5 px-3 text-right"><button onClick={() => handleDeleteLog(log.id)} className="p-1 text-slate-400 hover:text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-slate-500">Detail Profil Pelanggan (Supabase DB)</p>
                <h3 className="text-lg font-bold font-mono text-slate-900">{selectedCustomer.customer_id}</h3>
              </div>
              <button onClick={() => setSelectedCustomer(null)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-slate-50 p-3 rounded-lg"><p className="text-slate-500">Recency</p><p className="font-bold text-slate-900 mt-0.5">{selectedCustomer.recency_days} hari</p></div>
              <div className="bg-slate-50 p-3 rounded-lg"><p className="text-slate-500">Frequency</p><p className="font-bold text-slate-900 mt-0.5">{selectedCustomer.frequency} transaksi</p></div>
              <div className="bg-slate-50 p-3 rounded-lg"><p className="text-slate-500">Monetary</p><p className="font-bold text-slate-900 mt-0.5">₹{Number(selectedCustomer.monetary).toLocaleString("id-ID")}</p></div>
              <div className="bg-slate-50 p-3 rounded-lg"><p className="text-slate-500">Panjang Dokumen</p><p className="font-bold text-slate-900 mt-0.5">{selectedCustomer.doc_length} token ({selectedCustomer.length_category})</p></div>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className={`px-2.5 py-1 rounded-full border font-medium ${clusterBadgeClass(selectedCustomer.cluster_id)}`}>{selectedCustomer.cluster_label}</span>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">Lokasi: {selectedCustomer.location}</span>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">Usia: {selectedCustomer.age} th • {selectedCustomer.gender}</span>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">Langganan: {selectedCustomer.subscription_status}</span>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">Representasi Dokumen Profil ({selectedCustomer.doc_length} token — token yang cocok dengan query disorot):</p>
              <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                {(selectedCustomer.profile_text || "").split(/\s+/).filter(Boolean).map((tok, i) => {
                  const isMatch = activeTokens.includes(tok);
                  return (
                    <span key={`${tok}-${i}`} className={`px-2 py-0.5 rounded border font-mono text-[11px] ${isMatch ? "bg-amber-200 border-amber-400 text-amber-950 font-bold" : "bg-white border-slate-200 text-slate-700"}`}>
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
