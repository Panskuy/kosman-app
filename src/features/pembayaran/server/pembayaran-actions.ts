"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { transaksi } from "@/server/db/transaksi";
import { log } from "@/server/log";
import { cobaAmbilJatah, PESAN_TERLALU_SERING } from "@/server/rate-limit";
import { hapusFile, simpanFile, validasiUpload } from "@/server/storage";
import type { ActionResult } from "@/types/action-result";

import { tautanTagihan } from "../pengingat";
import { hariIniWib, labelPeriode } from "../periode";
import {
  FORMAT_BUKTI,
  terbitkanSchema,
  tolakSchema,
  unggahBuktiSchema,
  verifikasiSchema,
} from "../schemas/pembayaran-schema";
import { terbitkanTagihanPeriode } from "./terbitkan-tagihan";

/** Kode kategori sistem untuk pemasukan sewa (prisma/seed.ts). */
const KODE_KATEGORI_SEWA = "SEWA";
const SUDAH_DIPROSES = "Pembayaran ini sudah diproses. Muat ulang halaman untuk melihat status terbaru.";

/** Error yang sengaja dilempar dari dalam transaksi agar transaksi dibatalkan. */
class Gagal extends Error {}

function pesanError(error: unknown, kejadian: string): string {
  if (error instanceof Gagal) return error.message;
  log.error(kejadian, error);
  return "Gagal menyimpan. Coba lagi.";
}

function segarkan() {
  revalidatePath("/admin/pembayaran", "layout");
  revalidatePath("/penghuni", "layout");
  revalidatePath("/admin/dashboard"); // status bayar di ubin kamar
}

// ---------------------------------------------------------------------------
// Pemilik: terbitkan tagihan bulanan
// ---------------------------------------------------------------------------

