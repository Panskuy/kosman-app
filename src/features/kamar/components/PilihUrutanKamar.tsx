"use client";

import { useRouter } from "next/navigation";
import { useId, useTransition } from "react";

import { Select } from "@/components/ui/Select";

const LABEL = {
  nomor: "Nomor kamar",
  "harga-naik": "Harga termurah",
  "harga-turun": "Harga termahal",
} as const;

type Urutan = keyof typeof LABEL;

/** Pilihan urutan daftar kamar publik. Disimpan di URL agar bisa dibagikan; ganti urutan kembali ke halaman 1. */
export function PilihUrutanKamar({ urutan, tipe }: { urutan: Urutan; tipe?: string }) {
  const router = useRouter();
  const id = useId();
  const [menunggu, mulai] = useTransition();

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm whitespace-nowrap text-redup">
        Urutkan
      </label>
      <Select
        id={id}
        value={urutan}
        aria-busy={menunggu}
        className="sm:w-48"
        onChange={(e) => {
          const nilai = e.target.value as Urutan;
          const sp = new URLSearchParams({ ...(tipe && { tipe }), ...(nilai !== "nomor" && { urutan: nilai }) });
          const qs = sp.toString();
          mulai(() => router.push(qs ? `/kamar?${qs}` : "/kamar"));
        }}
      >
        {Object.entries(LABEL).map(([nilai, label]) => (
          <option key={nilai} value={nilai}>
            {label}
          </option>
        ))}
      </Select>
    </div>
  );
}
