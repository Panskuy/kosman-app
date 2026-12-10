import { beforeEach, describe, expect, it, vi } from "vitest";

import { isiPengingat, rentangPengingat, sisaHari, tautanTagihan } from "@/features/pembayaran/pengingat";

/**
 * Pengingat tagihan H-3 (TASKS.md 1.4.3): isi pesan, job pengirim dengan database palsu,
 * dan endpoint cron yang dilindungi CRON_SECRET.
 */
const tx = {
  tagihan: { updateMany: vi.fn() },
  notifikasi: { create: vi.fn() },
};
const prismaMock = {
  $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
  tagihan: { findMany: vi.fn() },
};
const envMock = { CRON_SECRET: "kunci-cron-palsu-untuk-unit-test-0123456789" as string | null };

vi.mock("@/server/db/prisma", () => ({ prisma: prismaMock }));
vi.mock("@/config/env", () => ({ env: envMock }));

const tgl = (iso: string) => new Date(`${iso}T00:00:00Z`);
// 9 Des 2026 jam 09.00 WIB
const SEKARANG = new Date("2026-12-09T02:00:00Z");

describe("isi pengingat", () => {
  const tagihan = { tahun: 2026, bulan: 12, nominal: 1_500_000, jatuhTempo: tgl("2026-12-12") };

  it("H-3: judul menyebut periode dan sisa hari, pesan menyebut nominal dan tanggal", () => {
    expect(isiPengingat(tagihan, tgl("2026-12-09"))).toEqual({
      judul: "Tagihan Desember 2026 jatuh tempo 3 hari lagi",
      pesan: "Sewa Rp1.500.000 jatuh tempo 12 Des 2026. Transfer lalu unggah bukti bayarnya supaya tidak terlambat.",
    });
  });

  it("job terlambat jalan: besok dan hari ini", () => {
    expect(isiPengingat(tagihan, tgl("2026-12-11")).judul).toBe("Tagihan Desember 2026 jatuh tempo besok");
    expect(isiPengingat(tagihan, tgl("2026-12-12")).judul).toBe("Tagihan Desember 2026 jatuh tempo hari ini");
  });

  it("sisa hari dan rentang H-3", () => {
    expect(sisaHari(tgl("2027-01-02"), tgl("2026-12-30"))).toBe(3);
    expect(rentangPengingat(tgl("2026-12-30"))).toEqual({ dari: tgl("2026-12-30"), sampai: tgl("2027-01-02") });
  });

  it("tautan ke kartu tagihan", () => {
    expect(tautanTagihan("t1")).toBe("/penghuni/tagihan#tagihan-t1");
  });
});

describe("kirimPengingatTagihan", () => {
  const baris = (id: string, jatuhTempo: string) => ({
    id,
    tahun: 2026,
    bulan: 12,
    nominal: 1_000_000,
    jatuhTempo: tgl(jatuhTempo),
    penghuni: { userId: `u-${id}` },
  });

  beforeEach(() => {
    prismaMock.tagihan.findMany.mockReset();
    tx.tagihan.updateMany.mockReset().mockResolvedValue({ count: 1 });
    tx.notifikasi.create.mockReset().mockResolvedValue({ id: "n" });
  });

  it("mencari tagihan BELUM_BAYAR yang belum diingatkan, jatuh tempo hari ini sampai H+3 (WIB)", async () => {
    prismaMock.tagihan.findMany.mockResolvedValue([]);
    const { kirimPengingatTagihan } = await import("@/server/jobs/pengingat-tagihan");
    await kirimPengingatTagihan(SEKARANG);
    expect(prismaMock.tagihan.findMany.mock.calls[0][0].where).toEqual({
      status: "BELUM_BAYAR",
      pengingatTerkirimPada: null,
      jatuhTempo: { gte: tgl("2026-12-09"), lte: tgl("2026-12-12") },
    });
  });

  it("menandai tagihan dan membuat notifikasi in-app untuk akun penghuninya", async () => {
    prismaMock.tagihan.findMany.mockResolvedValue([baris("t1", "2026-12-12")]);
    const { kirimPengingatTagihan } = await import("@/server/jobs/pengingat-tagihan");

    expect(await kirimPengingatTagihan(SEKARANG)).toEqual({ ditemukan: 1, terkirim: 1, gagal: 0 });
    expect(tx.tagihan.updateMany).toHaveBeenCalledWith({
      where: { id: "t1", status: "BELUM_BAYAR", pengingatTerkirimPada: null },
      data: { pengingatTerkirimPada: SEKARANG },
    });
    expect(tx.notifikasi.create.mock.calls[0][0].data).toMatchObject({
      userId: "u-t1",
      tipe: "PENGINGAT_TAGIHAN",
      judul: "Tagihan Desember 2026 jatuh tempo 3 hari lagi",
      tautan: "/penghuni/tagihan#tagihan-t1",
    });
  });

  it("tidak dobel: tagihan yang keburu diingatkan proses lain atau dibayar dilewati", async () => {
    prismaMock.tagihan.findMany.mockResolvedValue([baris("t1", "2026-12-12")]);
    tx.tagihan.updateMany.mockResolvedValue({ count: 0 });
    const { kirimPengingatTagihan } = await import("@/server/jobs/pengingat-tagihan");

    expect(await kirimPengingatTagihan(SEKARANG)).toEqual({ ditemukan: 1, terkirim: 0, gagal: 0 });
    expect(tx.notifikasi.create).not.toHaveBeenCalled();
  });

  it("satu tagihan gagal tidak menghentikan tagihan lain", async () => {
    prismaMock.tagihan.findMany.mockResolvedValue([baris("t1", "2026-12-12"), baris("t2", "2026-12-12")]);
    tx.notifikasi.create.mockRejectedValueOnce(new Error("db putus")).mockResolvedValueOnce({ id: "n2" });
    const { kirimPengingatTagihan } = await import("@/server/jobs/pengingat-tagihan");

    expect(await kirimPengingatTagihan(SEKARANG)).toEqual({ ditemukan: 2, terkirim: 1, gagal: 1 });
  });
});

describe("POST /api/cron/pengingat-tagihan", () => {
  const panggil = async (header?: string) => {
    const { POST } = await import("@/app/api/cron/pengingat-tagihan/route");
    return POST(
      new Request("http://localhost/api/cron/pengingat-tagihan", {
        method: "POST",
        headers: header ? { authorization: header } : {},
      }),
    );
  };

  beforeEach(() => {
    envMock.CRON_SECRET = "kunci-cron-palsu-untuk-unit-test-0123456789";
    prismaMock.tagihan.findMany.mockReset().mockResolvedValue([]);
  });

  it("tanpa kunci atau kunci salah: 401, job tidak jalan", async () => {
    expect((await panggil()).status).toBe(401);
    expect((await panggil("Bearer salah")).status).toBe(401);
    expect(prismaMock.tagihan.findMany).not.toHaveBeenCalled();
  });

  it("CRON_SECRET belum diisi: 503, job tidak jalan", async () => {
    envMock.CRON_SECRET = null;
    expect((await panggil("Bearer apa-saja")).status).toBe(503);
    expect(prismaMock.tagihan.findMany).not.toHaveBeenCalled();
  });

  it("kunci benar: job jalan dan mengembalikan ringkasan", async () => {
    const res = await panggil("Bearer kunci-cron-palsu-untuk-unit-test-0123456789");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", ditemukan: 0, terkirim: 0, gagal: 0 });
  });
});
