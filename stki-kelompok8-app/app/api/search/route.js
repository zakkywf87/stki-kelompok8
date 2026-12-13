import { NextResponse } from "next/server";
import { loadCorpusFromSupabase, runComparativeSearch } from "@/lib/irEngine";
import { getSupabaseClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const body = await request.json();
    const query = String(body.query || "").trim();
    const k1 = Math.min(3.0, Math.max(0.1, Number(body.k1 ?? 1.5)));
    const b = Math.min(1.0, Math.max(0.0, Number(body.b ?? 0.5)));
    const topK = [5, 10, 20].includes(Number(body.topK)) ? Number(body.topK) : 10;
    const saveLog = body.saveLog !== false;

    if (!query) {
      return NextResponse.json({ error: "Query tidak boleh kosong." }, { status: 400 });
    }

    const corpus = await loadCorpusFromSupabase();
    const result = runComparativeSearch(corpus, query, k1, b, topK);

    // Simpan riwayat pencarian ke tabel search_logs di Supabase (bukti live WRITE ke DB)
    if (saveLog) {
      const supabase = getSupabaseClient();
      await supabase.from("search_logs").insert({
        query_text: query,
        k1,
        b,
        top_k: topK,
        tfidf_short_pct: result.tfidfSummary.pendekPct,
        bm25_short_pct: result.bm25Summary.pendekPct,
        tfidf_loyal_pct: result.tfidfSummary.loyalPct,
        bm25_loyal_pct: result.bm25Summary.loyalPct,
        total_matched: result.matchedCount,
      });
    }

    return NextResponse.json({
      query,
      params: { k1, b, topK },
      baselineLengthPct: corpus.stats.baselineLengthPct,
      ...result,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Terjadi kesalahan saat memproses pencarian." },
      { status: 500 }
    );
  }
}
