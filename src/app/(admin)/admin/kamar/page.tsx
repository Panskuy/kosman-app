import type { StatusKamar } from "@prisma/client";
import type { Metadata } from "next";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/Button";
import { roleHasPermission } from "@/config/permissions";
import { StatusKamarBadge } from "@/features/kamar/components/StatusKamarBadge";
import { UbahStatusKamar } from "@/features/kamar/components/UbahStatusKamar";
import { STATUS_KAMAR, STATUS_KAMAR_LABEL, TIPE_KAMAR_LABEL } from "@/features/kamar/schemas/kamar-schema";
import { ambilDaftarKamarAdmin, hitungKamarPerStatus } from "@/features/kamar/server/kamar-queries";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Kamar" };

type Props = { searchParams: Promise<{ status?: string | string[] }> };

function bacaFilter(value: unknown): StatusKamar | undefined {
  return STATUS_KAMAR.find((s) => s === value);
}

export default async function KamarPage({ searchParams }: Props) {
  const session = await requirePermission({ kamar: ["update-status"] });
  const filter = bacaFilter((await searchParams).status);

  const [kamar, jumlah] = await Promise.all([ambilDaftarKamarAdmin({ status: filter }), hitungKamarPerStatus()]);
  const total = jumlah.KOSONG + jumlah.TERBOOKING + jumlah.TERISI;
  const bolehTambah = roleHasPermission(session.role, { kamar: ["create"] });

  const tab = [
    { label: "Semua", href: "/admin/kamar", jumlah: total, aktif: !filter },
    ...STATUS_KAMAR.map((s) => ({
      label: STATUS_KAMAR_LABEL[s],
      href: `/admin/kamar?status=${s}`,
      jumlah: jumlah[s],
      aktif: filter === s,
    })),
  ];

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Kamar</h1>
          <p className="mt-1 text-sm text-neutral-600">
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
        <p className="rounded-md border border-dashed border-neutral-300 bg-white px-4 py-6 text-sm text-neutral-600">
          {bolehTambah ? (
            <>
              Belum ada kamar. Mulai dengan tombol <strong>Tambah kamar</strong>.
            </>
          ) : (
            "Belum ada kamar. Data kamar diisi oleh pemilik kos."
          )}
        </p>
      ) : (
        <>
          <nav aria-label="Saring status kamar" className="-mx-1 overflow-x-auto px-1">
            <ul className="flex gap-2">
              {tab.map((t) => (
                <li key={t.href}>
                  <Link
                    href={t.href}
                    aria-current={t.aktif ? "page" : undefined}
                    className={cn(
                      "inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm whitespace-nowrap",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                      t.aktif
                        ? "border-brand bg-brand-soft font-medium text-brand"
                        : "border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100",
                    )}
                  >
                    {t.label}
                    <span className={t.aktif ? undefined : "text-neutral-500"}>{t.jumlah}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {kamar.length === 0 ? (
            <p className="rounded-md border border-dashed border-neutral-300 bg-white px-4 py-6 text-sm text-neutral-600">
              Tidak ada kamar berstatus {filter && STATUS_KAMAR_LABEL[filter].toLowerCase()}.{" "}
              <Link href="/admin/kamar" className="font-medium text-brand underline underline-offset-2">
                Tampilkan semua kamar
              </Link>
            </p>
          ) : (
            <>
              {/* Layar lebar: tabel */}
              <div className="hidden overflow-hidden rounded-lg border border-neutral-200 bg-white md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-medium">Kamar</th>
                      <th scope="col" className="px-4 py-3 font-medium">Status</th>
                      <th scope="col" className="px-4 py-3 font-medium">Tipe</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">Harga / bulan</th>
                      <th scope="col" className="px-4 py-3 font-medium">Foto</th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        <span className="sr-only">Aksi</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {kamar.map((k) => (
                      <tr key={k.id}>
                        <td className="px-4 py-3">
                          <Link
                            href={`/admin/kamar/${k.slug}`}
                            className="font-medium text-brand underline-offset-2 hover:underline"
                          >
                            Kamar {k.nomor}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <StatusKamarBadge status={k.status} />
                        </td>
                        <td className="px-4 py-3">{TIPE_KAMAR_LABEL[k.tipe]}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(k.harga)}</td>
                        <td className={cn("px-4 py-3", k.jumlahFoto === 0 && "text-neutral-500")}>
                          {k.jumlahFoto === 0 ? "Belum ada" : k.jumlahFoto}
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

              {/* HP: kartu */}
              <ul className="flex flex-col gap-3 md:hidden">
                {kamar.map((k) => (
                  <li key={k.id} className="flex flex-col gap-3 rounded-lg border border-neutral-200 bg-white p-4">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/admin/kamar/${k.slug}`} className="font-medium text-brand underline-offset-2 hover:underline">
                        Kamar {k.nomor}
                      </Link>
                      <StatusKamarBadge status={k.status} />
                    </div>
                    <p className="text-sm text-neutral-600">
                      {TIPE_KAMAR_LABEL[k.tipe]} · {formatRupiah(k.harga)} / bulan ·{" "}
                      {k.jumlahFoto === 0 ? "belum ada foto" : `${k.jumlahFoto} foto`}
                    </p>
                    <div>
                      <UbahStatusKamar kamar={k} size="sm" />
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </div>
  );
}
