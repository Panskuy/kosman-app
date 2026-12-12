import type { StatusKamar } from "@prisma/client";
import type { Metadata } from "next";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/Button";
import { FilterSegmen } from "@/components/ui/FilterSegmen";
import { Paginasi } from "@/components/ui/Paginasi";
import { PelatKamar } from "@/components/ui/PelatKamar";
import { gayaTautanKalimat } from "@/components/ui/tautan";
import { roleHasPermission } from "@/config/permissions";
import { StatusKamarBadge } from "@/features/kamar/components/StatusKamarBadge";
import { UbahStatusKamar } from "@/features/kamar/components/UbahStatusKamar";
import {
  formatUkuran,
  STATUS_KAMAR,
  STATUS_KAMAR_LABEL,
  TIPE_KAMAR_LABEL,
} from "@/features/kamar/schemas/kamar-schema";
import { ambilDaftarKamarAdmin, hitungKamarPerStatus } from "@/features/kamar/server/kamar-queries";
import { cn } from "@/lib/cn";
import { uraiHalaman } from "@/lib/halaman";
import { formatRupiah } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Kamar" };

type Props = { searchParams: Promise<{ status?: string | string[]; halaman?: string | string[] }> };

const kotak = "rounded-[20px] border border-garis bg-permukaan";

function bacaFilter(value: unknown): StatusKamar | undefined {
  return STATUS_KAMAR.find((s) => s === value);
}

/** Pelat nomor sebagai tautan ke detail kamar. */
function TautanKamar({ slug, nomor }: { slug: string; nomor: string }) {
  return (
    <Link
      href={`/admin/kamar/${slug}`}
      className="group inline-flex min-h-11 items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      <PelatKamar nomor={nomor} className="transition-colors duration-150 group-hover:border-tinta" />
    </Link>
  );
}

export default async function KamarPage({ searchParams }: Props) {
  const session = await requirePermission({ kamar: ["update-status"] });
  const sp = await searchParams;
  const filter = bacaFilter(sp.status);

  const [{ kamar, halaman, jumlahHalaman }, jumlah] = await Promise.all([
    ambilDaftarKamarAdmin({ status: filter, halaman: uraiHalaman(sp.halaman) }),
    hitungKamarPerStatus(),
  ]);
  const total = jumlah.KOSONG + jumlah.TERBOOKING + jumlah.TERISI;
  const bolehTambah = roleHasPermission(session.role, { kamar: ["create"] });

  const opsi = [
    { label: `Semua (${total})`, href: "/admin/kamar", aktif: !filter },
    ...STATUS_KAMAR.map((s) => ({
      label: `${STATUS_KAMAR_LABEL[s]} (${jumlah[s]})`,
      href: `/admin/kamar?status=${s}`,
      aktif: filter === s,
    })),
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="kepala-admin flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] leading-9">Kamar</h1>
          <p className="mt-1 text-sm text-redup">
            {bolehTambah
              ? "Data kamar, harga, fasilitas, dan foto yang tampil di halaman publik."
              : "Ubah status kamar saat ada penghuni masuk, keluar, atau kamar dibooking."}
          </p>
        </div>
        {bolehTambah && (
          <Link href="/admin/kamar/baru" className={buttonStyles()}>
            Tambah kamar
          </Link>
        )}
      </div>

      {total === 0 ? (
        <p className={cn(kotak, "p-4 text-sm")}>
          {bolehTambah
            ? "Belum ada kamar. Pilih Tambah kamar untuk mengisi kamar pertama."
            : "Belum ada kamar. Data kamar diisi oleh pemilik kos."}
        </p>
      ) : (
        <>
          <FilterSegmen label="Saring status kamar" opsi={opsi} />

          {kamar.length === 0 ? (
            <p className={cn(kotak, "p-4 text-sm")}>
              Tidak ada kamar berstatus {filter && STATUS_KAMAR_LABEL[filter].toLowerCase()}.{" "}
              <Link href="/admin/kamar" className={gayaTautanKalimat}>
                Tampilkan semua kamar
              </Link>
            </p>
          ) : (
            <>
              <div className={cn(kotak, "hidden overflow-hidden md:block")}>
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-garis bg-latar text-redup">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Kamar</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Tipe</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Ukuran</th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">Harga / bulan</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Foto</th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        <span className="sr-only">Aksi</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-garis">
                    {kamar.map((k) => (
                      <tr key={k.id}>
                        <td className="px-4 py-1">
                          <TautanKamar slug={k.slug} nomor={k.nomor} />
                        </td>
                        <td className="px-4 py-3">
                          <StatusKamarBadge status={k.status} />
                        </td>
                        <td className="px-4 py-3">{TIPE_KAMAR_LABEL[k.tipe]}</td>
                        <td className={cn("px-4 py-3 whitespace-nowrap", !formatUkuran(k) && "text-redup")}>
                          {formatUkuran(k) ?? "Belum diisi"}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(k.harga)}</td>
                        <td className={cn("px-4 py-3", k.jumlahFoto === 0 && "text-redup")}>
                          {k.jumlahFoto === 0 ? "Belum diunggah" : `${k.jumlahFoto} foto`}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end">
                            <UbahStatusKamar kamar={k} size="sm" />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="flex flex-col gap-3 md:hidden">
                {kamar.map((k) => (
                  <li key={k.id} className={cn(kotak, "flex flex-col gap-2 p-4")}>
                    <div className="flex items-center justify-between gap-3">
                      <TautanKamar slug={k.slug} nomor={k.nomor} />
                      <StatusKamarBadge status={k.status} />
                    </div>
                    <p className="text-sm text-redup">
                      {TIPE_KAMAR_LABEL[k.tipe]}
                      {formatUkuran(k) && ` · ${formatUkuran(k)}`} ·{" "}
                      <span className="tabular-nums">{formatRupiah(k.harga)}</span> / bulan
                      · {k.jumlahFoto === 0 ? "foto belum diunggah" : `${k.jumlahFoto} foto`}
                    </p>
                    <div>
                      <UbahStatusKamar kamar={k} size="md" />
                    </div>
                  </li>
                ))}
              </ul>

              <Paginasi
                label="Halaman daftar kamar"
                halaman={halaman}
                jumlahHalaman={jumlahHalaman}
                href={(n) => `/admin/kamar?${new URLSearchParams({ ...(filter && { status: filter }), halaman: String(n) })}`}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
