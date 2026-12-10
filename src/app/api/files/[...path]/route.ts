import { roleHasPermission } from "@/config/permissions";
import { getSession } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { bacaFile, uraikanKey, type KeyFile } from "@/server/storage";
import { TIPE_FILE } from "@/server/storage/tipe-file";

type Context = { params: Promise<{ path: string[] }> };

// 404 juga untuk "tidak berizin", agar keberadaan file tidak bisa ditebak.
const TIDAK_ADA = () => new Response("Not Found", { status: 404 });

/**
 * Aturan akses file privat, per folder. Folder yang tidak terdaftar selalu ditolak.
 * Selain cek izin role, key wajib tercatat di database agar file yatim tidak bisa dibuka.
 * TODO(BE, 1.4.1): folder bukti-dp.
 */
// Map, bukan object literal: folder bernama "constructor" dsb. tidak boleh ketemu properti bawaan Object.
const ATURAN_PRIVAT = new Map<string, (key: string) => Promise<boolean>>([
  [
    "identitas",
    async (key) => {
      const session = await getSession();
      if (!session || !roleHasPermission(session.user.role, { penghuni: ["read-identitas"] })) return false;
      // KTP penghuni atau KTP pasangannya yang tinggal sekamar.
      const ada = await prisma.penghuni.count({
        where: { OR: [{ fotoIdentitasPath: key }, { pasanganFotoIdentitasPath: key }] },
      });
      return ada > 0;
    },
  ],
  [
    // Bukti transfer: Pemilik (verifikasi & riwayat) atau penghuni pemilik tagihannya. Penjaga tidak.
    "bukti-bayar",
    async (key) => {
      const session = await getSession();
      if (!session) return false;
      const role = session.user.role;
      if (roleHasPermission(role, { tagihan: ["read-riwayat"] })) {
        return (await prisma.pembayaran.count({ where: { buktiPath: key } })) > 0;
      }
      if (roleHasPermission(role, { tagihan: ["read-own"] })) {
        const milikSendiri = { buktiPath: key, tagihan: { penghuni: { userId: session.user.id } } };
        return (await prisma.pembayaran.count({ where: milikSendiri })) > 0;
      }
      return false;
    },
  ],
  [
    // Foto komplain: Pemilik & Penjaga (yang menangani) atau penghuni pembuat komplainnya.
    "komplain",
    async (key) => {
      const session = await getSession();
      if (!session) return false;
      const role = session.user.role;
      if (roleHasPermission(role, { komplain: ["read-all"] })) {
        return (await prisma.fotoKomplain.count({ where: { path: key } })) > 0;
      }
      if (roleHasPermission(role, { komplain: ["create"] })) {
        const milikSendiri = { path: key, komplain: { pelaporId: session.user.id } };
        return (await prisma.fotoKomplain.count({ where: milikSendiri })) > 0;
      }
      return false;
    },
  ],
]);

function headerFile(info: KeyFile, ukuran: number): HeadersInit {
  const dasar = {
    "Content-Type": TIPE_FILE[info.ext],
    "Content-Length": String(ukuran),
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  };
  if (info.visibilitas === "publik") {
    // nama file unik dan tidak pernah ditimpa, jadi aman di-cache lama
    return { ...dasar, "Cache-Control": "public, max-age=31536000, immutable" };
  }
  return {
    ...dasar,
    // data pribadi: jangan disimpan di cache browser/proxy
    "Cache-Control": "private, no-store",
    // PDF diunduh, tidak dibuka di viewer browser
    "Content-Disposition": info.ext === "pdf" ? `attachment; filename="${info.nama}"` : "inline",
  };
}

export async function GET(_request: Request, { params }: Context) {
  const { path } = await params;
  const key = path.join("/");
  const info = uraikanKey(key);
  if (!info) return TIDAK_ADA();

  if (info.visibilitas === "privat") {
    const aturan = ATURAN_PRIVAT.get(info.folder);
    if (!aturan || !(await aturan(key))) return TIDAK_ADA();
  }

  const data = await bacaFile(key);
  if (!data) return TIDAK_ADA();

  return new Response(new Uint8Array(data), { headers: headerFile(info, data.byteLength) });
}
