import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { buttonStyles } from "@/components/ui/Button";
import { roleHasPermission } from "@/config/permissions";
import { AksiPenghuni } from "@/features/penghuni/components/AksiPenghuni";
import { JENIS_IDENTITAS_LABEL } from "@/features/penghuni/schemas/penghuni-schema";
import { ambilKamarTersedia, ambilPenghuni, type PenghuniDetail } from "@/features/penghuni/server/penghuni-queries";
import { formatTanggal, tanggalHariIni } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ disimpan?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const penghuni = await ambilPenghuni((await params).id);
  return { title: penghuni ? penghuni.user.name : "Penghuni" };
}

function Bagian({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-neutral-200 bg-white p-6">
      <h2 className="text-lg font-semibold">{judul}</h2>
      {children}
    </section>
  );
}

function Data({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-neutral-600">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}

function NoHp({ nomor }: { nomor: string }) {
  return (
    <a href={`tel:${nomor}`} className="tabular-nums text-brand underline-offset-2 hover:underline">
      {nomor}
    </a>
  );
}

function FotoIdentitas({ penghuni }: { penghuni: PenghuniDetail }) {
  const foto = penghuni.fotoIdentitas;
  if (!foto) return <p className="text-sm text-neutral-600">File identitas tidak ditemukan.</p>;
  if (foto.pdf) {
    return (
      <a href={foto.url} className={buttonStyles({ variant: "secondary", className: "self-start" })}>
        Unduh {penghuni.jenisIdentitas} (PDF)
      </a>
    );
  }
  return (
    <a href={foto.url} target="_blank" rel="noopener" className="block max-w-md">
      {/* <img> biasa: file privat sengaja tidak lewat optimizer next/image (lihat next.config.ts) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={foto.url}
        alt={`Foto ${penghuni.jenisIdentitas} ${penghuni.user.name}`}
        className="w-full rounded-md border border-neutral-200"
      />
      <span className="mt-1 block text-sm text-neutral-600">Klik untuk membuka ukuran penuh.</span>
    </a>
  );
}

export default async function DetailPenghuniPage({ params, searchParams }: Props) {
  const session = await requirePermission({ penghuni: ["read"] });
  const [{ id }, { disimpan }] = await Promise.all([params, searchParams]);

  const penghuni = await ambilPenghuni(id);
  if (!penghuni) notFound();

  const aktif = !penghuni.tanggalKeluar;
  const bolehUbah = roleHasPermission(session.role, { penghuni: ["update"] });
  const bolehHapus = roleHasPermission(session.role, { penghuni: ["delete"] }) && penghuni.jumlahTagihan === 0;
  const bolehLihatIdentitas = roleHasPermission(session.role, { penghuni: ["read-identitas"] });
  const kamarTersedia = bolehUbah && aktif ? await ambilKamarTersedia() : [];

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <Link href="/admin/penghuni" className="text-sm text-neutral-600 hover:text-neutral-900">
          ← Penghuni
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{penghuni.user.name}</h1>
            <p className="mt-1 text-sm text-neutral-600">
              {aktif
                ? penghuni.kamar
                  ? `Menempati kamar ${penghuni.kamar.nomor}`
                  : "Belum menempati kamar"
                : `Keluar ${formatTanggal(penghuni.tanggalKeluar!)}`}
            </p>
          </div>
          {bolehUbah && (
            <Link href={`/admin/penghuni/${penghuni.id}/ubah`} className={buttonStyles()}>
              Ubah data
            </Link>
          )}
        </div>
      </div>

      {disimpan === "1" && (
        <p role="status" className="rounded-md bg-brand-soft px-4 py-3 text-sm text-brand">
          Perubahan data disimpan.
        </p>
      )}

      <Bagian judul="Sewa">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Data label="Kamar">
            {penghuni.kamar ? (
              <Link
                href={`/admin/kamar/${penghuni.kamar.slug}`}
                className="text-brand underline-offset-2 hover:underline"
              >
                Kamar {penghuni.kamar.nomor}
              </Link>
            ) : (
              "–"
            )}
          </Data>
          <Data label="Jatuh tempo bayar">Tiap tanggal {penghuni.hariJatuhTempo}</Data>
          <Data label="Tanggal masuk">{formatTanggal(penghuni.tanggalMasuk)}</Data>
          {penghuni.tanggalKeluar && <Data label="Tanggal keluar">{formatTanggal(penghuni.tanggalKeluar)}</Data>}
        </dl>
      </Bagian>

      <Bagian judul="Kontak">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Data label="Nomor HP">
            <NoHp nomor={penghuni.noHp} />
          </Data>
          <Data label="Email login">
            {penghuni.user.email}
            {penghuni.user.banned && <span className="ml-2 text-sm text-neutral-500">(akun nonaktif)</span>}
          </Data>
          <Data label="Kontak darurat">
            {penghuni.kontakDaruratNama}
            {penghuni.kontakDaruratHubungan && (
              <span className="text-neutral-600"> ({penghuni.kontakDaruratHubungan})</span>
            )}
          </Data>
          <Data label="Nomor HP kontak darurat">
            <NoHp nomor={penghuni.kontakDaruratHp} />
          </Data>
        </dl>
      </Bagian>

      {bolehLihatIdentitas && (
        <Bagian judul={`Identitas: ${JENIS_IDENTITAS_LABEL[penghuni.jenisIdentitas]}`}>
          <FotoIdentitas penghuni={penghuni} />
        </Bagian>
      )}

      {bolehUbah && (aktif || bolehHapus) && (
        <Bagian judul="Tindakan">
          <AksiPenghuni
            penghuni={{ id: penghuni.id, nama: penghuni.user.name, kamarNomor: penghuni.kamar?.nomor ?? null }}
            aktif={aktif}
            kamarTersedia={kamarTersedia}
            hariIni={tanggalHariIni()}
            bolehHapus={bolehHapus}
          />
        </Bagian>
      )}
    </div>
  );
}
