import type { Metadata } from "next";

import { HalamanPenghuni } from "@/components/shared/HalamanPenghuni";
import { Ikon, type NamaIkon } from "@/components/shared/Ikon";
import { PelatKamar } from "@/components/ui/PelatKamar";
import { buttonStyles } from "@/components/ui/Button";
import { env } from "@/config/env";
import { FormGantiPassword } from "@/features/auth/components/FormGantiPassword";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { formatUkuran, TIPE_KAMAR_LABEL } from "@/features/kamar/schemas/kamar-schema";
import { JENIS_IDENTITAS_LABEL, JENIS_KELAMIN_LABEL } from "@/features/penghuni/schemas/penghuni-schema";
import { ambilProfilSaya } from "@/features/penghuni/server/penghuni-queries";
import { cn } from "@/lib/cn";
import { formatRupiah, formatTanggalPanjang } from "@/lib/format";
import { linkWa } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Profil" };

/** Satu kelompok data: kartu berjudul dengan ikon, isinya pasangan label dan nilai. */
function Kelompok({
  id,
  judul,
  ikon,
  dua = false,
  children,
}: {
  id: string;
  judul: string;
  ikon: NamaIkon;
  /** Dua kolom di layar lebar. */
  dua?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="rounded-[20px] border border-garis bg-permukaan p-4 sm:p-5">
      <div className="flex items-center gap-3 border-b border-dashed border-garis-input pb-3">
        <Ikon nama={ikon} />
        <h2 id={id} className="font-display text-xl">
          {judul}
        </h2>
      </div>
      <dl className={cn("mt-4 grid gap-x-6 gap-y-4", dua && "sm:grid-cols-2")}>{children}</dl>
    </section>
  );
}

function Baris({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-redup">{label}</dt>
      <dd className="mt-0.5 font-semibold break-words">{children}</dd>
    </div>
  );
}

function Telepon({ nomor }: { nomor: string }) {
  return (
    <a
      href={`tel:${nomor}`}
      className="text-brand underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      {nomor}
    </a>
  );
}

const kosong = <span className="font-normal text-redup">Belum diisi</span>;

