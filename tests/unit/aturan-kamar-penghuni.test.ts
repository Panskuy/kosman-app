import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Aturan bisnis di Server Action kamar & penghuni, dengan database palsu.
 * `tx` meniru client Prisma di dalam $transaction.
 */
const tx = {
  kamar: { findUnique: vi.fn(), updateMany: vi.fn(), update: vi.fn(), delete: vi.fn() },
  penghuni: { findUnique: vi.fn(), update: vi.fn(), create: vi.fn() },
};
const prismaMock = {
  $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
  user: { findFirst: vi.fn() },
};
const requirePermission = vi.fn();
const simpanFile = vi.fn();
const hapusFile = vi.fn();

vi.mock("@/server/auth/session", () => ({ requirePermission: (p: unknown) => requirePermission(p) }));
vi.mock("@/server/db/prisma", () => ({ prisma: prismaMock }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock("@/server/storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/server/storage")>()),
  simpanFile: (o: unknown) => simpanFile(o),
  hapusFile: (k: string) => hapusFile(k),
}));

const { ubahStatusKamar, hapusKamar } = await import("@/features/kamar/server/kamar-actions");
const { tambahPenghuni, pindahKamar, keluarkanPenghuni } = await import(
  "@/features/penghuni/server/penghuni-actions"
);

function form(data: Record<string, string | File>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.append(k, v);
  return fd;
}

beforeEach(() => {
  vi.clearAllMocks();
  requirePermission.mockResolvedValue({ user: { id: "pemilik-1" }, role: "pemilik" });
  hapusFile.mockResolvedValue(undefined);
});

// ---------------------------------------------------------------------------

describe("ubahStatusKamar", () => {
  const ubah = (statusLama: string, statusBaru: string) =>
    ubahStatusKamar(null, form({ kamarId: "k1", statusLama, statusBaru }));

  it("memeriksa izin sebelum menyentuh database", async () => {
    requirePermission.mockRejectedValue(new Error("FORBIDDEN"));
    await expect(ubah("TERISI", "KOSONG")).rejects.toThrow("FORBIDDEN");
    expect(requirePermission).toHaveBeenCalledWith({ kamar: ["update-status"] });
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("tidak bisa KOSONG selama kamar masih punya penghuni", async () => {
    tx.penghuni.findUnique.mockResolvedValue({ id: "p1" });
    const r = await ubah("TERISI", "KOSONG");
    expect(r.ok).toBe(false);
    expect(tx.kamar.updateMany).not.toHaveBeenCalled();
  });

  it("ditolak jika status sudah diubah orang lain (cegah bentrok)", async () => {
    tx.kamar.updateMany.mockResolvedValue({ count: 0 });
    const r = await ubah("KOSONG", "TERBOOKING");
    expect(r).toMatchObject({ ok: false, error: expect.stringContaining("diubah orang lain") });
  });

  it("berhasil hanya jika status di database masih sama dengan yang dilihat user", async () => {
    tx.kamar.updateMany.mockResolvedValue({ count: 1 });
    const r = await ubah("KOSONG", "TERBOOKING");
    expect(r.ok).toBe(true);
    expect(tx.kamar.updateMany).toHaveBeenCalledWith({
      where: { id: "k1", status: "KOSONG" },
      data: { status: "TERBOOKING" },
    });
  });

  it("status sama dengan sekarang ditolak", async () => {
    expect((await ubah("TERISI", "TERISI")).ok).toBe(false);
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });
});

describe("hapusKamar", () => {
  const kamar = (ubah: object = {}) => ({
    status: "KOSONG",
    penghuni: null,
    foto: [],
    _count: { booking: 0, komplain: 0 },
    ...ubah,
  });

  it.each([
    ["berstatus Terisi", { status: "TERISI" }],
    ["masih punya penghuni", { penghuni: { id: "p1" } }],
    ["punya riwayat booking", { _count: { booking: 1, komplain: 0 } }],
    ["punya riwayat komplain", { _count: { booking: 0, komplain: 2 } }],
  ])("ditolak jika kamar %s", async (_nama, ubah) => {
    tx.kamar.findUnique.mockResolvedValue(kamar(ubah));
    const r = await hapusKamar(null, form({ kamarId: "k1" }));
    expect(r.ok).toBe(false);
    expect(tx.kamar.delete).not.toHaveBeenCalled();
  });

  it("kamar kosong tanpa riwayat terhapus beserta file fotonya", async () => {
    tx.kamar.findUnique.mockResolvedValue(kamar({ foto: [{ path: "publik/kamar/a.jpg" }] }));
    await expect(hapusKamar(null, form({ kamarId: "k1" }))).rejects.toThrow("REDIRECT /admin/kamar");
    expect(tx.kamar.delete).toHaveBeenCalled();
    expect(hapusFile).toHaveBeenCalledWith("publik/kamar/a.jpg");
  });
});

// ---------------------------------------------------------------------------

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const formPenghuni = () =>
  form({
    userId: "u1",
    kamarId: "k1",
    noHp: "081234567890",
    jenisIdentitas: "KTP",
    kontakDaruratNama: "Ibu",
    kontakDaruratHp: "081311112222",
    tanggalMasuk: "2026-12-30",
    fotoIdentitas: new File([PNG], "ktp.png"),
  });

describe("tambahPenghuni", () => {
  it("akun yang bukan penghuni / sudah punya data ditolak, file KTP tidak disimpan", async () => {
    prismaMock.user.findFirst.mockResolvedValue(null);
    const r = await tambahPenghuni(null, formPenghuni());
    expect(r).toMatchObject({ ok: false, fieldErrors: { userId: expect.any(Array) } });
    expect(simpanFile).not.toHaveBeenCalled();
  });

  it("kamar yang sudah ditempati: data batal dan file KTP dihapus lagi", async () => {
    prismaMock.user.findFirst.mockResolvedValue({ id: "u1" });
    simpanFile.mockResolvedValue("privat/identitas/abc.png");
    tx.kamar.updateMany.mockResolvedValue({ count: 0 });

    const r = await tambahPenghuni(null, formPenghuni());
    expect(r).toMatchObject({ ok: false, fieldErrors: { kamarId: expect.any(Array) } });
    expect(tx.penghuni.create).not.toHaveBeenCalled();
    expect(hapusFile).toHaveBeenCalledWith("privat/identitas/abc.png");
  });

  it("berhasil: kamar jadi TERISI, jatuh tempo dari tanggal masuk, file disimpan privat", async () => {
    prismaMock.user.findFirst.mockResolvedValue({ id: "u1" });
    simpanFile.mockResolvedValue("privat/identitas/abc.png");
    tx.kamar.updateMany.mockResolvedValue({ count: 1 });
    tx.penghuni.create.mockResolvedValue({ id: "p1" });

    await expect(tambahPenghuni(null, formPenghuni())).rejects.toThrow("REDIRECT /admin/penghuni/p1");
    expect(simpanFile).toHaveBeenCalledWith(expect.objectContaining({ visibilitas: "privat", folder: "identitas" }));
    expect(tx.kamar.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: "TERISI" }, where: expect.objectContaining({ id: "k1" }) }),
    );
    expect(tx.penghuni.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ hariJatuhTempo: 28, fotoIdentitasPath: "privat/identitas/abc.png" }),
      }),
    );
    expect(hapusFile).not.toHaveBeenCalled();
  });
});

