import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { GaleriFoto, TombolUnduh } from "@/components/shared/LihatFoto";
import { buttonStyles } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { PelatKamar } from "@/components/ui/PelatKamar";
import { gayaTautan, gayaTautanKalimat } from "@/components/ui/tautan";
import { roleHasPermission } from "@/config/permissions";
import { AksiPenghuni } from "@/features/penghuni/components/AksiPenghuni";
import { JENIS_IDENTITAS_LABEL, JENIS_KELAMIN_LABEL } from "@/features/penghuni/schemas/penghuni-schema";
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
    <section className="flex flex-col gap-4 rounded-[20px] border border-garis bg-permukaan p-4 sm:p-6">
      <h2 className="font-display text-xl">{judul}</h2>
      {children}
    </section>
  );
}

function Data({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-redup">{label}</dt>
      <dd className="mt-0.5 break-words">{children}</dd>
    </div>
  );
}

function NoHp({ nomor }: { nomor: string }) {
  return (
    <a href={`tel:${nomor}`} className={`${gayaTautanKalimat} tabular-nums`}>
      {nomor}
    </a>
  );
}

function FotoIdentitas({
  foto,
  jenis,
  nama,
}: {
  foto: PenghuniDetail["fotoIdentitas"];
  jenis: string;
  nama: string;
}) {
  if (!foto) return <p className="text-sm text-redup">File identitas tidak ditemukan.</p>;
  if (foto.pdf) {
    return (
      <TombolUnduh
        url={foto.url}
        label={`Unduh ${jenis} ${nama} (PDF)`}
        className={buttonStyles({ variant: "secondary", className: "self-start" })}
      />
    );
  }
  const judul = `Foto ${jenis} ${nama}`;
  return (
    <div className="flex max-w-md flex-col gap-1">
      <GaleriFoto judul={judul} foto={[{ url: foto.url, alt: judul }]} classNameFoto="aspect-[85.6/54]" />
      <p className="text-sm text-redup">Ketuk foto untuk memperbesar.</p>
    </div>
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
    <div className="flex flex-col gap-6">
      <div className="kepala-admin">
        <Link href="/admin/penghuni" className={gayaTautan}>
          Kembali ke daftar penghuni
        </Link>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[30px] leading-9">{penghuni.user.name}</h1>
            <p className="mt-1 text-sm text-redup">
              {aktif
                ? penghuni.kamar
                  ? `Menempati kamar ${penghuni.kamar.nomor}${penghuni.pasanganNama ? " bersama pasangan" : ""}`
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
        <p role="status" className="rounded-[20px] bg-ok-soft p-4 text-sm text-ok">
          Perubahan data disimpan.
        </p>
      )}

      {/* Penghuni yang didaftarkan sebelum kolom jenis kelamin ada (CR-02). */}
      {aktif && (!penghuni.jenisKelamin || (penghuni.pasanganNama && !penghuni.pasanganJenisKelamin)) && (
        <p role="status" className="rounded-[20px] bg-warn-soft p-4 text-sm text-warn">
          {!penghuni.jenisKelamin && penghuni.pasanganNama && !penghuni.pasanganJenisKelamin
            ? "Jenis kelamin penghuni ini dan pasangannya belum diisi."
            : !penghuni.jenisKelamin
              ? "Jenis kelamin penghuni ini belum diisi."
              : "Jenis kelamin pasangan sekamar belum diisi."}{" "}
          {bolehUbah ? (
            <Link
              href={`/admin/penghuni/${penghuni.id}/ubah`}
              className="font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Lengkapi lewat Ubah data
            </Link>
          ) : (
            "Minta pemilik melengkapinya."
          )}
        </p>
      )}

      <Bagian judul="Sewa">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Data label="Kamar">
            {penghuni.kamar ? (
              <Link
                href={`/admin/kamar/${penghuni.kamar.slug}`}
                className="group inline-flex rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <PelatKamar nomor={penghuni.kamar.nomor} className="transition-colors duration-150 group-hover:border-tinta" />
              </Link>
            ) : (
              <span className="text-redup">Belum menempati kamar</span>
            )}
          </Data>
          <Data label="Jatuh tempo bayar">Tiap tanggal {penghuni.hariJatuhTempo}</Data>
          <Data label="Tanggal masuk">{formatTanggal(penghuni.tanggalMasuk)}</Data>
          {penghuni.tanggalKeluar && <Data label="Tanggal keluar">{formatTanggal(penghuni.tanggalKeluar)}</Data>}
        </dl>
      </Bagian>

      <Bagian judul="Data diri dan kontak">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Data label="Jenis kelamin">
            {penghuni.jenisKelamin ? (
              JENIS_KELAMIN_LABEL[penghuni.jenisKelamin]
            ) : (
              <span className="text-redup">Belum diisi</span>
            )}
          </Data>
          <Data label="Nomor HP">
            <NoHp nomor={penghuni.noHp} />
          </Data>
          <Data label="Email login">
            {penghuni.user.email}
            {penghuni.user.banned && (
              <Chip nada="netral" className="ml-2">
                Akun nonaktif
              </Chip>
            )}
          </Data>
          <Data label="Kontak darurat">
            {penghuni.kontakDaruratNama}
            {penghuni.kontakDaruratHubungan && (
              <span className="text-redup"> ({penghuni.kontakDaruratHubungan})</span>
            )}
          </Data>
          <Data label="Nomor HP kontak darurat">
            <NoHp nomor={penghuni.kontakDaruratHp} />
          </Data>
        </dl>
      </Bagian>

      {penghuni.pasanganNama && (
        <Bagian judul="Pasangan sekamar">
          <dl className="grid gap-4 sm:grid-cols-2">
            <Data label="Nama">{penghuni.pasanganNama}</Data>
            <Data label="Jenis kelamin">
              {penghuni.pasanganJenisKelamin ? (
                JENIS_KELAMIN_LABEL[penghuni.pasanganJenisKelamin]
              ) : (
                <span className="text-redup">Belum diisi</span>
              )}
            </Data>
            <Data label="Nomor HP">
              {penghuni.pasanganNoHp ? <NoHp nomor={penghuni.pasanganNoHp} /> : <span className="text-redup">Tidak diisi</span>}
            </Data>
          </dl>
        </Bagian>
      )}

      {bolehLihatIdentitas && (
        <Bagian judul="Identitas">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-2">
              <h3 className="font-semibold">
                {JENIS_IDENTITAS_LABEL[penghuni.jenisIdentitas]} {penghuni.user.name}
              </h3>
              <FotoIdentitas foto={penghuni.fotoIdentitas} jenis={penghuni.jenisIdentitas} nama={penghuni.user.name} />
            </div>
            {penghuni.pasanganNama && (
              <div className="flex flex-col gap-2">
                <h3 className="font-semibold">KTP {penghuni.pasanganNama} (pasangan)</h3>
                <FotoIdentitas foto={penghuni.fotoPasangan} jenis="KTP" nama={penghuni.pasanganNama} />
              </div>
            )}
          </div>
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
