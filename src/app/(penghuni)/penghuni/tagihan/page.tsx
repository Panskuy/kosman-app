import type { Metadata } from "next";

import { HalamanPenghuni } from "@/components/shared/HalamanPenghuni";
import { KotakTanggal } from "@/components/shared/KotakTanggal";
import { Ikon } from "@/components/shared/Ikon";
import { TombolLihatFoto, TombolUnduh } from "@/components/shared/LihatFoto";
import { Chip } from "@/components/ui/Chip";
import { KartuTagihan } from "@/features/pembayaran/components/KartuTagihan";
import { hariIniWib, labelPeriode, namaBulan } from "@/features/pembayaran/periode";
import {
  NADA_PEMBAYARAN,
  NADA_TAGIHAN,
  STATUS_PEMBAYARAN_LABEL,
  STATUS_TAGIHAN_LABEL,
} from "@/features/pembayaran/schemas/pembayaran-schema";
import { ambilTagihanSaya } from "@/features/pembayaran/server/pembayaran-queries";
import { cn } from "@/lib/cn";
import { formatRupiah, formatTanggal } from "@/lib/format";

export const metadata: Metadata = { title: "Tagihan" };

const tautanBukti =
  "inline-flex min-h-11 items-center font-semibold text-brand underline-offset-2 hover:underline";

export default async function TagihanPenghuniPage() {
  const { penghuni, tagihan } = await ambilTagihanSaya();
  // Bayar dari yang paling lama dulu.
  const belumLunas = tagihan.filter((t) => t.status !== "LUNAS").reverse();
  const hariIni = hariIniWib();
  const totalBelumLunas = belumLunas.reduce((n, t) => n + t.nominal, 0);

  return (
    <HalamanPenghuni
      judul="Tagihan"
      keterangan={
        penghuni
          ? `${penghuni.kamarNomor ? `Kamar ${penghuni.kamarNomor} · ` : ""}jatuh tempo tiap tanggal ${penghuni.hariJatuhTempo}`
          : undefined
      }
    >
      {!penghuni ? (
        <p className="rounded-[20px] border border-garis bg-permukaan p-4">
          Data hunian kamu belum dilengkapi pemilik kos, jadi belum ada tagihan.
        </p>
      ) : tagihan.length === 0 ? (
        <p className="rounded-[20px] border border-garis bg-permukaan p-4">
          Belum ada tagihan. Tagihan bulanan muncul di sini setelah diterbitkan pemilik.
        </p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 rounded-[20px] border border-garis bg-permukaan p-3">
            <div
              className={cn(
                "col-span-2 rounded-[14px] p-4 sm:p-5",
                belumLunas.length === 0 ? "bg-ok-soft text-ok" : "bg-latar",
              )}
            >
              <dt className="text-sm">
                {belumLunas.length === 0 ? "Semua tagihan sudah lunas" : `Total belum lunas (${belumLunas.length} tagihan)`}
              </dt>
              <dd className="mt-1 font-display text-[34px] leading-10 tabular-nums">{formatRupiah(totalBelumLunas)}</dd>
            </div>
            <div className="flex items-center gap-3 p-2">
              <Ikon nama="centang" className="bg-ok-soft text-ok" />
              <div>
                <dt className="text-[13px] leading-[19px] text-redup">Tagihan lunas</dt>
                <dd className="font-semibold tabular-nums">{tagihan.length - belumLunas.length} tagihan</dd>
              </div>
            </div>
            <div className="flex items-center gap-3 p-2">
              <Ikon nama="tanggal" />
              <div>
                <dt className="text-[13px] leading-[19px] text-redup">Jatuh tempo</dt>
                <dd className="font-semibold">Tiap tanggal {penghuni.hariJatuhTempo}</dd>
              </div>
            </div>
          </dl>

          {belumLunas.map((t) => (
            <KartuTagihan key={t.id} tagihan={t} hariIni={hariIni} />
          ))}

          {belumLunas.length > 0 && (
            <section aria-labelledby="cara-bayar" className="rounded-[20px] bg-segmen p-4 sm:p-5">
              <h2 id="cara-bayar" className="font-display text-xl">
                Cara bayar
              </h2>
              <ol className="mt-3 grid gap-3 sm:grid-cols-3">
                {[
                  "Transfer sesuai nominal tagihan ke pemilik kos.",
                  "Unggah foto atau PDF bukti transfer di kartu tagihan.",
                  "Tunggu pemilik memeriksa. Statusnya berubah jadi Lunas.",
                ].map((langkah, i) => (
                  <li key={langkah} className="flex items-start gap-3 text-sm">
                    <span
                      aria-hidden="true"
                      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand font-display text-white"
                    >
                      {i + 1}
                    </span>
                    {langkah}
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section aria-labelledby="riwayat" className="flex flex-col gap-3">
            <h2 id="riwayat" className="font-display text-xl">
              Riwayat pembayaran
            </h2>
            <ul className="urut flex flex-col gap-3">
              {tagihan.map((t) => (
                <li key={t.id} className="flex gap-3 rounded-[20px] border border-garis bg-permukaan p-4">
                  <KotakTanggal atas={namaBulan(t.bulan).slice(0, 3)} bawah={String(t.tahun)} />
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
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
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </HalamanPenghuni>
  );
}
