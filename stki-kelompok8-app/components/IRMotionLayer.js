"use client";

import { useEffect, useRef } from "react";
import anime from "animejs";

const TAB_ORDER = {
  search: 0,
  analytics: 1,
  customers: 2,
  logs: 3,
};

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
  const prevTabRef = useRef(activeTab);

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

  // 2. Transisi arah (directional glide) saat berpindah antar-tab + spring pada tombol tab aktif
  useEffect(() => {
    const prevIdx = TAB_ORDER[prevTabRef.current] ?? 0;
    const nextIdx = TAB_ORDER[activeTab] ?? 0;
    const dir = nextIdx >= prevIdx ? 1 : -1;
    prevTabRef.current = activeTab;

    if (prefersReducedMotion()) return;

    const rafId = requestAnimationFrame(() => {
      const activeNavBtn = document.querySelector("header nav button.bg-white");
      if (activeNavBtn) {
        anime.remove(activeNavBtn);
        anime({
          targets: activeNavBtn,
          scale: [0.93, 1.03, 1],
          duration: 340,
          easing: "easeOutBack",
          complete: () => clearInlineStyles(activeNavBtn),
        });
      }

      const tabContainers = document.querySelectorAll("main > div");
      if (tabContainers.length) {
        anime.remove(tabContainers);
        anime({
          targets: tabContainers,
          translateX: [dir * 16, 0],
          translateY: [6, 0],
          opacity: [0, 1],
          duration: 420,
          easing: "easeOutExpo",
          complete: () => clearInlineStyles(tabContainers),
        });
      }
    });

    return () => cancelAnimationFrame(rafId);
  }, [activeTab]);

  // 3. Animasi otomatis + Scroll-Reveal (IntersectionObserver) pada Tab Analitik Visual, Database, dan Riwayat
  useEffect(() => {
    if (prefersReducedMotion()) return;
    if (activeTab !== "analytics" && activeTab !== "customers" && activeTab !== "logs") return;

    const mainEl = document.querySelector("main");
    if (!mainEl) return;

    let analyticsBound = false;
    let lastTableSig = "";
    let debounceTimer = null;
    let io = null;

    const revealAnalyticsCard = (card, staggerDelay = 0) => {
      card.dataset.revealed = "1";
      anime.remove(card);
      anime({
        targets: card,
        translateY: [26, 0],
        opacity: [0, 1],
        scale: [0.98, 1],
        delay: staggerDelay,
        duration: 640,
        easing: "easeOutExpo",
        complete: () => clearInlineStyles(card),
      });

      // Animasi halus area visualisasi (canvas / svg ECharts) di dalam kartu
      const visuals = card.querySelectorAll("canvas, svg[data-zr-dom-id], .echarts-for-react");
      if (visuals.length) {
        anime.remove(visuals);
        anime({
          targets: visuals,
          scale: [0.96, 1],
          opacity: [0, 1],
          delay: staggerDelay + 110,
          duration: 560,
          easing: "easeOutCubic",
          complete: () => clearInlineStyles(visuals),
        });
      }

      // Stagger halus kartu ringkasan / tabel di bagian bawah panel
      const subCards = card.querySelectorAll(".grid > div, .grid > button, tbody tr");
      if (subCards.length) {
        const subset = Array.from(subCards).slice(0, 8);
        anime.remove(subset);
        anime({
          targets: subset,
          translateY: [10, 0],
          opacity: [0, 1],
          delay: anime.stagger(40, { start: staggerDelay + 140 }),
          duration: 440,
          easing: "easeOutExpo",
          complete: () => clearInlineStyles(subset),
        });
      }
    };

    const bindAnalyticsScrollReveal = () => {
      const hasSkeleton = mainEl.querySelector(".skeleton-shimmer");
      if (hasSkeleton || analyticsBound) return;

      const cards = Array.from(mainEl.querySelectorAll("main > div .bento-card"));
      if (!cards.length) return;
      analyticsBound = true;

      // Siapkan seluruh kartu dalam posisi awal tersembunyi lembut
      cards.forEach((card) => {
        if (card.dataset.revealed === "1") return;
        card.style.opacity = "0";
        card.style.transform = "translateY(26px) scale(0.98)";
      });

      io = new IntersectionObserver(
        (entries) => {
          const entering = entries
            .filter((entry) => entry.isIntersecting && entry.target.dataset.revealed !== "1")
            .map((entry) => entry.target);

          entering.forEach((card, idx) => {
            io?.unobserve(card);
            revealAnalyticsCard(card, idx * 120);
          });
        },
        {
          threshold: 0.12,
          rootMargin: "0px 0px -30px 0px",
        }
      );

      cards.forEach((card) => {
        if (card.dataset.revealed !== "1") {
          io.observe(card);
        }
      });
    };

    const animateLoadedTabContent = () => {
      if (activeTab === "analytics") {
        bindAnalyticsScrollReveal();
        return;
      }

      if (activeTab === "customers" || activeTab === "logs") {
        const rows = mainEl.querySelectorAll("main > div table tbody tr");
        if (!rows.length) return;

        const firstRowCells = rows[0]?.querySelectorAll("td")?.length || 0;
        if (firstRowCells <= 1) return;

        const sig = `${activeTab}:${rows.length}:${rows[0]?.textContent?.slice(0, 32) || ""}`;
        if (sig === lastTableSig) return;
        lastTableSig = sig;

        const targets = Array.from(rows).slice(0, 25);
        anime.remove(targets);
        anime({
          targets,
          translateY: [8, 0],
          opacity: [0, 1],
          delay: anime.stagger(18, { start: 20 }),
          duration: 380,
          easing: "easeOutExpo",
          complete: () => clearInlineStyles(targets),
        });
      }
    };

    const initialRaf = requestAnimationFrame(animateLoadedTabContent);

    const observer = new MutationObserver(() => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(animateLoadedTabContent, 25);
    });

    observer.observe(mainEl, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(initialRaf);
      if (debounceTimer) clearTimeout(debounceTimer);
      observer.disconnect();
      io?.disconnect();
    };
  }, [activeTab]);

  // 4. Animasi kaskade hasil pemeringkatan TF-IDF vs Okapi BM25 saat pencarian / parameter berubah
  useEffect(() => {
    if (activeTab !== "search" || !searchResult || prefersReducedMotion()) return;

    const rafId = requestAnimationFrame(() => {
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

  // 5. Transisi halus saat ganti filter panjang (Semua/Pendek/Sedang/Panjang) atau Lega/Rapat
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

  // 6. Sorotan lembut saat klik kartu KPI Klaster (Total Korpus / K1 / K2 / K3)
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

  // 7. Spring pop saat menambah/menghapus chip token di Query Builder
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

  // 8. Transisi masuk panel Advanced (10 Preset, Kategori & k1)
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

  // 9. Animasi masuk halus kartu-kartu di dalam Slide-Over Calculation Inspector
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

  // 10. Mikro-interaksi taktil halus saat menekan tombol di workbench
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
