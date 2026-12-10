import { beforeEach, describe, expect, it, vi } from "vitest";

/** Menu Akun Pengguna: akun penghuni tidak boleh dibuat terpisah dari data huniannya. */
const requirePermission = vi.fn();
const buatAkunLogin = vi.fn();

vi.mock("@/server/auth/session", () => ({ requirePermission: (p: unknown) => requirePermission(p) }));
vi.mock("@/server/db/prisma", () => ({ prisma: {} }));
vi.mock("@/server/auth/auth", () => ({ auth: { api: {} } }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("@/features/auth/server/akun", () => ({
  buatAkunLogin: (d: unknown) => buatAkunLogin(d),
  kodeErrorAuth: () => undefined,
}));

const { buatAkun } = await import("@/features/auth/server/pengguna-actions");

function form(data: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.append(k, v);
  return fd;
}

const isian = { name: "Rina", email: "rina@contoh.com", password: "rahasia-123" };

beforeEach(() => {
  vi.clearAllMocks();
  requirePermission.mockResolvedValue({ user: { id: "pemilik-1" }, role: "pemilik" });
  buatAkunLogin.mockResolvedValue({ ok: true, id: "u9" });
});

describe("buatAkun", () => {
  it("akun penghuni ditolak: harus didaftarkan lewat menu Penghuni bersama datanya", async () => {
    const r = await buatAkun(null, form({ ...isian, role: "penghuni" }));
    expect(r.ok).toBe(false);
    expect(buatAkunLogin).not.toHaveBeenCalled();
  });

  it("akun penjaga tetap bisa dibuat", async () => {
    const r = await buatAkun(null, form({ ...isian, role: "penjaga" }));
    expect(r).toEqual({ ok: true, data: { id: "u9", email: "rina@contoh.com" } });
    expect(buatAkunLogin).toHaveBeenCalledWith({ ...isian, role: "penjaga" });
  });

  it("email sudah dipakai: pesan di isian email", async () => {
    buatAkunLogin.mockResolvedValue({ ok: false, emailDipakai: true });
    const r = await buatAkun(null, form({ ...isian, role: "penjaga" }));
    expect(r).toMatchObject({ ok: false, fieldErrors: { email: expect.any(Array) } });
  });
});
