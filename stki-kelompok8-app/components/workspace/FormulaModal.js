"use client";

import { useEffect, useState } from "react";
import { Sigma } from "lucide-react";
import AnimatedCloseButton from "@/components/ui/AnimatedCloseButton";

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
      <div className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200 font-mono text-xs text-stone-600 overflow-x-auto">
        {tex}
      </div>
    );
  }

  return (
    <div
      className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200/90 overflow-x-auto text-[#1C1917]"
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

  // Persamaan (6)–(8): TF-IDF + Normalisasi L2 + Cosine Similarity
  const idfTfidfTex = String.raw`\text{IDF}(t) = \ln\left(\frac{1 + N}{1 + \text{DF}(t)}\right) + 1, \quad v_{t,d} = \frac{w_{t,d}}{\|w_d\|_2} = \frac{w_{t,d}}{\sqrt{\sum_{t' \in d} w_{t',d}^2}}`;

  const cosineTex = String.raw`\text{Cosine Similarity}(q, d) = \mathbf{v}_q \cdot \mathbf{v}_d = \sum_{t \in q \cap d} v_{t,q} \cdot v_{t,d}`;

  // Persamaan (9)–(10): Okapi BM25 + IDF BM25 + Substitusi Aktif
  const bm25GeneralTex = String.raw`\text{Score}(D, Q) = \sum_{i=1}^{n} \text{IDF}(q_i) \cdot \frac{f(q_i, D) \cdot (k_1 + 1)}{f(q_i, D) + k_1 \cdot \left(1 - b + b \cdot \frac{|D|}{\text{avgdl}}\right)}`;

  const bm25IdfTex = String.raw`\text{IDF}(q_i) = \ln\left(\frac{N - \text{DF}(q_i) + 0.5}{\text{DF}(q_i) + 0.5} + 1\right)`;

  const bm25LiveTex = String.raw`\text{Score}_{\text{aktif}}(D, Q) = \sum_{i=1}^{n} \text{IDF}(q_i) \cdot \frac{f(q_i, D) \cdot (${(Number(k1) + 1).toFixed(1)})}{f(q_i, D) + ${k1Str} \cdot \left(${oneMinusB} + ${bStr} \cdot \frac{|D|}{${avgStr}}\right)}`;

  // Persamaan (11)–(13): Metrik Evaluasi IR
  const prMapTex = String.raw`P@K = \frac{\text{Rel}@K}{K}, \quad R@K = \frac{\text{Rel}@K}{|R_q|}, \quad \text{AP}_q = \frac{1}{|R_q|} \sum_{k=1}^{K} P@k \cdot \text{rel}_k, \quad \text{MAP} = \frac{1}{|Q|} \sum_{q=1}^{|Q|} \text{AP}_q`;

  const ndcgTex = String.raw`\text{DCG}@K = \sum_{i=1}^{K} \frac{2^{\text{rel}_i} - 1}{\log_2(i + 1)}, \quad \text{NDCG}@K = \frac{\text{DCG}@K}{\text{IDCG}@K}`;

  // Metrik Deviasi Length Bias (Jarak L1)
  const devTex = String.raw`\text{Deviasi Bias} = \sum_{c \in \{\text{Pendek, Sedang, Panjang}\}} \left| P_{\text{hasil}}(c) - P_{\text{korpus}}(c) \right|`;

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/45 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bento-card max-w-2xl w-full p-5 shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#BE123C] to-[#9F1239] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Sigma className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#1C1917]">
                Formulasi Matematis Model Temu Kembali (KaTeX)
              </h3>
              <p className="text-[11px] text-[#57534E]">
                Parameter aktif otomatis disubstitusi:{" "}
                <code className="font-mono text-[#9F1239] font-semibold">k₁={k1Str}</code>,{" "}
                <code className="font-mono text-[#9F1239] font-semibold">b={bStr}</code>,{" "}
                <code className="font-mono text-[#9F1239] font-semibold">avgdl={avgStr}</code>
              </p>
            </div>
          </div>
          <AnimatedCloseButton
            onClick={onClose}
            ariaLabel="Tutup modal rumus"
            title="Tutup modal rumus"
          />
        </div>

        <div className="space-y-4 text-xs">
          {/* 1. TF-IDF + Normalisasi L2 + Cosine Similarity */}
          <div className="space-y-1.5">
            <p className="font-bold text-[#1C1917]">
              1. TF-IDF, Normalisasi L2, dan Cosine Similarity
            </p>
            <KatexBlock tex={idfTfidfTex} />
            <KatexBlock tex={cosineTex} />
            <p className="text-[#57534E] leading-relaxed">
              Dengan <span className="font-mono text-[#1C1917]">wₜ,d = TF(t,d) · IDF(t)</span>, pembagian oleh norma vektor{" "}
              <span className="font-mono text-[#1C1917]">‖w_d‖₂</span> memberi penalti agresif pada profil pelanggan panjang (transaksi banyak), sehingga dokumen pendek cenderung mendominasi peringkat atas.
            </p>
          </div>

          {/* 2. Okapi BM25 & IDF BM25 */}
          <div className="space-y-1.5">
            <p className="font-bold text-[#1C1917]">
              2. Okapi BM25 (Bentuk Umum, IDF BM25, &amp; Substitusi Aktif)
            </p>
            <KatexBlock tex={bm25GeneralTex} />
            <KatexBlock tex={bm25IdfTex} />
            <div className="bg-rose-50/55 border border-rose-200/80 rounded-xl p-3 space-y-1.5">
              <p className="text-[11px] font-semibold text-[#9F1239]">
                Persamaan dengan setelan slider aktif (k₁={k1Str}, b={bStr}, avgdl={avgStr}):
              </p>
              <KatexBlock tex={bm25LiveTex} />
            </div>
            <p className="text-[#57534E] leading-relaxed">
              Parameter <span className="font-mono font-semibold text-[#1C1917]">k₁</span> mengontrol saturasi frekuensi term, sedangkan{" "}
              <span className="font-mono font-semibold text-[#1C1917]">b</span> mengatur kekuatan normalisasi panjang dokumen terhadap{" "}
              <span className="font-mono text-[#1C1917]">avgdl = {avgStr}</span>. Pada korpus 3.291 profil ini,{" "}
              <span className="font-mono font-semibold text-[#15803D]">b = 0.50</span> memberikan keseimbangan paling adil.
            </p>
          </div>

          {/* 3. Metrik Evaluasi IR */}
          <div className="space-y-1.5">
            <p className="font-bold text-[#1C1917]">
              3. Metrik Evaluasi Pemeringkatan (Precision@K, Recall@K, MAP, NDCG@K)
            </p>
            <KatexBlock tex={prMapTex} />
            <KatexBlock tex={ndcgTex} />
            <p className="text-[#57534E] leading-relaxed">
              Relevansi biner (<span className="font-mono text-[#1C1917]">rel ∈ {"{0,1}"}</span>) digunakan untuk{" "}
              <span className="font-mono text-[#1C1917]">P@K</span>, <span className="font-mono text-[#1C1917]">R@K</span>, dan{" "}
              <span className="font-mono text-[#1C1917]">MAP</span>, sedangkan relevansi berjenjang berbasis klaster K-Means digunakan pada{" "}
              <span className="font-mono text-[#1C1917]">NDCG@K</span>.
            </p>
          </div>

          {/* 4. Length Bias Deviation */}
          <div className="space-y-1.5">
            <p className="font-bold text-[#1C1917]">
              4. Deviasi Length Bias (Jarak L₁ terhadap Baseline Korpus)
            </p>
            <KatexBlock tex={devTex} />
            <p className="text-[#57534E] leading-relaxed">
              Mengukur total pergeseran proporsi kategori panjang pada hasil Top-K terhadap distribusi korpus riil (Pendek 42,27% • Sedang 40,17% • Panjang 17,56%). Semakin mendekati 0%, semakin adil sistem peringkat.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
