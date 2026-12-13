import { NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const pageSize = 15;
    const cluster = searchParams.get("cluster") || "all";
    const lengthCat = searchParams.get("length") || "all";
    const q = (searchParams.get("q") || "").trim();

    const supabase = getSupabaseClient();
    let queryBuilder = supabase
      .from("customer_profiles")
      .select("*", { count: "exact" })
      .order("customer_id", { ascending: true });

    if (cluster !== "all") {
      queryBuilder = queryBuilder.eq("cluster_id", Number(cluster));
    }
    if (lengthCat !== "all") {
      queryBuilder = queryBuilder.eq("length_category", lengthCat);
    }
    if (q) {
      queryBuilder = queryBuilder.or(
        `customer_id.ilike.%${q}%,location.ilike.%${q}%,profile_text.ilike.%${q}%`
      );
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, count, error } = await queryBuilder.range(from, to);

    if (error) {
      throw new Error(error.message);
    }

    return NextResponse.json({
      items: data || [],
      total: count || 0,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil((count || 0) / pageSize)),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal memuat data pelanggan." },
      { status: 500 }
    );
  }
}
