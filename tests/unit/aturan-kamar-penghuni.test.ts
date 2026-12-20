import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Aturan bisnis di Server Action kamar & penghuni, dengan database palsu.
 * `tx` meniru client Prisma di dalam $transaction.
 */
const tx = {
  kamar: { findUnique: vi.fn(), updateMany: vi.fn(), update: vi.fn(), delete: vi.fn() },
  penghuni: { findUnique: vi.fn(), updateMany: vi.fn(), create: vi.fn(), deleteMany: vi.fn() },
};
const prismaMock = {
  $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
  kamar: { findFirst: vi.fn() },
  penghuni: { findUnique: vi.fn(), update: vi.fn() },
};
const requirePermission = vi.fn();
const simpanFile = vi.fn();
const hapusFile = vi.fn();
const buatAkunLogin = vi.fn();
const batalkanAkunLogin = vi.fn();

vi.mock("@/server/auth/session", () => ({ requirePermission: (p: unknown) => requirePermission(p) }));
vi.mock("@/server/db/prisma", () => ({ prisma: prismaMock }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock("@/features/auth/server/akun", () => ({
  buatAkunLogin: (d: unknown) => buatAkunLogin(d),
  batalkanAkunLogin: (id: string) => batalkanAkunLogin(id),
}));
vi.mock("@/server/storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/server/storage")>()),
  simpanFile: (o: unknown) => simpanFile(o),
  hapusFile: (k: string) => hapusFile(k),
}));

const { ubahStatusKamar, hapusKamar } = await import("@/features/kamar/server/kamar-actions");
const { tambahPenghuni, ubahPenghuni, hapusPenghuni, pindahKamar, keluarkanPenghuni } = await import(
  "@/features/penghuni/server/penghuni-actions"
);

function form(data: Record<string, string | File>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.append(k, v);
  return fd;
}

