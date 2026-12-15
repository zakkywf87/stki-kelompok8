"use client";

import { useRef } from "react";
import anime from "animejs";
import { X } from "lucide-react";

export default function AnimatedCloseButton({
  onClick,
  disabled = false,
  ariaLabel = "Tutup",
  title = "Tutup",
  size = "md",
  className = "",
}) {
  const btnRef = useRef(null);
  const iconRef = useRef(null);

  const handleMouseEnter = () => {
    if (disabled) return;
    if (btnRef.current) {
      anime.remove(btnRef.current);
      anime({
        targets: btnRef.current,
        scale: 1.08,
        duration: 280,
        easing: "easeOutBack",
      });
    }
    if (iconRef.current) {
      anime.remove(iconRef.current);
      anime({
        targets: iconRef.current,
        rotate: 90,
        duration: 360,
        easing: "easeOutBack",
      });
    }
  };

  const handleMouseLeave = () => {
    if (btnRef.current) {
      anime.remove(btnRef.current);
      anime({
        targets: btnRef.current,
        scale: 1,
        duration: 340,
        easing: "easeOutExpo",
      });
    }
    if (iconRef.current) {
      anime.remove(iconRef.current);
      anime({
        targets: iconRef.current,
        rotate: 0,
        duration: 420,
        easing: "easeOutElastic(1, .65)",
      });
    }
  };

  const handleMouseDown = () => {
    if (disabled || !btnRef.current) return;
    anime.remove(btnRef.current);
    anime({
      targets: btnRef.current,
      scale: 0.92,
      duration: 120,
      easing: "easeOutQuad",
    });
  };

  const handleMouseUp = () => {
    if (disabled || !btnRef.current) return;
    anime.remove(btnRef.current);
    anime({
      targets: btnRef.current,
      scale: 1.08,
      duration: 220,
      easing: "easeOutBack",
    });
  };

  const sizeStyles =
    size === "sm"
      ? { btn: "p-1 rounded-lg", icon: "w-3.5 h-3.5" }
      : { btn: "p-1.5 rounded-xl", icon: "w-4 h-4 sm:w-5 sm:h-5" };

  return (
    <button
      ref={btnRef}
      type="button"
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      aria-label={ariaLabel}
      title={title}
      className={`inline-flex items-center justify-center border border-transparent text-stone-400 hover:text-red-600 hover:bg-red-50 hover:border-red-200/80 transition-colors duration-200 disabled:opacity-40 disabled:cursor-not-allowed ${sizeStyles.btn} ${className}`}
    >
      <span ref={iconRef} className="inline-flex items-center justify-center will-change-transform">
        <X className={sizeStyles.icon} />
      </span>
    </button>
  );
}
