"use client";

import { useEffect, useRef, useState } from "react";
import anime from "animejs";
import { ChevronDown, Check } from "lucide-react";

export default function CustomSelect({ value, onChange, options = [], className = "" }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const menuRef = useRef(null);

  const selected = options.find((o) => String(o.value) === String(value)) || options[0];

  // Tutup saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  // Animasi Anime.js saat dropdown terbuka
  useEffect(() => {
    if (!open || !menuRef.current) return;

    anime.remove(menuRef.current);
    anime({
      targets: menuRef.current,
      translateY: [-8, 0],
      opacity: [0, 1],
      scale: [0.97, 1],
      duration: 260,
      easing: "easeOutExpo",
    });

    const items = menuRef.current.querySelectorAll(".custom-select-opt");
    if (items.length) {
      anime.remove(items);
      anime({
        targets: items,
        translateX: [-6, 0],
        opacity: [0, 1],
        delay: anime.stagger(24, { start: 20 }),
        duration: 240,
        easing: "easeOutQuad",
      });
    }
  }, [open]);

  const handleToggle = (e) => {
    if (e?.currentTarget) {
      anime.remove(e.currentTarget);
      anime({
        targets: e.currentTarget,
        scale: [0.97, 1.015, 1],
        duration: 260,
        easing: "easeOutBack",
      });
    }
    setOpen((v) => !v);
  };

  const handlePick = (optVal, e) => {
    if (e?.currentTarget) {
      anime.remove(e.currentTarget);
      anime({
        targets: e.currentTarget,
        scale: [0.96, 1.02, 1],
        duration: 220,
        easing: "easeOutQuad",
      });
    }
    onChange(optVal);
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={handleToggle}
        className={`inline-flex items-center justify-between gap-2.5 min-w-[195px] px-3 py-1.5 rounded-xl border text-xs font-medium transition-all duration-200 shadow-sm ${
          open
            ? "bg-white border-[#9F1239] ring-2 ring-[#9F1239]/15 text-[#1C1917]"
            : value !== "all"
              ? "bg-rose-50/60 border-rose-200 text-[#9F1239] font-semibold hover:bg-rose-50"
              : "bg-white border-stone-200/90 text-[#1C1917] hover:border-stone-300 hover:bg-stone-50/70"
        }`}
      >
        <span className="inline-flex items-center gap-2 truncate">
          {selected?.dot && (
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: selected.dot }}
            />
          )}
          <span className="truncate">{selected?.label}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 text-[#9F1239]" : "text-stone-400"
          }`}
        />
      </button>

      {open && (
        <div
          ref={menuRef}
          className="absolute left-0 mt-1.5 z-50 min-w-[230px] rounded-xl border border-stone-200/90 bg-white/95 backdrop-blur-sm p-1.5 shadow-lg space-y-0.5"
        >
          {options.map((opt) => {
            const isSelected = String(opt.value) === String(value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={(e) => handlePick(opt.value, e)}
                className={`custom-select-opt w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs text-left transition-colors ${
                  isSelected
                    ? "bg-rose-50 text-[#9F1239] font-semibold"
                    : "text-[#1C1917] hover:bg-stone-100/80"
                }`}
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: opt.dot || "#A8A29E" }}
                  />
                  <span className="truncate">{opt.label}</span>
                </span>
                {isSelected && <Check className="w-3.5 h-3.5 text-[#9F1239] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