describe("pindahKamar", () => {
  it("kamar lama jadi KOSONG, kamar baru TERISI", async () => {
    tx.penghuni.findUnique.mockResolvedValue({ kamarId: "lama", tanggalKeluar: null });
    tx.kamar.updateMany.mockResolvedValue({ count: 1 });

    const r = await pindahKamar(null, form({ penghuniId: "p1", kamarIdBaru: "baru" }));
    expect(r.ok).toBe(true);
    expect(tx.penghuni.update).toHaveBeenCalledWith({ where: { id: "p1" }, data: { kamarId: "baru" } });
    expect(tx.kamar.update).toHaveBeenCalledWith({ where: { id: "lama" }, data: { status: "KOSONG" } });
  });

  it("kamar tujuan sudah ditempati: tidak ada yang berubah", async () => {
    tx.penghuni.findUnique.mockResolvedValue({ kamarId: "lama", tanggalKeluar: null });
    tx.kamar.updateMany.mockResolvedValue({ count: 0 });

    const r = await pindahKamar(null, form({ penghuniId: "p1", kamarIdBaru: "baru" }));
    expect(r.ok).toBe(false);
    expect(tx.penghuni.update).not.toHaveBeenCalled();
    expect(tx.kamar.update).not.toHaveBeenCalled();
  });

  it("penghuni yang sudah keluar tidak bisa dipindah", async () => {
    tx.penghuni.findUnique.mockResolvedValue({ kamarId: null, tanggalKeluar: new Date() });
    expect((await pindahKamar(null, form({ penghuniId: "p1", kamarIdBaru: "baru" }))).ok).toBe(false);
  });
});

describe("keluarkanPenghuni", () => {
  const masuk = new Date("2026-06-01T00:00:00Z");

  it("kamar jadi KOSONG dan penghuni dilepas dari kamar", async () => {
    tx.penghuni.findUnique.mockResolvedValue({ kamarId: "k1", tanggalMasuk: masuk, tanggalKeluar: null });
    const r = await keluarkanPenghuni(null, form({ penghuniId: "p1", tanggalKeluar: "2026-12-09" }));
    expect(r.ok).toBe(true);
    expect(tx.penghuni.update).toHaveBeenCalledWith({
      where: { id: "p1" },
      data: { tanggalKeluar: new Date("2026-12-09T00:00:00Z"), kamarId: null },
    });
    expect(tx.kamar.update).toHaveBeenCalledWith({ where: { id: "k1" }, data: { status: "KOSONG" } });
  });

  it("tanggal keluar sebelum tanggal masuk ditolak", async () => {
    tx.penghuni.findUnique.mockResolvedValue({ kamarId: "k1", tanggalMasuk: masuk, tanggalKeluar: null });
    const r = await keluarkanPenghuni(null, form({ penghuniId: "p1", tanggalKeluar: "2026-05-31" }));
    expect(r.ok).toBe(false);
    expect(tx.penghuni.update).not.toHaveBeenCalled();
  });

  it("tidak bisa dikeluarkan dua kali", async () => {
    tx.penghuni.findUnique.mockResolvedValue({ kamarId: null, tanggalMasuk: masuk, tanggalKeluar: masuk });
    expect((await keluarkanPenghuni(null, form({ penghuniId: "p1", tanggalKeluar: "2026-12-09" }))).ok).toBe(false);
  });
});
