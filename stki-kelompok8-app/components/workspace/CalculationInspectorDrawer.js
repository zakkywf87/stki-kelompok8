"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import AnimatedCloseButton from "@/components/ui/AnimatedCloseButton";
import { clusterMeta } from "@/lib/irFormatters";

function getHeatmapChipClass(intensity) {
  if (intensity > 0.75) {
    return "bg-[#9F1239] border-[#881337] text-white font-bold shadow-sm";
  }
  if (intensity > 0.35) {
    return "bg-rose-200 border-rose-300 text-[#881337] font-bold";
  }
  if (intensity > 0) {
    return "bg-rose-100 border-rose-200 text-[#9F1239] font-semibold";
  }
  return "bg-white border-stone-200 text-stone-700";
}

export default function CalculationInspectorDrawer({ customer, audit, onClose }) {
  const [copiedJson, setCopiedJson] = useState(false);

  if (!customer || !audit) return null;

  const handleCopyAuditJson = () => {
    const payload = {
      customer_id: customer.customer_id,
      cluster: customer.cluster_label,
      rfm: {
        recency_days: customer.recency_days,
        frequency: customer.frequency,
        monetary: customer.monetary,
      },
      document: {
        doc_length: audit.dl,
        avgdl: audit.avgdl,
        length_ratio: audit.lengthRatio,
        bm25_length_norm: audit.lengthNorm,
      },
      params: { k1: audit.activeK1, b: audit.activeB },
      term_breakdown: audit.breakdown,
      computed_bm25_score: audit.totalBm25,
    };
    navigator.clipboard?.writeText(JSON.stringify(payload, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1800);
  };

  const profileTokens = (customer.profile_text || "").split(/\s+/).filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/40 backdrop-blur-sm flex justify-end"
      onClick={onClose}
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
              {customer.customer_id}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px]">
              <span className={`px-2 py-0.5 rounded-full border font-semibold ${clusterMeta(customer.cluster_id).softBg}`}>
                {customer.cluster_label}
              </span>
              <span className="text-[#57534E]">
                {customer.location} • {customer.age} th ({customer.gender})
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
              onClick={onClose}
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
              <p className="font-mono font-bold text-[#1C1917] mt-0.5">{customer.recency_days} hr</p>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-stone-200/90">
              <p className="text-[10px] text-[#57534E]">Frequency</p>
              <p className="font-mono font-bold text-[#1C1917] mt-0.5">{customer.frequency}x</p>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-stone-200/90">
              <p className="text-[10px] text-[#57534E]">Monetary</p>
              <p className="font-mono font-bold text-[#1C1917] mt-0.5">₹{Number(customer.monetary).toLocaleString("id-ID")}</p>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-stone-200/90">
              <p className="text-[10px] text-[#57534E]">Rasio dl / avgdl</p>
              <p className="font-mono font-bold text-[#9F1239] mt-0.5">
                {audit.dl} / {audit.avgdl} ({audit.lengthRatio}×)
              </p>
            </div>
          </div>

          {/* Step-by-Step Mathematical Breakdown Table */}
          {audit.breakdown.length > 0 && (
            <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
              <div className="px-3.5 py-2.5 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
                <span className="font-bold text-[#1C1917]">Audit Pembobotan Per Token Kueri</span>
                <span className="font-mono text-[10px] text-[#57534E]">
                  norm(b={audit.activeB.toFixed(2)}) = {audit.lengthNorm}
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
                    {audit.breakdown.map((row) => (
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
                        Total Skor Okapi BM25 (k₁={audit.activeK1}, b={audit.activeB.toFixed(2)})
                      </td>
                      <td className="py-2 px-3 text-right font-extrabold text-[#9F1239]">
                        {audit.totalBm25.toFixed(4)}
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
                Token Weight Heatmap ({customer.doc_length} token)
              </p>
              <div className="flex items-center gap-1.5 text-[10px] text-[#57534E]">
                <span>Bobot:</span>
                <span className="px-1.5 py-0.5 rounded bg-rose-100 text-[#9F1239]">Rendah</span>
                <span className="px-1.5 py-0.5 rounded bg-[#9F1239] text-white">Tinggi</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/80">
              {profileTokens.map((tok, i) => {
                const intensity = audit.contribMap[tok] || 0;
                return (
                  <span
                    key={`${tok}-${i}`}
                    className={`px-2 py-0.5 rounded border font-mono text-[11px] transition ${getHeatmapChipClass(intensity)}`}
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
  );
}
