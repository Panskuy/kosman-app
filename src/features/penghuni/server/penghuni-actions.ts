"use server";

import "server-only";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requirePermission } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { transaksi } from "@/server/db/transaksi";
import { log } from "@/server/log";
import { cobaAmbilJatah, PESAN_TERLALU_SERING } from "@/server/rate-limit";
import { hapusFile, simpanFile, validasiUpload } from "@/server/storage";
import type { EkstensiFile } from "@/server/storage/tipe-file";
import { batalkanAkunLogin, buatAkunLogin } from "@/features/auth/server/akun";
import type { ActionResult } from "@/types/action-result";

import {
  dataPenghuniSchema,
  errorKontakDarurat,
  FORMAT_IDENTITAS,
  hariJatuhTempoDari,
  keluarkanSchema,
  pasanganSchema,
  penghuniIdSchema,
  pindahKamarSchema,
  tambahPenghuniSchema,
} from "../schemas/penghuni-schema";

const GAGAL_VALIDASI = "Periksa kembali isian form.";
const KAMAR_TIDAK_TERSEDIA = "Kamar sudah ditempati atau tidak tersedia. Pilih kamar lain.";
const SUDAH_BERUBAH = "Data sudah diubah orang lain. Muat ulang halaman lalu coba lagi.";

/** Error yang sengaja dilempar dari dalam transaksi agar transaksi dibatalkan. */
class Gagal extends Error {}

function segarkan(penghuniId?: string) {
  revalidatePath("/admin/penghuni");
  if (penghuniId) revalidatePath(`/admin/penghuni/${penghuniId}`);
  // status kamar ikut berubah
  revalidatePath("/admin/kamar", "layout");
  revalidatePath("/kamar", "layout");
  revalidatePath("/admin/dashboard");
}

function bacaDataPenghuni(formData: FormData) {
  return {
    noHp: formData.get("noHp"),
    jenisIdentitas: formData.get("jenisIdentitas"),
    jenisKelamin: formData.get("jenisKelamin"),
    kontakDaruratNama: formData.get("kontakDaruratNama"),
    kontakDaruratHp: formData.get("kontakDaruratHp"),
    kontakDaruratHubungan: formData.get("kontakDaruratHubungan") ?? "",
    tanggalMasuk: formData.get("tanggalMasuk"),
  };
}

/** Bagian "Tinggal bersama pasangan" di form. Tanpa centang, isian pasangan diabaikan. */
function bacaPasangan(formData: FormData) {
  return pasanganSchema.safeParse({
    ada: formData.get("adaPasangan") === "1",
    pasanganNama: formData.get("pasanganNama") ?? "",
    pasanganNoHp: formData.get("pasanganNoHp") ?? "",
    pasanganJenisKelamin: formData.get("pasanganJenisKelamin") ?? undefined,
  });
}

/** File dianggap tidak diisi jika input file dikosongkan. */
function adaFile(v: FormDataEntryValue | null) {
  return v instanceof File && v.size > 0;
}

function simpanIdentitas(upload: { bytes: Uint8Array; ext: EkstensiFile }) {
  return simpanFile({ bytes: upload.bytes, ext: upload.ext, visibilitas: "privat", folder: "identitas" });
}

/** Hapus file identitas yang tidak lagi dipakai; gagal hapus cukup dicatat. */
async function buangIdentitas(keys: (string | null | undefined)[], penghuniId?: string) {
  for (const key of keys) {
    if (key) await hapusFile(key).catch((e) => log.error("hapus file identitas gagal", e, { penghuniId }));
  }
}

/**
 * Tandai kamar sebagai TERISI, hanya jika kamar masih bisa ditempati.
 * ASUMSI (TASKS.md §9 Q3): status kamar otomatis TERISI saat penghuni dimasukkan.
 */
