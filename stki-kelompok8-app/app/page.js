"use client";

import { useEffect, useState, useCallback } from "react";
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
} from "lucide-react";

function clusterBadgeClass(clusterId) {
  if (clusterId === 1) return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (clusterId === 2) return "bg-blue-100 text-blue-800 border-blue-200";
  return "bg-rose-100 text-rose-800 border-rose-200";
}

function lengthBadgeClass(cat) {
  if (cat === "Pendek") return "bg-amber-100 text-amber-800 border-amber-200";
  if (cat === "Sedang") return "bg-sky-100 text-sky-800 border-sky-200";
  return "bg-indigo-100 text-indigo-800 border-indigo-200";
}

function shortClusterName(clusterId) {
  if (clusterId === 1) return "Klaster 1 (Loyal)";
  if (clusterId === 2) return "Klaster 2 (Reguler)";
  return "Klaster 3 (Berisiko)";
}

export default function HomePage() {
  const [activeTab, setActiveTab] = useState("search");

  // DB & Stats state
  const [dbStatus, setDbStatus] = useState({ loading: true, connected: false, error: "" });
  const [stats, setStats] = useState(null);
  const [benchmarkQueries, setBenchmarkQueries] = useState([]);
  const [vocabulary, setVocabulary] = useState([]);

  // Search state
  const [query, setQuery] = useState("brand_nike");
  const [k1, setK1] = useState(1.5);
  const [b, setB] = useState(0.5);
  const [topK, setTopK] = useState(10);
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState("");

  // Modal detail pelanggan
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  // Customers explorer state
  const [custItems, setCustItems] = useState([]);
  const [custPage, setCustPage] = useState(1);
  const [custTotalPages, setCustTotalPages] = useState(1);
  const [custTotal, setCustTotal] = useState(0);
  const [custCluster, setCustCluster] = useState("all");
  const [custLength, setCustLength] = useState("all");
  const [custSearch, setCustSearch] = useState("");
  const [custLoading, setCustLoading] = useState(false);

  // Logs state
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const executeSearch = useCallback(
    async (qText, k1Val, bVal, topKVal, saveLog = true) => {
      if (!qText.trim()) return;
      setSearching(true);
      setSearchError("");
      try {
        const res = await fetch("/api/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: qText,
            k1: k1Val,
            b: bVal,
            topK: topKVal,
            saveLog,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Pencarian gagal.");
        setSearchResult(data);
      } catch (e) {
        setSearchError(e.message);
      } finally {
        setSearching(false);
      }
    },
    []
  );

  // Initial load stats & default Q01 search
  useEffect(() => {
    async function init() {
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
        executeSearch("brand_nike", 1.5, 0.5, 10, false);
      } catch (e) {
        setDbStatus({ loading: false, connected: false, error: e.message });
      }
    }
    init();
  }, [executeSearch]);

  // Load customers when explorer tab active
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
    if (activeTab === "customers" && dbStatus.connected) {
      fetchCustomers();
    }
  }, [activeTab, dbStatus.connected, fetchCustomers]);

  // Load logs when logs tab active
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
    if (activeTab === "logs" && dbStatus.connected) {
      fetchLogs();
    }
  }, [activeTab, dbStatus.connected, fetchLogs]);

  const handleDeleteLog = async (id) => {
    const url = id ? `/api/logs?id=${id}` : "/api/logs";
    await fetch(url, { method: "DELETE" });
    fetchLogs();
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    executeSearch(query, k1, b, topK, true);
  };

  const handleSelectBenchmark = (qStr) => {
    setQuery(qStr);
    executeSearch(qStr, k1, b, topK, true);
  };

  const handleAppendToken = (tok) => {
    const parts = query.trim().split(/\s+/).filter(Boolean);
    if (!parts.includes(tok)) {
      const next = [...parts, tok].join(" ");
      setQuery(next);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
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
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Menghubungkan ke Supabase...
              </span>
            ) : dbStatus.connected ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Supabase PostgreSQL Aktif • {stats?.totalCustomers?.toLocaleString("id-ID")} Profil
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-950/80 text-rose-300 border border-rose-700/60 font-medium">
                <AlertCircle className="w-3.5 h-3.5" />
                Database Belum Terhubung
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {!dbStatus.loading && !dbStatus.connected && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-rose-900 text-sm">
            <p className="font-semibold">Koneksi Database Supabase Gagal</p>
            <p className="mt-1">{dbStatus.error}</p>
            <p className="mt-2 text-xs text-rose-700">
              Pastikan <code className="bg-rose-100 px-1 rounded">NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
              <code className="bg-rose-100 px-1 rounded">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> sudah
              diatur di Vercel / <code className="bg-rose-100 px-1 rounded">.env.local</code>, lalu
              tabel <code className="bg-rose-100 px-1 rounded">customer_profiles</code> sudah diimpor.
            </p>
          </div>
        )}

        {/* KPI Cards */}
        {stats && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <p className="text-xs text-slate-500 font-medium">Total Profil di Database</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {stats.totalCustomers.toLocaleString("id-ID")}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {stats.vocabSize} token unik • rata-rata {stats.avgDocLength} token
              </p>
            </div>
            <div className="bg-white rounded-xl border border-emerald-200 p-4 shadow-sm">
              <p className="text-xs text-emerald-700 font-medium">Klaster 1 (Loyal / High-Value)</p>
              <p className="text-2xl font-bold text-emerald-800 mt-1">
                {stats.clusterCounts[1]?.toLocaleString("id-ID")}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {((stats.clusterCounts[1] / stats.totalCustomers) * 100).toFixed(2)}% dari korpus
              </p>
            </div>
            <div className="bg-white rounded-xl border border-blue-200 p-4 shadow-sm">
              <p className="text-xs text-blue-700 font-medium">Klaster 2 (Reguler / Aktif)</p>
              <p className="text-2xl font-bold text-blue-800 mt-1">
                {stats.clusterCounts[2]?.toLocaleString("id-ID")}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {((stats.clusterCounts[2] / stats.totalCustomers) * 100).toFixed(2)}% dari korpus
              </p>
            </div>
            <div className="bg-white rounded-xl border border-rose-200 p-4 shadow-sm">
              <p className="text-xs text-rose-700 font-medium">Klaster 3 (Berisiko / Dorman)</p>
              <p className="text-2xl font-bold text-rose-800 mt-1">
                {stats.clusterCounts[3]?.toLocaleString("id-ID")}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {((stats.clusterCounts[3] / stats.totalCustomers) * 100).toFixed(2)}% dari korpus
              </p>
            </div>
          </section>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <button
            onClick={() => setActiveTab("search")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === "search"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            <Search className="w-4 h-4" />
            Pencarian & Komparasi IR
          </button>
          <button
            onClick={() => setActiveTab("customers")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === "customers"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            <Users className="w-4 h-4" />
            Eksplorasi Database Pelanggan
          </button>
          <button
            onClick={() => setActiveTab("logs")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === "logs"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            <History className="w-4 h-4" />
            Riwayat Query (Live DB)
          </button>
        </div>

        {/* TAB 1: SEARCH & COMPARISON */}
        {activeTab === "search" && (
          <div className="space-y-6">
            {/* Search & Tuning Panel */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
              <form onSubmit={handleFormSubmit} className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Masukkan token query berprefiks, misal: brand_nike item_running_shoes"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching || !dbStatus.connected}
                  className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 text-white text-sm font-semibold transition shadow-sm"
                >
                  {searching ? "Memproses..." : "Bandingkan Ranking"}
                </button>
              </form>

              {/* 10 Benchmark Queries */}
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                  10 Kueri Uji Standar Artikel (Q01–Q10)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {benchmarkQueries.map((bq) => (
                    <button
                      key={bq.id}
                      type="button"
                      onClick={() => handleSelectBenchmark(bq.query)}
                      title={bq.description}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium border transition ${
                        query.trim() === bq.query
                          ? "bg-indigo-50 border-indigo-400 text-indigo-800"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span className="font-bold">{bq.id}:</span> {bq.query}
                    </button>
                  ))}
                </div>
              </div>

              {/* BM25 Parameters */}
              <div className="pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                    <span className="inline-flex items-center gap-1">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
                      BM25 Parameter <i>k₁</i> (Saturasi TF)
                    </span>
                    <span className="font-bold text-indigo-700">{k1.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="3.0"
                    step="0.1"
                    value={k1}
                    onChange={(e) => setK1(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                    <span>
                      BM25 Parameter <i>b</i> (Normalisasi Panjang)
                    </span>
                    <span className="font-bold text-indigo-700">{b.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={b}
                    onChange={(e) => setB(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                  <div className="flex gap-1.5 mt-1">
                    {[
                      { label: "0.00", val: 0 },
                      { label: "0.50 (Opt)", val: 0.5 },
                      { label: "0.75 (Base)", val: 0.75 },
                      { label: "1.00", val: 1.0 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setB(preset.val);
                          executeSearch(query, k1, preset.val, topK, true);
                        }}
                        className={`px-2 py-0.5 text-[11px] rounded border ${
                          Math.abs(b - preset.val) < 0.001
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-2">
                  <span className="text-xs font-medium text-slate-600">Kedalaman Top-K:</span>
                  {[10, 20].map((kVal) => (
                    <button
                      key={kVal}
                      type="button"
                      onClick={() => {
                        setTopK(kVal);
                        executeSearch(query, k1, b, kVal, true);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        topK === kVal
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      Top-{kVal}
                    </button>
                  ))}
                </div>
              </div>

              {/* Helper dropdown to add any valid token */}
              {vocabulary.length > 0 && (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>Tambah token dari 71 kosakata:</span>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        handleAppendToken(e.target.value);
                        e.target.value = "";
                      }
                    }}
                    className="px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-700 text-xs"
                  >
                    <option value="">-- Pilih token berprefiks --</option>
                    {vocabulary.map((tok) => (
                      <option key={tok} value={tok}>
                        {tok}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {searchError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-4 text-sm">
                {searchError}
              </div>
            )}

            {/* Length Bias Comparison Summary */}
            {searchResult && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {[
                  {
                    title: `Ringkasan TF-IDF + Cosine Similarity (Top-${searchResult.params.topK})`,
                    summary: searchResult.tfidfSummary,
                    accent: "amber",
                  },
                  {
                    title: `Ringkasan Okapi BM25 (k₁=${searchResult.params.k1}, b=${searchResult.params.b.toFixed(2)}, Top-${searchResult.params.topK})`,
                    summary: searchResult.bm25Summary,
                    accent: "indigo",
                  },
                ].map((box) => (
                  <div
                    key={box.title}
                    className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                        <BarChart3 className="w-4 h-4 text-indigo-600" />
                        {box.title}
                      </h3>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                        Deviasi Bias: <b>{box.summary.totalDeviationPct}%</b>
                      </span>
                    </div>

                    {/* Stacked bar for Length Category */}
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                        <span>Pendek: <b>{box.summary.pendekPct}%</b></span>
                        <span>Sedang: <b>{box.summary.sedangPct}%</b></span>
                        <span>Panjang: <b>{box.summary.panjangPct}%</b></span>
                      </div>
                      <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-100">
                        <div
                          style={{ width: `${box.summary.pendekPct}%` }}
                          className="bg-amber-400 h-full transition-all"
                          title={`Pendek: ${box.summary.pendekPct}%`}
                        />
                        <div
                          style={{ width: `${box.summary.sedangPct}%` }}
                          className="bg-sky-500 h-full transition-all"
                          title={`Sedang: ${box.summary.sedangPct}%`}
                        />
                        <div
                          style={{ width: `${box.summary.panjangPct}%` }}
                          className="bg-indigo-600 h-full transition-all"
                          title={`Panjang: ${box.summary.panjangPct}%`}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Baseline korpus: Pendek {searchResult.baselineLengthPct.Pendek}% • Sedang{" "}
                        {searchResult.baselineLengthPct.Sedang}% • Panjang{" "}
                        {searchResult.baselineLengthPct.Panjang}%
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center text-xs">
                      <div className="bg-emerald-50 rounded-lg p-2">
                        <p className="text-[11px] text-emerald-700">Klaster Loyal</p>
                        <p className="font-bold text-emerald-900">{box.summary.loyalPct}%</p>
                      </div>
                      <div className="bg-blue-50 rounded-lg p-2">
                        <p className="text-[11px] text-blue-700">Klaster Reguler</p>
                        <p className="font-bold text-blue-900">{box.summary.regulerPct}%</p>
                      </div>
                      <div className="bg-slate-50 rounded-lg p-2">
                        <p className="text-[11px] text-slate-600">Rata-rata Token</p>
                        <p className="font-bold text-slate-900">{box.summary.avgDocLength}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Side-by-side Ranking Tables */}
            {searchResult && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {[
                  {
                    label: "TF-IDF + Cosine Similarity",
                    rows: searchResult.tfidfResults,
                    headerBg: "bg-slate-800",
                  },
                  {
                    label: `Okapi BM25 (k₁=${searchResult.params.k1}, b=${searchResult.params.b.toFixed(2)})`,
                    rows: searchResult.bm25Results,
                    headerBg: "bg-indigo-700",
                  },
                ].map((panel) => (
                  <div
                    key={panel.label}
                    className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm"
                  >
                    <div className={`${panel.headerBg} text-white px-4 py-3 flex justify-between items-center`}>
                      <h3 className="text-sm font-bold">{panel.label}</h3>
                      <span className="text-xs opacity-90">
                        {searchResult.matchedCount.toLocaleString("id-ID")} dokumen cocok
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <tr>
                            <th className="py-2.5 px-3">#</th>
                            <th className="py-2.5 px-3">Customer ID</th>
                            <th className="py-2.5 px-3">Skor</th>
                            <th className="py-2.5 px-3">Panjang</th>
                            <th className="py-2.5 px-3">Segmen K-Means</th>
                            <th className="py-2.5 px-3 text-right">Detail</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {panel.rows.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-slate-400">
                                Tidak ada profil pelanggan yang cocok dengan token query ini.
                              </td>
                            </tr>
                          ) : (
                            panel.rows.map((r) => (
                              <tr key={`${panel.label}-${r.customer_id}`} className="hover:bg-slate-50">
                                <td className="py-2.5 px-3 font-bold text-slate-500">{r.rank}</td>
                                <td className="py-2.5 px-3 font-mono font-semibold text-slate-900">
                                  {r.customer_id}
                                </td>
                                <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">
                                  {r.score.toFixed(4)}
                                </td>
                                <td className="py-2.5 px-3">
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded-full border text-[11px] font-medium ${lengthBadgeClass(
                                      r.length_category
                                    )}`}
                                  >
                                    {r.length_category} ({r.doc_length})
                                  </span>
                                </td>
                                <td className="py-2.5 px-3">
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded-full border text-[11px] font-medium ${clusterBadgeClass(
                                      r.cluster_id
                                    )}`}
                                  >
                                    {shortClusterName(r.cluster_id)}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <button
                                    onClick={() => setSelectedCustomer(r)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-800 transition"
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
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: DATABASE EXPLORER */}
        {activeTab === "customers" && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row gap-3 justify-between">
              <div className="flex flex-wrap gap-2">
                <select
                  value={custCluster}
                  onChange={(e) => {
                    setCustCluster(e.target.value);
                    setCustPage(1);
                  }}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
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
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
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
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs w-full md:w-72"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-y border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-3">Customer ID</th>
                    <th className="py-2.5 px-3">Lokasi</th>
                    <th className="py-2.5 px-3">Recency (hr)</th>
                    <th className="py-2.5 px-3">Freq</th>
                    <th className="py-2.5 px-3">Monetary (₹)</th>
                    <th className="py-2.5 px-3">Panjang</th>
                    <th className="py-2.5 px-3">Klaster</th>
                    <th className="py-2.5 px-3 text-right">Profil</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {custLoading ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        Memuat data langsung dari Supabase PostgreSQL...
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
                        <td className="py-2.5 px-3 font-mono font-semibold">{c.customer_id}</td>
                        <td className="py-2.5 px-3">{c.location}</td>
                        <td className="py-2.5 px-3">{c.recency_days}</td>
                        <td className="py-2.5 px-3">{c.frequency}x</td>
                        <td className="py-2.5 px-3 font-mono">
                          ₹{Number(c.monetary).toLocaleString("id-ID")}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full border text-[11px] ${lengthBadgeClass(
                              c.length_category
                            )}`}
                          >
                            {c.length_category} ({c.doc_length})
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full border text-[11px] ${clusterBadgeClass(
                              c.cluster_id
                            )}`}
                          >
                            {shortClusterName(c.cluster_id)}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            onClick={() => setSelectedCustomer(c)}
                            className="px-2 py-1 rounded bg-slate-100 hover:bg-indigo-100 text-slate-700"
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

            <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
              <span>
                Menampilkan halaman <b>{custPage}</b> dari <b>{custTotalPages}</b> ({custTotal.toLocaleString("id-ID")} pelanggan)
              </span>
              <div className="flex gap-2">
                <button
                  disabled={custPage <= 1}
                  onClick={() => setCustPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded border border-slate-300 disabled:opacity-40 bg-white hover:bg-slate-50"
                >
                  Sebelumnya
                </button>
                <button
                  disabled={custPage >= custTotalPages}
                  onClick={() => setCustPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded border border-slate-300 disabled:opacity-40 bg-white hover:bg-slate-50"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: LIVE SEARCH LOGS */}
        {activeTab === "logs" && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-indigo-600" />
                  Tabel <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">search_logs</code> (Supabase PostgreSQL)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Setiap pencarian di Tab 1 otomatis tersimpan ke database sebagai bukti koneksi baca-tulis aktif.
                </p>
              </div>
              {logs.length > 0 && (
                <button
                  onClick={() => handleDeleteLog(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Bersihkan Semua
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-y border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-3">Waktu</th>
                    <th className="py-2.5 px-3">Query</th>
                    <th className="py-2.5 px-3">BM25 (k₁, b)</th>
                    <th className="py-2.5 px-3">Top-K</th>
                    <th className="py-2.5 px-3">Pendek (TF-IDF vs BM25)</th>
                    <th className="py-2.5 px-3">Loyal (TF-IDF vs BM25)</th>
                    <th className="py-2.5 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logsLoading ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        Memuat riwayat dari Supabase...
                      </td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        Belum ada riwayat pencarian. Jalankan pencarian di Tab 1 untuk menyimpan log ke database.
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                          {new Date(log.created_at).toLocaleString("id-ID")}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-medium text-slate-900">
                          {log.query_text}
                        </td>
                        <td className="py-2.5 px-3">
                          k₁={log.k1}, b={Number(log.b).toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3">Top-{log.top_k}</td>
                        <td className="py-2.5 px-3">
                          <span className="text-amber-700 font-semibold">{log.tfidf_short_pct}%</span> vs{" "}
                          <span className="text-indigo-700 font-semibold">{log.bm25_short_pct}%</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="text-slate-600">{log.tfidf_loyal_pct}%</span> vs{" "}
                          <span className="text-emerald-700 font-semibold">{log.bm25_loyal_pct}%</span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            onClick={() => handleDeleteLog(log.id)}
                            className="p-1 text-slate-400 hover:text-rose-600"
                            title="Hapus log ini"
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

      {/* Customer Detail Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-slate-500">Detail Profil Pelanggan (Supabase DB)</p>
                <h3 className="text-lg font-bold font-mono text-slate-900">
                  {selectedCustomer.customer_id}
                </h3>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-slate-500">Recency</p>
                <p className="font-bold text-slate-900 mt-0.5">{selectedCustomer.recency_days} hari</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-slate-500">Frequency</p>
                <p className="font-bold text-slate-900 mt-0.5">{selectedCustomer.frequency} transaksi</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-slate-500">Monetary</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  ₹{Number(selectedCustomer.monetary).toLocaleString("id-ID")}
                </p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-slate-500">Panjang Dokumen</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {selectedCustomer.doc_length} token ({selectedCustomer.length_category})
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <span
                className={`px-2.5 py-1 rounded-full border font-medium ${clusterBadgeClass(
                  selectedCustomer.cluster_id
                )}`}
              >
                {selectedCustomer.cluster_label}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                Lokasi: {selectedCustomer.location}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                Usia: {selectedCustomer.age} th • {selectedCustomer.gender}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                Langganan: {selectedCustomer.subscription_status}
              </span>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">
                Representasi Dokumen Profil Berprefiks ({selectedCustomer.doc_length} token):
              </p>
              <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                {(selectedCustomer.profile_text || "")
                  .split(/\s+/)
                  .filter(Boolean)
                  .map((tok, i) => (
                    <span
                      key={`${tok}-${i}`}
                      className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-[11px] text-slate-700"
                    >
                      {tok}
                    </span>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
