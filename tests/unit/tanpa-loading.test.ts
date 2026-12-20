import { readdirSync } from "node:fs";

import { describe, expect, it } from "vitest";

describe("src/app", () => {
  // loading.tsx membuat aksi di halamannya macet walau data tersimpan (ATURAN-KODE §7).
  it("tidak memakai loading.tsx", () => {
    const berkas = readdirSync("src/app", { recursive: true, encoding: "utf8" });
    expect(berkas.length).toBeGreaterThan(0);
    expect(berkas.filter((nama) => /(^|[\\/])loading\.[jt]sx?$/.test(nama))).toEqual([]);
  });
});
