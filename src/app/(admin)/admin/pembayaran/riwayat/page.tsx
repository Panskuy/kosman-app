import type { Metadata } from "next";
import Link from "next/link";

import { TombolLihatFoto, TombolUnduh } from "@/components/shared/LihatFoto";
import { Chip } from "@/components/ui/Chip";
import { PelatKamar } from "@/components/ui/PelatKamar";
import { labelPeriode } from "@/features/pembayaran/periode";
import {
  NADA_PEMBAYARAN,
  STATUS_PEMBAYARAN_LABEL,
  uraiHalaman,
} from "@/features/pembayaran/schemas/pembayaran-schema";
import { ambilRiwayatPembayaran, type ItemRiwayat } from "@/features/pembayaran/server/pembayaran-queries";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Riwayat Pembayaran" };

type Props = { searchParams: Promise<{ halaman?: string | string[] }> };

const tautan =
  "inline-flex min-h-11 items-center font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function Keterangan({ p }: { p: ItemRiwayat }) {
  if (p.status === "MENUNGGU") return <span className="text-redup">Belum diperiksa</span>;
  return (
    <>
      {p.diverifikasiPada && `${formatTanggal(p.diverifikasiPada)}`}
      {p.diverifikasiOleh && ` oleh ${p.diverifikasiOleh.name}`}
      {p.status === "DITOLAK" && p.alasanPenolakan && (
        <span className="block text-danger">Alasan: {p.alasanPenolakan}</span>
      )}
    </>
  );
}

function TautanBukti({ p }: { p: ItemRiwayat }) {
  if (!p.bukti) return <span className="text-redup">Tidak ada file</span>;
  if (p.bukti.pdf) return <TombolUnduh url={p.bukti.url} label="Unduh PDF" className={tautan} />;
  const judul = `Bukti bayar ${p.tagihan.penghuni.user.name}, ${labelPeriode(p.tagihan)}`;
  return <TombolLihatFoto judul={judul} foto={{ url: p.bukti.url, alt: judul }} label="Lihat" className={tautan} />;
}

export default async function RiwayatPembayaranPage({ searchParams }: Props) {
  // Layout /admin juga mengizinkan Penjaga; riwayat + bukti transfer hanya untuk Pemilik.
  await requirePermission({ tagihan: ["read-riwayat"] });

  const halaman = uraiHalaman((await searchParams).halaman);
  const { data, total, jumlahHalaman } = await ambilRiwayatPembayaran(halaman);

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div>
        <Link href="/admin/pembayaran" className={`${tautan} text-sm`}>
          Kembali ke Pembayaran
        </Link>
        <h1 className="text-[30px] leading-9">Riwayat pembayaran</h1>
        <p className="mt-1 text-sm text-redup">Semua bukti transfer yang pernah dikirim penghuni, terbaru di atas.</p>
      </div>

      {total === 0 ? (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4 text-sm">
          Belum ada bukti bayar. Riwayat muncul setelah penghuni mengirim bukti transfer.
        </p>
      ) : data.length === 0 ? (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4 text-sm">
          Halaman ini kosong.{" "}
          <Link href="/admin/pembayaran/riwayat" className={tautan}>
            Kembali ke halaman 1
          </Link>
        </p>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-[14px] border border-garis bg-permukaan lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-garis bg-latar text-redup">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Dikirim</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Kamar</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Penghuni</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Periode</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Nominal</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Diperiksa</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Bukti</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-garis">
                {data.map((p) => (
                  <tr key={p.id} className="align-top">
                    <td className="px-4 py-3 whitespace-nowrap">{formatTanggal(p.createdAt)}</td>
                    <td className="px-4 py-3">
                      {p.tagihan.penghuni.kamar ? <PelatKamar nomor={p.tagihan.penghuni.kamar.nomor} /> : "–"}
                    </td>
                    <td className="px-4 py-3">{p.tagihan.penghuni.user.name}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{labelPeriode(p.tagihan)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(p.nominal)}</td>
                    <td className="px-4 py-3">
                      <Chip nada={NADA_PEMBAYARAN[p.status]}>{STATUS_PEMBAYARAN_LABEL[p.status]}</Chip>
                    </td>
                    <td className="max-w-56 px-4 py-3">
                      <Keterangan p={p} />
                    </td>
                    <td className="px-4 py-1">
                      <TautanBukti p={p} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-3 lg:hidden">
            {data.map((p) => (
              <li key={p.id} className="flex flex-col gap-2 rounded-[14px] border border-garis bg-permukaan p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {p.tagihan.penghuni.kamar && <PelatKamar nomor={p.tagihan.penghuni.kamar.nomor} />}
                    <span className="font-semibold">{p.tagihan.penghuni.user.name}</span>
                  </div>
                  <Chip nada={NADA_PEMBAYARAN[p.status]}>{STATUS_PEMBAYARAN_LABEL[p.status]}</Chip>
                </div>
                <p>
                  {labelPeriode(p.tagihan)} · <span className="tabular-nums">{formatRupiah(p.nominal)}</span>
                </p>
                <p className="text-redup">Dikirim {formatTanggal(p.createdAt)}</p>
                <p>
                  Diperiksa: <Keterangan p={p} />
                </p>
                <TautanBukti p={p} />
              </li>
            ))}
          </ul>
        </>
      )}

      {jumlahHalaman > 1 && (
        <nav aria-label="Halaman riwayat" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          {halaman > 1 && (
            <Link href={`/admin/pembayaran/riwayat?halaman=${halaman - 1}`} className={tautan}>
              Halaman sebelumnya
            </Link>
          )}
          <span className="text-redup">
            Halaman {Math.min(halaman, jumlahHalaman)} dari {jumlahHalaman}
          </span>
          {halaman < jumlahHalaman && (
            <Link href={`/admin/pembayaran/riwayat?halaman=${halaman + 1}`} className={tautan}>
              Halaman berikutnya
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
