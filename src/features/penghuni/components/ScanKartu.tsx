"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { HasilBacaKartu } from "../ocr-identitas";
import { JENIS_KELAMIN_LABEL } from "../schemas/penghuni-schema";
import { hentikanScan, scanKartu, TIPE_BISA_DISCAN, type TahapScan } from "../scan-kartu";

export type StatusScan =
  | { tahap: "diam" }
  | { tahap: "pdf" }
  | { tahap: "berjalan"; sub: TahapScan; progres: number; percobaan: number }
  | { tahap: "selesai"; hasil: HasilBacaKartu; namaDiisi: boolean; kelaminDiisi: boolean }
  | { tahap: "gagal" };

/** Kolom mana yang benar-benar diisi dari hasil scan (isian admin tidak ditimpa). */
export type DiisiScan = { namaDiisi: boolean; kelaminDiisi?: boolean };

/**
 * Menjalankan scan saat file identitas dipilih. `onHasil` menerapkan hasil ke form
 * dan melaporkan kolom mana yang ikut diisi.
 * Hasil scan file lama dibuang jika admin sudah memilih file lain.
 */
export function useScanKartu(ukuranMaks: number) {
  const [status, setStatus] = useState<StatusScan>({ tahap: "diam" });
  const urutan = useRef(0);

  useEffect(() => hentikanScan, []);

  const mulai = useCallback(
    (file: File | undefined, onHasil: (hasil: HasilBacaKartu) => DiisiScan) => {
      const nomor = ++urutan.current;
      const masihTerbaru = () => nomor === urutan.current;
      if (!file || file.size > ukuranMaks) return setStatus({ tahap: "diam" });
      if (!TIPE_BISA_DISCAN.includes(file.type)) {
        return setStatus({ tahap: file.type === "application/pdf" ? "pdf" : "diam" });
      }
      setStatus({ tahap: "berjalan", sub: "menyiapkan", progres: 0, percobaan: 1 });
      scanKartu(file, (sub, progres, percobaan) => {
        if (masihTerbaru()) setStatus({ tahap: "berjalan", sub, progres, percobaan });
      })
        .then((hasil) => {
          if (!masihTerbaru()) return;
          const { namaDiisi, kelaminDiisi = false } = onHasil(hasil);
          setStatus({ tahap: "selesai", hasil, namaDiisi, kelaminDiisi });
        })
        .catch(() => {
          if (masihTerbaru()) setStatus({ tahap: "gagal" });
        });
    },
    [ukuranMaks],
  );

  return { status, mulai };
}

const KOTAK = "rounded-[10px] px-3 py-2.5 text-sm";

/** Pesan hasil scan di bawah kotak unggah. Hanya peringatan; tidak pernah memblokir simpan. */
export function PesanScan({
  id,
  status,
  wajibKtp,
  denganKelamin,
  keteranganNama,
}: {
  id: string;
  status: StatusScan;
  /** Form punya kolom jenis kelamin: sebutkan hasil bacanya. */
  denganKelamin?: boolean;
  /** KTP pasangan: kartu yang terbaca sebagai KTM diberi peringatan. */
  wajibKtp?: boolean;
  /** Apa yang terjadi pada kolom nama, mis. "Nama lengkap sudah diisi". */
  keteranganNama: (namaDiisi: boolean) => string;
}) {
  let isi: React.ReactNode = null;

  if (status.tahap === "berjalan") {
    const persen = Math.round(status.progres * 100);
    isi = (
      <div className={`${KOTAK} flex flex-col gap-2 bg-latar`}>
        {/* Persentase tidak diumumkan pembaca layar tiap kali berubah; cukup tahapnya. */}
        <span>
          {status.sub === "menyiapkan" ? (
            "Menyiapkan pembaca kartu. Pertama kali bisa sampai beberapa detik."
          ) : (
            <>
              {status.percobaan > 1 ? "Nama belum terbaca, mencoba cara baca lain" : "Membaca tulisan di kartu"}
              <span aria-hidden>, {persen}%</span>
            </>
          )}
        </span>
        <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-garis">
          <span className="block h-full bg-brand" style={{ width: `${status.sub === "membaca" ? persen : 0}%` }} />
        </span>
      </div>
    );
  } else if (status.tahap === "pdf") {
    isi = <p className={`${KOTAK} bg-latar`}>File PDF tidak dibaca otomatis. Isi nama dan jenis identitas secara manual.</p>;
  } else if (status.tahap === "gagal") {
    isi = (
      <p className={`${KOTAK} bg-warn-soft text-warn`}>
        Pembaca kartu tidak bisa dijalankan di browser ini. Isi data secara manual; file tetap bisa disimpan.
      </p>
    );
  } else if (status.tahap === "selesai") {
    const { jenis, nama, kampus, jenisKelamin } = status.hasil;
    let kelamin = "";
    if (denganKelamin) {
      if (jenisKelamin) {
        const label = JENIS_KELAMIN_LABEL[jenisKelamin].toLowerCase();
        kelamin = status.kelaminDiisi
          ? `Jenis kelamin ${label} sudah dipilih.`
          : `Terbaca jenis kelamin ${label}; pilihan yang sudah ada tidak diubah.`;
      } else {
        kelamin =
          jenis === "KTM"
            ? "KTM umumnya tidak mencantumkan jenis kelamin, pilih secara manual."
            : "Jenis kelamin tidak terbaca, pilih secara manual.";
      }
    }
    if (!jenis) {
      isi = (
        <p className={`${KOTAK} bg-warn-soft text-warn`}>
          Foto ini tidak dikenali sebagai KTP atau KTM. Pastikan kartu tegak, terang, dan tidak terpotong, lalu pilih
          ulang. Data tetap bisa diisi manual dan disimpan.
        </p>
      );
    } else if (wajibKtp && jenis !== "KTP") {
      isi = (
        <p className={`${KOTAK} bg-warn-soft text-warn`}>
          Foto ini terbaca sebagai KTM. Untuk pasangan suami-istri gunakan KTP. Periksa lagi file yang dipilih.
        </p>
      );
    } else {
      const kartu = jenis === "KTM" ? `KTM ${kampus ?? ""}`.trim() : "KTP";
      isi = nama ? (
        <p className={`${KOTAK} bg-ok-soft text-ok`}>
          Terbaca: {kartu} atas nama <strong>{nama}</strong>. {keteranganNama(status.namaDiisi)} {kelamin} Cocokkan
          dengan kartu sebelum menyimpan, hasil baca bisa keliru.
        </p>
      ) : (
        <p className={`${KOTAK} bg-warn-soft text-warn`}>
          Terbaca sebagai {kartu}, tapi nama tidak terbaca jelas. Isi nama secara manual, atau pilih foto yang lebih
          terang. {kelamin}
        </p>
      );
    }
  }

  return (
    <div id={id} role="status" aria-live="polite" className="empty:hidden">
      {isi}
    </div>
  );
}
