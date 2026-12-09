import type { JenisKomplain, StatusKomplain } from "@prisma/client";
import { z } from "zod";

import type { NadaStatus } from "@/components/ui/Chip";

export const JENIS_KOMPLAIN = ["KAMAR", "UMUM"] as const satisfies readonly JenisKomplain[];
/** Urutan penanganan. Status hanya boleh maju (ASUMSI, lihat TASKS.md 1.4.4). */
export const STATUS_KOMPLAIN = ["DITERIMA", "DIPROSES", "SELESAI"] as const satisfies readonly StatusKomplain[];

export const JENIS_KOMPLAIN_LABEL: Record<JenisKomplain, string> = {
  KAMAR: "Fasilitas kamar",
  UMUM: "Area bersama",
};
export const STATUS_KOMPLAIN_LABEL: Record<StatusKomplain, string> = {
  DITERIMA: "Diterima",
  DIPROSES: "Diproses",
  SELESAI: "Selesai",
};
/** DESIGN.md §6.3 */
export const NADA_KOMPLAIN: Record<StatusKomplain, NadaStatus> = {
  DITERIMA: "netral",
  DIPROSES: "warn",
  SELESAI: "ok",
};

export const FORMAT_FOTO_KOMPLAIN = ["jpg", "png", "webp"] as const;
export const FOTO_KOMPLAIN_MAKS = 3;

/** Status yang boleh dipilih dari status sekarang: hanya yang sesudahnya. */
export function statusBerikutnya(sekarang: StatusKomplain): StatusKomplain[] {
  return STATUS_KOMPLAIN.slice(STATUS_KOMPLAIN.indexOf(sekarang) + 1);
}

export const komplainIdSchema = z.string().regex(/^[a-z0-9]{1,40}$/);

export const buatKomplainSchema = z.object({
  jenis: z.enum(JENIS_KOMPLAIN, "Pilih jenis komplain"),
  judul: z
    .string()
    .trim()
    .min(5, "Judul minimal 5 karakter")
    .max(100, "Judul maksimal 100 karakter"),
  deskripsi: z
    .string()
    .trim()
    .min(10, "Ceritakan masalahnya minimal 10 karakter")
    .max(1000, "Deskripsi maksimal 1000 karakter"),
});

export const ubahStatusKomplainSchema = z
  .object({
    komplainId: komplainIdSchema,
    statusLama: z.enum(STATUS_KOMPLAIN),
    statusBaru: z.enum(STATUS_KOMPLAIN, "Pilih status baru"),
    catatan: z
      .string()
      .trim()
      .max(300, "Catatan maksimal 300 karakter")
      .transform((v) => v || null),
  })
  .refine((d) => statusBerikutnya(d.statusLama).includes(d.statusBaru), {
    path: ["statusBaru"],
    message: "Status hanya bisa dilanjutkan, tidak bisa dikembalikan",
  });
