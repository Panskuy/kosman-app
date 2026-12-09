import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import { env } from "@/config/env";

import { deteksiTipe, UKURAN_MAKS_UPLOAD, type EkstensiFile } from "./tipe-file";

/**
 * Penyimpanan file di disk server. Semua modul memakai fungsi di sini,
 * jadi jika nanti pindah ke object storage cukup file ini yang diganti.
 *
 * Format key: "<visibilitas>/<folder>/<nama>.<ext>", mis. "publik/kamar/3f2a...c9.webp"
 * - publik: boleh diakses siapa saja (foto kamar)
 * - privat: wajib cek izin di app/api/files (KTP, bukti DP, bukti bayar)
 */
export type Visibilitas = "publik" | "privat";

const ROOT = path.resolve(env.UPLOAD_DIR);
const POLA_FOLDER = /^[a-z0-9-]{1,40}$/;
const POLA_NAMA = /^[a-f0-9]{32}\.(jpg|png|webp|pdf)$/;

export type KeyFile = { visibilitas: Visibilitas; folder: string; nama: string; ext: EkstensiFile };

/** Validasi key dari luar (URL). null jika tidak sah, termasuk upaya path traversal. */
export function uraikanKey(key: string): KeyFile | null {
  const parts = key.split("/");
  if (parts.length !== 3) return null;
  const [visibilitas, folder, nama] = parts;
  if (visibilitas !== "publik" && visibilitas !== "privat") return null;
  if (!POLA_FOLDER.test(folder) || !POLA_NAMA.test(nama)) return null;
  return { visibilitas, folder, nama, ext: nama.split(".")[1] as EkstensiFile };
}

function pathAbsolut(key: string): string | null {
  if (!uraikanKey(key)) return null;
  const abs = path.resolve(ROOT, ...key.split("/"));
  // pertahanan lapis kedua: hasil akhir wajib tetap di dalam ROOT
  return abs.startsWith(ROOT + path.sep) ? abs : null;
}

export type HasilValidasiUpload =
  | { ok: true; bytes: Uint8Array; ext: EkstensiFile }
  | { ok: false; error: string };

/** Cek ukuran dan tipe file (dari isi file) sebelum disimpan. */
export async function validasiUpload(
  file: unknown,
  izinkan: readonly EkstensiFile[],
): Promise<HasilValidasiUpload> {
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Pilih file terlebih dahulu." };
  if (file.size > UKURAN_MAKS_UPLOAD) return { ok: false, error: "Ukuran file maksimal 5 MB." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = deteksiTipe(bytes);
  if (!ext || !izinkan.includes(ext)) {
    const daftar = izinkan.map((e) => e.toUpperCase()).join(", ");
    return { ok: false, error: `Format file tidak didukung. Gunakan ${daftar}.` };
  }
  return { ok: true, bytes, ext };
}

/** Simpan file yang SUDAH divalidasi. Nama file dibuat server, nama asli dari user tidak dipakai. */
export async function simpanFile(opsi: {
  bytes: Uint8Array;
  ext: EkstensiFile;
  visibilitas: Visibilitas;
  folder: string;
}): Promise<string> {
  if (!POLA_FOLDER.test(opsi.folder)) throw new Error("Folder storage tidak valid");
  const key = `${opsi.visibilitas}/${opsi.folder}/${randomUUID().replaceAll("-", "")}.${opsi.ext}`;
  const abs = pathAbsolut(key);
  if (!abs) throw new Error("Key storage tidak valid");
  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, opsi.bytes, { flag: "wx" }); // wx: gagal jika file sudah ada
  return key;
}

export async function bacaFile(key: string): Promise<Buffer | null> {
  const abs = pathAbsolut(key);
  if (!abs) return null;
  try {
    return await readFile(abs);
  } catch {
    return null;
  }
}

/** Hapus file. Tidak error jika file sudah tidak ada. */
export async function hapusFile(key: string): Promise<void> {
  const abs = pathAbsolut(key);
  if (!abs) return;
  try {
    await unlink(abs);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

/** URL untuk menampilkan file di halaman. */
export function urlFile(key: string): string {
  return `/api/files/${key}`;
}