export default async function ProfilPenghuniPage() {
  const { user, penghuni } = await ambilProfilSaya();
  const kamar = penghuni?.kamar;
  const ukuran = kamar ? formatUkuran(kamar) : null;

  const linkPerbaikan = env.WA_PENGELOLA
    ? linkWa(
        env.WA_PENGELOLA,
        `Halo, saya ${user.name}${kamar ? ` (Kamar ${kamar.nomor})` : ""}. Ada data profil saya di aplikasi kos yang perlu diperbaiki: `,
      )
    : null;

  return (
    <HalamanPenghuni
      judul={user.name}
      keterangan={penghuni ? `Penghuni sejak ${formatTanggalPanjang(penghuni.tanggalMasuk)}` : "Akun penghuni"}
      awalan={
        <span
          aria-hidden="true"
          className="flex size-16 shrink-0 items-center justify-center rounded-full bg-brand-soft font-display text-3xl text-brand"
        >
          {user.name.charAt(0).toUpperCase()}
        </span>
      }
      aksi={kamar ? <PelatKamar nomor={kamar.nomor} ukuran="besar" /> : undefined}
    >
      {penghuni && (
        <dl
          aria-label="Kamar dan sewa"
          className="grid grid-cols-2 gap-3 rounded-[20px] border border-garis bg-permukaan p-3 sm:grid-cols-4"
        >
          {[
            { ikon: "pintu" as const, label: "Tipe kamar", nilai: kamar ? TIPE_KAMAR_LABEL[kamar.tipe] : "Belum ada kamar" },
            { ikon: "ukuran" as const, label: "Ukuran", nilai: ukuran ?? "Belum diisi" },
            { ikon: "uang" as const, label: "Sewa per bulan", nilai: kamar ? formatRupiah(kamar.harga) : "Belum ada" },
            { ikon: "tanggal" as const, label: "Jatuh tempo bayar", nilai: `Tiap tanggal ${penghuni.hariJatuhTempo}` },
          ].map((r) => (
            <div key={r.label} className="flex flex-col items-center rounded-[14px] bg-latar p-3 text-center">
              <Ikon nama={r.ikon} />
              <dt className="mt-2 text-[13px] leading-[19px] text-redup">{r.label}</dt>
              <dd className="mt-1 text-[15px] leading-[22px] font-semibold tabular-nums">{r.nilai}</dd>
            </div>
          ))}
        </dl>
      )}

      {!penghuni ? (
        <p className="rounded-[20px] border border-garis bg-permukaan p-4">
          Data hunian kamu belum dilengkapi pengelola kos. Kamar, sewa, dan kontak darurat akan tampil di sini setelah
          dicatat.
        </p>
      ) : (
        <>
          <Kelompok id="data-diri" judul="Data diri" ikon="orang" dua>
            <Baris label="Nama">{user.name}</Baris>
            <Baris label="Jenis kelamin">
              {penghuni.jenisKelamin ? JENIS_KELAMIN_LABEL[penghuni.jenisKelamin] : kosong}
            </Baris>
            <Baris label="Email untuk masuk">{user.email}</Baris>
            <Baris label="Nomor HP">{penghuni.noHp}</Baris>
            <Baris label="Identitas">
              {JENIS_IDENTITAS_LABEL[penghuni.jenisIdentitas]} tersimpan
              <span className="mt-0.5 block text-sm font-normal text-redup">
                Fotonya hanya bisa dilihat pemilik kos.
              </span>
            </Baris>
          </Kelompok>

          <div className={cn("grid items-start gap-6", penghuni.pasanganNama && "sm:grid-cols-2")}>
            {penghuni.pasanganNama && (
              <Kelompok id="pasangan" judul="Pasangan sekamar" ikon="dua">
                <Baris label="Nama">{penghuni.pasanganNama}</Baris>
                <Baris label="Jenis kelamin">
                  {penghuni.pasanganJenisKelamin ? JENIS_KELAMIN_LABEL[penghuni.pasanganJenisKelamin] : kosong}
                </Baris>
                <Baris label="Nomor HP">{penghuni.pasanganNoHp ? <Telepon nomor={penghuni.pasanganNoHp} /> : kosong}</Baris>
              </Kelompok>
            )}

            <Kelompok id="darurat" judul="Kontak darurat" ikon="telepon" dua={!penghuni.pasanganNama}>
              <Baris label="Nama">{penghuni.kontakDaruratNama}</Baris>
              <Baris label="Hubungan">{penghuni.kontakDaruratHubungan ?? kosong}</Baris>
              <Baris label="Nomor HP">
                <Telepon nomor={penghuni.kontakDaruratHp} />
              </Baris>
            </Kelompok>
          </div>

          <div className="-mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-redup">
              Data di atas diisi pengelola kos. Ada yang keliru atau berubah?{" "}
              {!linkPerbaikan && "Sampaikan ke pengelola agar diperbaiki."}
            </p>
            {linkPerbaikan && (
              <a
                href={linkPerbaikan}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonStyles({ variant: "secondary", className: "shrink-0" })}
              >
                Minta perbaikan lewat WhatsApp
              </a>
            )}
          </div>
        </>
      )}

      <section aria-labelledby="akun" className="flex flex-col gap-2.5">
        <h2 id="akun" className="font-display text-xl">
          Akun
        </h2>
        <div className="divide-y divide-garis overflow-hidden rounded-[20px] border border-garis bg-permukaan">
          {/* Dilipat: jarang dipakai, dan form terbuka membuat halaman penuh kolom kosong. */}
          <details className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 hover:bg-latar focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
              <span className="flex min-w-0 items-center gap-3">
                <Ikon nama="kunci" />
                <span>
                  <span className="block font-semibold">Ganti password</span>
                  <span className="block text-sm text-redup">Masukkan password lama, lalu password baru.</span>
                </span>
              </span>
              <span className="shrink-0 text-sm font-semibold text-brand">
                <span className="group-open:hidden">Ubah</span>
                <span className="hidden group-open:inline">Tutup</span>
              </span>
            </summary>
            <div className="border-t border-garis px-4 pt-4 pb-5">
              <FormGantiPassword />
            </div>
          </details>
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <span>
              <span className="block font-semibold">Keluar dari akun</span>
              <span className="block text-sm text-redup">Kamu perlu masuk lagi untuk membuka tagihan.</span>
            </span>
            <LogoutButton />
          </div>
        </div>
      </section>
    </HalamanPenghuni>
  );
}