beforeEach(() => {
  vi.clearAllMocks();
  simpanFile.mockReset(); // antrean mockResolvedValueOnce tidak ikut dibersihkan clearAllMocks
  requirePermission.mockResolvedValue({ user: { id: "pemilik-1" }, role: "pemilik" });
  tx.penghuni.findUnique.mockReset();
  tx.penghuni.updateMany.mockResolvedValue({ count: 1 });
  tx.penghuni.deleteMany.mockResolvedValue({ count: 1 });
  hapusFile.mockResolvedValue(undefined);
  buatAkunLogin.mockResolvedValue({ ok: true, id: "u1" });
  prismaMock.kamar.findFirst.mockResolvedValue({ id: "k1" });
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

  // CR-001: kamar A001 yang berpenghuni sempat berstatus Terbooking.
  it.each([
    ["TERISI", "KOSONG"],
    ["TERISI", "TERBOOKING"],
    ["TERBOOKING", "KOSONG"],
  ])("kamar yang masih punya penghuni tidak bisa diubah dari %s ke %s", async (lama, baru) => {
    tx.penghuni.findUnique.mockResolvedValue({ id: "p1" });
    tx.kamar.updateMany.mockResolvedValue({ count: 1 });
    const r = await ubah(lama, baru);
    expect(r).toMatchObject({ ok: false, error: expect.stringContaining("masih tercatat punya penghuni") });
    // transaksi berakhir dengan error, jadi database membatalkan perubahan statusnya
    await expect(prismaMock.$transaction.mock.results[0].value).rejects.toThrow();
  });

  it("penghuni dicek setelah kamar dikunci, agar penghuni tidak bisa masuk di antara keduanya", async () => {
    tx.kamar.updateMany.mockResolvedValue({ count: 1 });
    expect((await ubah("TERISI", "TERBOOKING")).ok).toBe(true);
    expect(tx.kamar.updateMany.mock.invocationCallOrder[0]).toBeLessThan(
      tx.penghuni.findUnique.mock.invocationCallOrder[0],
    );
  });

  it("status yang telanjur salah pada kamar berpenghuni bisa dikembalikan ke TERISI", async () => {
    tx.penghuni.findUnique.mockResolvedValue({ id: "p1" });
    tx.kamar.updateMany.mockResolvedValue({ count: 1 });
    expect((await ubah("TERBOOKING", "TERISI")).ok).toBe(true);
    expect(tx.kamar.updateMany).toHaveBeenCalledWith({
      where: { id: "k1", status: "TERBOOKING" },
      data: { status: "TERISI" },
    });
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
const formPenghuni = (tambahan: Record<string, string | File> = {}) =>
  form({
    name: "Budi Santoso",
    email: "budi@contoh.com",
    password: "rahasia-123",
    kamarId: "k1",
    noHp: "081234567890",
    jenisIdentitas: "KTP",
    jenisKelamin: "LAKI_LAKI",
    kontakDaruratNama: "Ibu",
    kontakDaruratHp: "081311112222",
    kontakDaruratHubungan: "Orang tua",
    tanggalMasuk: "2026-12-30",
    fotoIdentitas: new File([PNG], "ktp.png"),
    ...tambahan,
  });

describe("tambahPenghuni: akun dan data hunian dibuat sekaligus", () => {
  it("memeriksa izin membuat penghuni dan membuat akun", async () => {
    requirePermission.mockRejectedValue(new Error("FORBIDDEN"));
    await expect(tambahPenghuni(null, formPenghuni())).rejects.toThrow("FORBIDDEN");
    expect(requirePermission).toHaveBeenCalledWith({ penghuni: ["create"], user: ["create"] });
    expect(buatAkunLogin).not.toHaveBeenCalled();
  });

  it.each(["name", "email", "password", "kontakDaruratHubungan", "noHp", "kontakDaruratNama"])(
    "isian %s kosong: ditolak, tidak ada akun maupun file yang dibuat",
    async (field) => {
      const r = await tambahPenghuni(null, formPenghuni({ [field]: "" }));
      expect(r).toMatchObject({ ok: false, fieldErrors: { [field]: expect.any(Array) } });
      expect(buatAkunLogin).not.toHaveBeenCalled();
      expect(simpanFile).not.toHaveBeenCalled();
    },
  );

  // CR-002: kontak darurat harus orang lain.
  it.each([
    ["nomor HP sama", { kontakDaruratHp: "081234567890" }, "kontakDaruratHp"],
    ["nomor HP sama dengan format lain", { kontakDaruratHp: "+62 812-3456-7890" }, "kontakDaruratHp"],
    ["nama sama", { kontakDaruratNama: "Budi Santoso" }, "kontakDaruratNama"],
    ["nama sama, beda huruf besar dan spasi", { kontakDaruratNama: " budi   SANTOSO " }, "kontakDaruratNama"],
  ])("kontak darurat dengan %s seperti penghuni ditolak sebelum akun dibuat", async (_nama, isian, field) => {
    const r = await tambahPenghuni(null, formPenghuni(isian));
    expect(r).toMatchObject({ ok: false, fieldErrors: { [field]: [expect.stringContaining("penghuni sendiri")] } });
    expect(buatAkunLogin).not.toHaveBeenCalled();
    expect(simpanFile).not.toHaveBeenCalled();
  });

  it("tanpa foto identitas ditolak", async () => {
    const r = await tambahPenghuni(null, formPenghuni({ fotoIdentitas: new File([], "") }));
    expect(r).toMatchObject({ ok: false, fieldErrors: { fotoIdentitas: expect.any(Array) } });
    expect(buatAkunLogin).not.toHaveBeenCalled();
  });

  it("kamar sudah terisi: ditolak sebelum akun dibuat", async () => {
    prismaMock.kamar.findFirst.mockResolvedValue(null);
    const r = await tambahPenghuni(null, formPenghuni());
    expect(r).toMatchObject({ ok: false, fieldErrors: { kamarId: expect.any(Array) } });
    expect(buatAkunLogin).not.toHaveBeenCalled();
    expect(simpanFile).not.toHaveBeenCalled();
  });

  it("email sudah dipakai: file KTP dihapus lagi, pesan di isian email", async () => {
    simpanFile.mockResolvedValue("privat/identitas/abc.png");
    buatAkunLogin.mockResolvedValue({ ok: false, emailDipakai: true });
    const r = await tambahPenghuni(null, formPenghuni());
    expect(r).toMatchObject({ ok: false, fieldErrors: { email: expect.any(Array) } });
    expect(hapusFile).toHaveBeenCalledWith("privat/identitas/abc.png");
    expect(tx.penghuni.create).not.toHaveBeenCalled();
  });

  it("kamar keburu ditempati saat menyimpan: akun dibatalkan dan file KTP dihapus", async () => {
    simpanFile.mockResolvedValue("privat/identitas/abc.png");
    tx.kamar.updateMany.mockResolvedValue({ count: 0 });

    const r = await tambahPenghuni(null, formPenghuni());
    expect(r).toMatchObject({ ok: false, fieldErrors: { kamarId: expect.any(Array) } });
    expect(batalkanAkunLogin).toHaveBeenCalledWith("u1");
    expect(hapusFile).toHaveBeenCalledWith("privat/identitas/abc.png");
  });

  it("berhasil: akun role penghuni, kamar jadi TERISI, data login dikembalikan untuk diteruskan", async () => {
    simpanFile.mockResolvedValue("privat/identitas/abc.png");
    tx.kamar.updateMany.mockResolvedValue({ count: 1 });
    tx.penghuni.create.mockResolvedValue({ id: "p1" });

    const r = await tambahPenghuni(null, formPenghuni());
    expect(r).toEqual({ ok: true, data: { id: "p1", email: "budi@contoh.com" } });
    expect(buatAkunLogin).toHaveBeenCalledWith({
      name: "Budi Santoso",
      email: "budi@contoh.com",
      password: "rahasia-123",
      role: "penghuni",
    });
    expect(simpanFile).toHaveBeenCalledWith(expect.objectContaining({ visibilitas: "privat", folder: "identitas" }));
    expect(tx.kamar.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: "TERISI" }, where: expect.objectContaining({ id: "k1" }) }),
    );
    expect(tx.penghuni.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "u1",
          hariJatuhTempo: 28,
          kontakDaruratHubungan: "Orang tua",
          fotoIdentitasPath: "privat/identitas/abc.png",
        }),
      }),
    );
    expect(batalkanAkunLogin).not.toHaveBeenCalled();
    expect(hapusFile).not.toHaveBeenCalled();
  });
});

