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
import { FOTO_KAMAR_MAKS, formatUkuran, TIPE_KAMAR_LABEL } from "@/features/kamar/schemas/kamar-schema";
import { ubahKamar } from "@/features/kamar/server/kamar-actions";
import { ambilKamarAdmin, type KamarAdmin } from "@/features/kamar/server/kamar-queries";
import { slugKamarSah } from "@/features/kamar/slug";
import { formatRupiah } from "@/lib/format";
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
    <section className="flex flex-col gap-4 rounded-[14px] border border-garis bg-permukaan p-4 sm:p-6">
      <div>
        <h2 className="font-display text-xl">{judul}</h2>
        {keterangan && <p className="mt-1 text-sm text-redup">{keterangan}</p>}
      </div>
      {children}
    </section>
  );
}

/** Tampilan Penjaga: hanya baca, tanpa form. */
function DetailBacaSaja({ kamar }: { kamar: KamarAdmin }) {
  return (
    <>
      <Bagian judul="Data kamar">
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-redup">Tipe</dt>
            <dd className="mt-0.5 font-semibold">{TIPE_KAMAR_LABEL[kamar.tipe]}</dd>
          </div>
          <div>
            <dt className="text-redup">Harga</dt>
            <dd className="mt-0.5 font-semibold tabular-nums">{formatRupiah(kamar.harga)} / bulan</dd>
          </div>
          <div>
            <dt className="text-redup">Ukuran</dt>
            <dd className="mt-0.5 font-semibold">{formatUkuran(kamar) ?? "Belum diisi"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-redup">Fasilitas</dt>
            <dd className="mt-0.5">{kamar.fasilitas.length ? kamar.fasilitas.join(", ") : "Belum diisi"}</dd>
          </div>
          {kamar.deskripsi && (
            <div className="sm:col-span-2">
              <dt className="text-redup">Deskripsi</dt>
              <dd className="mt-0.5 whitespace-pre-line">{kamar.deskripsi}</dd>
            </div>
          )}
        </dl>
      </Bagian>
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
      <div>
        <Link href="/admin/kamar" className={gayaTautan}>
          Kembali ke daftar kamar
        </Link>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1>
              <PelatKamar nomor={kamar.nomor} ukuran="besar" />
            </h1>
            <StatusKamarBadge status={kamar.status} />
          </div>
          {kamar.penghuni && (
            <p className="w-full text-sm text-redup sm:order-last">
              Penghuni:{" "}
              <Link
                href={`/admin/penghuni/${kamar.penghuni.id}`}
                className={gayaTautanKalimat}
              >
                {kamar.penghuni.user.name}
              </Link>
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href={`/kamar/${kamar.slug}`} className={gayaTautan}>
              Lihat halaman publik
            </Link>
            <UbahStatusKamar kamar={kamar} />
          </div>
        </div>
      </div>

      {baru === "1" && bolehUbah && (
        <p role="status" className="rounded-[14px] bg-ok-soft p-4 text-sm text-ok">
          Kamar {kamar.nomor} tersimpan. Tambahkan foto di bawah agar calon penghuni bisa melihat kamarnya.
        </p>
      )}

      {alamatBaru === "1" && (
        <p role="status" className="rounded-[14px] bg-ok-soft p-4 text-sm text-ok">
          Perubahan disimpan. Karena nomor kamar berubah, alamat halaman kamar ini sekarang /kamar/{kamar.slug}. Link
          lama yang sudah dibagikan tidak berlaku lagi.
        </p>
      )}

      {bolehUbah ? (
        <>
          <Bagian judul="Foto" keterangan={`${kamar.foto.length} dari ${FOTO_KAMAR_MAKS} foto. Tampil di halaman kamar untuk calon penghuni.`}>
            <KelolaFotoKamar kamar={kamar} foto={kamar.foto} />
          </Bagian>
          <Bagian judul="Data kamar">
            <div className="max-w-2xl">
              <FormKamar action={ubahKamar} kamar={kamar} batalHref="/admin/kamar" />
            </div>
          </Bagian>
        </>
      ) : (
        <DetailBacaSaja kamar={kamar} />
      )}

      {bolehHapus && (
        <Bagian
          judul="Hapus kamar"
          keterangan="Hanya untuk kamar yang salah input. Kamar yang berpenghuni atau punya riwayat booking/komplain tidak bisa dihapus."
        >
          <div>
            <HapusKamar kamar={kamar} />
          </div>
        </Bagian>
      )}
    </div>
  );
}
