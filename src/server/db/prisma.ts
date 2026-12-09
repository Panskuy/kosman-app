import { PrismaClient } from "@prisma/client";

import { env } from "@/config/env";

// Satu instance PrismaClient. Saat dev, hot reload Next.js tidak membuat koneksi baru terus-menerus.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
