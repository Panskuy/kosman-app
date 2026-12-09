import "dotenv/config";

import { defineConfig } from "prisma/config";

// Prisma CLI tidak otomatis membaca .env jika memakai file config ini,
// karena itu dotenv di-load di baris pertama.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
});
