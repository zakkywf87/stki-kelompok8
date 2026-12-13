import "./globals.css";

export const metadata = {
  title: "STKI Kelompok 8 — Komparasi TF-IDF & Okapi BM25 Berbasis K-Means",
  description:
    "Aplikasi Temu Kembali Informasi Profil Pelanggan E-Commerce berbasis Supabase PostgreSQL & Next.js (UNESA).",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
