import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

/**
 * Content Security Policy untuk halaman. Tanpa nonce, jadi script inline Next masih
 * diizinkan ('unsafe-inline'); yang dicegah: script/gambar/koneksi dari domain lain,
 * halaman dimuat di iframe situs lain, dan form dikirim ke domain lain.
 * Mode dev butuh 'unsafe-eval' (React) dan websocket (hot reload).
 */
const csp = [
  "default-src 'self'",
  // 'wasm-unsafe-eval': mesin OCR (WebAssembly) untuk scan KTP/KTM di form penghuni.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  // Peta lokasi di landing page (Google Maps).
  "frame-src 'self' https://www.google.com",
  "font-src 'self'",
  `connect-src 'self'${dev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(dev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const headerKeamanan = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  // HSTS hanya di produksi (HTTPS). Di localhost HTTP header ini tidak berguna.
  ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  // Jangan umumkan framework yang dipakai (header X-Powered-By: Next.js).
  poweredByHeader: false,
  // Pembuat laporan PDF/Excel (1.4.7) dijalankan apa adanya dari node_modules, tidak di-bundle:
  // pdfkit membaca file font dan profil warna dari folder paketnya sendiri.
  serverExternalPackages: ["pdfkit", "exceljs"],
  // Hanya untuk image Docker (lihat Dockerfile): server mandiri tanpa node_modules penuh.
  // Lokal tetap `npm run dev` / `npm start` biasa.
  ...(process.env.BUILD_STANDALONE === "1" && {
    output: "standalone" as const,
    // Engine Prisma dimuat lewat path dinamis yang tidak terlacak otomatis.
    outputFileTracingIncludes: { "/**": ["./node_modules/.prisma/client/**/*"] },
  }),
  images: {
    // Optimasi gambar hanya untuk file publik (foto kamar), file privat tidak pernah lewat optimizer.
    localPatterns: [{ pathname: "/api/files/publik/**" }],
  },
  async headers() {
    // /api/files punya CSP sendiri yang lebih ketat (lihat route-nya), jadi dikecualikan.
    return [{ source: "/((?!api/files/).*)", headers: headerKeamanan }];
  },
  experimental: {
    // mengaktifkan forbidden() / unauthorized() dari next/navigation
    authInterrupts: true,
    serverActions: {
      // Upload satu file maks 5 MB (ATURAN-KODE §2.4) + data form lain.
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;
