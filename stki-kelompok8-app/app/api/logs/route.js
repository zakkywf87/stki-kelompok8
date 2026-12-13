import { NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("search_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw new Error(error.message);
    return NextResponse.json({ logs: data || [] });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal memuat riwayat pencarian." },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const supabase = getSupabaseClient();

    if (id) {
      const { error } = await supabase.from("search_logs").delete().eq("id", Number(id));
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase.from("search_logs").delete().gt("id", 0);
      if (error) throw new Error(error.message);
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal menghapus riwayat." },
      { status: 500 }
    );
  }
}
