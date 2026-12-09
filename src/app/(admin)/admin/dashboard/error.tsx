"use client";

import { KeadaanGalat } from "@/components/shared/KeadaanGalat";

export default function HalamanGalat({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <KeadaanGalat apa="Dashboard kamar" reset={reset} />;
}
