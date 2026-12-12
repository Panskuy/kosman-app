import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PelatKamar } from "@/components/ui/PelatKamar";
import { gayaTautan, gayaTautanKalimat } from "@/components/ui/tautan";
import { roleHasPermission } from "@/config/permissions";
import { FormKamar } from "@/features/kamar/components/FormKamar";
import { HapusKamar } from "@/features/kamar/components/HapusKamar";
import { KelolaFotoKamar } from "@/features/kamar/components/KelolaFotoKamar";
import { StatusKamarBadge } from "@/features/kamar/components/StatusKamarBadge";
import { UbahStatusKamar } from "@/features/kamar/components/UbahStatusKamar";
import { cmKeMeter, FOTO_KAMAR_MAKS, formatLuas, TIPE_KAMAR_LABEL } from "@/features/kamar/schemas/kamar-schema";
import { ubahKamar } from "@/features/kamar/server/kamar-actions";
import { ambilKamarAdmin, type KamarAdmin } from "@/features/kamar/server/kamar-queries";
import { slugKamarSah } from "@/features/kamar/slug";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ baru?: string; alamatBaru?: string }>;
};

/** Parameter yang bukan bentuk slug tidak perlu sampai ke database. */
function cariKamar(slug: string) {
  return slugKamarSah(slug) ? ambilKamarAdmin(slug) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const kamar = await cariKamar((await params).slug);
  return { title: kamar ? `Kamar ${kamar.nomor}` : "Kamar" };
}

function Bagian({ judul, keterangan, children }: { judul: string; keterangan?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-[20px] border border-garis bg-permukaan p-4 sm:p-6">
      <div>
        <h2 className="font-display text-xl">{judul}</h2>
        {keterangan && <p className="mt-1 text-sm text-redup">{keterangan}</p>}
      </div>
      {children}
    </section>
  );
}

