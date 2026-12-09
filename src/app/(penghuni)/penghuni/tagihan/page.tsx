import type { Metadata } from "next";

import { TombolLihatFoto, TombolUnduh } from "@/components/shared/LihatFoto";
import { Chip } from "@/components/ui/Chip";
import { KartuTagihan } from "@/features/pembayaran/components/KartuTagihan";
import { hariIniWib, labelPeriode } from "@/features/pembayaran/periode";
import {
  NADA_PEMBAYARAN,
  NADA_TAGIHAN,
  STATUS_PEMBAYARAN_LABEL,
  STATUS_TAGIHAN_LABEL,
} from "@/features/pembayaran/schemas/pembayaran-schema";
import { ambilTagihanSaya } from "@/features/pembayaran/server/pembayaran-queries";
import { formatRupiah, formatTanggal } from "@/lib/format";

export const metadata: Metadata = { title: "Tagihan" };

const tautanBukti =
  "inline-flex min-h-11 items-center font-semibold text-brand underline-offset-2 hover:underline";

export default async function TagihanPenghuniPage() {
  const { penghuni, tagihan } = await ambilTagihanSaya();
  // Bayar dari yang paling lama dulu.
  const belumLunas = tagihan.filter((t) => t.status !== "LUNAS").reverse();
  const hariIni = hariIniWib();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[30px] leading-9">Tagihan</h1>
        {penghuni && (
          <p className="mt-1 text-sm text-redup">
            {penghuni.kamarNomor ? `Kamar ${penghuni.kamarNomor} · ` : ""}jatuh tempo tiap tanggal {penghuni.hariJatuhTempo}
          </p>
        )}
      </div>

      {!penghuni ? (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4">
          Data hunian kamu belum dilengkapi pemilik kos, jadi belum ada tagihan.
        </p>
      ) : tagihan.length === 0 ? (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4">
          Belum ada tagihan. Tagihan bulanan muncul di sini setelah diterbitkan pemilik.
        </p>
      ) : (
        <>
          {belumLunas.length === 0 ? (
            <p className="rounded-[14px] bg-ok-soft p-4 text-ok">Semua tagihan sudah lunas.</p>
          ) : (
            belumLunas.map((t) => <KartuTagihan key={t.id} tagihan={t} hariIni={hariIni} />)
          )}

          <section aria-labelledby="riwayat" className="flex flex-col gap-3">
            <h2 id="riwayat" className="font-display text-xl">
              Riwayat pembayaran
            </h2>
            <ul className="flex flex-col divide-y divide-garis rounded-[14px] border border-garis bg-permukaan">
              {tagihan.map((t) => (
                <li key={t.id} className="flex flex-col gap-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">{labelPeriode(t)}</span>
                    <Chip nada={NADA_TAGIHAN[t.status]}>{STATUS_TAGIHAN_LABEL[t.status]}</Chip>
                  </div>
                  <p className="text-sm text-redup">
                    <span className="tabular-nums">{formatRupiah(t.nominal)}</span> · jatuh tempo{" "}
                    {formatTanggal(t.jatuhTempo)}
                  </p>
                  {t.pembayaran.length > 0 && (
                    <ul className="flex flex-col gap-1.5 text-sm">
                      {t.pembayaran.map((p) => (
                        <li key={p.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span>Bukti dikirim {formatTanggal(p.createdAt)}</span>
                          <Chip nada={NADA_PEMBAYARAN[p.status]}>{STATUS_PEMBAYARAN_LABEL[p.status]}</Chip>
                          {p.bukti &&
                            (p.bukti.pdf ? (
                              <TombolUnduh url={p.bukti.url} label="Unduh bukti (PDF)" className={tautanBukti} />
                            ) : (
                              <TombolLihatFoto
                                judul={`Bukti bayar ${labelPeriode(t)}`}
                                foto={{ url: p.bukti.url, alt: `Bukti bayar ${labelPeriode(t)}, dikirim ${formatTanggal(p.createdAt)}` }}
                                label="Lihat bukti"
                                className={tautanBukti}
                              />
                            ))}
                          {p.status === "DITOLAK" && p.alasanPenolakan && (
                            <span className="w-full text-danger">Alasan: {p.alasanPenolakan}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
