import type { Metadata } from "next";

import { PelatKamar } from "@/components/ui/PelatKamar";
import { buttonStyles } from "@/components/ui/Button";
import { env } from "@/config/env";
import { FormGantiPassword } from "@/features/auth/components/FormGantiPassword";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { formatUkuran, TIPE_KAMAR_LABEL } from "@/features/kamar/schemas/kamar-schema";
import { JENIS_IDENTITAS_LABEL, JENIS_KELAMIN_LABEL } from "@/features/penghuni/schemas/penghuni-schema";
import { ambilProfilSaya } from "@/features/penghuni/server/penghuni-queries";
import { formatRupiah, formatTanggalPanjang } from "@/lib/format";
import { linkWa } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Profil" };

/** Satu kelompok data: judul di atas, baris label dan isi di dalam kartu. */
function Kelompok({ id, judul, children }: { id: string; judul: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2.5">
      <h2 id={id} className="font-display text-xl">
        {judul}
      </h2>
      <dl className="divide-y divide-garis overflow-hidden rounded-[14px] border border-garis bg-permukaan">
        {children}
      </dl>
    </section>
  );
}

function Baris({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 px-4 py-3 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-sm text-redup">{label}</dt>
      <dd className="font-semibold break-words">{children}</dd>
    </div>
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
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[26px] leading-8 break-words">{user.name}</h1>
          <p className="mt-1 text-sm text-redup">
            {penghuni ? `Penghuni sejak ${formatTanggalPanjang(penghuni.tanggalMasuk)}` : "Akun penghuni"}
          </p>
        </div>
        {kamar && <PelatKamar nomor={kamar.nomor} ukuran="besar" />}
      </header>

      {!penghuni ? (
        <p className="rounded-[14px] border border-garis bg-permukaan p-4">
          Data hunian kamu belum dilengkapi pengelola kos. Kamar, sewa, dan kontak darurat akan tampil di sini setelah
          dicatat.
        </p>
      ) : (
        <>
          <Kelompok id="kamar-sewa" judul="Kamar dan sewa">
            {kamar ? (
              <>
                <Baris label="Kamar">
                  Kamar {kamar.nomor} · {TIPE_KAMAR_LABEL[kamar.tipe]}
                </Baris>
                <Baris label="Ukuran">{ukuran ?? kosong}</Baris>
                <Baris label="Sewa per bulan">{formatRupiah(kamar.harga)}</Baris>
              </>
            ) : (
              <Baris label="Kamar">
                <span className="font-normal text-redup">Belum ada kamar yang tercatat untuk kamu.</span>
              </Baris>
            )}
            <Baris label="Tanggal masuk">{formatTanggalPanjang(penghuni.tanggalMasuk)}</Baris>
            <Baris label="Jatuh tempo bayar">Tiap tanggal {penghuni.hariJatuhTempo}</Baris>
          </Kelompok>

          <Kelompok id="data-diri" judul="Data diri">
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

          {penghuni.pasanganNama && (
            <Kelompok id="pasangan" judul="Pasangan sekamar">
              <Baris label="Nama">{penghuni.pasanganNama}</Baris>
              <Baris label="Jenis kelamin">
                {penghuni.pasanganJenisKelamin ? JENIS_KELAMIN_LABEL[penghuni.pasanganJenisKelamin] : kosong}
              </Baris>
              <Baris label="Nomor HP">{penghuni.pasanganNoHp ?? kosong}</Baris>
            </Kelompok>
          )}

          <Kelompok id="darurat" judul="Kontak darurat">
            <Baris label="Nama">{penghuni.kontakDaruratNama}</Baris>
            <Baris label="Hubungan">{penghuni.kontakDaruratHubungan ?? kosong}</Baris>
            <Baris label="Nomor HP">{penghuni.kontakDaruratHp}</Baris>
          </Kelompok>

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
        <div className="divide-y divide-garis overflow-hidden rounded-[14px] border border-garis bg-permukaan">
          {/* Dilipat: jarang dipakai, dan form terbuka membuat halaman penuh kolom kosong. */}
          <details className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 hover:bg-latar focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
              <span>
                <span className="block font-semibold">Ganti password</span>
                <span className="block text-sm text-redup">Masukkan password lama, lalu password baru.</span>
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
    </div>
  );
}