/** Ringkasan kamar di sisi kanan: harga, ukuran, fasilitas, penghuni. Di HP tampil tepat di bawah judul. */
function RingkasanKamar({ kamar }: { kamar: KamarAdmin }) {
  const { panjangCm: p, lebarCm: l } = kamar;
  const ringkasan = [
    { label: "Tipe", nilai: TIPE_KAMAR_LABEL[kamar.tipe] },
    { label: "Ukuran", nilai: p && l ? `${cmKeMeter(p)} × ${cmKeMeter(l)} m` : "Belum diisi" },
    { label: "Luas", nilai: p && l ? formatLuas(p, l) : "Belum diisi" },
  ];

  return (
    <aside
      aria-label={`Ringkasan kamar ${kamar.nomor}`}
      className="flex flex-col gap-5 rounded-[20px] border border-garis bg-permukaan p-4 sm:p-6 lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1"
    >
      <p>
        <span className="text-2xl font-bold tabular-nums">{formatRupiah(kamar.harga)}</span>
        <span className="text-redup"> / bulan</span>
      </p>

      <dl className="grid grid-cols-3 divide-x divide-garis rounded-[10px] bg-latar">
        {ringkasan.map((r) => (
          <div key={r.label} className="flex flex-col gap-0.5 px-3 py-3">
            <dt className="text-[13px] leading-[19px] text-redup">{r.label}</dt>
            <dd className="text-sm font-semibold">{r.nilai}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold">Fasilitas</h2>
        {kamar.fasilitas.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5">
            {kamar.fasilitas.map((f) => (
              <li key={f} className="rounded-[6px] bg-segmen px-2 py-0.5 text-[13px] leading-[19px]">
                {f}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-redup">Belum diisi.</p>
        )}
      </div>

      <dl className="flex flex-col gap-3 border-t border-garis pt-5 text-sm">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-redup">Penghuni</dt>
          <dd className="text-right font-semibold">
            {kamar.penghuni ? (
              <Link href={`/admin/penghuni/${kamar.penghuni.id}`} className={gayaTautanKalimat}>
                {kamar.penghuni.user.name}
              </Link>
            ) : (
              <span className="font-normal text-redup">Belum ada</span>
            )}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-redup">Foto</dt>
          <dd className="font-semibold">
            {kamar.foto.length} dari {FOTO_KAMAR_MAKS}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-redup">Terakhir diubah</dt>
          <dd className="font-semibold">{formatTanggal(kamar.updatedAt)}</dd>
        </div>
      </dl>

      {kamar.foto.length === 0 && (
        <p className="rounded-[10px] bg-warn-soft px-3 py-2.5 text-sm text-warn">
          Belum ada foto. Calon penghuni melihat kamar ini tanpa gambar.
        </p>
      )}
    </aside>
  );
}

/** Tampilan Penjaga: hanya baca, tanpa form. */
function DetailBacaSaja({ kamar }: { kamar: KamarAdmin }) {
  return (
    <>
      {kamar.deskripsi && (
        <Bagian judul="Tentang kamar ini">
          <p className="max-w-prose whitespace-pre-line text-sm">{kamar.deskripsi}</p>
        </Bagian>
      )}
      {kamar.foto.length > 0 && (
        <Bagian judul="Foto">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {kamar.foto.map((f, i) => (
              <li key={f.id} className="relative aspect-4/3 overflow-hidden rounded-[10px] bg-foto">
                <Image
                  src={f.url}
                  alt={`Foto ${i + 1} kamar ${kamar.nomor}`}
                  fill
                  sizes="(min-width: 1024px) 200px, (min-width: 640px) 30vw, 45vw"
                  className="object-cover"
                />
              </li>
            ))}
          </ul>
        </Bagian>
      )}
    </>
  );
}

export default async function DetailKamarPage({ params, searchParams }: Props) {
  const session = await requirePermission({ kamar: ["update-status"] });
  const [{ slug }, { baru, alamatBaru }] = await Promise.all([params, searchParams]);

  const kamar = await cariKamar(slug);
  if (!kamar) notFound();

  const bolehUbah = roleHasPermission(session.role, { kamar: ["update"] });
  const bolehHapus = roleHasPermission(session.role, { kamar: ["delete"] });

  return (
    <div className="flex flex-col gap-6">
      <div className="kepala-admin">
        <Link href="/admin/kamar" className={gayaTautan}>
          Kembali ke daftar kamar
        </Link>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1>
              <PelatKamar nomor={kamar.nomor} ukuran="besar" />
            </h1>
            <StatusKamarBadge status={kamar.status} />
            <p className="text-sm text-redup">Kamar {TIPE_KAMAR_LABEL[kamar.tipe]}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href={`/kamar/${kamar.slug}`} className={gayaTautan}>
              Lihat halaman publik
            </Link>
            <UbahStatusKamar kamar={kamar} />
          </div>
        </div>
      </div>

      {baru === "1" && bolehUbah && (
        <p role="status" className="rounded-[20px] bg-ok-soft p-4 text-sm text-ok">
          Kamar {kamar.nomor} tersimpan. Tambahkan foto di bawah agar calon penghuni bisa melihat kamarnya.
        </p>
      )}

      {alamatBaru === "1" && (
        <p role="status" className="rounded-[20px] bg-ok-soft p-4 text-sm text-ok">
          Perubahan disimpan. Karena nomor kamar berubah, alamat halaman kamar ini sekarang /kamar/{kamar.slug}. Link
          lama yang sudah dibagikan tidak berlaku lagi.
        </p>
      )}

      {/* Di HP: ringkasan dulu, lalu isi. Di layar lebar: isi di kiri, ringkasan menempel di kanan. */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <RingkasanKamar kamar={kamar} />

        <div className="flex min-w-0 flex-col gap-6 lg:col-start-1 lg:row-start-1">
          {bolehUbah ? (
            <>
              <Bagian
                judul="Foto"
                keterangan={`${kamar.foto.length} dari ${FOTO_KAMAR_MAKS} foto. Foto pertama jadi foto utama di halaman kamar untuk calon penghuni.`}
              >
                <KelolaFotoKamar kamar={kamar} foto={kamar.foto} />
              </Bagian>
              <Bagian judul="Data kamar" keterangan="Nomor, tipe, harga, ukuran, fasilitas, dan deskripsi.">
                <div>
                  <FormKamar action={ubahKamar} kamar={kamar} batalHref="/admin/kamar" />
                </div>
              </Bagian>
            </>
          ) : (
            <DetailBacaSaja kamar={kamar} />
          )}

          {bolehHapus && (
            <section
              aria-labelledby="hapus-judul"
              className="flex flex-col gap-4 rounded-[20px] border border-danger/40 bg-permukaan p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6"
            >
              <div>
                <h2 id="hapus-judul" className="font-display text-xl">
                  Hapus kamar
                </h2>
                <p className="mt-1 max-w-prose text-sm text-redup">
                  Hanya untuk kamar yang salah input. Kamar yang berpenghuni atau punya riwayat booking/komplain tidak
                  bisa dihapus.
                </p>
              </div>
              <div className="shrink-0">
                <HapusKamar kamar={kamar} />
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
