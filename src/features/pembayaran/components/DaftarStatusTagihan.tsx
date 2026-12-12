import Link from "next/link";

import { Chip } from "@/components/ui/Chip";
import { PelatKamar } from "@/components/ui/PelatKamar";
import { formatRupiah, formatTanggal } from "@/lib/format";

import { NADA_TAGIHAN, STATUS_TAGIHAN_LABEL } from "../schemas/pembayaran-schema";
import type { TagihanPeriode } from "../server/pembayaran-queries";

const tautanNama =
  "font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function Kamar({ t }: { t: TagihanPeriode }) {
  return t.penghuni.kamar ? <PelatKamar nomor={t.penghuni.kamar.nomor} /> : <span className="text-redup">Sudah keluar</span>;
}

function Tempo({ t, hariIni }: { t: TagihanPeriode; hariIni: Date }) {
  const lewat = t.status === "BELUM_BAYAR" && t.jatuhTempo < hariIni;
  return (
    <>
      {formatTanggal(t.jatuhTempo)}
      {lewat && <span className="block text-xs font-semibold text-danger">Lewat jatuh tempo</span>}
    </>
  );
}

/** Status bayar semua penghuni dalam satu periode: tabel di layar lebar, kartu di HP. */
export function DaftarStatusTagihan({ tagihan, hariIni }: { tagihan: TagihanPeriode[]; hariIni: Date }) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-[20px] border border-garis bg-permukaan md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-garis bg-latar text-redup">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Kamar</th>
              <th scope="col" className="px-4 py-3 font-semibold">Status</th>
              <th scope="col" className="px-4 py-3 font-semibold">Penghuni</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Nominal</th>
              <th scope="col" className="px-4 py-3 font-semibold">Jatuh tempo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-garis">
            {tagihan.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3">
                  <Kamar t={t} />
                </td>
                <td className="px-4 py-3">
                  <Chip nada={NADA_TAGIHAN[t.status]}>{STATUS_TAGIHAN_LABEL[t.status]}</Chip>
                </td>
                <td className="px-4 py-3">
                  <Link href={`/admin/penghuni/${t.penghuni.id}`} className={tautanNama}>
                    {t.penghuni.user.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(t.nominal)}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <Tempo t={t} hariIni={hariIni} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="flex flex-col gap-3 md:hidden">
        {tagihan.map((t) => (
          <li key={t.id} className="flex flex-col gap-2 rounded-[20px] border border-garis bg-permukaan p-4">
            <div className="flex items-center justify-between gap-3">
              <Kamar t={t} />
              <Chip nada={NADA_TAGIHAN[t.status]}>{STATUS_TAGIHAN_LABEL[t.status]}</Chip>
            </div>
            <Link href={`/admin/penghuni/${t.penghuni.id}`} className={`${tautanNama} self-start`}>
              {t.penghuni.user.name}
            </Link>
            <p className="text-sm text-redup">
              <span className="tabular-nums">{formatRupiah(t.nominal)}</span> · jatuh tempo <Tempo t={t} hariIni={hariIni} />
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