async function tempatiKamar(tx: Prisma.TransactionClient, kamarId: string) {
  const { count } = await tx.kamar.updateMany({
    where: { id: kamarId, status: { in: ["KOSONG", "TERBOOKING"] }, penghuni: { is: null } },
    data: { status: "TERISI" },
  });
  if (count !== 1) throw new Gagal(KAMAR_TIDAK_TERSEDIA);
}

/** ASUMSI (TASKS.md §9 Q3): kamar otomatis KOSONG saat penghuninya keluar/pindah. */
async function kosongkanKamar(tx: Prisma.TransactionClient, kamarId: string) {
  await tx.kamar.update({ where: { id: kamarId }, data: { status: "KOSONG" } });
}

function pesanError(error: unknown, konteks: string): string {
  if (error instanceof Gagal) return error.message;
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    // unique kamarId / userId: didahului proses lain di saat bersamaan
    return SUDAH_BERUBAH;
  }
  log.error(konteks, error);
  return "Gagal menyimpan. Coba lagi.";
}

// ---------------------------------------------------------------------------

/** Data login penghuni baru, ditampilkan sekali ke pengelola untuk diteruskan ke penghuni. */
export type AkunPenghuniBaru = { id: string; email: string };

/**
 * Daftarkan penghuni baru: akun login dan data hunian dibuat dalam satu langkah, setelah calon penghuni
 * sepakat dengan pengelola lewat WhatsApp. Semua isian wajib, sehingga tidak ada akun penghuni tanpa data.
 * Urutan: simpan file KTP, buat akun, lalu tempati kamar + simpan data dalam satu transaksi.
 * Jika langkah terakhir gagal, akun dan file KTP dibatalkan lagi.
 */
export async function tambahPenghuni(
  _prev: ActionResult<AkunPenghuniBaru> | null,
  formData: FormData,
): Promise<ActionResult<AkunPenghuniBaru>> {
  const session = await requirePermission({ penghuni: ["create"], user: ["create"] });
  if (!cobaAmbilJatah("upload", session.user.id)) return { ok: false, error: PESAN_TERLALU_SERING };

  const parsed = tambahPenghuniSchema.safeParse({
    ...bacaDataPenghuni(formData),
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    kamarId: formData.get("kamarId"),
  });
  const pasangan = bacaPasangan(formData);
  const upload = await validasiUpload(formData.get("fotoIdentitas"), FORMAT_IDENTITAS);
  const uploadPasangan =
    pasangan.success && pasangan.data.ada ? await validasiUpload(formData.get("fotoPasangan"), FORMAT_IDENTITAS) : null;

  if (!parsed.success || !pasangan.success || !upload.ok || (uploadPasangan && !uploadPasangan.ok)) {
    return {
      ok: false,
      error: GAGAL_VALIDASI,
      fieldErrors: {
        ...(parsed.success ? {} : z.flattenError(parsed.error).fieldErrors),
        ...(pasangan.success ? {} : z.flattenError(pasangan.error).fieldErrors),
        ...(upload.ok ? {} : { fotoIdentitas: [upload.error] }),
        ...(uploadPasangan && !uploadPasangan.ok ? { fotoPasangan: [uploadPasangan.error] } : {}),
      },
    };
  }
  const { name, email, password, kamarId, tanggalMasuk, ...data } = parsed.data;

  const errorKontak = errorKontakDarurat({ nama: name, ...data });
  if (errorKontak) return { ok: false, error: GAGAL_VALIDASI, fieldErrors: errorKontak };

  // Cek awal agar akun tidak dibuat untuk kamar yang sudah terisi. Penentu tetap tempatiKamar di transaksi.
  const kamar = await prisma.kamar.findFirst({
    where: { id: kamarId, status: { in: ["KOSONG", "TERBOOKING"] }, penghuni: { is: null } },
    select: { id: true },
  });
  if (!kamar) return { ok: false, error: KAMAR_TIDAK_TERSEDIA, fieldErrors: { kamarId: [KAMAR_TIDAK_TERSEDIA] } };

  const key = await simpanIdentitas(upload);
  const keyPasangan = uploadPasangan?.ok ? await simpanIdentitas(uploadPasangan) : null;

  const akun = await buatAkunLogin({ name, email, password, role: "penghuni" });
  if (!akun.ok) {
    await buangIdentitas([key, keyPasangan]);
    return akun.emailDipakai
      ? { ok: false, error: GAGAL_VALIDASI, fieldErrors: { email: ["Email sudah dipakai akun lain"] } }
      : { ok: false, error: "Gagal membuat akun. Coba lagi." };
  }

  const dataPasangan =
    pasangan.data.ada && keyPasangan
      ? {
          pasanganNama: pasangan.data.pasanganNama,
          pasanganNoHp: pasangan.data.pasanganNoHp,
          pasanganJenisKelamin: pasangan.data.pasanganJenisKelamin,
          pasanganFotoIdentitasPath: keyPasangan,
        }
      : {};

  let id: string;
  try {
    id = await transaksi(async (tx) => {
      await tempatiKamar(tx, kamarId);
      const penghuni = await tx.penghuni.create({
        data: {
          ...data,
          tanggalMasuk,
          hariJatuhTempo: hariJatuhTempoDari(tanggalMasuk),
          fotoIdentitasPath: key,
          ...dataPasangan,
          userId: akun.id,
          kamarId,
        },
        select: { id: true },
      });
      return penghuni.id;
    });
  } catch (error) {
    // Akun dan file KTP tidak boleh tertinggal tanpa data hunian.
    await buangIdentitas([key, keyPasangan]);
    await batalkanAkunLogin(akun.id);
    const pesan = pesanError(error, "tambahPenghuni gagal");
    return error instanceof Gagal
      ? { ok: false, error: pesan, fieldErrors: { kamarId: [pesan] } }
      : { ok: false, error: pesan };
  }

  segarkan(id);
  revalidatePath("/admin/pengguna");
  log.info("penghuni baru didaftarkan", { penghuniId: id, kamarId });
  return { ok: true, data: { id, email } };
}

