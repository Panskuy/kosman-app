import os from "node:os";
import path from "node:path";

import { defineConfig } from "vitest/config";

const root = import.meta.dirname;

export default defineConfig({
  resolve: {
    alias: [
      // "@/..." saja; "@prisma/client" dan paket ber-scope lain tidak boleh ikut ter-alias.
      { find: /^@\//, replacement: `${path.join(root, "src")}/` },
      // "server-only" melempar error di luar React Server Components; di test diganti modul kosong.
      { find: /^server-only$/, replacement: path.join(root, "tests/helpers/server-only.ts") },
    ],
  },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
    // Nilai palsu: unit test tidak pernah tersambung ke database (ATURAN-KODE §8).
    env: {
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://test:test@127.0.0.1:1/tidak-dipakai",
      BETTER_AUTH_SECRET: "rahasia-palsu-khusus-unit-test-0123456789",
      BETTER_AUTH_URL: "http://localhost:3000",
      UPLOAD_DIR: path.join(os.tmpdir(), "kosman-unit-test-storage"),
    },
    restoreMocks: true,
  },
});
