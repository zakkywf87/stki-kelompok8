"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Database, Trash2 } from "lucide-react";
import AnimatedCloseButton from "@/components/ui/AnimatedCloseButton";

export default function SearchLogsTab({ dbConnected }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/logs");
      const data = await res.json();
      if (res.ok) setLogs(data.logs || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (dbConnected) fetchLogs();
  }, [dbConnected, fetchLogs]);

  useEffect(() => {
    if (!showClearConfirm) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !clearingAll) setShowClearConfirm(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showClearConfirm, clearingAll]);

  const handleDeleteLog = async (id) => {
    await fetch(id ? `/api/logs?id=${id}` : "/api/logs", { method: "DELETE" });
    fetchLogs();
  };

  const handleConfirmClearAll = async () => {
    setClearingAll(true);
    try {
      await fetch("/api/logs", { method: "DELETE" });
      await fetchLogs();
      setShowClearConfirm(false);
    } finally {
      setClearingAll(false);
    }
  };

  return (
    <>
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
              onClick={() => setShowClearConfirm(true)}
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
              {loading ? (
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

      {/* Modal Konfirmasi Hapus Semua Riwayat Pencarian */}
      {showClearConfirm && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !clearingAll && setShowClearConfirm(false)}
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
                disabled={clearingAll}
                onClick={() => !clearingAll && setShowClearConfirm(false)}
                ariaLabel="Tutup konfirmasi hapus riwayat"
                title="Tutup"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-100">
              <button
                type="button"
                disabled={clearingAll}
                onClick={() => setShowClearConfirm(false)}
                className="btn-tactile-secondary px-4 py-2 rounded-xl text-xs font-semibold disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={clearingAll}
                onClick={handleConfirmClearAll}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9F1239] hover:bg-[#BE123C] text-white text-xs font-bold transition shadow-sm disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {clearingAll ? "Menghapus..." : "Ya, Hapus Semua"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
