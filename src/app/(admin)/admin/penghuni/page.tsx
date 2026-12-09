import type { Metadata } from "next";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/Button";
import { roleHasPermission } from "@/config/permissions";
import {
  ambilAkunTanpaDataPenghuni,
  ambilDaftarPenghuni,
  hitungPenghuni,
  type FilterPenghuni,
} from "@/features/penghuni/server/penghuni-queries";
import { cn } from "@/lib/cn";
import { formatTanggal } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Penghuni" };

type Props = { searchParams: Promise<{ tampil?: string | string[] }> };

export default async function PenghuniPage({ searchParams }: Props) {
  const session = await requirePermission({ penghuni: ["read"] });
  const filter: FilterPenghuni = (await searchParams).tampil === "keluar" ? "keluar" : "aktif";

  const bolehTambah = roleHasPermission(session.role, { penghuni: ["create"] });
  const [penghuni, jumlah, akunMenunggu] = await Promise.all([
    ambilDaftarPenghuni(filter),
    hitungPenghuni(),
    // Akun penghuni yang sudah bisa login tetapi belum dicatat kamarnya: tanpa ini, mereka tidak terlihat di mana pun.
    bolehTambah ? ambilAkunTanpaDataPenghuni() : Promise.resolve([]),
  ]);
  const aktif = filter === "aktif";

  const tab = [
    { label: "Aktif", href: "/admin/penghuni", jumlah: jumlah.aktif, dipilih: aktif },
    { label: "Sudah keluar", href: "/admin/penghuni?tampil=keluar", jumlah: jumlah.keluar, dipilih: !aktif },
  ];

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Penghuni</h1>
          <p className="mt-1 text-sm text-neutral-600">
            {bolehTambah
              ? "Data penghuni, kamar yang ditempati, kontak darurat, dan identitas."
              : "Data penghuni dan kontak darurat. Foto identitas hanya bisa dilihat pemilik."}
          </p>
        </div>
        {bolehTambah && (
          <Link href="/admin/penghuni/baru" className={buttonStyles()}>
            Tambah penghuni
          </Link>
        )}
      </div>

      {akunMenunggu.length > 0 && (
        <section aria-labelledby="akun-menunggu" className="rounded-[14px] bg-warn-soft p-4 text-sm text-warn">
          <h2 id="akun-menunggu" className="font-semibold">
            {akunMenunggu.length} akun penghuni belum punya data hunian
          </h2>
          <p className="mt-1">
            Akun ini sudah bisa login, tetapi belum tercatat menempati kamar, jadi belum mendapat tagihan dan belum bisa
            membuat komplain kamar.
          </p>
          <ul className="mt-2 flex flex-wrap gap-x-5">
            {akunMenunggu.slice(0, 8).map((a) => (
              <li key={a.id}>
                <Link
                  href={`/admin/penghuni/baru?akun=${a.id}`}
                  className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Lengkapi data {a.name}
                </Link>
              </li>
            ))}
          </ul>
          {akunMenunggu.length > 8 && (
            <p className="mt-1">Akun lainnya bisa dipilih di form Tambah penghuni.</p>
          )}
        </section>
      )}

      <nav aria-label="Saring penghuni">
        <ul className="flex gap-2">
          {tab.map((t) => (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={t.dipilih ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm whitespace-nowrap",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                  t.dipilih
                    ? "border-brand bg-brand-soft font-medium text-brand"
                    : "border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100",
                )}
              >
                {t.label}
                <span className={t.dipilih ? undefined : "text-neutral-500"}>{t.jumlah}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {penghuni.length === 0 ? (
        <p className="rounded-md border border-dashed border-neutral-300 bg-white px-4 py-6 text-sm text-neutral-600">
          {!aktif
            ? "Belum ada penghuni yang tercatat keluar."
            : bolehTambah
              ? "Belum ada penghuni. Buat akun penghuni di Akun Pengguna, lalu lengkapi datanya lewat tombol Tambah penghuni."
              : "Belum ada penghuni. Data penghuni diisi oleh pemilik kos."}
        </p>
      ) : (
        <>
          {/* Layar lebar: tabel */}
          <div className="hidden overflow-hidden rounded-lg border border-neutral-200 bg-white md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Nama</th>
                  {aktif && <th scope="col" className="px-4 py-3 font-medium">Kamar</th>}
                  <th scope="col" className="px-4 py-3 font-medium">Nomor HP</th>
                  <th scope="col" className="px-4 py-3 font-medium">Masuk</th>
                  <th scope="col" className="px-4 py-3 font-medium">{aktif ? "Jatuh tempo" : "Keluar"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {penghuni.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/penghuni/${p.id}`}
                        className="font-medium text-brand underline-offset-2 hover:underline"
                      >
                        {p.user.name}
                      </Link>
                      {p.user.banned && <span className="ml-2 text-xs text-neutral-500">akun nonaktif</span>}
                    </td>
                    {aktif && <td className="px-4 py-3">{p.kamar ? `Kamar ${p.kamar.nomor}` : "–"}</td>}
                    <td className="px-4 py-3 tabular-nums">{p.noHp}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatTanggal(p.tanggalMasuk)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {aktif ? `Tiap tanggal ${p.hariJatuhTempo}` : p.tanggalKeluar && formatTanggal(p.tanggalKeluar)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* HP: kartu */}
          <ul className="flex flex-col gap-3 md:hidden">
            {penghuni.map((p) => (
              <li key={p.id} className="flex flex-col gap-1 rounded-lg border border-neutral-200 bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/admin/penghuni/${p.id}`} className="font-medium text-brand underline-offset-2 hover:underline">
                    {p.user.name}
                  </Link>
                  {aktif && p.kamar && <span className="text-sm font-medium">Kamar {p.kamar.nomor}</span>}
                </div>
                <p className="text-sm text-neutral-600">{p.noHp}</p>
                <p className="text-sm text-neutral-600">
                  Masuk {formatTanggal(p.tanggalMasuk)}
                  {aktif
                    ? ` · jatuh tempo tiap tanggal ${p.hariJatuhTempo}`
                    : p.tanggalKeluar && ` · keluar ${formatTanggal(p.tanggalKeluar)}`}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
