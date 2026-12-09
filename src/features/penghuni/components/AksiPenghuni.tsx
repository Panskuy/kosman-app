"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Select } from "@/components/ui/Select";
import { formatRupiah } from "@/lib/format";

import { hapusPenghuni, keluarkanPenghuni, pindahKamar } from "../server/penghuni-actions";

type Penghuni = { id: string; nama: string; kamarNomor: string | null };
type Kamar = { id: string; nomor: string; status: string; harga: number };

function PesanSelesai({ pesan, onClose }: { pesan?: string; onClose: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="text-sm">
        {pesan}
      </p>
      <div className="flex justify-end">
        <Button onClick={onClose}>Selesai</Button>
      </div>
    </div>
  );
}

function PesanError({ pesan }: { pesan?: string }) {
  if (!pesan) return null;
  return (
    <p role="alert" className="rounded-md bg-danger-soft px-3 py-2.5 text-sm text-danger">
      {pesan}
    </p>
  );
}

function FormPindah({ penghuni, kamar, onClose }: { penghuni: Penghuni; kamar: Kamar[]; onClose: () => void }) {
  const [state, formAction, pending] = useActionState(pindahKamar, null);
  if (state?.ok) return <PesanSelesai pesan={state.message} onClose={onClose} />;

  if (kamar.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-neutral-600">Tidak ada kamar Kosong atau Terbooking yang bisa dipilih saat ini.</p>
        <div className="flex justify-end">
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    );
  }

  const err = state && !state.ok ? state.fieldErrors?.kamarIdBaru?.[0] : undefined;
  return (
    <form action={formAction} className="flex flex-col gap-5">
      <p className="text-sm text-neutral-600">
        Kamar {penghuni.kamarNomor} otomatis menjadi Kosong, kamar baru menjadi Terisi.
      </p>
      <PesanError pesan={state && !state.ok && !err ? state.error : undefined} />
      <input type="hidden" name="penghuniId" value={penghuni.id} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`kamarBaru-${penghuni.id}`}>Kamar baru</Label>
        <Select
          id={`kamarBaru-${penghuni.id}`}
          name="kamarIdBaru"
          defaultValue=""
          aria-invalid={err ? true : undefined}
          aria-describedby={err ? `kamarBaru-${penghuni.id}-error` : undefined}
          disabled={pending}
        >
          <option value="" disabled>
            Pilih kamar
          </option>
          {kamar.map((k) => (
            <option key={k.id} value={k.id}>
              Kamar {k.nomor} · {formatRupiah(k.harga)}
              {k.status === "TERBOOKING" ? " · terbooking" : ""}
            </option>
          ))}
        </Select>
        <FieldError id={`kamarBaru-${penghuni.id}-error`} message={err} />
      </div>
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Memindahkan..." : "Pindahkan"}
        </Button>
      </div>
    </form>
  );
}

function FormKeluarkan({ penghuni, hariIni, onClose }: { penghuni: Penghuni; hariIni: string; onClose: () => void }) {
  const [state, formAction, pending] = useActionState(keluarkanPenghuni, null);
  const [tanggal, setTanggal] = useState(hariIni);
  if (state?.ok) return <PesanSelesai pesan={state.message} onClose={onClose} />;

  const err = state && !state.ok ? state.fieldErrors?.tanggalKeluar?.[0] : undefined;
  return (
    <form action={formAction} className="flex flex-col gap-5">
      <p className="text-sm text-neutral-600">
        {penghuni.kamarNomor ? `Kamar ${penghuni.kamarNomor} otomatis menjadi Kosong. ` : ""}
        Data dan riwayat {penghuni.nama} tetap tersimpan. Akun loginnya tidak ikut dinonaktifkan; lakukan di menu
        Akun Pengguna jika perlu.
      </p>
      <PesanError pesan={state && !state.ok && !err ? state.error : undefined} />
      <input type="hidden" name="penghuniId" value={penghuni.id} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`tanggalKeluar-${penghuni.id}`}>Tanggal keluar</Label>
        <Input
          id={`tanggalKeluar-${penghuni.id}`}
          name="tanggalKeluar"
          type="date"
          value={tanggal}
          onChange={(e) => setTanggal(e.target.value)}
          aria-invalid={err ? true : undefined}
          aria-describedby={err ? `tanggalKeluar-${penghuni.id}-error` : undefined}
          disabled={pending}
        />
        <FieldError id={`tanggalKeluar-${penghuni.id}-error`} message={err} />
      </div>
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" variant="danger" disabled={pending}>
          {pending ? "Menyimpan..." : "Keluarkan"}
        </Button>
      </div>
    </form>
  );
}

function FormHapus({ penghuni, onClose }: { penghuni: Penghuni; onClose: () => void }) {
  // Berhasil = redirect ke daftar penghuni.
  const [state, formAction, pending] = useActionState(hapusPenghuni, null);
  return (
    <form action={formAction} className="flex flex-col gap-5">
      <p className="text-sm text-neutral-600">
        Data penghuni <strong>{penghuni.nama}</strong> beserta file identitasnya dihapus permanen. Gunakan ini hanya
        untuk data yang salah input. Akun login tidak ikut terhapus.
      </p>
      <PesanError pesan={state && !state.ok ? state.error : undefined} />
      <input type="hidden" name="penghuniId" value={penghuni.id} />
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" variant="danger" disabled={pending}>
          {pending ? "Menghapus..." : "Hapus data"}
        </Button>
      </div>
    </form>
  );
}

type Dibuka = "pindah" | "keluarkan" | "hapus" | null;

export function AksiPenghuni({
  penghuni,
  aktif,
  kamarTersedia,
  hariIni,
  bolehHapus,
}: {
  penghuni: Penghuni;
  aktif: boolean;
  kamarTersedia: Kamar[];
  hariIni: string;
  bolehHapus: boolean;
}) {
  const [dibuka, setDibuka] = useState<Dibuka>(null);
  const tutup = () => setDibuka(null);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {aktif && (
          <>
            <Button variant="secondary" onClick={() => setDibuka("pindah")}>
              Pindah kamar
            </Button>
            <Button variant="secondary" onClick={() => setDibuka("keluarkan")}>
              Keluarkan penghuni
            </Button>
          </>
        )}
        {bolehHapus && (
          <Button variant="danger" onClick={() => setDibuka("hapus")}>
            Hapus data
          </Button>
        )}
      </div>

      <Dialog open={dibuka === "pindah"} onClose={tutup} title={`Pindahkan ${penghuni.nama}`}>
        <FormPindah penghuni={penghuni} kamar={kamarTersedia} onClose={tutup} />
      </Dialog>
      <Dialog open={dibuka === "keluarkan"} onClose={tutup} title={`Keluarkan ${penghuni.nama}?`}>
        <FormKeluarkan penghuni={penghuni} hariIni={hariIni} onClose={tutup} />
      </Dialog>
      <Dialog open={dibuka === "hapus"} onClose={tutup} title={`Hapus data ${penghuni.nama}?`}>
        <FormHapus penghuni={penghuni} onClose={tutup} />
      </Dialog>
    </>
  );
}
