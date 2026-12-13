"use client";

import { useEffect, useState } from "react";
import { X, Sigma } from "lucide-react";

function KatexBlock({ tex }) {
  const [html, setHtml] = useState("");

  useEffect(() => {
    const render = () => {
      if (typeof window !== "undefined" && window.katex) {
        try {
          setHtml(
            window.katex.renderToString(tex, {
              displayMode: true,
              throwOnError: false,
            })
          );
          return true;
        } catch {
          return false;
        }
      }
      return false;
    };

    if (!render()) {
      const timer = setInterval(() => {
        if (render()) clearInterval(timer);
      }, 200);
      return () => clearInterval(timer);
    }
  }, [tex]);

  if (!html) {
    return (
      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs text-slate-600 overflow-x-auto">
        {tex}
      </div>
    );
  }

  return (
    <div
      className="p-3 rounded-xl bg-slate-50/90 border border-slate-200/80 overflow-x-auto text-[#1E293B]"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export default function FormulaModal({ open, onClose, k1 = 1.5, b = 0.5, avgdl = 21.27 }) {
  if (!open) return null;

  const k1Str = Number(k1).toFixed(1);
  const bStr = Number(b).toFixed(2);
  const avgStr = Number(avgdl).toFixed(2);
  const oneMinusB = (1 - Number(b)).toFixed(2);

  const tfidfTex = String.raw`\text{sim}(q, d) = \frac{\sum_{t \in q} w_{t,q} \cdot w_{t,d}}{\| \mathbf{q} \|_2 \cdot \| \mathbf{d} \|_2}, \quad w_{t,d} = \text{tf}_{t,d} \cdot \left(\ln\frac{N+1}{\text{df}_t + 1} + 1\right)`;

  const bm25GeneralTex = String.raw`\text{BM25}(q, d) = \sum_{t \in q} \text{IDF}(t) \cdot \frac{f(t, d) \cdot (k_1 + 1)}{f(t, d) + k_1 \cdot \left(1 - b + b \cdot \frac{|d|}{\text{avgdl}}\right)}`;

  const bm25LiveTex = String.raw`\text{BM25}_{\text{aktif}}(q, d) = \sum_{t \in q} \text{IDF}(t) \cdot \frac{f(t, d) \cdot (${(Number(k1) + 1).toFixed(1)})}{f(t, d) + ${k1Str} \cdot \left(${oneMinusB} + ${bStr} \cdot \frac{|d|}{${avgStr}}\right)}`;

  const devTex = String.raw`\text{Deviasi Bias} = \sum_{c \in \{\text{Pendek, Sedang, Panjang}\}} \left| P_{\text{hasil}}(c) - P_{\text{korpus}}(c) \right|`;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bento-card max-w-2xl w-full p-5 shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Sigma className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#1E293B]">
                Formulasi Matematis Model Temu Kembali (KaTeX)
              </h3>
              <p className="text-[11px] text-[#64748B]">
                Parameter aktif otomatis disubstitusi:{" "}
                <code className="font-mono text-[#1D4ED8] font-semibold">k₁={k1Str}</code>,{" "}
                <code className="font-mono text-[#1D4ED8] font-semibold">b={bStr}</code>,{" "}
                <code className="font-mono text-[#1D4ED8] font-semibold">avgdl={avgStr}</code>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal rumus"
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-xs">
          {/* 1. TF-IDF */}
          <div className="space-y-1.5">
            <p className="font-bold text-[#1E293B]">1. TF-IDF + Cosine Similarity (Normalisasi L2)</p>
            <KatexBlock tex={tfidfTex} />
            <p className="text-[#64748B] leading-relaxed">
              Pembagian dengan norma vektor <span className="font-mono text-[#1E293B]">‖d‖₂</span> memberi penalti agresif pada profil pelanggan panjang (transaksi banyak), sehingga dokumen pendek cenderung mendominasi peringkat atas.
            </p>
          </div>

          {/* 2. Okapi BM25 */}
          <div className="space-y-1.5">
            <p className="font-bold text-[#1E293B]">2. Okapi BM25 (Bentuk Umum & Substitusi Aktif)</p>
            <KatexBlock tex={bm25GeneralTex} />
            <div className="bg-blue-50/60 border border-blue-200/80 rounded-xl p-3 space-y-1.5">
              <p className="text-[11px] font-semibold text-[#1D4ED8]">
                Persamaan dengan setelan slider aktif (k₁={k1Str}, b={bStr}, avgdl={avgStr}):
              </p>
              <KatexBlock tex={bm25LiveTex} />
            </div>
            <p className="text-[#64748B] leading-relaxed">
              Parameter <span className="font-mono font-semibold text-[#1E293B]">k₁</span> mengontrol saturasi frekuensi token, sedangkan <span className="font-mono font-semibold text-[#1E293B]">b</span> mengatur kekuatan normalisasi panjang dokumen. Pada korpus 3.291 profil ini, <span className="font-mono font-semibold text-[#0F766E]">b = 0.50</span> memberikan keseimbangan paling adil.
            </p>
          </div>

          {/* 3. Length Bias Deviation */}
          <div className="space-y-1.5">
            <p className="font-bold text-[#1E293B]">3. Metrik Evaluasi Deviasi Length Bias (Jarak L₁)</p>
            <KatexBlock tex={devTex} />
            <p className="text-[#64748B] leading-relaxed">
              Mengukur selisih total proporsi kategori panjang pada hasil Top-K terhadap baseline korpus riil (Pendek 42,27% • Sedang 40,17% • Panjang 17,56%). Semakin mendekati 0%, semakin adil sistem peringkat.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
