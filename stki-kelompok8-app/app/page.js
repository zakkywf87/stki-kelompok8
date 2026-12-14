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
  Sigma,
  Zap,
  Copy,
  Check,
  AlignJustify,
} from "lucide-react";
import AnalyticsPanel from "@/components/AnalyticsPanel";
import BrandLogo from "@/components/BrandLogo";
import FormulaModal from "@/components/FormulaModal";
import IRMotionLayer from "@/components/IRMotionLayer";
import CategoryTokenPicker from "@/components/CategoryTokenPicker";
import CustomSelect from "@/components/CustomSelect";
import LandingView from "@/components/LandingView";
import AnimatedCloseButton from "@/components/AnimatedCloseButton";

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

const TAB_TITLES = {
  search: "Komparasi TF-IDF & BM25 - STKI Kelompok 8",
  analytics: "Analitik Visual - STKI Kelompok 8",
  customers: "Database Profil - STKI Kelompok 8",
  logs: "Riwayat Pencarian - STKI Kelompok 8",
};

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
      dot: "bg-[#15803D]",
      text: "text-[#15803D]",
      softBg: "bg-green-50 border-green-200 text-[#15803D]",
    };
  }
  if (id === 2) {
    return {
      short: "Reguler",
      full: "Klaster 2 (Reguler)",
      dot: "bg-[#1D4ED8]",
      text: "text-[#1D4ED8]",
      softBg: "bg-blue-50 border-blue-200 text-[#1D4ED8]",
    };
  }
  return {
    short: "Berisiko",
    full: "Klaster 3 (Berisiko)",
    dot: "bg-[#B45309]",
    text: "text-[#B45309]",
    softBg: "bg-amber-50 border-amber-200 text-[#B45309]",
  };
}

