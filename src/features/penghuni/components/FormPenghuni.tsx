"use client";

import type { JenisIdentitas, JenisKelamin } from "@prisma/client";
import Link from "next/link";
import { startTransition, useActionState, useState } from "react";

import { InfoLoginSalin } from "@/components/shared/InfoLoginSalin";
import { PasswordBaruField } from "@/components/shared/PasswordBaruField";
import { Button, buttonStyles } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { PilihanTombol } from "@/components/ui/PilihanTombol";
import { Select } from "@/components/ui/Select";
import { formatRupiah } from "@/lib/format";
import { perkecilFoto } from "@/lib/perkecil-foto";
import type { ActionResult } from "@/types/action-result";

import { PASSWORD_MIN } from "@/features/auth/schemas/pengguna-schema";

import {
  JENIS_IDENTITAS,
  JENIS_IDENTITAS_LABEL,
  JENIS_KELAMIN,
  JENIS_KELAMIN_LABEL,
} from "../schemas/penghuni-schema";
import type { AkunPenghuniBaru } from "../server/penghuni-actions";

const UKURAN_MAKS = 5 * 1024 * 1024;

type Kamar = { id: string; nomor: string; status: "KOSONG" | "TERBOOKING" | "TERISI"; harga: number };

type DataAwal = {
  id: string;
  noHp: string;
  jenisIdentitas: JenisIdentitas;
  /** null untuk penghuni yang didaftarkan sebelum kolom ini ada. */
  jenisKelamin: JenisKelamin | null;
  kontakDaruratNama: string;
  kontakDaruratHp: string;
  kontakDaruratHubungan: string | null;
  tanggalMasuk: string; // YYYY-MM-DD
  pasanganNama: string | null;
  pasanganNoHp: string | null;
  pasanganJenisKelamin: JenisKelamin | null;
};

type Hasil = ActionResult<AkunPenghuniBaru | void>;

type Props = {
  batalHref: string;
  /** Tanggal hari ini (WIB) dari server, untuk nilai awal tanggal masuk. */
  hariIni: string;
} & (
  | {
      mode: "tambah";
      action: (prev: ActionResult<AkunPenghuniBaru> | null, formData: FormData) => Promise<ActionResult<AkunPenghuniBaru>>;
      kamar: Kamar[];
    }
  | { mode: "ubah"; action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>; penghuni: DataAwal }
);