describe("pindahKamar", () => {
  it("kamar lama jadi KOSONG, kamar baru TERISI", async () => {
    tx.penghuni.findUnique.mockResolvedValue({ kamarId: "lama", tanggalKeluar: null });
    tx.kamar.updateMany.mockResolvedValue({ count: 1 });

    const r = await pindahKamar(null, form({ penghuniId: "p1", kamarIdBaru: "baru" }));
    expect(r.ok).toBe(true);
    expect(tx.penghuni.updateMany).toHaveBeenCalledWith({
      where: { id: "p1", kamarId: "lama", tanggalKeluar: null },
      data: { kamarId: "baru" },
    });
    expect(tx.kamar.update).toHaveBeenCalledWith({ where: { id: "lama" }, data: { status: "KOSONG" } });
  });

  it("kamar tujuan sudah ditempati: tidak ada yang berubah", async () => {
    tx.penghuni.findUnique.mockResolvedValue({ kamarId: "lama", tanggalKeluar: null });
    tx.kamar.updateMany.mockResolvedValue({ count: 0 });

    const r = await pindahKamar(null, form({ penghuniId: "p1", kamarIdBaru: "baru" }));
    expect(r.ok).toBe(false);
    expect(tx.penghuni.updateMany).not.toHaveBeenCalled();
    expect(tx.kamar.update).not.toHaveBeenCalled();
  });

  it("dibatalkan jika penghuni dikeluarkan/dipindahkan di saat bersamaan", async () => {
    tx.penghuni.findUnique.mockResolvedValue({ kamarId: "lama", tanggalKeluar: null });
    tx.kamar.updateMany.mockResolvedValue({ count: 1 });
    tx.penghuni.updateMany.mockResolvedValue({ count: 0 });

    const r = await pindahKamar(null, form({ penghuniId: "p1", kamarIdBaru: "baru" }));
    expect(r).toMatchObject({ ok: false, error: expect.stringContaining("diubah orang lain") });
    expect(tx.kamar.update).not.toHaveBeenCalled();
    // transaksi berakhir dengan error, jadi kamar baru batal menjadi Terisi
    await expect(prismaMock.$transaction.mock.results[0].value).rejects.toThrow();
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
    expect(tx.penghuni.updateMany).toHaveBeenCalledWith({
      where: { id: "p1", kamarId: "k1", tanggalKeluar: null },
      data: { tanggalKeluar: new Date("2026-12-09T00:00:00Z"), kamarId: null },
    });
    expect(tx.kamar.update).toHaveBeenCalledWith({ where: { id: "k1" }, data: { status: "KOSONG" } });
  });

  it("tanggal keluar sebelum tanggal masuk ditolak", async () => {
    tx.penghuni.findUnique.mockResolvedValue({ kamarId: "k1", tanggalMasuk: masuk, tanggalKeluar: null });
    const r = await keluarkanPenghuni(null, form({ penghuniId: "p1", tanggalKeluar: "2026-05-31" }));
    expect(r.ok).toBe(false);
    expect(tx.penghuni.updateMany).not.toHaveBeenCalled();
  });

  it("dibatalkan jika penghuni dipindahkan di saat bersamaan", async () => {
    tx.penghuni.findUnique.mockResolvedValue({ kamarId: "k1", tanggalMasuk: masuk, tanggalKeluar: null });
    tx.penghuni.updateMany.mockResolvedValue({ count: 0 });
    const r = await keluarkanPenghuni(null, form({ penghuniId: "p1", tanggalKeluar: "2026-12-09" }));
    expect(r).toMatchObject({ ok: false, error: expect.stringContaining("diubah orang lain") });
    expect(tx.kamar.update).not.toHaveBeenCalled();
  });

  it("tidak bisa dikeluarkan dua kali", async () => {
    tx.penghuni.findUnique.mockResolvedValue({ kamarId: null, tanggalMasuk: masuk, tanggalKeluar: masuk });
    expect((await keluarkanPenghuni(null, form({ penghuniId: "p1", tanggalKeluar: "2026-12-09" }))).ok).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Pasangan suami/istri sekamar: tanpa akun, tapi nama dan KTP wajib tercatat.

function tanpa<T extends object>(obj: T, kunci: keyof T) {
  return Object.fromEntries(Object.entries(obj).filter(([k]) => k !== kunci)) as Record<string, string | File>;
}

const KTP_PASANGAN = {
  adaPasangan: "1",
  pasanganNama: "Siti",
  pasanganNoHp: "0812-9999-0000",
  pasanganJenisKelamin: "PEREMPUAN",
  fotoPasangan: new File([PNG], "ktp2.png"),
};

describe("tambahPenghuni dengan pasangan", () => {
  beforeEach(() => {
    simpanFile.mockResolvedValueOnce("privat/identitas/ktp1.png").mockResolvedValueOnce("privat/identitas/ktp2.png");
  });

  it("dua KTP disimpan privat, data pasangan ikut tercatat", async () => {
    tx.kamar.updateMany.mockResolvedValue({ count: 1 });
    tx.penghuni.create.mockResolvedValue({ id: "p1" });

    expect((await tambahPenghuni(null, formPenghuni(KTP_PASANGAN))).ok).toBe(true);
    expect(simpanFile).toHaveBeenCalledTimes(2);
    expect(tx.penghuni.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          fotoIdentitasPath: "privat/identitas/ktp1.png",
          pasanganNama: "Siti",
          pasanganNoHp: "081299990000",
          pasanganJenisKelamin: "PEREMPUAN",
          pasanganFotoIdentitasPath: "privat/identitas/ktp2.png",
        }),
      }),
    );
  });

  it("pasangan tanpa KTP ditolak sebelum file apa pun disimpan", async () => {
    const r = await tambahPenghuni(null, formPenghuni({ ...KTP_PASANGAN, fotoPasangan: new File([], "") }));
    expect(r).toMatchObject({ ok: false, fieldErrors: { fotoPasangan: expect.any(Array) } });
    expect(simpanFile).not.toHaveBeenCalled();
  });

  it.each(["pasanganNama", "pasanganNoHp", "pasanganJenisKelamin"])("pasangan tanpa %s ditolak", async (field) => {
    const r = await tambahPenghuni(null, formPenghuni({ ...KTP_PASANGAN, [field]: " " }));
    expect(r).toMatchObject({ ok: false, fieldErrors: { [field]: expect.any(Array) } });
    expect(buatAkunLogin).not.toHaveBeenCalled();
  });

  it("kamar ternyata sudah ditempati: kedua file KTP dihapus dan akun dibatalkan", async () => {
    tx.kamar.updateMany.mockResolvedValue({ count: 0 });
    const r = await tambahPenghuni(null, formPenghuni(KTP_PASANGAN));
    expect(r.ok).toBe(false);
    expect(batalkanAkunLogin).toHaveBeenCalledWith("u1");
    expect(hapusFile).toHaveBeenCalledWith("privat/identitas/ktp1.png");
    expect(hapusFile).toHaveBeenCalledWith("privat/identitas/ktp2.png");
  });

  it("isian pasangan tanpa centang diabaikan", async () => {
    tx.kamar.updateMany.mockResolvedValue({ count: 1 });
    tx.penghuni.create.mockResolvedValue({ id: "p1" });
    const tanpaCentang = tanpa(KTP_PASANGAN, "adaPasangan");

    expect((await tambahPenghuni(null, formPenghuni(tanpaCentang))).ok).toBe(true);
    expect(simpanFile).toHaveBeenCalledTimes(1);
    expect(tx.penghuni.create.mock.calls[0][0].data).not.toHaveProperty("pasanganNama");
  });
});

