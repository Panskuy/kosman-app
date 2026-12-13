import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";

import "./globals.css";

// DESIGN.md §3: Plus Jakarta Sans untuk semua teks, judul memakai bobot 700.
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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
      <body className={`${jakarta.variable} font-sans antialiased`}>{children}</body>
    </html>
  );
}
