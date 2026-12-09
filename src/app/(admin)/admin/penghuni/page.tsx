import type { Metadata } from "next";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { FilterSegmen } from "@/components/ui/FilterSegmen";
import { Paginasi } from "@/components/ui/Paginasi";
import { PelatKamar } from "@/components/ui/PelatKamar";
import { roleHasPermission } from "@/config/permissions";
import {
  ambilAkunTanpaDataPenghuni,
  ambilDaftarPenghuni,
  hitungPenghuni,
  type FilterPenghuni,
} from "@/features/penghuni/server/penghuni-queries";
import { formatTanggal } from "@/lib/format";
import { uraiHalaman } from "@/lib/halaman";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Penghuni" };

type Props = { searchParams: Promise<{ tampil?: string | string[]; halaman?: string | string[] }> };

export default async function PenghuniPage({ searchParams }: Props) {
  const session = await requirePermission({ penghuni: ["read"] });
  const sp = await searchParams;
  const filter: FilterPenghuni = sp.tampil === "keluar" ? "keluar" : "aktif";

  const bolehTambah = roleHasPermission(session.role, { penghuni: ["create"] });
  const [{ penghuni, halaman, jumlahHalaman }, jumlah, akunMenunggu] = await Promise.all([
    ambilDaftarPenghuni(filter, uraiHalaman(sp.halaman)),
    hitungPenghuni(),
    // Akun penghuni yang sudah bisa login tetapi belum dicatat kamarnya: tanpa ini, mereka tidak terlihat di mana pun.
    bolehTambah ? ambilAkunTanpaDataPenghuni() : Promise.resolve([]),
  ]);
  const aktif = filter === "aktif";

  const opsi = [
    { label: `Aktif (${jumlah.aktif})`, href: "/admin/penghuni", aktif },
    { label: `Sudah keluar (${jumlah.keluar})`, href: "/admin/penghuni?tampil=keluar", aktif: !aktif },
  ];
  const tautanNama =
    "inline-flex min-h-11 items-center font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] leading-9">Penghuni</h1>
          <p className="mt-1 text-sm text-redup">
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

      <FilterSegmen label="Saring penghuni" opsi={opsi} />

      {penghuni.length === 0 ? (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4 text-sm">
          {!aktif
            ? "Belum ada penghuni yang tercatat keluar."
            : bolehTambah
              ? "Belum ada penghuni. Buat akun penghuni di Akun Pengguna, lalu lengkapi datanya lewat tombol Tambah penghuni."
              : "Belum ada penghuni. Data penghuni diisi oleh pemilik kos."}
        </p>
      ) : (
        <>
          {/* Layar lebar: tabel */}
          <div className="hidden overflow-hidden rounded-[14px] border border-garis bg-permukaan md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-garis bg-latar text-redup">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Nama</th>
                  {aktif && <th scope="col" className="px-4 py-3 font-semibold">Kamar</th>}
                  <th scope="col" className="px-4 py-3 font-semibold">Nomor HP</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Masuk</th>
                  <th scope="col" className="px-4 py-3 font-semibold">{aktif ? "Jatuh tempo" : "Keluar"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-garis">
                {penghuni.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-1">
                      <span className="flex flex-wrap items-center gap-x-2">
                        <Link href={`/admin/penghuni/${p.id}`} className={tautanNama}>
                          {p.user.name}
                        </Link>
                        {p.user.banned && <Chip nada="netral">Akun nonaktif</Chip>}
                      </span>
                    </td>
                    {aktif && (
                      <td className="px-4 py-3">
                        {p.kamar ? <PelatKamar nomor={p.kamar.nomor} /> : <span className="text-redup">Tanpa kamar</span>}
                      </td>
                    )}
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
              <li key={p.id} className="flex flex-col gap-1 rounded-[14px] border border-garis bg-permukaan px-4 pt-2 pb-4">
                <div className="flex items-center justify-between gap-3">
                  <Link href={`/admin/penghuni/${p.id}`} className={tautanNama}>
                    {p.user.name}
                  </Link>
                  {aktif && p.kamar && <PelatKamar nomor={p.kamar.nomor} />}
                </div>
                {p.user.banned && (
                  <div>
                    <Chip nada="netral">Akun nonaktif</Chip>
                  </div>
                )}
                <p className="text-sm text-redup tabular-nums">{p.noHp}</p>
                <p className="text-sm text-redup">
                  Masuk {formatTanggal(p.tanggalMasuk)}
                  {aktif
                    ? ` · jatuh tempo tiap tanggal ${p.hariJatuhTempo}`
                    : p.tanggalKeluar && ` · keluar ${formatTanggal(p.tanggalKeluar)}`}
                </p>
              </li>
            ))}
          </ul>

          <Paginasi
            label="Halaman daftar penghuni"
            halaman={halaman}
            jumlahHalaman={jumlahHalaman}
            href={(n) => `/admin/penghuni?${new URLSearchParams({ ...(!aktif && { tampil: "keluar" }), halaman: String(n) })}`}
          />
        </>
      )}
    </div>
  );
}
