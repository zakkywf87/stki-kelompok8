"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import {
  Search,
  SlidersHorizontal,
  History,
  Users,
  AlertCircle,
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
  Sigma,
  Zap,
  AlignJustify,
} from "lucide-react";
import AnalyticsPanel from "@/components/analytics/AnalyticsPanel";
import BrandLogo from "@/components/ui/BrandLogo";
import FormulaModal from "@/components/workspace/FormulaModal";
import IRMotionLayer from "@/components/ui/IRMotionLayer";
import CategoryTokenPicker from "@/components/workspace/CategoryTokenPicker";
import LandingView from "@/components/landing/LandingView";
import CalculationInspectorDrawer from "@/components/workspace/CalculationInspectorDrawer";
import DatabaseExplorerTab from "@/components/workspace/DatabaseExplorerTab";
import SearchLogsTab from "@/components/workspace/SearchLogsTab";
import {
  DEFAULT_IR_PARAMS,
  POPULAR_QUERY_IDS,
  PREFIX_META,
  RANGE_LIMITS,
  TAB_TITLES,
  buildRangeFillStyle,
  clusterMeta,
  computeInspectorAudit,
  formatTokenHuman,
  getMatchedTokenCounts,
  lengthDotColor,
} from "@/lib/irFormatters";

const NAV_TABS = [
  { id: "search", label: "Komparasi IR", Icon: Search },
  { id: "analytics", label: "Analitik Visual", Icon: BarChart3 },
  { id: "customers", label: "Database", Icon: Users },
  { id: "logs", label: "Riwayat", Icon: History },
];

const B_PRESETS = [
  { label: "0.00", val: 0 },
  { label: "0.50*", val: 0.5 },
  { label: "0.75", val: 0.75 },
  { label: "1.00", val: 1.0 },
];

const LENGTH_FILTERS = [
  { id: "all", label: "Semua" },
  { id: "Pendek", label: "Pendek" },
  { id: "Sedang", label: "Sedang" },
  { id: "Panjang", label: "Panjang" },
];

function renderRankDelta(prevRank, currentRank) {
  if (prevRank === undefined) {
    return (
      <span className="px-1.5 py-0.5 rounded bg-rose-50 text-[#9F1239] border border-rose-200/80 text-[9px] font-bold">
        Baru
      </span>
    );
  }
  if (prevRank > currentRank) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[#15803D] text-[10px] font-mono font-bold">
        <ArrowUp className="w-2.5 h-2.5" />+{prevRank - currentRank}
      </span>
    );
  }
  if (prevRank < currentRank) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[#B45309] text-[10px] font-mono font-bold">
        <ArrowDown className="w-2.5 h-2.5" />-{currentRank - prevRank}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center text-stone-400 text-[10px]">
      <Minus className="w-2.5 h-2.5" />
    </span>
  );
}