export async function terbitkanTagihan(
  _prev: ActionResult<{ dibuat: number }> | null,
  formData: FormData,
): Promise<ActionResult<{ dibuat: number }>> {
  await requirePermission({ tagihan: ["create"] });

  const parsed = terbitkanSchema().safeParse({ periode: formData.get("periode") });
  if (!parsed.success) {
    return { ok: false, error: "Pilih periode tagihan.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const periode = parsed.data.periode;

  let dibuat: number;
  try {
    ({ dibuat } = await terbitkanTagihanPeriode(periode));
  } catch (error) {
    return { ok: false, error: pesanError(error, "terbitkanTagihan gagal") };
  }

  segarkan();
  const label = labelPeriode(periode);
  return {
    ok: true,
    data: { dibuat },
    message:
      dibuat === 0
        ? `Tidak ada tagihan baru. Semua penghuni aktif sudah punya tagihan ${label}.`
        : `${dibuat} tagihan ${label} diterbitkan.`,
  };
}

// ---------------------------------------------------------------------------
// Penghuni: unggah bukti bayar
// ---------------------------------------------------------------------------

export async function unggahBuktiBayar(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const session = await requirePermission({ tagihan: ["pay"] });
  if (!cobaAmbilJatah("upload", session.user.id)) return { ok: false, error: PESAN_TERLALU_SERING };

  const parsed = unggahBuktiSchema.safeParse({ tagihanId: formData.get("tagihanId") });
  if (!parsed.success) return { ok: false, error: "Permintaan tidak valid. Muat ulang halaman." };

  // Cegah IDOR: tagihan selalu dibatasi ke penghuni yang sedang login, bukan dari input saja.
  const milikSendiri = { id: parsed.data.tagihanId, penghuni: { userId: session.user.id } };
  const tagihan = await prisma.tagihan.findFirst({
    where: milikSendiri,
    select: { id: true, status: true, nominal: true },
  });
  if (!tagihan) return { ok: false, error: "Tagihan tidak ditemukan." };
  if (tagihan.status === "LUNAS") return { ok: false, error: "Tagihan ini sudah lunas." };
  if (tagihan.status === "MENUNGGU_VERIFIKASI") {
    return { ok: false, error: "Bukti untuk tagihan ini sudah dikirim dan sedang diperiksa pemilik." };
  }

  const upload = await validasiUpload(formData.get("bukti"), FORMAT_BUKTI);
  if (!upload.ok) return { ok: false, error: upload.error, fieldErrors: { bukti: [upload.error] } };

  const key = await simpanFile({ bytes: upload.bytes, ext: upload.ext, visibilitas: "privat", folder: "bukti-bayar" });

  try {
    await transaksi(async (tx) => {
      // Syarat status lama: dua kiriman bersamaan tidak bisa sama-sama tercatat.
      const { count } = await tx.tagihan.updateMany({
        where: { ...milikSendiri, status: "BELUM_BAYAR" },
        data: { status: "MENUNGGU_VERIFIKASI" },
      });
      if (count !== 1) throw new Gagal("Bukti untuk tagihan ini sudah dikirim. Muat ulang halaman.");

      await tx.pembayaran.create({
        data: { tagihanId: tagihan.id, nominal: tagihan.nominal, buktiPath: key },
        select: { id: true },
      });

      // Pengingat H-3 untuk tagihan ini tidak perlu tampil lagi setelah bukti dikirim.
      await tx.notifikasi.updateMany({
        where: {
          userId: session.user.id,
          tipe: "PENGINGAT_TAGIHAN",
          tautan: tautanTagihan(tagihan.id),
          dibacaPada: null,
        },
        data: { dibacaPada: new Date() },
      });
    });
  } catch (error) {
    // Bukti transfer adalah data pribadi: jangan tertinggal tanpa data pembayaran.
    await hapusFile(key).catch((e) => log.error("hapus bukti bayar gagal", e, { tagihanId: tagihan.id }));
    return { ok: false, error: pesanError(error, "unggahBuktiBayar gagal") };
  }

  segarkan();
  return { ok: true, data: undefined, message: "Bukti terkirim. Pemilik akan memeriksanya." };
}

// ---------------------------------------------------------------------------
// Pemilik: terima atau tolak bukti bayar
// ---------------------------------------------------------------------------

export async function terimaPembayaran(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const session = await requirePermission({ tagihan: ["verify"] });

  const parsed = verifikasiSchema.safeParse({ pembayaranId: formData.get("pembayaranId") });
  if (!parsed.success) return { ok: false, error: "Permintaan tidak valid. Muat ulang halaman." };
  const { pembayaranId } = parsed.data;

  try {
    await transaksi(async (tx) => {
      const sekarang = new Date();
      const { count } = await tx.pembayaran.updateMany({
        where: { id: pembayaranId, status: "MENUNGGU" },
        data: { status: "DITERIMA", diverifikasiOlehId: session.user.id, diverifikasiPada: sekarang },
      });
      if (count !== 1) throw new Gagal(SUDAH_DIPROSES);

      const pembayaran = await tx.pembayaran.findUniqueOrThrow({
        where: { id: pembayaranId },
        select: {
          nominal: true,
          tagihanId: true,
          tagihan: { select: { tahun: true, bulan: true, penghuni: { select: { kamar: { select: { nomor: true } } } } } },
        },
      });

      // Status lunas HANYA lewat verifikasi ini (aturan bisnis charter).
      const lunas = await tx.tagihan.updateMany({
        where: { id: pembayaran.tagihanId, status: "MENUNGGU_VERIFIKASI" },
        data: { status: "LUNAS" },
      });
      if (lunas.count !== 1) throw new Gagal(SUDAH_DIPROSES);

      const kategori = await tx.kategoriKeuangan.findUnique({
        where: { kode: KODE_KATEGORI_SEWA },
        select: { id: true },
      });
      if (!kategori) {
        log.error("kategori keuangan SEWA tidak ada (jalankan db:seed)");
        throw new Gagal('Kategori keuangan "Sewa Bulanan" belum tersedia. Hubungi pengembang aplikasi.');
      }

      const { tahun, bulan, penghuni } = pembayaran.tagihan;
      const kamar = penghuni.kamar ? `kamar ${penghuni.kamar.nomor}, ` : "";
      await tx.transaksiKeuangan.create({
        data: {
          jenis: "PEMASUKAN",
          nominal: pembayaran.nominal,
          tanggal: hariIniWib(sekarang),
          keterangan: `Sewa ${kamar}${labelPeriode({ tahun, bulan })}`,
          kategoriId: kategori.id,
          dicatatOlehId: session.user.id,
          pembayaranId,
        },
        select: { id: true },
      });
    });
  } catch (error) {
    return { ok: false, error: pesanError(error, "terimaPembayaran gagal") };
  }

  segarkan();
  return { ok: true, data: undefined, message: "Pembayaran diterima. Tagihan kini Lunas dan tercatat sebagai pemasukan sewa." };
}

export async function tolakPembayaran(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const session = await requirePermission({ tagihan: ["verify"] });

  const parsed = tolakSchema.safeParse({
    pembayaranId: formData.get("pembayaranId"),
    alasan: formData.get("alasan"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Periksa kembali isian.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const { pembayaranId, alasan } = parsed.data;

  try {
    await transaksi(async (tx) => {
      const { count } = await tx.pembayaran.updateMany({
        where: { id: pembayaranId, status: "MENUNGGU" },
        data: {
          status: "DITOLAK",
          alasanPenolakan: alasan,
          diverifikasiOlehId: session.user.id,
          diverifikasiPada: new Date(),
        },
      });
      if (count !== 1) throw new Gagal(SUDAH_DIPROSES);

      const { tagihanId } = await tx.pembayaran.findUniqueOrThrow({
        where: { id: pembayaranId },
        select: { tagihanId: true },
      });
      // Penghuni bisa mengunggah bukti baru. Bukti lama disimpan sebagai riwayat.
      const kembali = await tx.tagihan.updateMany({
        where: { id: tagihanId, status: "MENUNGGU_VERIFIKASI" },
        data: { status: "BELUM_BAYAR" },
      });
      if (kembali.count !== 1) throw new Gagal(SUDAH_DIPROSES);
    });
  } catch (error) {
    return { ok: false, error: pesanError(error, "tolakPembayaran gagal") };
  }

  segarkan();
  return { ok: true, data: undefined, message: "Bukti ditolak. Penghuni bisa mengunggah bukti baru." };
}
