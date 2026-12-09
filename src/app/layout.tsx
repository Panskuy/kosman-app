import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";

import "./globals.css";

// DESIGN.md §3: Plus Jakarta Sans untuk teks, Fraunces 600 untuk judul dan nomor kamar.
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["600"],
});

export const metadata: Metadata = {
  title: {
    default: "KOSMAN · Zanjabila Kos",
    template: "%s · KOSMAN",
  },
  description: "Sistem manajemen kamar, penghuni, pembayaran, dan komplain Zanjabila Kos.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className={`${jakarta.variable} ${fraunces.variable} font-sans antialiased`}>{children}</body>
    </html>
  );
}