export default function HomePage() {
  const [showLanding, setShowLanding] = useState(true);
  const [activeTab, setActiveTab] = useState("search");
  const [dbStatus, setDbStatus] = useState({ loading: true, connected: false, error: "" });
  const [stats, setStats] = useState(null);
  const [benchmarkQueries, setBenchmarkQueries] = useState([]);
  const [vocabulary, setVocabulary] = useState([]);

  const [query, setQuery] = useState(DEFAULT_IR_PARAMS.query);
  const [tokenFilterInput, setTokenFilterInput] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showFormula, setShowFormula] = useState(false);
  const [highlightCluster, setHighlightCluster] = useState(null);
  const [lengthFilter, setLengthFilter] = useState("all");
  const [compactRows, setCompactRows] = useState(false);
  const [k1, setK1] = useState(DEFAULT_IR_PARAMS.k1);
  const [b, setB] = useState(DEFAULT_IR_PARAMS.b);
  const [topK, setTopK] = useState(DEFAULT_IR_PARAMS.topK);
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const searchInputRef = useRef(null);
  const debounceTimerRef = useRef(null);

  const activeTokens = useMemo(() => query.trim().split(/\s+/).filter(Boolean), [query]);

  // Dynamic Browser Tab Title mengikuti halaman/tab aktif
  useEffect(() => {
    document.title = showLanding
      ? "Beranda - STKI Kelompok 8"
      : TAB_TITLES[activeTab] || TAB_TITLES.search;
  }, [showLanding, activeTab]);

  // Keyboard shortcuts: "/" fokus pencarian, "Esc" tutup modal/drawer
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (showFormula) setShowFormula(false);
        if (selectedCustomer) setSelectedCustomer(null);
        return;
      }
      const isEditableFocused = ["INPUT", "TEXTAREA", "SELECT"].includes(
        document.activeElement?.tagName
      );
      if (
        e.key === "/" &&
        !showLanding &&
        activeTab === "search" &&
        !showFormula &&
        !selectedCustomer &&
        !isEditableFocused
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showLanding, activeTab, showFormula, selectedCustomer]);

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

  const scheduleDebouncedSearch = useCallback(
    (qText, nextK1, nextB, nextTopK) => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        executeSearch(qText, nextK1, nextB, nextTopK, false);
      }, DEFAULT_IR_PARAMS.sliderDebounceMs);
    },
    [executeSearch]
  );

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  useEffect(() => {
    async function initCorpus() {
      try {
        const res = await fetch("/api/stats");
        const data = await res.json();
        if (!res.ok || !data.connected) {
          throw new Error(data.error || "Tidak dapat terhubung ke database.");
        }
        setStats(data.stats);
        setBenchmarkQueries(data.benchmarkQueries || []);
        setVocabulary(data.vocabulary || []);
        setDbStatus({ loading: false, connected: true, error: "" });
        executeSearch(
          DEFAULT_IR_PARAMS.query,
          DEFAULT_IR_PARAMS.k1,
          DEFAULT_IR_PARAMS.b,
          DEFAULT_IR_PARAMS.topK,
          false
        );
      } catch (e) {
        setDbStatus({ loading: false, connected: false, error: e.message });
      }
    }
    initCorpus();
  }, [executeSearch]);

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
    setLengthFilter("all");
    executeSearch(qStr, k1, b, topK, true);
  };

  const handleResetParams = () => {
    setK1(DEFAULT_IR_PARAMS.k1);
    setB(DEFAULT_IR_PARAMS.b);
    setTopK(DEFAULT_IR_PARAMS.topK);
    setHighlightCluster(null);
    setLengthFilter("all");
    if (query.trim()) {
      executeSearch(query, DEFAULT_IR_PARAMS.k1, DEFAULT_IR_PARAMS.b, DEFAULT_IR_PARAMS.topK, true);
    }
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
    const detail = `Deviasi ${tf.totalDeviationPct}% → ${bm.totalDeviationPct}% • Pendek ${tf.pendekPct}% → ${bm.pendekPct}% (${shortDiff >= 0 ? `-${shortDiff}%` : `+${Math.abs(shortDiff)}%`}) • Loyal ${tf.loyalPct}% → ${bm.loyalPct}% (${loyalDiff >= 0 ? `+${loyalDiff}%` : `${loyalDiff}%`})`;
    return { detail, devDiff, bm25Better: devDiff >= 0 };
  }, [searchResult]);

  const inspectorAudit = useMemo(
    () =>
      computeInspectorAudit({
        customer: selectedCustomer,
        searchResult,
        stats,
        k1,
        b,
        activeTokens,
      }),
    [selectedCustomer, searchResult, stats, k1, b, activeTokens]
  );

  const popularQueries = useMemo(
    () => benchmarkQueries.filter((q) => POPULAR_QUERY_IDS.includes(q.id)),
    [benchmarkQueries]
  );

  const maxTfidfScore = searchResult?.tfidfResults?.[0]?.score || 1;
  const maxBm25Score = searchResult?.bm25Results?.[0]?.score || 1;

  const comparisonPanels = useMemo(() => {
    if (!searchResult) return [];
    return [
      {
        key: "tfidf",
        badge: "Baseline",
        label: "TF-IDF + Cosine Similarity",
        rows: searchResult.tfidfResults,
        summary: searchResult.tfidfSummary,
        maxScore: maxTfidfScore,
        cardAccent: "",
        headerClass: "bg-stone-50/90 border-b border-stone-200/80",
        titleColor: "text-[#1C1917]",
        scoreColor: "text-stone-700",
        barColor: "bg-stone-500",
      },
      {
        key: "bm25",
        badge: "Model Optimal",
        label: `Okapi BM25 (k₁=${searchResult.params.k1}, b=${searchResult.params.b.toFixed(2)})`,
        rows: searchResult.bm25Results,
        summary: searchResult.bm25Summary,
        maxScore: maxBm25Score,
        cardAccent: "border-t-2 border-t-[#9F1239]",
        headerClass: "bg-rose-50/45 border-b border-rose-100",
        titleColor: "text-[#9F1239]",
        scoreColor: "text-[#9F1239]",
        barColor: "bg-[#9F1239]",
      },
    ];
  }, [searchResult, maxTfidfScore, maxBm25Score]);

  if (showLanding) {
    return (
      <LandingView
        stats={stats}
        onEnterApp={(targetTab = "search") => {
          setActiveTab(targetTab);
          setShowLanding(false);
          if (typeof window !== "undefined") {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <IRMotionLayer
        activeTab={activeTab}
        statsReady={Boolean(stats)}
        searchResult={searchResult}
        query={query}
        b={b}
        k1={k1}
        lengthFilter={lengthFilter}
        highlightCluster={highlightCluster}
        compactRows={compactRows}
        showAdvanced={showAdvanced}
        selectedCustomer={selectedCustomer}
      />

      {/* Frosted Warm-Ivory Editorial Topbar */}
      <header className="sticky top-0 z-40 frosted-bar">
        <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setShowLanding(true);
              if (typeof window !== "undefined") {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            title="Kembali ke Beranda"
            className="flex items-center gap-2.5 text-left group"
          >
            <BrandLogo size={34} className="shrink-0 rounded-xl shadow-sm transition-transform group-hover:scale-105" />
            <div>
              <h1 className="text-sm font-bold text-[#1C1917] leading-tight tracking-tight group-hover:text-[#9F1239] transition">
                STKI Kelompok 8{" "}
                <span className="text-[#9F1239] font-semibold hidden sm:inline">• TF-IDF vs Okapi BM25</span>
              </h1>
              <p className="text-[11px] text-[#57534E] leading-tight">
                Aplikasi Temu Kembali Informasi Profil Pelanggan • S1 PTI Universitas Negeri Surabaya
              </p>
            </div>
          </button>

          <nav
            aria-label="Navigasi utama"
            className="flex items-center gap-1 bg-stone-200/70 p-1 rounded-xl border border-stone-300/70 overflow-x-auto"
          >
            {NAV_TABS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                    active
                      ? "bg-white text-[#9F1239] shadow-sm ring-1 ring-stone-200"
                      : "text-[#57534E] hover:text-[#1C1917] hover:bg-white/60"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowFormula(true)}
              className="btn-tactile-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
              title="Lihat formulasi matematis KaTeX"
            >
              <Sigma className="w-3.5 h-3.5 text-[#9F1239]" />
              <span className="hidden sm:inline">Rumus KaTeX</span>
            </button>

            <div className="text-[11px]">
              {dbStatus.loading ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-stone-100 text-stone-600 border border-stone-200">
                  <RefreshCw className="w-3 h-3 animate-spin" /> Memuat...
                </span>
              ) : dbStatus.connected ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-[#1C1917] border border-stone-200 font-medium tabular-nums shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-[#15803D]" />
                  Live • {stats?.totalCustomers?.toLocaleString("id-ID")}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-[#B45309] border border-amber-200 font-medium">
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
          <div className="bento-card border-amber-200 bg-amber-50/70 p-3 text-[#B45309] text-xs">
            <b>Koneksi Supabase Gagal:</b> {dbStatus.error}
          </div>
        )}

        {/* Asymmetric Editorial Bento KPI Strip — khusus tab Komparasi IR */}
        {activeTab === "search" && stats && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-4 bento-card p-3.5 flex items-center justify-between gap-3 bg-gradient-to-br from-white via-white to-rose-50/40">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#9F1239]" />
                  Efek Normalisasi BM25
                </p>
                {insight ? (
                  <>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span
                        className={`text-2xl sm:text-[26px] font-extrabold tracking-tight tabular-nums leading-none ${
                          insight.bm25Better ? "text-[#9F1239]" : "text-[#B45309]"
                        }`}
                      >
                        {insight.devDiff > 0 ? `-${insight.devDiff}%` : `+${Math.abs(insight.devDiff)}%`}
                      </span>
                      <span className="text-[11px] font-medium text-[#57534E] truncate">
                        deviasi bias panjang
                      </span>
                    </div>
                    <p className="text-[11px] text-[#57534E] mt-1 truncate" title={insight.detail}>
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

            <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => setHighlightCluster(null)}
                className={`bento-card bento-card-interactive px-3.5 py-2.5 text-left flex flex-col justify-between ${
                  highlightCluster === null ? "ring-2 ring-[#9F1239]/25 border-[#9F1239]/50" : ""
                }`}
              >
                <span className="text-[11px] font-medium text-[#57534E] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-stone-500" />
                  Total Korpus
                </span>
                <div className="flex items-baseline justify-between gap-2 mt-1">
                  <span className="text-xl font-extrabold text-[#1C1917] tabular-nums">
                    {stats.totalCustomers.toLocaleString("id-ID")}
                  </span>
                  <span className="text-[10px] font-mono text-[#57534E]">avg {stats.avgDocLength}</span>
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
                      selected ? "ring-2 ring-[#9F1239]/30 border-[#9F1239]/60 bg-rose-50/25" : ""
                    }`}
                  >
                    <span className="text-[11px] font-semibold text-stone-700 flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${cm.dot}`} />
                      K{cid} • {cm.short}
                    </span>
                    <div className="flex items-baseline justify-between gap-2 mt-1">
                      <span className="text-xl font-extrabold text-[#1C1917] tabular-nums">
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

        {/* TAB 1: KOMPARASI IR WORKBENCH */}
        {activeTab === "search" && (
          <div className="grid grid-cols-1 xl:grid-cols-[320px_1fr] gap-4 items-start">
            {/* LEFT STICKY CONTROL RAIL */}
            <aside className="bento-card p-4 space-y-3.5 xl:sticky xl:top-[72px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#1C1917] inline-flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#9F1239]" />
                  Query Builder
                </span>
                <span className="text-[10px] font-mono text-[#57534E] bg-stone-100 px-2 py-0.5 rounded-md border border-stone-200/80">
                  k₁={k1.toFixed(1)} • b={b.toFixed(2)} • Top-{topK}
                </span>
              </div>

              {/* Active Criteria Chips */}
              <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                {activeTokens.length === 0 ? (
                  <span className="text-[11px] text-stone-400 italic">
                    Ketik kata kunci atau pilih skenario uji...
                  </span>
                ) : (
                  activeTokens.map((tok) => {
                    const info = formatTokenHuman(tok);
                    return (
                      <span
                        key={tok}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-rose-200 bg-rose-50/70 text-[#1C1917] text-[11px] font-medium"
                      >
                        <span className="text-[#57534E]">{info.group}:</span>
                        <b className="text-[#9F1239]">{info.human}</b>
                        <button
                          type="button"
                          onClick={() => handleRemoveToken(tok)}
                          aria-label={`Hapus kriteria ${info.human}`}
                          className="text-stone-400 hover:text-stone-800 ml-0.5"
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
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={tokenFilterInput}
                    onChange={(e) => setTokenFilterInput(e.target.value)}
                    placeholder="Tambah kriteria (Nike, Express, UPI)..."
                    className="w-full pl-8 pr-8 py-2 rounded-xl border border-stone-300 text-xs text-[#1C1917] bg-stone-50/70 focus:bg-white focus:border-[#9F1239] transition"
                  />
                  <kbd
                    title="Tekan / untuk fokus"
                    className="hidden sm:inline-block absolute right-2.5 top-2 px-1.5 py-0.5 text-[10px] font-mono text-stone-400 bg-white border border-stone-200 rounded"
                  >
                    /
                  </kbd>
                  {tokenSuggestions.length > 0 && (
                    <div className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-stone-200 rounded-xl shadow-lg overflow-hidden">
                      {tokenSuggestions.map((s) => (
                        <button
                          key={s.token}
                          type="button"
                          onClick={() => handleAddToken(s.token, true)}
                          className="w-full px-3 py-2 text-left text-xs hover:bg-rose-50/70 flex items-center justify-between border-b border-stone-100 last:border-b-0"
                        >
                          <span className="flex items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 text-[10px] font-medium">
                              {s.group}
                            </span>
                            <span className="font-semibold text-[#1C1917]">{s.human}</span>
                          </span>
                          <span className="font-mono text-[10px] text-stone-400">{s.token}</span>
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
              <div className="pt-2.5 border-t border-stone-100 space-y-1.5">
                <p className="text-[10px] font-bold text-[#57534E] uppercase tracking-wider">Kueri Uji Populer</p>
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
                            ? "bg-rose-50/80 border-[#9F1239]/50 text-[#9F1239] font-semibold"
                            : "bg-stone-50/80 border-stone-200/80 text-stone-700 hover:bg-white hover:border-stone-300"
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

              {/* BM25 b Parameter Real-Time Debounced Slider */}
              <div className="pt-2.5 border-t border-stone-100 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-stone-700">Normalisasi Panjang (<i>b</i>)</span>
                  <span className="font-mono font-bold text-[#9F1239]">{b.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={RANGE_LIMITS.b.min}
                  max={RANGE_LIMITS.b.max}
                  step={RANGE_LIMITS.b.step}
                  value={b}
                  onChange={(e) => {
                    const nextB = Number(e.target.value);
                    setB(nextB);
                    scheduleDebouncedSearch(query, k1, nextB, topK);
                  }}
                  style={buildRangeFillStyle(b, RANGE_LIMITS.b.min, RANGE_LIMITS.b.max)}
                  className="nordic-range w-full"
                />
                <div className="grid grid-cols-4 gap-1.5">
                  {B_PRESETS.map((p) => {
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
                            ? "bg-[#9F1239] text-white border-[#881337] font-bold shadow-sm"
                            : "bg-white text-stone-600 border-stone-200 hover:bg-stone-50"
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
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#9F1239]" />
                  10 Preset, Kategori &amp; k₁
                </span>
                {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showAdvanced && (
                <div className="pt-2.5 space-y-3 border-t border-stone-100 text-xs">
                  <CategoryTokenPicker
                    prefixMeta={PREFIX_META}
                    groupedVocab={groupedVocab}
                    activeTokens={activeTokens}
                    onSelectToken={handleAddToken}
                    onRemoveToken={handleRemoveToken}
                  />

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-stone-600 font-medium">Saturasi Frekuensi (<i>k₁</i>)</span>
                      <span className="font-mono font-bold text-[#9F1239]">{k1.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      min={RANGE_LIMITS.k1.min}
                      max={RANGE_LIMITS.k1.max}
                      step={RANGE_LIMITS.k1.step}
                      value={k1}
                      onChange={(e) => {
                        const nextK1 = Number(e.target.value);
                        setK1(nextK1);
                        scheduleDebouncedSearch(query, nextK1, b, topK);
                      }}
                      style={buildRangeFillStyle(k1, RANGE_LIMITS.k1.min, RANGE_LIMITS.k1.max)}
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
                              ? "bg-[#1C1917] text-white border-[#1C1917]"
                              : "bg-white text-stone-600 border-stone-200 hover:bg-stone-50"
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
                            ? "bg-rose-50 border-[#9F1239]/50 text-[#9F1239] font-bold"
                            : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-white"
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
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-[#1C1917] text-white hover:bg-stone-800 transition"
                >
                  <Filter className="w-3 h-3" />
                  Menyorot {clusterMeta(highlightCluster).full}
                  <X className="w-3 h-3" />
                </button>
              )}
            </aside>

            {/* RIGHT MAIN SPLIT-SCREEN WORKSPACE */}
            <div className="space-y-3 min-w-0">
              <div className="bento-card px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 text-[11px] text-[#57534E]">
                  <span className="font-bold text-[#1C1917] inline-flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-[#9F1239]" />
                    Komparasi Peringkat
                  </span>
                  <span className="hidden sm:inline text-stone-300">•</span>
                  <span className="hidden sm:inline">
                    Klik baris pelanggan untuk membuka <b className="text-[#1C1917]">Calculation Inspector</b>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center bg-stone-100 p-0.5 rounded-lg border border-stone-200/80 text-[11px]">
                    {LENGTH_FILTERS.map((lf) => (
                      <button
                        key={lf.id}
                        type="button"
                        onClick={() => setLengthFilter(lf.id)}
                        className={`px-2 py-0.5 rounded-md font-medium transition ${
                          lengthFilter === lf.id
                            ? "bg-white text-[#9F1239] shadow-sm font-semibold"
                            : "text-[#57534E] hover:text-[#1C1917]"
                        }`}
                      >
                        {lf.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setCompactRows((v) => !v)}
                    title="Ubah kerapatan baris tabel"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-stone-200 bg-white text-[11px] font-medium text-[#57534E] hover:text-[#1C1917]"
                  >
                    <AlignJustify className="w-3 h-3" />
                    {compactRows ? "Padat" : "Lega"}
                  </button>

                  {searchResult?.executionMs !== undefined && (
                    <span
                      title="Waktu komputasi riil TF-IDF + BM25 pada 3.291 profil"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-stone-100 border border-stone-200/80 font-mono text-[10px] font-semibold text-[#1C1917] tabular-nums"
                    >
                      <Zap className="w-3 h-3 text-[#9F1239]" />
                      {searchResult.executionMs} ms
                    </span>
                  )}
                </div>
              </div>

              {searchError && (
                <div className="bento-card border-amber-200 bg-amber-50/70 text-[#B45309] p-3 text-xs">
                  {searchError}
                </div>
              )}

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

              {searchResult && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {comparisonPanels.map((panel) => {
                    const filteredRows =
                      lengthFilter === "all"
                        ? panel.rows
                        : panel.rows.filter((r) => r.length_category === lengthFilter);

                    return (
                      <div key={panel.key} className={`bento-card overflow-hidden flex flex-col ${panel.cardAccent}`}>
                        <div className={`${panel.headerClass} px-4 py-3 flex items-center justify-between gap-2`}>
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#57534E]">
                              {panel.badge}
                            </span>
                            <h3 className={`text-xs sm:text-sm font-bold truncate ${panel.titleColor}`}>
                              {panel.label}
                            </h3>
                          </div>
                          <span className="text-[11px] font-mono font-semibold bg-white text-[#1C1917] border border-stone-200 px-2.5 py-1 rounded-lg whitespace-nowrap shadow-sm tabular-nums">
                            Deviasi {panel.summary.totalDeviationPct}%
                          </span>
                        </div>

                        <div className="px-4 py-2.5 bg-white border-b border-stone-100 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <div className="flex items-center gap-3 text-stone-600 tabular-nums">
                              <span className="inline-flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-amber-600" />
                                Pendek <b className="text-[#1C1917]">{panel.summary.pendekPct}%</b>
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-[#1D4ED8]" />
                                Sedang <b className="text-[#1C1917]">{panel.summary.sedangPct}%</b>
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-[#9F1239]" />
                                Panjang <b className="text-[#1C1917]">{panel.summary.panjangPct}%</b>
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-[11px] font-mono text-[#57534E] tabular-nums">
                              <span className="text-[#15803D] font-semibold">Loyal {panel.summary.loyalPct}%</span>
                              <span>•</span>
                              <span>avg {panel.summary.avgDocLength} tok</span>
                            </div>
                          </div>
                          <div className="w-full h-1.5 rounded-full overflow-hidden flex bg-stone-100">
                            <div style={{ width: `${panel.summary.pendekPct}%` }} className="bg-amber-600 h-full transition-all duration-300" />
                            <div style={{ width: `${panel.summary.sedangPct}%` }} className="bg-[#1D4ED8] h-full transition-all duration-300" />
                            <div style={{ width: `${panel.summary.panjangPct}%` }} className="bg-[#9F1239] h-full transition-all duration-300" />
                          </div>
                        </div>

                        <div className="overflow-auto max-h-[540px]">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-stone-50/90 border-b border-stone-200/80 text-[#57534E] sticky top-0 z-10 text-[11px]">
                              <tr>
                                <th className="py-2 px-3 font-semibold">#</th>
                                <th className="py-2 px-3 font-semibold">Pelanggan &amp; Cocok</th>
                                <th className="py-2 px-3 font-semibold">Skor</th>
                                <th className="py-2 px-3 font-semibold">Profil &amp; Klaster</th>
                                <th className="py-2 px-3 text-right font-semibold">Audit</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-100">
                              {filteredRows.length === 0 ? (
                                <tr>
                                  <td colSpan={5} className="py-10 text-center text-stone-400">
                                    Tidak ada profil pada filter panjang ini.
                                  </td>
                                </tr>
                              ) : (
                                filteredRows.map((r) => {
                                  const isDimmed = highlightCluster !== null && r.cluster_id !== highlightCluster;
                                  const isHighlighted = highlightCluster !== null && r.cluster_id === highlightCluster;
                                  const matched = getMatchedTokenCounts(r.profile_text, searchResult.queryTerms);
                                  const scorePct = Math.min(100, Math.max(8, (r.score / panel.maxScore) * 100));
                                  const cm = clusterMeta(r.cluster_id);
                                  const cellPad = compactRows ? "py-1.5 px-2.5" : "py-2.5 px-3";

                                  return (
                                    <tr
                                      key={`${panel.key}-${r.customer_id}`}
                                      onClick={() => setSelectedCustomer(r)}
                                      className={`cursor-pointer transition ${
                                        isDimmed
                                          ? "opacity-30"
                                          : isHighlighted
                                          ? "bg-rose-50/40"
                                          : "hover:bg-stone-50/90"
                                      }`}
                                    >
                                      <td className={`${cellPad} align-top`}>
                                        <div className="flex flex-col items-start gap-0.5">
                                          <span className="font-mono font-bold text-stone-700 tabular-nums">{r.rank}</span>
                                          {panel.key === "bm25" && renderRankDelta(tfidfRankMap.get(r.customer_id), r.rank)}
                                        </div>
                                      </td>
                                      <td className={`${cellPad} align-top`}>
                                        <div className="font-mono font-semibold text-[#1C1917] text-[11px]">
                                          {r.customer_id}
                                        </div>
                                        <div className="flex flex-wrap gap-1 mt-1">
                                          {matched.slice(0, 3).map((m) => (
                                            <span
                                              key={m.token}
                                              className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-700 border border-stone-200/80 text-[10px] font-medium"
                                            >
                                              {m.human} <b className="text-[#9F1239]">×{m.count}</b>
                                            </span>
                                          ))}
                                        </div>
                                      </td>
                                      <td className={`${cellPad} align-top min-w-[78px]`}>
                                        <div className={`font-mono font-bold text-[11px] tabular-nums ${panel.scoreColor}`}>
                                          {r.score.toFixed(4)}
                                        </div>
                                        <div className="w-full h-1 rounded-full bg-stone-100 mt-1.5 overflow-hidden">
                                          <div style={{ width: `${scorePct}%` }} className={`h-full rounded-full ${panel.barColor}`} />
                                        </div>
                                      </td>
                                      <td className={`${cellPad} align-top`}>
                                        <div className="space-y-1 text-[11px]">
                                          <div className="flex items-center gap-1.5 text-stone-700">
                                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${lengthDotColor(r.length_category)}`} />
                                            <span className="font-medium">{r.length_category}</span>
                                            <span className="font-mono text-[10px] text-[#57534E]">({r.doc_length})</span>
                                          </div>
                                          <div className="flex items-center gap-1.5">
                                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cm.dot}`} />
                                            <span className={`font-semibold ${cm.text}`}>{cm.full}</span>
                                          </div>
                                        </div>
                                      </td>
                                      <td className={`${cellPad} text-right align-top`}>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedCustomer(r);
                                          }}
                                          className="p-1.5 rounded-lg border border-stone-200 bg-white hover:border-[#9F1239]/50 hover:text-[#9F1239] text-stone-500 transition shadow-sm"
                                          title="Buka Calculation Inspector"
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
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: DATABASE EXPLORER */}
        {activeTab === "customers" && (
          <DatabaseExplorerTab
            dbConnected={dbStatus.connected}
            onSelectCustomer={setSelectedCustomer}
          />
        )}

        {/* TAB 3: LIVE SEARCH LOGS */}
        {activeTab === "logs" && <SearchLogsTab dbConnected={dbStatus.connected} />}
      </main>

      {/* Functional Academic Footer */}
      <footer className="mt-auto border-t border-stone-200/90 bg-white/75">
        <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E]">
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
        avgdl={stats?.avgDocLength || DEFAULT_IR_PARAMS.avgDocLength}
      />

      {/* Slide-Over Calculation Inspector Drawer (Explainable IR) */}
      <CalculationInspectorDrawer
        customer={selectedCustomer}
        audit={inspectorAudit}
        onClose={() => setSelectedCustomer(null)}
      />
    </div>
  );
}