export async function ubahPenghuni(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const session = await requirePermission({ penghuni: ["update"] });

  const penghuniId = penghuniIdSchema.safeParse(formData.get("penghuniId"));
  if (!penghuniId.success) return { ok: false, error: "Permintaan tidak valid." };

  const parsed = dataPenghuniSchema.safeParse(bacaDataPenghuni(formData));
  const pasangan = bacaPasangan(formData);
  // Foto identitas opsional saat mengubah: kosong = pakai foto lama.
  const fileBaru = formData.get("fotoIdentitas");
  const filePasangan = pasangan.success && pasangan.data.ada ? formData.get("fotoPasangan") : null;
  if ((adaFile(fileBaru) || adaFile(filePasangan)) && !cobaAmbilJatah("upload", session.user.id)) {
    return { ok: false, error: PESAN_TERLALU_SERING };
  }
  const upload = adaFile(fileBaru) ? await validasiUpload(fileBaru, FORMAT_IDENTITAS) : null;
  const uploadPasangan = adaFile(filePasangan) ? await validasiUpload(filePasangan, FORMAT_IDENTITAS) : null;

  if (!parsed.success || !pasangan.success || (upload && !upload.ok) || (uploadPasangan && !uploadPasangan.ok)) {
    return {
      ok: false,
      error: GAGAL_VALIDASI,
      fieldErrors: {
        ...(parsed.success ? {} : z.flattenError(parsed.error).fieldErrors),
        ...(pasangan.success ? {} : z.flattenError(pasangan.error).fieldErrors),
        ...(upload && !upload.ok ? { fotoIdentitas: [upload.error] } : {}),
        ...(uploadPasangan && !uploadPasangan.ok ? { fotoPasangan: [uploadPasangan.error] } : {}),
      },
    };
  }

  const lama = await prisma.penghuni.findUnique({
    where: { id: penghuniId.data },
    select: {
      id: true,
      fotoIdentitasPath: true,
      pasanganFotoIdentitasPath: true,
      tanggalKeluar: true,
      user: { select: { name: true } },
    },
  });
  if (!lama) return { ok: false, error: "Data penghuni tidak ditemukan." };
  const ktpPasanganLama = lama.pasanganFotoIdentitasPath ?? null;

  const { tanggalMasuk, ...data } = parsed.data;
  if (lama.tanggalKeluar && tanggalMasuk > lama.tanggalKeluar) {
    return { ok: false, error: GAGAL_VALIDASI, fieldErrors: { tanggalMasuk: ["Tanggal masuk setelah tanggal keluar"] } };
  }
  const errorKontak = errorKontakDarurat({ nama: lama.user.name, ...data });
  if (errorKontak) return { ok: false, error: GAGAL_VALIDASI, fieldErrors: errorKontak };
  // KTP pasangan boleh dikosongkan saat mengubah hanya jika sudah pernah diunggah.
  if (pasangan.data.ada && !uploadPasangan && !ktpPasanganLama) {
    return { ok: false, error: GAGAL_VALIDASI, fieldErrors: { fotoPasangan: ["Unggah KTP pasangan."] } };
  }

  const keyBaru = upload?.ok ? await simpanIdentitas(upload) : null;
  const keyPasanganBaru = uploadPasangan?.ok ? await simpanIdentitas(uploadPasangan) : null;
  const dataPasangan = pasangan.data.ada
    ? {
        pasanganNama: pasangan.data.pasanganNama,
        pasanganNoHp: pasangan.data.pasanganNoHp,
        pasanganJenisKelamin: pasangan.data.pasanganJenisKelamin,
        ...(keyPasanganBaru ? { pasanganFotoIdentitasPath: keyPasanganBaru } : {}),
      }
    : { pasanganNama: null, pasanganNoHp: null, pasanganJenisKelamin: null, pasanganFotoIdentitasPath: null };

  try {
    await prisma.penghuni.update({
      where: { id: lama.id },
      data: {
        ...data,
        ...dataPasangan,
        tanggalMasuk,
        hariJatuhTempo: hariJatuhTempoDari(tanggalMasuk),
        ...(keyBaru ? { fotoIdentitasPath: keyBaru } : {}),
      },
    });
  } catch (error) {
    await buangIdentitas([keyBaru, keyPasanganBaru], lama.id);
    return { ok: false, error: pesanError(error, "ubahPenghuni gagal") };
  }

  // File lama dihapus hanya setelah data menunjuk ke file baru (atau pasangan dihapus dari data).
  const pasanganDiganti = Boolean(keyPasanganBaru) || !pasangan.data.ada;
  await buangIdentitas([keyBaru ? lama.fotoIdentitasPath : null, pasanganDiganti ? ktpPasanganLama : null], lama.id);

  segarkan(lama.id);
  redirect(`/admin/penghuni/${lama.id}?disimpan=1`);
}

