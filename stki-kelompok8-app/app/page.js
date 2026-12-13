"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import {
  Search,
  Database,
  SlidersHorizontal,
  History,
  Users,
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
  brand: { label: "Merek" },
  item: { label: "Produk" },
  category: { label: "Kategori" },
  store: { label: "Toko" },
  payment: { label: "Bayar" },
  delivery: { label: "Kirim" },
  festival: { label: "Promo" },
};

const POPULAR_QUERY_IDS = ["Q01", "Q05", "Q07", "Q09"];

function formatTokenHuman(token) {
  const idx = token.indexOf("_");
  if (idx === -1) {
    return { prefix: "other", group: "Token", human: token };
  }
  const prefix = token.slice(0, idx);
  const rawVal = token.slice(idx + 1);
  const meta = PREFIX_META[prefix] || { label: prefix };
  const human = rawVal
    .split("_")
    .map((w) => (w === "upi" ? "UPI" : w === "n" ? "N/A" : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
  return { prefix, group: meta.label, human };
}

function clusterMeta(id) {
  if (id === 1) {
    return {
      short: "Loyal",
      full: "Klaster 1 (Loyal)",
      dot: "bg-[#0F766E]",
      text: "text-[#0F766E]",
      softBg: "bg-teal-50/70 border-teal-200 text-[#0F766E]",
    };
  }
  if (id === 2) {
    return {
      short: "Reguler",
      full: "Klaster 2 (Reguler)",
      dot: "bg-[#0369A1]",
      text: "text-[#0369A1]",
      softBg: "bg-sky-50/70 border-sky-200 text-[#0369A1]",
    };
  }
  return {
    short: "Berisiko",
    full: "Klaster 3 (Berisiko)",
    dot: "bg-[#C2410C]",
    text: "text-[#C2410C]",
    softBg: "bg-orange-50/70 border-orange-200 text-[#C2410C]",
  };
}

function lengthDotColor(cat) {
  if (cat === "Pendek") return "bg-amber-500";
  if (cat === "Sedang") return "bg-sky-500";
  return "bg-[#1D4ED8]";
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

  const searchInputRef = useRef(null);

  const activeTokens = useMemo(() => query.trim().split(/\s+/).filter(Boolean), [query]);

  // Keyboard shortcuts: "/" fokus pencarian, "Esc" tutup modal
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (showFormula) setShowFormula(false);
        if (selectedCustomer) setSelectedCustomer(null);
        return;
      }
      if (
        e.key === "/" &&
        activeTab === "search" &&
        !showFormula &&
        !selectedCustomer &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTab, showFormula, selectedCustomer]);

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

  const insight = useMemo(() => {
    if (!searchResult || searchResult.tfidfResults.length === 0) return null;
    const tf = searchResult.tfidfSummary;
    const bm = searchResult.bm25Summary;
    const devDiff = Number((tf.totalDeviationPct - bm.totalDeviationPct).toFixed(2));
    const shortDiff = Number((tf.pendekPct - bm.pendekPct).toFixed(2));
    const loyalDiff = Number((bm.loyalPct - tf.loyalPct).toFixed(2));
    const headline =
      devDiff > 0
        ? `BM25 (b=${searchResult.params.b.toFixed(2)}) memangkas deviasi bias sebesar ${devDiff}%`
        : devDiff < 0
        ? `Deviasi BM25 lebih tinggi ${Math.abs(devDiff)}% — coba b=0.50 (Optimal)`
        : `Deviasi panjang TF-IDF dan BM25 seimbang (${bm.totalDeviationPct}%)`;
    const detail = `Deviasi ${tf.totalDeviationPct}% → ${bm.totalDeviationPct}% • Pendek ${tf.pendekPct}% → ${bm.pendekPct}% (${shortDiff >= 0 ? `-${shortDiff}%` : `+${Math.abs(shortDiff)}%`}) • Loyal ${tf.loyalPct}% → ${bm.loyalPct}% (${loyalDiff >= 0 ? `+${loyalDiff}%` : `${loyalDiff}%`})`;
    return { headline, detail, devDiff, bm25Better: devDiff >= 0 };
  }, [searchResult]);

  const popularQueries = useMemo(
    () => benchmarkQueries.filter((q) => POPULAR_QUERY_IDS.includes(q.id)),
    [benchmarkQueries]
  );

  const maxTfidfScore = searchResult?.tfidfResults?.[0]?.score || 1;
  const maxBm25Score = searchResult?.bm25Results?.[0]?.score || 1;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Frosted Touch Blending Topbar */}
      <header className="sticky top-0 z-40 frosted-bar">
        <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Brand Identity */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] flex items-center justify-center shadow-sm shrink-0">
              <Layers className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-[#1E293B] leading-tight tracking-tight">
                STKI Kelompok 8{" "}
                <span className="text-[#1D4ED8] font-semibold hidden sm:inline">• TF-IDF vs Okapi BM25</span>
              </h1>
              <p className="text-[11px] text-[#64748B] leading-tight">
                Temu Kembali Profil Pelanggan E-Commerce • S1 PTI UNESA
              </p>
            </div>
          </div>

          {/* Segmented Pill Navigation (<= 4 Menu) */}
          <nav
            aria-label="Navigasi utama"
            className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 overflow-x-auto"
          >
            {[
              { id: "search", label: "Komparasi IR", Icon: Search },
              { id: "analytics", label: "Analitik 3D", Icon: BarChart3 },
              { id: "customers", label: "Database", Icon: Users },
              { id: "logs", label: "Riwayat", Icon: History },
            ].map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                    active
                      ? "bg-white text-[#1D4ED8] shadow-sm ring-1 ring-slate-200/80"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Right Status + Formula Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowFormula(true)}
              className="btn-tactile-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
              title="Lihat formulasi matematis KaTeX"
            >
              <Sigma className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span className="hidden sm:inline">Rumus KaTeX</span>
            </button>

            <div className="text-[11px]">
              {dbStatus.loading ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                  <RefreshCw className="w-3 h-3 animate-spin" /> Memuat...
                </span>
              ) : dbStatus.connected ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-slate-700 border border-slate-200 font-medium tabular-nums shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-[#0F766E]" />
                  Live • {stats?.totalCustomers?.toLocaleString("id-ID")}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-50 text-[#C2410C] border border-orange-200 font-medium">
                  <AlertCircle className="w-3 h-3" /> Offline
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Fluid Main Workspace */}
      <main className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 py-4 space-y-4 flex-1">
        {!dbStatus.loading && !dbStatus.connected && (
          <div className="bento-card border-orange-200 bg-orange-50/70 p-3 text-[#C2410C] text-xs">
            <b>Koneksi Supabase Gagal:</b> {dbStatus.error}
          </div>
        )}

        {/* Asymmetric Bento KPI & Delta Highlight Strip */}
        {stats && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {/* Highlight Bento Card: Exaggerated Typographic Hierarchy */}
            <div className="lg:col-span-4 bento-card p-3.5 flex items-center justify-between gap-3 bg-gradient-to-br from-white via-white to-blue-50/40">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  Efek Normalisasi BM25
                </p>
                {insight ? (
                  <>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span
                        className={`text-2xl sm:text-[26px] font-extrabold tracking-tight tabular-nums leading-none ${
                          insight.bm25Better ? "text-[#1D4ED8]" : "text-[#C2410C]"
                        }`}
                      >
                        {insight.devDiff > 0 ? `-${insight.devDiff}%` : `+${Math.abs(insight.devDiff)}%`}
                      </span>
                      <span className="text-[11px] font-medium text-slate-600 truncate">
                        deviasi bias panjang
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-1 truncate" title={insight.detail}>
                      {insight.detail}
                    </p>
                  </>
                ) : (
                  <div className="mt-1.5 space-y-1.5">
                    <div className="h-6 w-28 rounded-md skeleton-shimmer" />
                    <div className="h-3 w-48 rounded skeleton-shimmer" />
                  </div>
                )}
              </div>
            </div>

            {/* 4 Modular Cluster Compartments */}
            <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => setHighlightCluster(null)}
                className={`bento-card bento-card-interactive px-3.5 py-2.5 text-left flex flex-col justify-between ${
                  highlightCluster === null ? "ring-2 ring-[#1D4ED8]/25 border-[#1D4ED8]/50" : ""
                }`}
              >
                <span className="text-[11px] font-medium text-[#64748B] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                  Total Korpus
                </span>
                <div className="flex items-baseline justify-between gap-2 mt-1">
                  <span className="text-xl font-extrabold text-[#1E293B] tabular-nums">
                    {stats.totalCustomers.toLocaleString("id-ID")}
                  </span>
                  <span className="text-[10px] font-mono text-[#64748B]">
                    avg {stats.avgDocLength}
                  </span>
                </div>
              </button>

              {[1, 2, 3].map((cid) => {
                const cm = clusterMeta(cid);
                const count = stats.clusterCounts[cid] || 0;
                const selected = highlightCluster === cid;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => setHighlightCluster(selected ? null : cid)}
                    title="Klik untuk menyorot klaster pada tabel hasil"
                    className={`bento-card bento-card-interactive px-3.5 py-2.5 text-left flex flex-col justify-between ${
                      selected ? "ring-2 ring-[#1D4ED8]/30 border-[#1D4ED8]/60 bg-blue-50/20" : ""
                    }`}
                  >
                    <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${cm.dot}`} />
                      K{cid} • {cm.short}
                    </span>
                    <div className="flex items-baseline justify-between gap-2 mt-1">
                      <span className="text-xl font-extrabold text-[#1E293B] tabular-nums">
                        {count.toLocaleString("id-ID")}
                      </span>
                      <span className={`text-[11px] font-mono font-semibold tabular-nums ${cm.text}`}>
                        {((count / stats.totalCustomers) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 4: VISUALISASI ANALITIK */}
        {activeTab === "analytics" && <AnalyticsPanel />}

        {/* TAB 1: NORDIC BENTO WORKBENCH (2-COLUMN) */}
        {activeTab === "search" && (
          <div className="grid grid-cols-1 xl:grid-cols-[320px_1fr] gap-4 items-start">
            {/* LEFT STICKY CONTROL RAIL */}
            <aside className="bento-card p-4 space-y-3.5 xl:sticky xl:top-[72px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#1E293B] inline-flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  Query Builder
                </span>
                <span className="text-[10px] font-mono text-[#64748B] bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/70">
                  k₁={k1.toFixed(1)} • b={b.toFixed(2)} • Top-{topK}
                </span>
              </div>

              {/* Active Criteria Chips */}
              <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                {activeTokens.length === 0 ? (
                  <span className="text-[11px] text-slate-400 italic">
                    Ketik kata kunci atau pilih preset uji...
                  </span>
                ) : (
                  activeTokens.map((tok) => {
                    const info = formatTokenHuman(tok);
                    return (
                      <span
                        key={tok}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-blue-200 bg-blue-50/70 text-[#1E293B] text-[11px] font-medium"
                      >
                        <span className="text-[#64748B]">{info.group}:</span>
                        <b className="text-[#1D4ED8]">{info.human}</b>
                        <button
                          type="button"
                          onClick={() => handleRemoveToken(tok)}
                          aria-label={`Hapus kriteria ${info.human}`}
                          className="text-slate-400 hover:text-slate-800 ml-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })
                )}
              </div>

              {/* Search Input + Tactile Primary Button */}
              <form onSubmit={handleFormSubmit} className="space-y-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={tokenFilterInput}
                    onChange={(e) => setTokenFilterInput(e.target.value)}
                    placeholder="Tambah kriteria (Nike, Express, UPI)..."
                    className="w-full pl-8 pr-8 py-2 rounded-xl border border-slate-300/90 text-xs text-[#1E293B] bg-slate-50/70 focus:bg-white focus:border-[#1D4ED8] transition"
                  />
                  <kbd
                    title="Tekan / untuk fokus"
                    className="hidden sm:inline-block absolute right-2.5 top-2 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-white border border-slate-200 rounded"
                  >
                    /
                  </kbd>
                  {tokenSuggestions.length > 0 && (
                    <div className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
                      {tokenSuggestions.map((s) => (
                        <button
                          key={s.token}
                          type="button"
                          onClick={() => handleAddToken(s.token, true)}
                          className="w-full px-3 py-2 text-left text-xs hover:bg-blue-50/70 flex items-center justify-between border-b border-slate-100 last:border-b-0"
                        >
                          <span className="flex items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                              {s.group}
                            </span>
                            <span className="font-semibold text-[#1E293B]">{s.human}</span>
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
                  className="btn-tactile-primary w-full py-2 rounded-xl text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {searching ? "Memproses Peringkat..." : "Bandingkan Ranking"}
                </button>
              </form>

              {/* 4 Popular Queries */}
              <div className="pt-2.5 border-t border-slate-100 space-y-1.5">
                <p className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">Kueri Uji Populer</p>
                <div className="grid grid-cols-1 gap-1.5">
                  {popularQueries.map((bq) => {
                    const isCurrent = query.trim() === bq.query;
                    return (
                      <button
                        key={bq.id}
                        type="button"
                        onClick={() => handleSelectBenchmark(bq.query)}
                        title={bq.description}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition text-left flex items-center justify-between gap-2 ${
                          isCurrent
                            ? "bg-blue-50/80 border-[#1D4ED8]/50 text-[#1D4ED8] font-semibold"
                            : "bg-slate-50/70 border-slate-200/80 text-slate-700 hover:bg-white hover:border-slate-300"
                        }`}
                      >
                        <span className="truncate">
                          <b className="font-mono">{bq.id}</b> · {bq.description.replace(/^Pencarian\s+/i, "")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* BM25 b Parameter Tactile Control */}
              <div className="pt-2.5 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-700">Normalisasi Panjang (<i>b</i>)</span>
                  <span className="font-mono font-bold text-[#1D4ED8]">{b.toFixed(2)}</span>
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
                  className="nordic-range w-full"
                />
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { label: "0.00", val: 0 },
                    { label: "0.50*", val: 0.5 },
                    { label: "0.75", val: 0.75 },
                    { label: "1.00", val: 1.0 },
                  ].map((p) => {
                    const isActive = Math.abs(b - p.val) < 0.001;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setB(p.val);
                          executeSearch(query, k1, p.val, topK, true);
                        }}
                        className={`py-1 text-[11px] font-mono rounded-lg border transition ${
                          isActive
                            ? "bg-[#1D4ED8] text-white border-[#1E40AF] font-bold shadow-sm"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Progressive Disclosure: Advanced Controls */}
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="btn-tactile-secondary w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold"
              >
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  10 Preset, Kategori & k₁
                </span>
                {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showAdvanced && (
                <div className="pt-2.5 space-y-3 border-t border-slate-100 text-xs">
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
                        className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-700"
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
                      <span className="text-slate-600 font-medium">Saturasi Frekuensi (<i>k₁</i>)</span>
                      <span className="font-mono font-bold text-[#1D4ED8]">{k1.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      min="0.5"
                      max="3.0"
                      step="0.1"
                      value={k1}
                      onChange={(e) => setK1(Number(e.target.value))}
                      onMouseUp={() => executeSearch(query, k1, b, topK, true)}
                      className="nordic-range w-full"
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
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                            topK === kVal
                              ? "bg-[#1E293B] text-white border-[#1E293B]"
                              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          Top-{kVal}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleResetParams}
                      className="btn-tactile-secondary inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {benchmarkQueries.map((bq) => (
                      <button
                        key={bq.id}
                        type="button"
                        onClick={() => handleSelectBenchmark(bq.query)}
                        title={bq.description}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono border transition ${
                          query.trim() === bq.query
                            ? "bg-blue-50 border-[#1D4ED8]/50 text-[#1D4ED8] font-bold"
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-white"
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
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-[#1E293B] text-white hover:bg-slate-800 transition"
                >
                  <Filter className="w-3 h-3" />
                  Menyorot {clusterMeta(highlightCluster).full}
                  <X className="w-3 h-3" />
                </button>
              )}
            </aside>

            {/* RIGHT MAIN SPLIT-SCREEN WORKSPACE */}
            <div className="space-y-3.5 min-w-0">
              {searchError && (
                <div className="bento-card border-orange-200 bg-orange-50/70 text-[#C2410C] p-3 text-xs">
                  {searchError}
                </div>
              )}

              {/* Skeleton State saat initial load */}
              {!searchResult && searching && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {[0, 1].map((idx) => (
                    <div key={idx} className="bento-card p-4 space-y-3">
                      <div className="h-6 w-48 rounded-lg skeleton-shimmer" />
                      <div className="h-3 w-full rounded-full skeleton-shimmer" />
                      <div className="space-y-2 pt-2">
                        {[0, 1, 2, 3, 4].map((r) => (
                          <div key={r} className="h-10 w-full rounded-lg skeleton-shimmer" />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Split-Screen Side-by-Side Comparison Panels */}
              {searchResult && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {[
                    {
                      key: "tfidf",
                      badge: "Baseline",
                      label: "TF-IDF + Cosine Similarity",
                      rows: searchResult.tfidfResults,
                      summary: searchResult.tfidfSummary,
                      maxScore: maxTfidfScore,
                      cardAccent: "",
                      headerClass: "bg-slate-50/90 border-b border-slate-200/80",
                      titleColor: "text-[#1E293B]",
                      scoreColor: "text-slate-700",
                      barColor: "bg-slate-500",
                    },
                    {
                      key: "bm25",
                      badge: "Model Optimal",
                      label: `Okapi BM25 (k₁=${searchResult.params.k1}, b=${searchResult.params.b.toFixed(2)})`,
                      rows: searchResult.bm25Results,
                      summary: searchResult.bm25Summary,
                      maxScore: maxBm25Score,
                      cardAccent: "border-t-2 border-t-[#1D4ED8]",
                      headerClass: "bg-blue-50/45 border-b border-blue-100",
                      titleColor: "text-[#1D4ED8]",
                      scoreColor: "text-[#1D4ED8]",
                      barColor: "bg-[#1D4ED8]",
                    },
                  ].map((panel) => (
                    <div key={panel.key} className={`bento-card overflow-hidden flex flex-col ${panel.cardAccent}`}>
                      {/* Clean Nordic Panel Header */}
                      <div className={`${panel.headerClass} px-4 py-3 flex items-center justify-between gap-2`}>
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                            {panel.badge}
                          </span>
                          <h3 className={`text-xs sm:text-sm font-bold truncate ${panel.titleColor}`}>
                            {panel.label}
                          </h3>
                        </div>
                        <span className="text-[11px] font-mono font-semibold bg-white text-[#1E293B] border border-slate-200 px-2.5 py-1 rounded-lg whitespace-nowrap shadow-sm tabular-nums">
                          Deviasi {panel.summary.totalDeviationPct}%
                        </span>
                      </div>

                      {/* Integrated Length-Bias Distribution Bar */}
                      <div className="px-4 py-2.5 bg-white border-b border-slate-100 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-3 text-slate-600 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-amber-500" />
                              Pendek <b className="text-[#1E293B]">{panel.summary.pendekPct}%</b>
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-sky-500" />
                              Sedang <b className="text-[#1E293B]">{panel.summary.sedangPct}%</b>
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-[#1D4ED8]" />
                              Panjang <b className="text-[#1E293B]">{panel.summary.panjangPct}%</b>
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] font-mono text-[#64748B] tabular-nums">
                            <span className="text-[#0F766E] font-semibold">Loyal {panel.summary.loyalPct}%</span>
                            <span>•</span>
                            <span>avg {panel.summary.avgDocLength} tok</span>
                          </div>
                        </div>
                        <div className="w-full h-1.5 rounded-full overflow-hidden flex bg-slate-100">
                          <div style={{ width: `${panel.summary.pendekPct}%` }} className="bg-amber-500 h-full transition-all duration-300" />
                          <div style={{ width: `${panel.summary.sedangPct}%` }} className="bg-sky-500 h-full transition-all duration-300" />
                          <div style={{ width: `${panel.summary.panjangPct}%` }} className="bg-[#1D4ED8] h-full transition-all duration-300" />
                        </div>
                      </div>

                      {/* Scrollable Ranking Table with Clean Status Dots */}
                      <div className="overflow-auto max-h-[540px]">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50/90 border-b border-slate-200/80 text-[#64748B] sticky top-0 z-10 text-[11px]">
                            <tr>
                              <th className="py-2 px-3 font-semibold">#</th>
                              <th className="py-2 px-3 font-semibold">Pelanggan & Cocok</th>
                              <th className="py-2 px-3 font-semibold">Skor</th>
                              <th className="py-2 px-3 font-semibold">Profil & Klaster</th>
                              <th className="py-2 px-3 text-right font-semibold">Detail</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {panel.rows.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="py-10 text-center text-slate-400">
                                  Tidak ada profil pelanggan yang cocok dengan kriteria ini.
                                </td>
                              </tr>
                            ) : (
                              panel.rows.map((r) => {
                                const isDimmed = highlightCluster !== null && r.cluster_id !== highlightCluster;
                                const isHighlighted = highlightCluster !== null && r.cluster_id === highlightCluster;
                                const matched = getMatchedTokenCounts(r.profile_text, searchResult.queryTerms);
                                const scorePct = Math.min(100, Math.max(8, (r.score / panel.maxScore) * 100));
                                const cm = clusterMeta(r.cluster_id);

                                let deltaNode = null;
                                if (panel.key === "bm25") {
                                  const prevRank = tfidfRankMap.get(r.customer_id);
                                  if (prevRank === undefined) {
                                    deltaNode = (
                                      <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#1D4ED8] border border-blue-200/70 text-[9px] font-bold">
                                        Baru
                                      </span>
                                    );
                                  } else if (prevRank > r.rank) {
                                    deltaNode = (
                                      <span className="inline-flex items-center gap-0.5 text-[#0F766E] text-[10px] font-mono font-bold">
                                        <ArrowUp className="w-2.5 h-2.5" />+{prevRank - r.rank}
                                      </span>
                                    );
                                  } else if (prevRank < r.rank) {
                                    deltaNode = (
                                      <span className="inline-flex items-center gap-0.5 text-[#C2410C] text-[10px] font-mono font-bold">
                                        <ArrowDown className="w-2.5 h-2.5" />-{r.rank - prevRank}
                                      </span>
                                    );
                                  } else {
                                    deltaNode = (
                                      <span className="inline-flex items-center text-slate-400 text-[10px]">
                                        <Minus className="w-2.5 h-2.5" />
                                      </span>
                                    );
                                  }
                                }

                                return (
                                  <tr
                                    key={`${panel.key}-${r.customer_id}`}
                                    className={`transition ${
                                      isDimmed ? "opacity-30" : isHighlighted ? "bg-blue-50/40" : "hover:bg-slate-50/80"
                                    }`}
                                  >
                                    <td className="py-2.5 px-3 align-top">
                                      <div className="flex flex-col items-start gap-0.5">
                                        <span className="font-mono font-bold text-slate-700 tabular-nums">{r.rank}</span>
                                        {deltaNode}
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-3 align-top">
                                      <div className="font-mono font-semibold text-[#1E293B] text-[11px]">
                                        {r.customer_id}
                                      </div>
                                      <div className="flex flex-wrap gap-1 mt-1">
                                        {matched.slice(0, 3).map((m) => (
                                          <span
                                            key={m.token}
                                            className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200/80 text-[10px] font-medium"
                                          >
                                            {m.human} <b className="text-[#1D4ED8]">×{m.count}</b>
                                          </span>
                                        ))}
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-3 align-top min-w-[78px]">
                                      <div className={`font-mono font-bold text-[11px] tabular-nums ${panel.scoreColor}`}>
                                        {r.score.toFixed(4)}
                                      </div>
                                      <div className="w-full h-1 rounded-full bg-slate-100 mt-1.5 overflow-hidden">
                                        <div style={{ width: `${scorePct}%` }} className={`h-full rounded-full ${panel.barColor}`} />
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-3 align-top">
                                      <div className="space-y-1 text-[11px]">
                                        <div className="flex items-center gap-1.5 text-slate-700">
                                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${lengthDotColor(r.length_category)}`} />
                                          <span className="font-medium">{r.length_category}</span>
                                          <span className="font-mono text-[10px] text-[#64748B]">({r.doc_length})</span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cm.dot}`} />
                                          <span className={`font-semibold ${cm.text}`}>{cm.full}</span>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-3 text-right align-top">
                                      <button
                                        type="button"
                                        onClick={() => setSelectedCustomer(r)}
                                        className="p-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#1D4ED8]/50 hover:text-[#1D4ED8] text-slate-500 transition shadow-sm"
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
          <div className="bento-card p-4 space-y-3.5">
            <div className="flex flex-col md:flex-row gap-2.5 justify-between">
              <div className="flex flex-wrap gap-2">
                <select
                  value={custCluster}
                  onChange={(e) => {
                    setCustCluster(e.target.value);
                    setCustPage(1);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white text-[#1E293B]"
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
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white text-[#1E293B]"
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
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs w-full md:w-72 bg-slate-50/70 focus:bg-white"
              />
            </div>

            <div className="overflow-auto max-h-[540px] border border-slate-200/80 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B] sticky top-0">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Customer ID</th>
                    <th className="py-2.5 px-3 font-semibold">Lokasi</th>
                    <th className="py-2.5 px-3 font-semibold">Recency</th>
                    <th className="py-2.5 px-3 font-semibold">Freq</th>
                    <th className="py-2.5 px-3 font-semibold">Monetary</th>
                    <th className="py-2.5 px-3 font-semibold">Panjang</th>
                    <th className="py-2.5 px-3 font-semibold">Klaster</th>
                    <th className="py-2.5 px-3 text-right font-semibold">Profil</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {custLoading ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-400">
                        Memuat data dari Supabase PostgreSQL...
                      </td>
                    </tr>
                  ) : custItems.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-400">
                        Data tidak ditemukan.
                      </td>
                    </tr>
                  ) : (
                    custItems.map((c) => {
                      const cm = clusterMeta(c.cluster_id);
                      return (
                        <tr key={c.customer_id} className="hover:bg-slate-50/80">
                          <td className="py-2 px-3 font-mono font-semibold text-[#1E293B]">{c.customer_id}</td>
                          <td className="py-2 px-3 text-slate-700">{c.location}</td>
                          <td className="py-2 px-3 font-mono tabular-nums">{c.recency_days} hr</td>
                          <td className="py-2 px-3 font-mono tabular-nums">{c.frequency}x</td>
                          <td className="py-2 px-3 font-mono tabular-nums">₹{Number(c.monetary).toLocaleString("id-ID")}</td>
                          <td className="py-2 px-3">
                            <span className="inline-flex items-center gap-1.5 text-[11px]">
                              <span className={`w-1.5 h-1.5 rounded-full ${lengthDotColor(c.length_category)}`} />
                              {c.length_category} ({c.doc_length})
                            </span>
                          </td>
                          <td className="py-2 px-3">
                            <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${cm.text}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${cm.dot}`} />
                              {cm.full}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedCustomer(c)}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#1D4ED8]/50 hover:text-[#1D4ED8] text-slate-500 transition"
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

            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>
                Halaman <b className="text-[#1E293B]">{custPage}</b> / <b className="text-[#1E293B]">{custTotalPages}</b> ({custTotal.toLocaleString("id-ID")} pelanggan)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={custPage <= 1}
                  onClick={() => setCustPage((p) => Math.max(1, p - 1))}
                  className="btn-tactile-secondary px-3 py-1 rounded-lg disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={custPage >= custTotalPages}
                  onClick={() => setCustPage((p) => p + 1)}
                  className="btn-tactile-secondary px-3 py-1 rounded-lg disabled:opacity-40"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: LIVE SEARCH LOGS */}
        {activeTab === "logs" && (
          <div className="bento-card p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#1E293B] flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-[#1D4ED8]" />
                  Tabel <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">search_logs</code> (Live DB)
                </h2>
                <p className="text-xs text-[#64748B]">Setiap pencarian otomatis tercatat ke Supabase PostgreSQL.</p>
              </div>
              {logs.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleDeleteLog(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-orange-50 text-[#C2410C] border border-orange-200 hover:bg-orange-100 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Bersihkan Semua
                </button>
              )}
            </div>

            <div className="overflow-auto max-h-[540px] border border-slate-200/80 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B] sticky top-0">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Waktu</th>
                    <th className="py-2.5 px-3 font-semibold">Query</th>
                    <th className="py-2.5 px-3 font-semibold">BM25</th>
                    <th className="py-2.5 px-3 font-semibold">Top-K</th>
                    <th className="py-2.5 px-3 font-semibold">Pendek (TF-IDF vs BM25)</th>
                    <th className="py-2.5 px-3 font-semibold">Loyal (TF-IDF vs BM25)</th>
                    <th className="py-2.5 px-3 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logsLoading ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">Memuat riwayat...</td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">Belum ada riwayat pencarian.</td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/80">
                        <td className="py-2 px-3 text-[#64748B] whitespace-nowrap font-mono text-[11px]">
                          {new Date(log.created_at).toLocaleString("id-ID")}
                        </td>
                        <td className="py-2 px-3 font-mono font-medium text-[#1E293B]">{log.query_text}</td>
                        <td className="py-2 px-3 font-mono">k₁={log.k1}, b={Number(log.b).toFixed(2)}</td>
                        <td className="py-2 px-3">Top-{log.top_k}</td>
                        <td className="py-2 px-3 font-mono tabular-nums">
                          <span className="text-amber-700 font-semibold">{log.tfidf_short_pct}%</span> vs{" "}
                          <span className="text-[#1D4ED8] font-semibold">{log.bm25_short_pct}%</span>
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums">
                          <span className="text-slate-600">{log.tfidf_loyal_pct}%</span> vs{" "}
                          <span className="text-[#0F766E] font-semibold">{log.bm25_loyal_pct}%</span>
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteLog(log.id)}
                            className="p-1 text-slate-400 hover:text-[#C2410C]"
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

      {/* Functional Minimal Footer */}
      <footer className="border-t border-slate-200/80 bg-white/70 mt-6">
        <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
          <span>Proyek Akhir STKI • Kelompok 8 • S1 Pendidikan Teknologi Informasi, Universitas Negeri Surabaya</span>
          <span className="font-mono">TF-IDF + Cosine vs Okapi BM25 • 3.291 Profil • Supabase PostgreSQL</span>
        </div>
      </footer>

      {/* Formula Modal (KaTeX) */}
      <FormulaModal
        open={showFormula}
        onClose={() => setShowFormula(false)}
        k1={k1}
        b={b}
        avgdl={stats?.avgDocLength || 21.27}
      />

      {/* Customer Detail Modal */}
      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedCustomer(null)}
        >
          <div
            className="bento-card max-w-2xl w-full p-5 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] text-[#64748B] font-medium">Detail Profil Pelanggan (Supabase DB)</p>
                <h3 className="text-lg font-bold font-mono text-[#1E293B]">{selectedCustomer.customer_id}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/70">
                <p className="text-[11px] text-[#64748B]">Recency</p>
                <p className="font-mono font-bold text-[#1E293B] mt-0.5">{selectedCustomer.recency_days} hari</p>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/70">
                <p className="text-[11px] text-[#64748B]">Frequency</p>
                <p className="font-mono font-bold text-[#1E293B] mt-0.5">{selectedCustomer.frequency}x</p>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/70">
                <p className="text-[11px] text-[#64748B]">Monetary</p>
                <p className="font-mono font-bold text-[#1E293B] mt-0.5">₹{Number(selectedCustomer.monetary).toLocaleString("id-ID")}</p>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/70">
                <p className="text-[11px] text-[#64748B]">Panjang Profil</p>
                <p className="font-mono font-bold text-[#1E293B] mt-0.5">
                  {selectedCustomer.doc_length} tok ({selectedCustomer.length_category})
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              <span className={`px-2.5 py-1 rounded-full border font-semibold ${clusterMeta(selectedCustomer.cluster_id).softBg}`}>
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
                            ? "bg-blue-100 border-[#1D4ED8]/50 text-[#1D4ED8] font-bold"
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
