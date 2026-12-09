import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  labelBayar,
  MAKS_PELAT,
  ringkasStatusKamar,
  statusBayarBulanIni,
  susunTindakan,
  urutkanNomor,
} from "@/features/dashboard/rekap";

/**
 * Dashboard kamar (1.4.8): aturan rekap (fungsi murni) dan query dengan database palsu,
 * terutama bahwa foto identitas hanya diambil untuk Pemilik.
 */
const prismaMock = {
  kamar: { findMany: vi.fn() },
  pembayaran: { findMany: vi.fn(), count: vi.fn() },
  komplain: { findMany: vi.fn(), count: vi.fn() },
  tagihan: { findMany: vi.fn(), count: vi.fn() },
};
const requirePermission = vi.fn();

vi.mock("@/server/auth/session", () => ({ requirePermission: (p: unknown) => requirePermission(p) }));
vi.mock("@/server/db/prisma", () => ({ prisma: prismaMock }));

const { ambilPerluTindakan, ambilRekapKamar } = await import("@/features/dashboard/server/dashboard-queries");

const tgl = (iso: string) => new Date(`${iso}T00:00:00Z`);
const DES = { tahun: 2026, bulan: 12 };
const HARI_INI = tgl("2026-12-09");
// 9 Des 2026 10.00 WIB
const SEKARANG = new Date("2026-12-09T03:00:00Z");
const KTP = `privat/identitas/${"a".repeat(32)}.jpg`;

// ---------------------------------------------------------------------------
// Status bayar bulan berjalan
// ---------------------------------------------------------------------------

describe("statusBayarBulanIni", () => {
  const penghuni = { tanggalMasuk: tgl("2026-01-10"), hariJatuhTempo: 5 };

  it("memakai status tagihan bulan ini", () => {
    const t = (status: "LUNAS" | "MENUNGGU_VERIFIKASI" | "BELUM_BAYAR", jatuhTempo = "2026-12-05") => ({
      ...penghuni,
      tagihan: { status, jatuhTempo: tgl(jatuhTempo) },
    });
    expect(statusBayarBulanIni(t("LUNAS"), DES, HARI_INI)).toEqual({ jenis: "lunas" });
    expect(statusBayarBulanIni(t("MENUNGGU_VERIFIKASI"), DES, HARI_INI)).toEqual({ jenis: "menunggu" });
    expect(statusBayarBulanIni(t("BELUM_BAYAR"), DES, HARI_INI)).toEqual({ jenis: "belum", lewatJatuhTempo: true });
    expect(statusBayarBulanIni(t("BELUM_BAYAR", "2026-12-20"), DES, HARI_INI)).toEqual({
      jenis: "belum",
      lewatJatuhTempo: false,
    });
  });

  it("jatuh tempo hari ini belum dianggap lewat", () => {
    const s = statusBayarBulanIni({ ...penghuni, tagihan: { status: "BELUM_BAYAR", jatuhTempo: HARI_INI } }, DES, HARI_INI);
    expect(s).toEqual({ jenis: "belum", lewatJatuhTempo: false });
  });

  it("tanpa tagihan: belum diterbitkan jika wajib ditagih, selain itu mulai bulan depan", () => {
    expect(statusBayarBulanIni({ ...penghuni, tagihan: null }, DES, HARI_INI)).toEqual({ jenis: "belum-diterbitkan" });
    // masuk 20 Des, jatuh tempo tanggal 5: tagihan pertama periode Januari
    const baru = { tanggalMasuk: tgl("2026-12-20"), hariJatuhTempo: 5, tagihan: null };
    expect(statusBayarBulanIni(baru, DES, HARI_INI)).toEqual({ jenis: "belum-wajib" });
  });

  it("label ubin sesuai DESIGN.md §6.5", () => {
    expect(labelBayar({ jenis: "lunas" })).toEqual({ teks: "Lunas", nada: "ok" });
    expect(labelBayar({ jenis: "belum", lewatJatuhTempo: false })).toEqual({ teks: "Belum bayar", nada: "danger" });
    expect(labelBayar({ jenis: "belum", lewatJatuhTempo: true }).teks).toBe("Belum bayar, lewat jatuh tempo");
  });
});

describe("ringkasan dan urutan kamar", () => {
  it("menghitung per status", () => {
    const k = (["KOSONG", "TERISI", "TERISI", "TERBOOKING"] as const).map((status) => ({ status }));
    expect(ringkasStatusKamar(k)).toEqual({ total: 4, kosong: 1, terbooking: 1, terisi: 2 });
  });

  it("urutan alami: A2 sebelum A10, tidak mengubah array asal", () => {
    const asal = [{ nomor: "A10" }, { nomor: "B1" }, { nomor: "A2" }, { nomor: "a1" }];
    expect(urutkanNomor(asal).map((k) => k.nomor)).toEqual(["a1", "A2", "A10", "B1"]);
    expect(asal[0].nomor).toBe("A10");
  });
});