describe("ubahPenghuni: data pasangan dan kontak darurat", () => {
  const formUbah = (tambahan: Record<string, string | File> = {}) => {
    const fd = formPenghuni(tambahan);
    fd.delete("fotoIdentitas");
    fd.set("penghuniId", "p1");
    return fd;
  };
  const lama = (ktpPasangan: string | null) =>
    prismaMock.penghuni.findUnique.mockResolvedValue({
      id: "p1",
      fotoIdentitasPath: "privat/identitas/ktp1.png",
      pasanganFotoIdentitasPath: ktpPasangan,
      tanggalKeluar: null,
      user: { name: "Budi Santoso" },
    });

  // CR-002. Nama penghuni tidak ada di form ubah, jadi dibandingkan dengan nama akunnya di database.
  it.each([
    ["nomor HP", { kontakDaruratHp: "081234567890" }, "kontakDaruratHp"],
    ["nama", { kontakDaruratNama: "budi santoso" }, "kontakDaruratNama"],
  ])("kontak darurat dengan %s penghuni sendiri ditolak", async (_nama, isian, field) => {
    lama(null);
    const r = await ubahPenghuni(null, formUbah(isian));
    expect(r).toMatchObject({ ok: false, fieldErrors: { [field]: [expect.stringContaining("penghuni sendiri")] } });
    expect(prismaMock.penghuni.update).not.toHaveBeenCalled();
    expect(simpanFile).not.toHaveBeenCalled();
  });

  it("centang dilepas: data pasangan dikosongkan dan KTP-nya dihapus", async () => {
    lama("privat/identitas/ktp2.png");
    await expect(ubahPenghuni(null, formUbah())).rejects.toThrow("REDIRECT /admin/penghuni/p1?disimpan=1");
    expect(prismaMock.penghuni.update.mock.calls[0][0].data).toMatchObject({
      pasanganNama: null,
      pasanganNoHp: null,
      pasanganJenisKelamin: null,
      pasanganFotoIdentitasPath: null,
    });
    expect(hapusFile).toHaveBeenCalledWith("privat/identitas/ktp2.png");
    expect(hapusFile).not.toHaveBeenCalledWith("privat/identitas/ktp1.png");
  });

  it("pasangan sudah punya KTP: boleh simpan tanpa unggah ulang, file lama tetap", async () => {
    lama("privat/identitas/ktp2.png");
    const tanpaFile = tanpa(KTP_PASANGAN, "fotoPasangan");
    await expect(ubahPenghuni(null, formUbah(tanpaFile))).rejects.toThrow("REDIRECT");
    const data = prismaMock.penghuni.update.mock.calls[0][0].data;
    expect(data).toMatchObject({ pasanganNama: "Siti" });
    expect(data).not.toHaveProperty("pasanganFotoIdentitasPath");
    expect(hapusFile).not.toHaveBeenCalled();
  });

  it("pasangan baru tanpa KTP ditolak", async () => {
    lama(null);
    const tanpaFile = tanpa(KTP_PASANGAN, "fotoPasangan");
    const r = await ubahPenghuni(null, formUbah(tanpaFile));
    expect(r).toMatchObject({ ok: false, fieldErrors: { fotoPasangan: expect.any(Array) } });
    expect(prismaMock.penghuni.update).not.toHaveBeenCalled();
  });

  it("KTP pasangan diganti: file baru dipakai, file lama dihapus setelahnya", async () => {
    lama("privat/identitas/ktp2.png");
    simpanFile.mockResolvedValue("privat/identitas/ktp3.png");
    await expect(ubahPenghuni(null, formUbah(KTP_PASANGAN))).rejects.toThrow("REDIRECT");
    expect(prismaMock.penghuni.update.mock.calls[0][0].data).toMatchObject({
      pasanganFotoIdentitasPath: "privat/identitas/ktp3.png",
    });
    expect(hapusFile).toHaveBeenCalledWith("privat/identitas/ktp2.png");
  });
});