export async function pindahKamar(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requirePermission({ penghuni: ["update"] });

  const parsed = pindahKamarSchema.safeParse({
    penghuniId: formData.get("penghuniId"),
    kamarIdBaru: formData.get("kamarIdBaru"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Pilih kamar baru.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const { penghuniId, kamarIdBaru } = parsed.data;

  try {
    await transaksi(async (tx) => {
      const penghuni = await tx.penghuni.findUnique({
        where: { id: penghuniId },
        select: { kamarId: true, tanggalKeluar: true },
      });
      if (!penghuni || penghuni.tanggalKeluar || !penghuni.kamarId) throw new Gagal("Penghuni sudah tidak aktif.");
      if (penghuni.kamarId === kamarIdBaru) throw new Gagal("Itu kamar yang sekarang ditempati.");

      await tempatiKamar(tx, kamarIdBaru);
      // Syarat kamarId lama dan belum keluar: batal jika penghuni dipindahkan/dikeluarkan proses lain sejak dibaca.
      const { count } = await tx.penghuni.updateMany({
        where: { id: penghuniId, kamarId: penghuni.kamarId, tanggalKeluar: null },
        data: { kamarId: kamarIdBaru },
      });
      if (count !== 1) throw new Gagal(SUDAH_BERUBAH);
      await kosongkanKamar(tx, penghuni.kamarId);
    });
  } catch (error) {
    return { ok: false, error: pesanError(error, "pindahKamar gagal") };
  }

  segarkan(penghuniId);
  return { ok: true, data: undefined, message: "Penghuni sudah dipindahkan." };
}

export async function keluarkanPenghuni(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requirePermission({ penghuni: ["update"] });

  const parsed = keluarkanSchema.safeParse({
    penghuniId: formData.get("penghuniId"),
    tanggalKeluar: formData.get("tanggalKeluar"),
  });
  if (!parsed.success) {
    return { ok: false, error: GAGAL_VALIDASI, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const { penghuniId, tanggalKeluar } = parsed.data;

  try {
    await transaksi(async (tx) => {
      const penghuni = await tx.penghuni.findUnique({
        where: { id: penghuniId },
        select: { kamarId: true, tanggalMasuk: true, tanggalKeluar: true },
      });
      if (!penghuni || penghuni.tanggalKeluar) throw new Gagal("Penghuni sudah tercatat keluar.");
      if (tanggalKeluar < penghuni.tanggalMasuk) throw new Gagal("Tanggal keluar sebelum tanggal masuk.");

      // Syarat yang sama dengan pindahKamar, agar kamar yang dikosongkan pasti kamar terakhirnya.
      const { count } = await tx.penghuni.updateMany({
        where: { id: penghuniId, kamarId: penghuni.kamarId, tanggalKeluar: null },
        data: { tanggalKeluar, kamarId: null },
      });
      if (count !== 1) throw new Gagal(SUDAH_BERUBAH);
      if (penghuni.kamarId) await kosongkanKamar(tx, penghuni.kamarId);
    });
  } catch (error) {
    return { ok: false, error: pesanError(error, "keluarkanPenghuni gagal") };
  }

  segarkan(penghuniId);
  return { ok: true, data: undefined, message: "Penghuni tercatat keluar dan kamarnya kini Kosong." };
}

export async function hapusPenghuni(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requirePermission({ penghuni: ["delete"] });

  const penghuniId = penghuniIdSchema.safeParse(formData.get("penghuniId"));
  if (!penghuniId.success) return { ok: false, error: "Permintaan tidak valid." };

  let fileIdentitas: (string | null)[];
  try {
    fileIdentitas = await transaksi(async (tx) => {
      const penghuni = await tx.penghuni.findUnique({
        where: { id: penghuniId.data },
        select: {
          kamarId: true,
          fotoIdentitasPath: true,
          pasanganFotoIdentitasPath: true,
          _count: { select: { tagihan: true } },
        },
      });
      if (!penghuni) throw new Gagal("Data penghuni tidak ditemukan.");
      // Tagihan adalah catatan keuangan; jangan sampai hilang konteksnya.
      if (penghuni._count.tagihan > 0) {
        throw new Gagal("Penghuni ini sudah punya tagihan, jadi tidak bisa dihapus. Gunakan Keluarkan penghuni.");
      }
      // Batal jika penghuni dipindahkan proses lain sejak dibaca; kamar barunya akan tertinggal Terisi.
      const { count } = await tx.penghuni.deleteMany({ where: { id: penghuniId.data, kamarId: penghuni.kamarId } });
      if (count !== 1) throw new Gagal(SUDAH_BERUBAH);
      if (penghuni.kamarId) await kosongkanKamar(tx, penghuni.kamarId);
      return [penghuni.fotoIdentitasPath, penghuni.pasanganFotoIdentitasPath];
    });
  } catch (error) {
    return { ok: false, error: pesanError(error, "hapusPenghuni gagal") };
  }

  // Data pribadi: file KTP penghuni dan pasangannya ikut dihapus setelah datanya terhapus.
  await buangIdentitas(fileIdentitas, penghuniId.data);

  segarkan();
  redirect("/admin/penghuni");
}