/** Kotak unggah file identitas (DESIGN.md: kotak putus-putus, input file disembunyikan). */
function KotakUnggah({
  nama,
  judul,
  opsional,
  petunjuk,
  pilihLabel,
  error,
  disabled,
  onPilih,
}: {
  nama: string;
  judul: string;
  opsional?: boolean;
  petunjuk: string;
  pilihLabel: string;
  error?: string;
  disabled: boolean;
  onPilih: () => void;
}) {
  const [namaFile, setNamaFile] = useState<string>();
  return (
    <div className="flex flex-col gap-1.5">
      <span id={`${nama}-judul`} className="text-sm font-semibold text-tinta">
        {judul}
        {opsional && <span className="font-normal text-redup"> (opsional)</span>}
      </span>
      <label
        htmlFor={nama}
        className="flex cursor-pointer flex-col gap-1 rounded-[10px] border border-dashed border-garis-input bg-latar px-4 py-3.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand"
      >
        <span className="font-semibold break-all">{namaFile ?? pilihLabel}</span>
        <span id={`${nama}-info`} className="text-sm text-redup">
          {namaFile ? "Ketuk untuk ganti file." : petunjuk}
        </span>
        <input
          id={nama}
          name={nama}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={(e) => {
            onPilih();
            setNamaFile(e.currentTarget.files?.[0]?.name);
          }}
          aria-labelledby={`${nama}-judul`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${nama}-error` : `${nama}-info`}
          disabled={disabled}
          className="sr-only"
        />
      </label>
      {error && <FieldError id={`${nama}-error`} message={error} />}
    </div>
  );
}

const PETUNJUK_FILE = "JPG, PNG, WebP, atau PDF, maksimal 5 MB. Hanya pemilik yang bisa melihat file ini.";

/**
 * Satu bagian form. Di layar lebar judul dan keterangan di kiri, isian di kanan,
 * agar form memakai lebar layar dan tidak memanjang ke bawah.
 */
function Bagian({
  id,
  judul,
  keterangan,
  children,
}: {
  id: string;
  judul: string;
  keterangan?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      role="group"
      aria-labelledby={`${id}-judul`}
      className="grid gap-4 py-6 first:pt-0 last:pb-0 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:gap-10"
    >
      <div>
        <h2 id={`${id}-judul`} className="font-sans text-base font-semibold">
          {judul}
        </h2>
        {keterangan && <p className="mt-1 text-sm text-redup">{keterangan}</p>}
      </div>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </section>
  );
}

/** Sama dengan hariJatuhTempoDari di server; hanya untuk ditampilkan. */
function jatuhTempo(tanggal: string): number | null {
  const hari = Number(tanggal.slice(8, 10));
  return hari >= 1 ? Math.min(hari, 28) : null;
}

export function FormPenghuni(props: Props) {
  // Kedua action dipakai dengan bentuk yang sama; hanya "tambah" yang mengembalikan data akun.
  const [state, formAction, pending] = useActionState(
    props.action as (prev: Hasil | null, formData: FormData) => Promise<Hasil>,
    null,
  );
  const awal = props.mode === "ubah" ? props.penghuni : undefined;
  const [akun, setAkun] = useState({ name: "", password: "" });
  const [tanggalMasuk, setTanggalMasuk] = useState(awal?.tanggalMasuk ?? props.hariIni);
  const [jenis, setJenis] = useState<JenisIdentitas | "">(awal?.jenisIdentitas ?? "");
  const [kelamin, setKelamin] = useState<JenisKelamin | "">(awal?.jenisKelamin ?? "");
  const [kelaminPasangan, setKelaminPasangan] = useState<JenisKelamin | "">(awal?.pasanganJenisKelamin ?? "");
  const [errorUkuran, setErrorUkuran] = useState<{ fotoIdentitas?: string; fotoPasangan?: string }>({});
  const [menyiapkan, setMenyiapkan] = useState(false);
  const sibuk = pending || menyiapkan;
  const [adaPasangan, setAdaPasangan] = useState(Boolean(awal?.pasanganNama));
  // Saat mengubah, KTP pasangan lama tetap dipakai jika tidak diganti.
  const adaKtpPasanganLama = Boolean(awal?.pasanganNama);
  const [pasanganNama, setPasanganNama] = useState(awal?.pasanganNama ?? "");
  const opsiKelamin = JENIS_KELAMIN.map((k) => ({ nilai: k, label: JENIS_KELAMIN_LABEL[k] }));

  const err = state && !state.ok ? state.fieldErrors : undefined;
  const hariTempo = jatuhTempo(tanggalMasuk);

  // Berhasil mendaftarkan: tampilkan data login sekali, untuk diteruskan ke penghuni (mis. lewat WhatsApp).
  if (props.mode === "tambah" && state?.ok && state.data) {
    return (
      <div className="flex flex-col gap-5">
        <p role="status" className="rounded-[10px] bg-ok-soft px-3 py-2.5 text-sm text-ok">
          <strong>{akun.name}</strong> terdaftar sebagai penghuni dan kamarnya kini Terisi.
        </p>
        <p className="text-sm">Kirim data login ini ke penghuni. Password tidak bisa dilihat lagi setelah halaman ini ditutup.</p>
        <InfoLoginSalin email={state.data.email} password={akun.password} />
        <div className="flex flex-wrap gap-3">
          <Link href={`/admin/penghuni/${state.data.id}`} className={buttonStyles()}>
            Lihat data penghuni
          </Link>
          {/* Muat ulang agar form, file pilihan, dan daftar kamar tersedia mulai dari awal. */}
          <Button variant="secondary" onClick={() => window.location.reload()}>
            Daftarkan penghuni lain
          </Button>
        </div>
      </div>
    );
  }

  const attr = (nama: string) => ({
    id: nama,
    name: nama,
    "aria-invalid": err?.[nama] ? true : undefined,
    "aria-describedby": err?.[nama] ? `${nama}-error` : undefined,
    disabled: pending,
  });

  const kolomTanggalMasuk = (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="tanggalMasuk">Tanggal masuk</Label>
      <Input
        {...attr("tanggalMasuk")}
        type="date"
        value={tanggalMasuk}
        onChange={(e) => setTanggalMasuk(e.target.value)}
        aria-describedby={err?.tanggalMasuk ? "tanggalMasuk-error" : "tanggalMasuk-info"}
        required
      />
      {err?.tanggalMasuk ? (
        <FieldError id="tanggalMasuk-error" message={err.tanggalMasuk[0]} />
      ) : (
        <p id="tanggalMasuk-info" className="text-sm text-redup">
          {hariTempo ? `Jatuh tempo bayar tiap tanggal ${hariTempo}.` : "Menentukan tanggal jatuh tempo."}
        </p>
      )}
    </div>
  );

  return (
    <form
      noValidate
      // Dikirim manual (bukan prop action) agar isian, termasuk file yang dipilih,
      // tidak di-reset React saat server mengembalikan error.
      onSubmit={async (e) => {
        e.preventDefault();
        if (sibuk) return;
        const fd = new FormData(e.currentTarget);
        setMenyiapkan(true);
        for (const nama of ["fotoIdentitas", "fotoPasangan"]) {
          const file = fd.get(nama);
          if (file instanceof File && file.size > 0) fd.set(nama, await perkecilFoto(file));
        }
        setMenyiapkan(false);
        const terlaluBesar = (nama: string) => {
          const file = fd.get(nama);
          return file instanceof File && file.size > UKURAN_MAKS ? "Ukuran file maksimal 5 MB." : undefined;
        };
        const ukuran = { fotoIdentitas: terlaluBesar("fotoIdentitas"), fotoPasangan: terlaluBesar("fotoPasangan") };
        if (ukuran.fotoIdentitas || ukuran.fotoPasangan) {
          setErrorUkuran(ukuran);
          return;
        }
        startTransition(() => formAction(fd));
      }}
      className="flex flex-col gap-6"
    >
      {state && !state.ok && (
        <p role="alert" className="rounded-[10px] bg-danger-soft px-3 py-2.5 text-sm text-danger">
          {state.error}
        </p>
      )}
      {awal && <input type="hidden" name="penghuniId" value={awal.id} />}

      <div className="flex flex-col divide-y divide-garis">
        {props.mode === "tambah" && (
          <Bagian
            id="akun"
            judul="Akun login"
            keterangan="Dipakai penghuni untuk masuk ke aplikasi: melihat tagihan, mengunggah bukti bayar, dan membuat komplain."
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="name">Nama lengkap (sesuai identitas)</Label>
                <Input
                  {...attr("name")}
                  autoComplete="off"
                  value={akun.name}
                  onChange={(e) => setAkun((v) => ({ ...v, name: e.target.value }))}
                  required
                />
                <FieldError id="name-error" message={err?.name?.[0]} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  {...attr("email")}
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="email@contoh.com"
                  required
                />
                <FieldError id="email-error" message={err?.email?.[0]} />
              </div>
              <PasswordBaruField
                id="password"
                label="Password awal"
                panjangMin={PASSWORD_MIN}
                value={akun.password}
                onChange={(password) => setAkun((v) => ({ ...v, password }))}
                error={err?.password?.[0]}
                disabled={pending}
              />
            </div>
          </Bagian>
        )}

        {props.mode === "tambah" ? (
          <Bagian id="kamar" judul="Kamar" keterangan="Status kamar otomatis menjadi Terisi setelah disimpan.">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="kamarId">Kamar</Label>
                <Select {...attr("kamarId")} defaultValue="" required>
                  <option value="" disabled>
                    Pilih kamar
                  </option>
                  {props.kamar.map((k) => (
                    <option key={k.id} value={k.id}>
                      Kamar {k.nomor} · {formatRupiah(k.harga)}
                      {k.status === "TERBOOKING" ? " · terbooking" : ""}
                    </option>
                  ))}
                </Select>
                <FieldError id="kamarId-error" message={err?.kamarId?.[0]} />
              </div>
              {kolomTanggalMasuk}
            </div>
          </Bagian>
        ) : (
          <Bagian id="sewa" judul="Sewa" keterangan="Kamar diubah lewat tombol Pindah kamar di halaman penghuni.">
            <div className="grid gap-4 md:grid-cols-2">{kolomTanggalMasuk}</div>
          </Bagian>
        )}

        <Bagian
          id="identitas"
          judul="Kontak dan identitas"
          keterangan="Foto identitas disimpan privat dan hanya bisa dilihat pemilik."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="noHp">Nomor HP aktif</Label>
              <Input
                {...attr("noHp")}
                type="tel"
                inputMode="tel"
                autoComplete="off"
                placeholder="08xxxxxxxxxx"
                defaultValue={awal?.noHp}
                required
              />
              <FieldError id="noHp-error" message={err?.noHp?.[0]} />
            </div>

            <PilihanTombol
              id="jenisKelamin"
              judul="Jenis kelamin"
              opsi={opsiKelamin}
              nilai={kelamin}
              onPilih={setKelamin}
              error={err?.jenisKelamin?.[0]}
              disabled={pending}
            />

            <PilihanTombol
              id="jenisIdentitas"
              judul="Jenis identitas"
              opsi={JENIS_IDENTITAS.map((j) => ({ nilai: j, label: JENIS_IDENTITAS_LABEL[j] }))}
              nilai={jenis}
              onPilih={setJenis}
              error={err?.jenisIdentitas?.[0]}
              disabled={pending}
            />
          </div>

          <KotakUnggah
            nama="fotoIdentitas"
            judul={props.mode === "ubah" ? "Ganti foto identitas" : "Foto identitas"}
            opsional={props.mode === "ubah"}
            pilihLabel="Pilih file KTP atau KTM"
            petunjuk={`${PETUNJUK_FILE}${props.mode === "ubah" ? " Kosongkan jika tidak diganti." : ""}`}
            error={errorUkuran.fotoIdentitas ?? err?.fotoIdentitas?.[0]}
            disabled={pending}
            onPilih={() => setErrorUkuran((u) => ({ ...u, fotoIdentitas: undefined }))}
          />
        </Bagian>

        <Bagian
          id="pasangan"
          judul="Penghuni sekamar"
          keterangan="Satu kamar hanya boleh diisi 2 orang jika suami-istri. Buku nikah cukup diperiksa langsung. Tagihan tetap atas nama penghuni ini."
        >
          <label className="flex min-h-11 cursor-pointer items-center gap-3 self-start">
            <input
              type="checkbox"
              name="adaPasangan"
              value="1"
              checked={adaPasangan}
              onChange={(e) => setAdaPasangan(e.target.checked)}
              disabled={pending}
              className="size-4 accent-brand"
            />
            <span className="font-semibold">Tinggal bersama pasangan (suami/istri)</span>
          </label>

          {adaPasangan && (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="pasanganNama">Nama pasangan</Label>
                  <Input
                    {...attr("pasanganNama")}
                    autoComplete="off"
                    value={pasanganNama}
                    onChange={(e) => setPasanganNama(e.target.value)}
                    required
                  />
                  <FieldError id="pasanganNama-error" message={err?.pasanganNama?.[0]} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="pasanganNoHp">Nomor HP pasangan</Label>
                  <Input
                    {...attr("pasanganNoHp")}
                    type="tel"
                    inputMode="tel"
                    autoComplete="off"
                    placeholder="08xxxxxxxxxx"
                    defaultValue={awal?.pasanganNoHp ?? ""}
                    required
                  />
                  <FieldError id="pasanganNoHp-error" message={err?.pasanganNoHp?.[0]} />
                </div>
                <PilihanTombol
                  id="pasanganJenisKelamin"
                  judul="Jenis kelamin pasangan"
                  opsi={opsiKelamin}
                  nilai={kelaminPasangan}
                  onPilih={setKelaminPasangan}
                  error={err?.pasanganJenisKelamin?.[0]}
                  disabled={pending}
                />
              </div>
              <KotakUnggah
                nama="fotoPasangan"
                judul={adaKtpPasanganLama ? "Ganti KTP pasangan" : "KTP pasangan"}
                opsional={adaKtpPasanganLama}
                pilihLabel="Pilih file KTP pasangan"
                petunjuk={`${PETUNJUK_FILE}${adaKtpPasanganLama ? " Kosongkan jika tidak diganti." : ""}`}
                error={errorUkuran.fotoPasangan ?? err?.fotoPasangan?.[0]}
                disabled={pending}
                onPilih={() => setErrorUkuran((u) => ({ ...u, fotoPasangan: undefined }))}
              />
            </>
          )}
          {props.mode === "ubah" && adaKtpPasanganLama && !adaPasangan && (
            <p role="status" className="rounded-[10px] bg-warn-soft px-3 py-2.5 text-sm text-warn">
              Data dan KTP pasangan akan dihapus saat disimpan.
            </p>
          )}
        </Bagian>

        <Bagian id="darurat" judul="Kontak darurat" keterangan="Dihubungi jika terjadi sesuatu pada penghuni. Harus orang lain, bukan penghuni sendiri.">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="kontakDaruratNama">Nama</Label>
              <Input {...attr("kontakDaruratNama")} autoComplete="off" defaultValue={awal?.kontakDaruratNama} required />
              <FieldError id="kontakDaruratNama-error" message={err?.kontakDaruratNama?.[0]} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="kontakDaruratHp">Nomor HP</Label>
              <Input
                {...attr("kontakDaruratHp")}
                type="tel"
                inputMode="tel"
                autoComplete="off"
                placeholder="08xxxxxxxxxx"
                defaultValue={awal?.kontakDaruratHp}
                required
              />
              <FieldError id="kontakDaruratHp-error" message={err?.kontakDaruratHp?.[0]} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="kontakDaruratHubungan">Hubungan</Label>
              <Input
                {...attr("kontakDaruratHubungan")}
                autoComplete="off"
                placeholder="mis. Orang tua"
                defaultValue={awal?.kontakDaruratHubungan ?? ""}
                required
              />
              <FieldError id="kontakDaruratHubungan-error" message={err?.kontakDaruratHubungan?.[0]} />
            </div>
          </div>
        </Bagian>
      </div>

      <div className="flex flex-wrap justify-end gap-3 border-t border-garis pt-5">
        <Link href={props.batalHref} className={buttonStyles({ variant: "secondary" })}>
          Batal
        </Link>
        <Button type="submit" disabled={sibuk}>
          {menyiapkan ? "Menyiapkan foto..." : pending ? "Menyimpan..." : props.mode === "ubah" ? "Simpan perubahan" : "Simpan penghuni"}
        </Button>
      </div>
    </form>
  );
}
