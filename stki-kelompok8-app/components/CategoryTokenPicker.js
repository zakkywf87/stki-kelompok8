"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import anime from "animejs";
import { ChevronDown, Check, Plus, Search, X } from "lucide-react";

export default function CategoryTokenPicker({
  prefixMeta,
  groupedVocab,
  activeTokens = [],
  onSelectToken,
  onRemoveToken,
}) {
  const [openPrefix, setOpenPrefix] = useState(null);
  const [filterText, setFilterText] = useState("");
  const panelRef = useRef(null);
  const chipsWrapRef = useRef(null);

  const activeSet = useMemo(() => new Set(activeTokens), [activeTokens]);

  const activeItems = useMemo(() => {
    if (!openPrefix) return [];
    const list = groupedVocab[openPrefix] || [];
    const q = filterText.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) => item.human.toLowerCase().includes(q));
  }, [openPrefix, groupedVocab, filterText]);

  // Animasi Anime.js saat membuka atau berpindah kategori
  useEffect(() => {
    if (!openPrefix) return;

    if (panelRef.current) {
      anime.remove(panelRef.current);
      anime({
        targets: panelRef.current,
        translateY: [-8, 0],
        opacity: [0, 1],
        scale: [0.98, 1],
        duration: 300,
        easing: "easeOutExpo",
      });
    }

    if (chipsWrapRef.current) {
      const chips = chipsWrapRef.current.querySelectorAll(".cat-option-chip");
      if (chips.length) {
        anime.remove(chips);
        anime({
          targets: chips,
          translateY: [6, 0],
          opacity: [0, 1],
          scale: [0.94, 1],
          delay: anime.stagger(16, { start: 30 }),
          duration: 320,
          easing: "easeOutBack",
        });
      }
    }
  }, [openPrefix, filterText]);

  const handleTogglePrefix = (prefix, e) => {
    if (e?.currentTarget) {
      anime.remove(e.currentTarget);
      anime({
        targets: e.currentTarget,
        scale: [0.94, 1.03, 1],
        duration: 280,
        easing: "easeOutBack",
      });
    }
    setFilterText("");
    setOpenPrefix((prev) => (prev === prefix ? null : prefix));
  };

  const handlePickItem = (token, isSelected, e) => {
    if (e?.currentTarget) {
      anime.remove(e.currentTarget);
      anime({
        targets: e.currentTarget,
        scale: [0.9, 1.06, 1],
        duration: 360,
        easing: "easeOutElastic(1, .65)",
      });
    }
    if (isSelected && onRemoveToken) {
      onRemoveToken(token);
    } else {
      onSelectToken(token, true);
    }
  };

  return (
    <div className="space-y-2">
      {/* Barisan Pill Kategori Modern (menggantikan native <select> OS) */}
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(prefixMeta).map(([prefix, meta]) => {
          const isOpen = openPrefix === prefix;
          const items = groupedVocab[prefix] || [];
          const selectedCount = items.filter((it) => activeSet.has(it.token)).length;

          return (
            <button
              key={prefix}
              type="button"
              onClick={(e) => handleTogglePrefix(prefix, e)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-all duration-200 ${
                isOpen
                  ? "bg-[#9F1239] text-white border-[#9F1239] shadow-sm"
                  : selectedCount > 0
                    ? "bg-rose-50/80 text-[#9F1239] border-rose-200 hover:bg-rose-50"
                    : "bg-white text-stone-700 border-stone-200 hover:border-stone-300 hover:bg-stone-50"
              }`}
            >
              <span>{meta.label}</span>
              {selectedCount > 0 && (
                <span
                  className={`px-1.5 rounded-full text-[9.5px] font-mono font-bold ${
                    isOpen ? "bg-white/20 text-white" : "bg-[#9F1239] text-white"
                  }`}
                >
                  {selectedCount}
                </span>
              )}
              <ChevronDown
                className={`w-3 h-3 transition-transform duration-200 ${
                  isOpen ? "rotate-180 text-white" : "text-stone-400"
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Panel Pilihan Kustom Teranimasi Anime.js */}
      {openPrefix && (
        <div
          ref={panelRef}
          className="rounded-xl border border-stone-200/90 bg-[#FAF9F6] p-2.5 shadow-sm space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#57534E]">
              Pilih {prefixMeta[openPrefix]?.label} ({(groupedVocab[openPrefix] || []).length})
            </span>
            <button
              type="button"
              onClick={() => setOpenPrefix(null)}
              className="p-0.5 rounded-md text-stone-400 hover:text-[#1C1917] hover:bg-stone-200/60 transition"
              title="Tutup daftar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {(groupedVocab[openPrefix] || []).length > 6 && (
            <div className="relative">
              <Search className="w-3 h-3 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder={`Cari ${prefixMeta[openPrefix]?.label.toLowerCase()}...`}
                className="w-full pl-7 pr-2.5 py-1 rounded-lg border border-stone-200 bg-white text-[11px] text-[#1C1917] placeholder:text-stone-400 focus:outline-none focus:border-[#9F1239]/50"
              />
            </div>
          )}

          <div
            ref={chipsWrapRef}
            className="flex flex-wrap gap-1.5 max-h-[155px] overflow-y-auto pr-0.5"
          >
            {activeItems.length === 0 ? (
              <span className="text-[11px] text-stone-400 py-2 w-full text-center">
                Tidak ada opsi yang cocok.
              </span>
            ) : (
              activeItems.map((item) => {
                const isSelected = activeSet.has(item.token);
                return (
                  <button
                    key={item.token}
                    type="button"
                    onClick={(e) => handlePickItem(item.token, isSelected, e)}
                    className={`cat-option-chip inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                      isSelected
                        ? "bg-rose-50 text-[#9F1239] border-[#9F1239]/40 font-semibold"
                        : "bg-white text-stone-700 border-stone-200 hover:border-[#9F1239]/40 hover:text-[#9F1239]"
                    }`}
                  >
                    {isSelected ? (
                      <Check className="w-3 h-3 text-[#9F1239]" />
                    ) : (
                      <Plus className="w-3 h-3 text-stone-400" />
                    )}
                    <span>{item.human}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
