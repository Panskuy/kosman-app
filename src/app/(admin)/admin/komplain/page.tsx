import type { Metadata } from "next";
import Link from "next/link";

import { Chip } from "@/components/ui/Chip";
import { FilterSegmen } from "@/components/ui/FilterSegmen";
import { PelatKamar } from "@/components/ui/PelatKamar";
import { JENIS_KOMPLAIN_LABEL, NADA_KOMPLAIN, STATUS_KOMPLAIN_LABEL } from "@/features/komplain/schemas/komplain-schema";
import {
  ambilDaftarKomplainAdmin,
  hitungKomplainAktif,
  type KomplainAdmin,
} from "@/features/komplain/server/komplain-queries";
import { formatTanggal } from "@/lib/format";

export const metadata: Metadata = { title: "Komplain" };

type Props = { searchParams: Promise<{ status?: string | string[] }> };

function Baris({ k, selesai }: { k: KomplainAdmin; selesai: boolean }) {
  return (
    <li className="grid gap-3 p-4 sm:grid-cols-[7.5rem_1fr_auto] sm:items-center">
      {/* Kolom kiri: tempat masalahnya, penentu siapa yang didatangi petugas. */}
      <div>
        {k.jenis === "KAMAR" && k.kamar ? (
          <PelatKamar nomor={k.kamar.nomor} />
        ) : (
          <span className="text-sm font-semibold">{JENIS_KOMPLAIN_LABEL[k.jenis]}</span>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <Link
          href={`/admin/komplain/${k.id}`}
          className="self-start font-semibold break-words text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {k.judul}
        </Link>
        <p className="text-sm text-redup">
          {k.pelapor.name} · masuk {formatTanggal(k.createdAt)}
          {selesai && k.selesaiPada && ` · selesai ${formatTanggal(k.selesaiPada)}`}
        </p>
      </div>
      <div>
        <Chip nada={NADA_KOMPLAIN[k.status]}>{STATUS_KOMPLAIN_LABEL[k.status]}</Chip>
      </div>
    </li>
  );
}

export default async function KomplainAdminPage({ searchParams }: Props) {
  const selesai = (await searchParams).status === "selesai";
  const [komplain, jumlahAktif] = await Promise.all([
    ambilDaftarKomplainAdmin(selesai ? "selesai" : "aktif"),
    hitungKomplainAktif(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="kepala-admin">
        <h1 className="text-[30px] leading-9">Komplain</h1>
        <p className="mt-1 text-sm text-redup">
          Komplain fasilitas kamar dan area bersama dari penghuni. Ubah statusnya agar pelapor tahu perkembangannya.
        </p>
      </div>

      <FilterSegmen
        label="Saring komplain"
        opsi={[
          { href: "/admin/komplain", label: `Aktif (${jumlahAktif})`, aktif: !selesai },
          { href: "/admin/komplain?status=selesai", label: "Selesai", aktif: selesai },
        ]}
      />

      {!selesai && komplain.length > 0 && (
        <p className="-mt-2 text-sm text-redup">Yang paling lama menunggu di atas.</p>
      )}

      {komplain.length === 0 ? (
        <p className="rounded-[20px] border border-garis bg-permukaan p-4">
          {selesai
            ? "Belum ada komplain yang selesai ditangani."
            : "Tidak ada komplain yang menunggu penanganan. Komplain baru dari penghuni muncul di sini."}
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-garis rounded-[20px] border border-garis bg-permukaan">
          {komplain.map((k) => (
            <Baris key={k.id} k={k} selesai={selesai} />
          ))}
        </ul>
      )}
    </div>
  );
}
