"use client";

import { useEffect, useRef } from "react";
import anime from "animejs";

function prefersReducedMotion() {
  if (typeof window === "undefined") return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
}

function clearInlineStyles(targets) {
  if (!targets) return;
  const list = targets instanceof NodeList || Array.isArray(targets) ? Array.from(targets) : [targets];
  for (const el of list) {
    if (el && el.style) {
      el.style.transform = "";
      el.style.opacity = "";
    }
  }
}

export default function IRMotionLayer({
  activeTab,
  statsReady,
  searchResult,
  query,
  b,
  k1,
  lengthFilter,
  highlightCluster,
  compactRows,
  showAdvanced,
  selectedCustomer,
}) {
  const kpiAnimatedRef = useRef(false);
  const prevQueryRef = useRef(query);

  // 1. Stagger masuk 5 kartu KPI Bento saat data korpus pertama kali siap
  useEffect(() => {
    if (!statsReady || kpiAnimatedRef.current || prefersReducedMotion()) return;
    kpiAnimatedRef.current = true;

    const cards = document.querySelectorAll("main > section .bento-card");
    if (!cards.length) return;

    anime.remove(cards);
    anime({
      targets: cards,
      translateY: [10, 0],
      opacity: [0, 1],
      delay: anime.stagger(55),
      duration: 480,
      easing: "easeOutExpo",
      complete: () => clearInlineStyles(cards),
    });
  }, [statsReady]);

  // 2. Transisi halus saat berpindah Tab (Komparasi IR / Analitik 3D / Database / Riwayat)
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const mainChildren = document.querySelectorAll("main > div");
    if (!mainChildren.length) return;

    anime.remove(mainChildren);
    anime({
      targets: mainChildren,
      translateY: [8, 0],
      opacity: [0.35, 1],
      duration: 360,
      easing: "easeOutCubic",
      complete: () => clearInlineStyles(mainChildren),
    });
  }, [activeTab]);

  // 3. Animasi kaskade hasil pemeringkatan TF-IDF vs Okapi BM25 saat pencarian / parameter berubah
  useEffect(() => {
    if (activeTab !== "search" || !searchResult || prefersReducedMotion()) return;

    const rafId = requestAnimationFrame(() => {
      // Baris tabel (hanya yang tidak sedang diredupkan filter klaster)
      const rows = document.querySelectorAll("main table tbody tr:not(.opacity-30)");
      if (rows.length) {
        anime.remove(rows);
        anime({
          targets: rows,
          translateY: [8, 0],
          opacity: [0.25, 1],
          delay: anime.stagger(24, { start: 20 }),
          duration: 420,
          easing: "easeOutExpo",
          complete: () => clearInlineStyles(rows),
        });
      }

      // Progress bar skor mengembang halus dari kiri ke kanan
      const scoreBars = document.querySelectorAll("main table tbody tr td:nth-child(3) .rounded-full > div");
      if (scoreBars.length) {
        scoreBars.forEach((bar) => {
          bar.style.transformOrigin = "left center";
        });
        anime.remove(scoreBars);
        anime({
          targets: scoreBars,
          scaleX: [0, 1],
          delay: anime.stagger(24, { start: 40 }),
          duration: 500,
          easing: "easeOutQuart",
          complete: () => clearInlineStyles(scoreBars),
        });
      }

      // Efek pulse halus pada kartu KPI "Efek Normalisasi BM25"
      const insightNumber = document.querySelector("main > section .lg\\:col-span-4 .text-2xl");
      if (insightNumber) {
        anime.remove(insightNumber);
        anime({
          targets: insightNumber,
          scale: [0.92, 1.04, 1],
          duration: 440,
          easing: "easeOutBack",
          complete: () => clearInlineStyles(insightNumber),
        });
      }
    });

    return () => cancelAnimationFrame(rafId);
  }, [activeTab, searchResult, b, k1]);

  // 4. Transisi halus saat ganti filter panjang (Semua/Pendek/Sedang/Panjang) atau Lega/Rapat
  useEffect(() => {
    if (activeTab !== "search" || !searchResult || prefersReducedMotion()) return;

    const rafId = requestAnimationFrame(() => {
      const rows = document.querySelectorAll("main table tbody tr:not(.opacity-30)");
      if (!rows.length) return;

      anime.remove(rows);
      anime({
        targets: rows,
        translateX: [-6, 0],
        opacity: [0.4, 1],
        delay: anime.stagger(18),
        duration: 300,
        easing: "easeOutQuad",
        complete: () => clearInlineStyles(rows),
      });
    });

    return () => cancelAnimationFrame(rafId);
  }, [activeTab, lengthFilter, compactRows, searchResult]);

  // 5. Sorotan lembut saat klik kartu KPI Klaster (Total Korpus / K1 / K2 / K3)
  useEffect(() => {
    if (activeTab !== "search" || prefersReducedMotion()) return;

    const rafId = requestAnimationFrame(() => {
      const highlighted = document.querySelectorAll("main table tbody tr.bg-rose-50\\/40");
      if (highlighted.length) {
        anime.remove(highlighted);
        anime({
          targets: highlighted,
          translateX: [4, 0],
          delay: anime.stagger(22),
          duration: 320,
          easing: "easeOutQuad",
          complete: () => clearInlineStyles(highlighted),
        });
      }
    });

    return () => cancelAnimationFrame(rafId);
  }, [activeTab, highlightCluster]);

  // 6. Spring pop saat menambah/menghapus chip token di Query Builder
  useEffect(() => {
    if (prevQueryRef.current === query) return;
    prevQueryRef.current = query;
    if (activeTab !== "search" || prefersReducedMotion()) return;

    const rafId = requestAnimationFrame(() => {
      const chips = document.querySelectorAll("aside .rounded-full");
      if (!chips.length) return;
      const lastChip = chips[chips.length - 1];
      anime.remove(lastChip);
      anime({
        targets: lastChip,
        scale: [0.84, 1.04, 1],
        opacity: [0.4, 1],
        duration: 320,
        easing: "easeOutBack",
        complete: () => clearInlineStyles(lastChip),
      });
    });

    return () => cancelAnimationFrame(rafId);
  }, [activeTab, query]);

  // 7. Transisi masuk panel Advanced (10 Preset, Kategori & k1)
  useEffect(() => {
    if (!showAdvanced || activeTab !== "search" || prefersReducedMotion()) return;

    const rafId = requestAnimationFrame(() => {
      const advPanel = document.querySelector("aside .border-t");
      if (!advPanel) return;
      anime.remove(advPanel);
      anime({
        targets: advPanel,
        translateY: [-6, 0],
        opacity: [0, 1],
        duration: 300,
        easing: "easeOutCubic",
        complete: () => clearInlineStyles(advPanel),
      });
    });

    return () => cancelAnimationFrame(rafId);
  }, [activeTab, showAdvanced]);

  // 8. Animasi masuk halus kartu-kartu di dalam Slide-Over Calculation Inspector
  useEffect(() => {
    if (!selectedCustomer || prefersReducedMotion()) return;

    const rafId = requestAnimationFrame(() => {
      const drawerCards = document.querySelectorAll(".drawer-slide-in .rounded-xl");
      if (!drawerCards.length) return;

      anime.remove(drawerCards);
      anime({
        targets: drawerCards,
        translateX: [14, 0],
        opacity: [0, 1],
        delay: anime.stagger(40, { start: 60 }),
        duration: 400,
        easing: "easeOutExpo",
        complete: () => clearInlineStyles(drawerCards),
      });
    });

    return () => cancelAnimationFrame(rafId);
  }, [selectedCustomer]);

  // 9. Mikro-interaksi taktil halus saat menekan tombol di workbench
  useEffect(() => {
    if (prefersReducedMotion()) return;

    const handleClick = (e) => {
      const btn = e.target?.closest?.("main button, header nav button");
      if (!btn || btn.disabled) return;
      anime.remove(btn);
      anime({
        targets: btn,
        scale: [0.97, 1],
        duration: 240,
        easing: "easeOutBack",
        complete: () => {
          if (btn.style) btn.style.transform = "";
        },
      });
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return null;
}