describe("hapusPenghuni", () => {
  it("KTP penghuni dan KTP pasangan ikut dihapus", async () => {
    tx.penghuni.findUnique.mockResolvedValue({
      kamarId: "k1",
      fotoIdentitasPath: "privat/identitas/ktp1.png",
      pasanganFotoIdentitasPath: "privat/identitas/ktp2.png",
      _count: { tagihan: 0 },
    });
    await expect(hapusPenghuni(null, form({ penghuniId: "p1" }))).rejects.toThrow("REDIRECT /admin/penghuni");
    expect(hapusFile).toHaveBeenCalledWith("privat/identitas/ktp1.png");
    expect(hapusFile).toHaveBeenCalledWith("privat/identitas/ktp2.png");
  });

  it("dibatalkan jika penghuni dipindahkan di saat bersamaan, file KTP tidak ikut terhapus", async () => {
    tx.penghuni.findUnique.mockResolvedValue({
      kamarId: "k1",
      fotoIdentitasPath: "privat/identitas/ktp1.png",
      pasanganFotoIdentitasPath: null,
      _count: { tagihan: 0 },
    });
    tx.penghuni.deleteMany.mockResolvedValue({ count: 0 });
    const r = await hapusPenghuni(null, form({ penghuniId: "p1" }));
    expect(r).toMatchObject({ ok: false, error: expect.stringContaining("diubah orang lain") });
    expect(tx.penghuni.deleteMany).toHaveBeenCalledWith({ where: { id: "p1", kamarId: "k1" } });
    expect(tx.kamar.update).not.toHaveBeenCalled();
    expect(hapusFile).not.toHaveBeenCalled();
  });
});