function lengthDotColor(cat) {
  if (cat === "Pendek") return "bg-amber-600";
  if (cat === "Sedang") return "bg-[#1D4ED8]";
  return "bg-[#9F1239]";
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
  const [showLanding, setShowLanding] = useState(true);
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
  const [lengthFilter, setLengthFilter] = useState("all");
  const [compactRows, setCompactRows] = useState(false);
  const [k1, setK1] = useState(1.5);
  const [b, setB] = useState(0.5);
  const [topK, setTopK] = useState(10);
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState("");

  // Slide-Over Calculation Inspector Drawer
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [copiedJson, setCopiedJson] = useState(false);

  // Database Explorer state
  const [custItems, setCustItems] = useState([]);
  const [custPage, setCustPage] = useState(1);
  const [custTotalPages, setCustTotalPages] = useState(1);
  const [custTotal, setCustTotal] = useState(0);
  const [custCluster, setCustCluster] = useState("all");
  const [custLength, setCustLength] = useState("all");
  const [custSearch, setCustSearch] = useState("");
  const [custLoading, setCustLoading] = useState(false);

  // Live Logs state + Konfirmasi Hapus Semua
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [showClearLogsConfirm, setShowClearLogsConfirm] = useState(false);
  const [clearingAllLogs, setClearingAllLogs] = useState(false);

  const searchInputRef = useRef(null);
  const debounceTimerRef = useRef(null);

  const activeTokens = useMemo(() => query.trim().split(/\s+/).filter(Boolean), [query]);

  // Dynamic Browser Tab Title mengikuti halaman/tab aktif
  useEffect(() => {
    if (showLanding) {
      document.title = "Beranda - STKI Kelompok 8";
      return;
    }
    document.title = TAB_TITLES[activeTab] || "Komparasi TF-IDF & BM25 - STKI Kelompok 8";
  }, [showLanding, activeTab]);

  // Keyboard shortcuts: "/" fokus pencarian, "Esc" tutup modal/drawer
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (showClearLogsConfirm && !clearingAllLogs) setShowClearLogsConfirm(false);
        if (showFormula) setShowFormula(false);
        if (selectedCustomer) setSelectedCustomer(null);
        return;
      }
      if (
        e.key === "/" &&
        !showLanding &&
        activeTab === "search" &&
        !showFormula &&
        !selectedCustomer &&
        !showClearLogsConfirm &&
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
  }, [showLanding, activeTab, showFormula, selectedCustomer, showClearLogsConfirm, clearingAllLogs]);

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

  // Debounced slider trigger (220ms) agar geser slider terasa mulus & real-time
  const scheduleDebouncedSearch = useCallback(
    (qText, nextK1, nextB, nextTopK) => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        executeSearch(qText, nextK1, nextB, nextTopK, false);
      }, 220);
    },
    [executeSearch]
  );

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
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
    if (!showLanding && activeTab === "customers" && dbStatus.connected) fetchCustomers();
  }, [showLanding, activeTab, dbStatus.connected, fetchCustomers]);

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
    if (!showLanding && activeTab === "logs" && dbStatus.connected) fetchLogs();
  }, [showLanding, activeTab, dbStatus.connected, fetchLogs]);

  const handleDeleteLog = async (id) => {
    await fetch(id ? `/api/logs?id=${id}` : "/api/logs", { method: "DELETE" });
    fetchLogs();
  };

  const handleConfirmClearAllLogs = async () => {
    setClearingAllLogs(true);
    try {
      await fetch("/api/logs", { method: "DELETE" });
      await fetchLogs();
      setShowClearLogsConfirm(false);
    } finally {
      setClearingAllLogs(false);
    }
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
    setLengthFilter("all");
    executeSearch(qStr, k1, b, topK, true);
  };

  const handleResetParams = () => {
    setK1(1.5);
    setB(0.5);
    setTopK(10);
    setHighlightCluster(null);
    setLengthFilter("all");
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
    const detail = `Deviasi ${tf.totalDeviationPct}% → ${bm.totalDeviationPct}% • Pendek ${tf.pendekPct}% → ${bm.pendekPct}% (${shortDiff >= 0 ? `-${shortDiff}%` : `+${Math.abs(shortDiff)}%`}) • Loyal ${tf.loyalPct}% → ${bm.loyalPct}% (${loyalDiff >= 0 ? `+${loyalDiff}%` : `${loyalDiff}%`})`;
    return { detail, devDiff, bm25Better: devDiff >= 0 };
  }, [searchResult]);

  // Step-by-Step Calculation Breakdown untuk Slide-Over Inspector Drawer
  const inspectorAudit = useMemo(() => {
    if (!selectedCustomer) return null;
    const dl = Number(selectedCustomer.doc_length || 0);
    const avgdl = searchResult?.corpusMeta?.avgdl || stats?.avgDocLength || 21.27;
    const activeK1 = searchResult?.params?.k1 ?? k1;
    const activeB = searchResult?.params?.b ?? b;
    const lengthNorm = 1 - activeB + activeB * (dl / avgdl);

    const tokens = (selectedCustomer.profile_text || "").split(/\s+/).filter(Boolean);
    const tfMap = {};
    for (const t of tokens) tfMap[t] = (tfMap[t] || 0) + 1;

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

    const maxContrib = Math.max(0.0001, ...breakdown.map((x) => x.bm25Contrib));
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
  }, [selectedCustomer, searchResult, stats, k1, b, activeTokens]);

  const handleCopyAuditJson = () => {
    if (!selectedCustomer || !inspectorAudit) return;
    const payload = {
      customer_id: selectedCustomer.customer_id,
      cluster: selectedCustomer.cluster_label,
      rfm: {
        recency_days: selectedCustomer.recency_days,
        frequency: selectedCustomer.frequency,
        monetary: selectedCustomer.monetary,
      },
      document: {
        doc_length: inspectorAudit.dl,
        avgdl: inspectorAudit.avgdl,
        length_ratio: inspectorAudit.lengthRatio,
        bm25_length_norm: inspectorAudit.lengthNorm,
      },
      params: { k1: inspectorAudit.activeK1, b: inspectorAudit.activeB },
      term_breakdown: inspectorAudit.breakdown,
      computed_bm25_score: inspectorAudit.totalBm25,
    };
    navigator.clipboard?.writeText(JSON.stringify(payload, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1800);
  };

  const popularQueries = useMemo(
    () => benchmarkQueries.filter((q) => POPULAR_QUERY_IDS.includes(q.id)),
    [benchmarkQueries]
  );

  const maxTfidfScore = searchResult?.tfidfResults?.[0]?.score || 1;
  const maxBm25Score = searchResult?.bm25Results?.[0]?.score || 1;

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
          {/* Editorial Brand Identity (Klik untuk kembali ke Beranda) */}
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

          {/* Segmented Pill Navigation */}
          <nav
            aria-label="Navigasi utama"
            className="flex items-center gap-1 bg-stone-200/70 p-1 rounded-xl border border-stone-300/70 overflow-x-auto"
          >
            {[
              { id: "search", label: "Komparasi IR", Icon: Search },
              { id: "analytics", label: "Analitik Visual", Icon: BarChart3 },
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

          {/* Right Status + Formula Trigger */}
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
            {/* Highlight Bento Card: Exaggerated Typographic Hierarchy */}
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

            {/* 4 Modular Cluster Compartments */}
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

        {/* TAB 1: ACADEMIC PAPER INK WORKBENCH */}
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
                  min="0"
                  max="1"
                  step="0.05"
                  value={b}
                  onChange={(e) => {
                    const nextB = Number(e.target.value);
                    setB(nextB);
                    scheduleDebouncedSearch(query, k1, nextB, topK);
                  }}
                  style={{
                    background: `linear-gradient(to right, #9F1239 0%, #9F1239 ${Math.max(0, Math.min(100, b * 100))}%, #E7E5E4 ${Math.max(0, Math.min(100, b * 100))}%, #E7E5E4 100%)`,
                  }}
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
                      min="0.5"
                      max="3.0"
                      step="0.1"
                      value={k1}
                      onChange={(e) => {
                        const nextK1 = Number(e.target.value);
                        setK1(nextK1);
                        scheduleDebouncedSearch(query, nextK1, b, topK);
                      }}
                      style={{
                        background: `linear-gradient(to right, #9F1239 0%, #9F1239 ${Math.max(0, Math.min(100, ((k1 - 0.5) / 2.5) * 100))}%, #E7E5E4 ${Math.max(0, Math.min(100, ((k1 - 0.5) / 2.5) * 100))}%, #E7E5E4 100%)`,
                      }}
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
              {/* Toolbar Filter Panjang + Kerapatan + Latensi */}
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

                {/* Micro Controls: Length Filter + Density + Latency */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center bg-stone-100 p-0.5 rounded-lg border border-stone-200/80 text-[11px]">
                    {[
                      { id: "all", label: "Semua" },
                      { id: "Pendek", label: "Pendek" },
                      { id: "Sedang", label: "Sedang" },
                      { id: "Panjang", label: "Panjang" },
                    ].map((lf) => (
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

              {/* Skeleton State */}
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
                  ].map((panel) => {
                    const filteredRows =
                      lengthFilter === "all"
                        ? panel.rows
                        : panel.rows.filter((r) => r.length_category === lengthFilter);

                    return (
                      <div key={panel.key} className={`bento-card overflow-hidden flex flex-col ${panel.cardAccent}`}>
                        {/* Panel Header */}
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

                        {/* Integrated Length-Bias Distribution Bar */}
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

                        {/* Scrollable Ranking Table */}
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

                                  let deltaNode = null;
                                  if (panel.key === "bm25") {
                                    const prevRank = tfidfRankMap.get(r.customer_id);
                                    if (prevRank === undefined) {
                                      deltaNode = (
                                        <span className="px-1.5 py-0.5 rounded bg-rose-50 text-[#9F1239] border border-rose-200/80 text-[9px] font-bold">
                                          Baru
                                        </span>
                                      );
                                    } else if (prevRank > r.rank) {
                                      deltaNode = (
                                        <span className="inline-flex items-center gap-0.5 text-[#15803D] text-[10px] font-mono font-bold">
                                          <ArrowUp className="w-2.5 h-2.5" />+{prevRank - r.rank}
                                        </span>
                                      );
                                    } else if (prevRank < r.rank) {
                                      deltaNode = (
                                        <span className="inline-flex items-center gap-0.5 text-[#B45309] text-[10px] font-mono font-bold">
                                          <ArrowDown className="w-2.5 h-2.5" />-{r.rank - prevRank}
                                        </span>
                                      );
                                    } else {
                                      deltaNode = (
                                        <span className="inline-flex items-center text-stone-400 text-[10px]">
                                          <Minus className="w-2.5 h-2.5" />
                                        </span>
                                      );
                                    }
                                  }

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
                                          {deltaNode}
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
          <div className="bento-card p-4 space-y-3.5">
            <div className="flex flex-col md:flex-row gap-2.5 justify-between">
              <div className="flex flex-wrap gap-2">
                <CustomSelect
                  value={custCluster}
                  onChange={(val) => {
                    setCustCluster(val);
                    setCustPage(1);
                  }}
                  options={[
                    { value: "all", label: "Semua Klaster K-Means", dot: "#78716C" },
                    { value: "1", label: "Klaster 1 (Loyal / High-Value)", dot: "#2CA02C" },
                    { value: "2", label: "Klaster 2 (Reguler / Aktif)", dot: "#1F77B4" },
                    { value: "3", label: "Klaster 3 (Berisiko / Dorman)", dot: "#FF7F0E" },
                  ]}
                />
                <CustomSelect
                  value={custLength}
                  onChange={(val) => {
                    setCustLength(val);
                    setCustPage(1);
                  }}
                  options={[
                    { value: "all", label: "Semua Kategori Panjang", dot: "#78716C" },
                    { value: "Pendek", label: "Pendek (7–14 token)", dot: "#D97706" },
                    { value: "Sedang", label: "Sedang (15–28 token)", dot: "#1D4ED8" },
                    { value: "Panjang", label: "Panjang (29–70 token)", dot: "#9F1239" },
                  ]}
                />
              </div>
              <input
                type="text"
                value={custSearch}
                onChange={(e) => {
                  setCustSearch(e.target.value);
                  setCustPage(1);
                }}
                placeholder="Cari Customer ID, Kota, atau token..."
                className="px-3 py-1.5 rounded-xl border border-stone-300 text-xs w-full md:w-72 bg-stone-50/70 focus:bg-white"
              />
            </div>

            <div className="overflow-auto max-h-[540px] border border-stone-200/80 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 border-b border-stone-200 text-[#57534E] sticky top-0">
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
                <tbody className="divide-y divide-stone-100">
                  {custLoading ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-stone-400">
                        Memuat data dari Supabase PostgreSQL...
                      </td>
                    </tr>
                  ) : custItems.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-stone-400">
                        Data tidak ditemukan.
                      </td>
                    </tr>
                  ) : (
                    custItems.map((c) => {
                      const cm = clusterMeta(c.cluster_id);
                      return (
                        <tr
                          key={c.customer_id}
                          onClick={() => setSelectedCustomer(c)}
                          className="hover:bg-stone-50/90 cursor-pointer"
                        >
                          <td className="py-2 px-3 font-mono font-semibold text-[#1C1917]">{c.customer_id}</td>
                          <td className="py-2 px-3 text-stone-700">{c.location}</td>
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
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedCustomer(c);
                              }}
                              className="p-1.5 rounded-lg border border-stone-200 bg-white hover:border-[#9F1239]/50 hover:text-[#9F1239] text-stone-500 transition"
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

            <div className="flex items-center justify-between text-xs text-[#57534E]">
              <span>
                Halaman <b className="text-[#1C1917]">{custPage}</b> / <b className="text-[#1C1917]">{custTotalPages}</b> ({custTotal.toLocaleString("id-ID")} pelanggan)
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
                <h2 className="text-sm font-bold text-[#1C1917] flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-[#9F1239]" />
                  Tabel <code className="bg-stone-100 px-1.5 py-0.5 rounded text-xs">search_logs</code> (Live DB)
                </h2>
                <p className="text-xs text-[#57534E]">Setiap pencarian otomatis tercatat ke Supabase PostgreSQL.</p>
              </div>
              {logs.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowClearLogsConfirm(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 text-[#B45309] border border-amber-200 hover:bg-amber-100 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Bersihkan Semua
                </button>
              )}
            </div>

            <div className="overflow-auto max-h-[540px] border border-stone-200/80 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 border-b border-stone-200 text-[#57534E] sticky top-0">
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
                <tbody className="divide-y divide-stone-100">
                  {logsLoading ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-stone-400">Memuat riwayat...</td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-stone-400">Belum ada riwayat pencarian.</td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-stone-50/80">
                        <td className="py-2 px-3 text-[#57534E] whitespace-nowrap font-mono text-[11px]">
                          {new Date(log.created_at).toLocaleString("id-ID")}
                        </td>
                        <td className="py-2 px-3 font-mono font-medium text-[#1C1917]">{log.query_text}</td>
                        <td className="py-2 px-3 font-mono">k₁={log.k1}, b={Number(log.b).toFixed(2)}</td>
                        <td className="py-2 px-3">Top-{log.top_k}</td>
                        <td className="py-2 px-3 font-mono tabular-nums">
                          <span className="text-amber-700 font-semibold">{log.tfidf_short_pct}%</span> vs{" "}
                          <span className="text-[#9F1239] font-semibold">{log.bm25_short_pct}%</span>
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums">
                          <span className="text-stone-600">{log.tfidf_loyal_pct}%</span> vs{" "}
                          <span className="text-[#15803D] font-semibold">{log.bm25_loyal_pct}%</span>
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteLog(log.id)}
                            className="p-1 text-stone-400 hover:text-[#9F1239]"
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
        avgdl={stats?.avgDocLength || 21.27}
      />

      {/* Modal Konfirmasi Hapus Semua Riwayat Pencarian */}
      {showClearLogsConfirm && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !clearingAllLogs && setShowClearLogsConfirm(false)}
        >
          <div
            className="bento-card max-w-md w-full p-5 shadow-2xl space-y-4 bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200/80 text-[#9F1239] flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm sm:text-base font-bold text-[#1C1917]">
                    Hapus Semua Riwayat Pencarian?
                  </h3>
                  <p className="text-xs text-[#57534E] leading-relaxed">
                    Sebanyak <b className="text-[#1C1917]">{logs.length} catatan</b> di tabel{" "}
                    <code className="px-1.5 py-0.5 rounded bg-stone-100 font-mono text-[11px] text-[#1C1917]">
                      search_logs
                    </code>{" "}
                    (Supabase PostgreSQL) akan dihapus secara permanen dan tidak dapat dikembalikan.
                  </p>
                </div>
              </div>
              <AnimatedCloseButton
                disabled={clearingAllLogs}
                onClick={() => !clearingAllLogs && setShowClearLogsConfirm(false)}
                ariaLabel="Tutup konfirmasi hapus riwayat"
                title="Tutup"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-100">
              <button
                type="button"
                disabled={clearingAllLogs}
                onClick={() => setShowClearLogsConfirm(false)}
                className="btn-tactile-secondary px-4 py-2 rounded-xl text-xs font-semibold disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={clearingAllLogs}
                onClick={handleConfirmClearAllLogs}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9F1239] hover:bg-[#BE123C] text-white text-xs font-bold transition shadow-sm disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {clearingAllLogs ? "Menghapus..." : "Ya, Hapus Semua"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Calculation Inspector Drawer (Explainable IR) */}
      {selectedCustomer && inspectorAudit && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/40 backdrop-blur-sm flex justify-end"
          onClick={() => setSelectedCustomer(null)}
        >
          <aside
            className="drawer-slide-in bg-[#FAF9F6] w-full max-w-xl h-full shadow-2xl border-l border-stone-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="px-5 py-4 bg-white border-b border-stone-200 flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#9F1239]">
                  Explainable IR • Calculation Inspector
                </span>
                <h3 className="text-lg font-extrabold font-mono text-[#1C1917] leading-tight mt-0.5">
                  {selectedCustomer.customer_id}
                </h3>
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px]">
                  <span className={`px-2 py-0.5 rounded-full border font-semibold ${clusterMeta(selectedCustomer.cluster_id).softBg}`}>
                    {selectedCustomer.cluster_label}
                  </span>
                  <span className="text-[#57534E]">
                    {selectedCustomer.location} • {selectedCustomer.age} th ({selectedCustomer.gender})
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyAuditJson}
                  className="btn-tactile-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold"
                  title="Salin data audit JSON"
                >
                  {copiedJson ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedJson ? "Tersalin" : "JSON"}
                </button>
                <AnimatedCloseButton
                  onClick={() => setSelectedCustomer(null)}
                  ariaLabel="Tutup Calculation Inspector"
                  title="Tutup Calculation Inspector"
                />
              </div>
            </div>

            {/* Drawer Scrollable Body */}
            <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
              {/* RFM + Document Length Ratio Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-white p-2.5 rounded-xl border border-stone-200/90">
                  <p className="text-[10px] text-[#57534E]">Recency</p>
                  <p className="font-mono font-bold text-[#1C1917] mt-0.5">{selectedCustomer.recency_days} hr</p>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-stone-200/90">
                  <p className="text-[10px] text-[#57534E]">Frequency</p>
                  <p className="font-mono font-bold text-[#1C1917] mt-0.5">{selectedCustomer.frequency}x</p>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-stone-200/90">
                  <p className="text-[10px] text-[#57534E]">Monetary</p>
                  <p className="font-mono font-bold text-[#1C1917] mt-0.5">₹{Number(selectedCustomer.monetary).toLocaleString("id-ID")}</p>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-stone-200/90">
                  <p className="text-[10px] text-[#57534E]">Rasio dl / avgdl</p>
                  <p className="font-mono font-bold text-[#9F1239] mt-0.5">
                    {inspectorAudit.dl} / {inspectorAudit.avgdl} ({inspectorAudit.lengthRatio}×)
                  </p>
                </div>
              </div>

              {/* Step-by-Step Mathematical Breakdown Table */}
              {inspectorAudit.breakdown.length > 0 && (
                <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
                  <div className="px-3.5 py-2.5 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
                    <span className="font-bold text-[#1C1917]">Audit Pembobotan Per Token Kueri</span>
                    <span className="font-mono text-[10px] text-[#57534E]">
                      norm(b={inspectorAudit.activeB.toFixed(2)}) = {inspectorAudit.lengthNorm}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-stone-50/70 text-[#57534E] border-b border-stone-200">
                        <tr>
                          <th className="py-2 px-3 font-semibold">Token</th>
                          <th className="py-2 px-2 font-semibold text-right">tf</th>
                          <th className="py-2 px-2 font-semibold text-right">df</th>
                          <th className="py-2 px-2 font-semibold text-right">IDF BM25</th>
                          <th className="py-2 px-3 font-semibold text-right">Skor BM25</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 font-mono tabular-nums">
                        {inspectorAudit.breakdown.map((row) => (
                          <tr key={row.term}>
                            <td className="py-2 px-3 font-sans font-semibold text-[#1C1917]">
                              {row.human}
                              <span className="block font-mono text-[10px] font-normal text-[#57534E]">{row.term}</span>
                            </td>
                            <td className="py-2 px-2 text-right">{row.tf}</td>
                            <td className="py-2 px-2 text-right text-[#57534E]">{row.df ?? "-"}</td>
                            <td className="py-2 px-2 text-right text-[#57534E]">{row.bm25Idf ?? "-"}</td>
                            <td className="py-2 px-3 text-right font-bold text-[#9F1239]">
                              {row.bm25Contrib.toFixed(4)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-rose-50/50 border-t border-rose-100 font-mono">
                        <tr>
                          <td colSpan={4} className="py-2 px-3 font-sans font-bold text-[#1C1917]">
                            Total Skor Okapi BM25 (k₁={inspectorAudit.activeK1}, b={inspectorAudit.activeB.toFixed(2)})
                          </td>
                          <td className="py-2 px-3 text-right font-extrabold text-[#9F1239]">
                            {inspectorAudit.totalBm25.toFixed(4)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}

              {/* Token Weight Heatmap Viewer */}
              <div className="bg-white rounded-xl border border-stone-200 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-[#1C1917]">
                    Token Weight Heatmap ({selectedCustomer.doc_length} token)
                  </p>
                  <div className="flex items-center gap-1.5 text-[10px] text-[#57534E]">
                    <span>Bobot:</span>
                    <span className="px-1.5 py-0.5 rounded bg-rose-100 text-[#9F1239]">Rendah</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#9F1239] text-white">Tinggi</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/80">
                  {(selectedCustomer.profile_text || "")
                    .split(/\s+/)
                    .filter(Boolean)
                    .map((tok, i) => {
                      const intensity = inspectorAudit.contribMap[tok] || 0;
                      let chipClass = "bg-white border-stone-200 text-stone-700";
                      if (intensity > 0.75) {
                        chipClass = "bg-[#9F1239] border-[#881337] text-white font-bold shadow-sm";
                      } else if (intensity > 0.35) {
                        chipClass = "bg-rose-200 border-rose-300 text-[#881337] font-bold";
                      } else if (intensity > 0) {
                        chipClass = "bg-rose-100 border-rose-200 text-[#9F1239] font-semibold";
                      }
                      return (
                        <span
                          key={`${tok}-${i}`}
                          className={`px-2 py-0.5 rounded border font-mono text-[11px] transition ${chipClass}`}
                        >
                          {tok}
                        </span>
                      );
                    })}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
