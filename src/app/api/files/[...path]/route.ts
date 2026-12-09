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
 * TODO(BE, 1.4.1 / 1.4.2): folder bukti-dp dan bukti-bayar.
 */
// Map, bukan object literal: folder bernama "constructor" dsb. tidak boleh ketemu properti bawaan Object.
const ATURAN_PRIVAT = new Map<string, (key: string) => Promise<boolean>>([
  [
    "identitas",
    async (key) => {
      const session = await getSession();
      if (!session || !roleHasPermission(session.user.role, { penghuni: ["read-identitas"] })) return false;
      const ada = await prisma.penghuni.count({ where: { fotoIdentitasPath: key } });
      return ada > 0;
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
