"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye } from "lucide-react";
import CustomSelect from "@/components/ui/CustomSelect";
import { clusterMeta, lengthDotColor } from "@/lib/irFormatters";

const CLUSTER_FILTER_OPTIONS = [
  { value: "all", label: "Semua Klaster K-Means", dot: "#78716C" },
  { value: "1", label: "Klaster 1 (Loyal / High-Value)", dot: "#2CA02C" },
  { value: "2", label: "Klaster 2 (Reguler / Aktif)", dot: "#1F77B4" },
  { value: "3", label: "Klaster 3 (Berisiko / Dorman)", dot: "#FF7F0E" },
];

const LENGTH_FILTER_OPTIONS = [
  { value: "all", label: "Semua Kategori Panjang", dot: "#78716C" },
  { value: "Pendek", label: "Pendek (7–14 token)", dot: "#D97706" },
  { value: "Sedang", label: "Sedang (15–28 token)", dot: "#1D4ED8" },
  { value: "Panjang", label: "Panjang (29–70 token)", dot: "#9F1239" },
];

export default function DatabaseExplorerTab({ dbConnected, onSelectCustomer }) {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [cluster, setCluster] = useState("all");
  const [length, setLength] = useState("all");
  const [searchText, setSearchText] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        cluster,
        length,
        q: searchText,
      });
      const res = await fetch(`/api/customers?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setItems(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page, cluster, length, searchText]);

  useEffect(() => {
    if (dbConnected) fetchCustomers();
  }, [dbConnected, fetchCustomers]);

  return (
    <div className="bento-card p-4 space-y-3.5">
      <div className="flex flex-col md:flex-row gap-2.5 justify-between">
        <div className="flex flex-wrap gap-2">
          <CustomSelect
            value={cluster}
            onChange={(val) => {
              setCluster(val);
              setPage(1);
            }}
            options={CLUSTER_FILTER_OPTIONS}
          />
          <CustomSelect
            value={length}
            onChange={(val) => {
              setLength(val);
              setPage(1);
            }}
            options={LENGTH_FILTER_OPTIONS}
          />
        </div>
        <input
          type="text"
          value={searchText}
          onChange={(e) => {
            setSearchText(e.target.value);
            setPage(1);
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
            {loading ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-stone-400">
                  Memuat data dari Supabase PostgreSQL...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-stone-400">
                  Data tidak ditemukan.
                </td>
              </tr>
            ) : (
              items.map((c) => {
                const cm = clusterMeta(c.cluster_id);
                return (
                  <tr
                    key={c.customer_id}
                    onClick={() => onSelectCustomer(c)}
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
                          onSelectCustomer(c);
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
          Halaman <b className="text-[#1C1917]">{page}</b> / <b className="text-[#1C1917]">{totalPages}</b> ({total.toLocaleString("id-ID")} pelanggan)
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="btn-tactile-secondary px-3 py-1 rounded-lg disabled:opacity-40"
          >
            Sebelumnya
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="btn-tactile-secondary px-3 py-1 rounded-lg disabled:opacity-40"
          >
            Berikutnya
          </button>
        </div>
      </div>
    </div>
  );
}
