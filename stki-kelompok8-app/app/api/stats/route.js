import { NextResponse } from "next/server";
import { loadCorpusFromSupabase, BENCHMARK_QUERIES } from "@/lib/irEngine";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const corpus = await loadCorpusFromSupabase();
    return NextResponse.json({
      connected: true,
      stats: corpus.stats,
      vocabulary: corpus.vocabulary,
      benchmarkQueries: BENCHMARK_QUERIES,
    });
  } catch (err) {
    return NextResponse.json(
      { connected: false, error: err.message || "Gagal terhubung ke Supabase." },
      { status: 500 }
    );
  }
}