// ---------------------------------------------------------------------------
// Panel "Perlu tindakan"
// ---------------------------------------------------------------------------

describe("susunTindakan", () => {
  const kosong = { bukti: null, komplain: { jumlah: 0, item: [] }, tagihan: { jumlah: 0, item: [] } };

  it("tidak ada pekerjaan: tidak ada baris", () => {
    expect(susunTindakan(kosong)).toEqual([]);
  });

  it("baris diurutkan dari yang paling lama menunggu", () => {
    const baris = susunTindakan({
      bukti: { jumlah: 1, item: [{ dikirim: new Date("2026-12-08T02:00:00Z"), kamar: "A1" }] },
      komplain: {
        jumlah: 1,
        item: [{ id: "k1", judul: "Keran bocor", dilaporkan: new Date("2026-12-07T02:00:00Z"), kamar: "A4" }],
      },
      tagihan: { jumlah: 1, item: [{ tahun: 2026, bulan: 11, jatuhTempo: tgl("2026-11-05"), kamar: "B3" }] },
    });
    expect(baris.map((b) => b.jenis)).toEqual(["tagihan", "komplain", "bukti"]);
  });

  it("satu komplain dibuka langsung; beberapa komplain ke daftar", () => {
    const item = (id: string, kamar: string | null) => ({ id, judul: "Lampu mati", dilaporkan: tgl("2026-12-01"), kamar });
    const [satu] = susunTindakan({ ...kosong, komplain: { jumlah: 1, item: [item("k9", "A4")] } });
    expect(satu).toMatchObject({ href: "/admin/komplain/k9", tombol: "Buka komplain", jumlah: 1 });
    expect(satu.meta).toContain("Lampu mati");
    expect(satu.meta.startsWith("Dilaporkan")).toBe(true);

    const [banyak] = susunTindakan({ ...kosong, komplain: { jumlah: 2, item: [item("k1", "A4"), item("k2", null)] } });
    expect(banyak).toMatchObject({ href: "/admin/komplain", tombol: "Lihat komplain", kamar: ["A4"] });
    expect(banyak.meta.startsWith("Paling lama dilaporkan")).toBe(true);
  });

  it("pelat kamar unik, paling banyak MAKS_PELAT, sisanya dihitung", () => {
    const nomor = ["A1", "A1", "A2", null, "A3", "A4", "A5"];
    const [b] = susunTindakan({
      ...kosong,
      tagihan: {
        jumlah: nomor.length,
        item: nomor.map((kamar) => ({ tahun: 2026, bulan: 10, jatuhTempo: tgl("2026-10-05"), kamar })),
      },
    });
    expect(MAKS_PELAT).toBe(3);
    expect(b.kamar).toEqual(["A1", "A2", "A3"]);
    expect(b.kamarLainnya).toBe(2); // A4, A5
  });

  it("tagihan tertunggak dibuka di bulan yang paling lama", () => {
    const [b] = susunTindakan({
      ...kosong,
      tagihan: { jumlah: 1, item: [{ tahun: 2026, bulan: 10, jatuhTempo: tgl("2026-10-05"), kamar: "B3" }] },
    });
    expect(b.href).toBe("/admin/pembayaran?periode=2026-10");
  });

  it("jumlah memakai total sebenarnya walau item dibatasi", () => {
    const [b] = susunTindakan({
      ...kosong,
      bukti: { jumlah: 120, item: [{ dikirim: tgl("2026-12-01"), kamar: "A1" }] },
    });
    expect(b.jumlah).toBe(120);
  });
});

// ---------------------------------------------------------------------------
// Query: foto identitas hanya untuk Pemilik
// ---------------------------------------------------------------------------

function kamarDb(over: Record<string, unknown> = {}) {
  return {
    id: "kamar-a2",
    nomor: "A2",
    slug: "a2",
    tipe: "AC",
    harga: 900000,
    fasilitas: ["Kasur"],
    status: "TERISI",
    penghuni: {
      id: "p1",
      noHp: "081200000000",
      jenisIdentitas: "KTP",
      fotoIdentitasPath: KTP,
      tanggalMasuk: tgl("2026-01-10"),
      hariJatuhTempo: 5,
      user: { name: "Penghuni Uji" },
      tagihan: [{ status: "BELUM_BAYAR", nominal: 900000, jatuhTempo: tgl("2026-12-05") }],
    },
    komplain: [{ id: "k1", judul: "AC bocor", status: "DITERIMA", createdAt: tgl("2026-12-01") }],
    _count: { komplain: 1 },
    ...over,
  };
}

