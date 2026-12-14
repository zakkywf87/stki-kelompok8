"use client";

export default function BrandLogo({ size = 36, className = "" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      role="img"
      aria-label="Logo STKI Kelompok 8"
      className={className}
    >
      <defs>
        <linearGradient id="stkiLogoGrad" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#BE123C" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
      </defs>

      {/* Bingkai segel akademik */}
      <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#stkiLogoGrad)" />
      <rect x="3" y="3" width="58" height="58" rx="14" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="1.5" />

      {/* Lensa pencarian (Information Retrieval) */}
      <circle cx="29" cy="29" r="15.5" stroke="#FFFFFF" strokeWidth="4.6" />
      <path d="M40.8 40.8L50 50" stroke="#FFFFFF" strokeWidth="5.2" strokeLinecap="round" />

      {/* 3 titik klaster K-Means & titik optimal BM25 */}
      <circle cx="22.5" cy="33.5" r="3" fill="#FFFFFF" fillOpacity="0.78" />
      <circle cx="29" cy="28" r="3.2" fill="#FFFFFF" />
      <circle cx="35.2" cy="23.2" r="3.6" fill="#FDE68A" />
    </svg>
  );
}