describe("ambilRekapKamar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.kamar.findMany.mockResolvedValue([kamarDb(), kamarDb({ id: "kamar-a10", nomor: "A10", slug: "a10", penghuni: null, status: "KOSONG", komplain: [], _count: { komplain: 0 } })]);
  });

  it("wajib izin dashboard dan izin baca data yang ditampilkannya", async () => {
    requirePermission.mockResolvedValue({ user: { id: "u" }, role: "penjaga" });
    await ambilRekapKamar(SEKARANG);
    expect(requirePermission).toHaveBeenCalledWith({
      dashboard: ["read"],
      penghuni: ["read"],
      tagihan: ["read-all"],
      komplain: ["read-all"],
    });
  });

  it("Penjaga: path foto identitas tidak diambil dan tidak dikirim", async () => {
    requirePermission.mockResolvedValue({ user: { id: "u" }, role: "penjaga" });
    prismaMock.kamar.findMany.mockResolvedValue([kamarDb({ penghuni: { ...kamarDb().penghuni, fotoIdentitasPath: undefined } })]);

    const hasil = await ambilRekapKamar(SEKARANG);

    const arg = prismaMock.kamar.findMany.mock.calls[0][0];
    expect(arg.select.penghuni.select.fotoIdentitasPath).toBe(false);
    expect(hasil.bolehLihatIdentitas).toBe(false);
    expect(hasil.kamar[0].penghuni?.fotoIdentitas).toBeNull();
    expect(JSON.stringify(hasil)).not.toContain("identitas/");
  });

  it("Pemilik: foto identitas dikirim sebagai URL yang dicek izinnya, bukan path mentah", async () => {
    requirePermission.mockResolvedValue({ user: { id: "u" }, role: "pemilik" });
    const hasil = await ambilRekapKamar(SEKARANG);

    expect(prismaMock.kamar.findMany.mock.calls[0][0].select.penghuni.select.fotoIdentitasPath).toBe(true);
    const p = hasil.kamar.find((k) => k.nomor === "A2")?.penghuni;
    expect(p?.fotoIdentitas).toEqual({ url: `/api/files/${KTP}`, pdf: false });
    expect(p).not.toHaveProperty("fotoIdentitasPath");
  });

  it("menghitung status bayar periode berjalan, flag komplain, dan urutan nomor", async () => {
    requirePermission.mockResolvedValue({ user: { id: "u" }, role: "pemilik" });
    const hasil = await ambilRekapKamar(SEKARANG);

    const where = prismaMock.kamar.findMany.mock.calls[0][0].select.penghuni.select.tagihan.where;
    expect(where).toEqual({ tahun: 2026, bulan: 12 });
    expect(hasil.kamar.map((k) => k.nomor)).toEqual(["A2", "A10"]);
    expect(hasil.kamar[0].penghuni?.bayar).toEqual({ jenis: "belum", lewatJatuhTempo: true });
    expect(hasil.kamar[0].komplainAktif.jumlah).toBe(1);
    expect(hasil.kamar[1].komplainAktif.jumlah).toBe(0);
    expect(hasil.ringkas).toEqual({ total: 2, kosong: 1, terbooking: 0, terisi: 1 });
  });
});

describe("ambilPerluTindakan", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    for (const m of [prismaMock.pembayaran, prismaMock.komplain, prismaMock.tagihan]) {
      m.findMany.mockResolvedValue([]);
      m.count.mockResolvedValue(0);
    }
  });

  it("Penjaga tidak melihat baris bukti bayar (verifikasi hanya Pemilik)", async () => {
    requirePermission.mockResolvedValue({ user: { id: "u" }, role: "penjaga" });
    await ambilPerluTindakan(SEKARANG);
    expect(prismaMock.pembayaran.findMany).not.toHaveBeenCalled();
    expect(prismaMock.pembayaran.count).not.toHaveBeenCalled();
  });

  it("Pemilik melihat bukti bayar; tagihan dianggap lewat jika jatuh tempo sebelum hari ini (WIB)", async () => {
    requirePermission.mockResolvedValue({ user: { id: "u" }, role: "pemilik" });
    prismaMock.pembayaran.findMany.mockResolvedValue([
      { createdAt: tgl("2026-12-08"), tagihan: { penghuni: { kamar: { nomor: "A1" } } } },
    ]);
    prismaMock.pembayaran.count.mockResolvedValue(1);

    const baris = await ambilPerluTindakan(SEKARANG);

    expect(baris).toHaveLength(1);
    expect(baris[0]).toMatchObject({ jenis: "bukti", kamar: ["A1"], href: "/admin/pembayaran" });
    expect(prismaMock.tagihan.findMany.mock.calls[0][0].where).toEqual({
      status: "BELUM_BAYAR",
      jatuhTempo: { lt: HARI_INI },
    });
    expect(prismaMock.komplain.findMany.mock.calls[0][0].where).toEqual({ status: "DITERIMA" });
  });
});
