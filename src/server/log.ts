import "server-only";

/**
 * Log terstruktur: satu baris JSON per kejadian, mudah dicari (grep/jq) dan dikirim
 * ke layanan log nanti. JANGAN masukkan data pribadi (no HP, KTP, password, isi form)
 * ke `data`; cukup ID.
 */
type Level = "info" | "warn" | "error";
type Data = Record<string, string | number | boolean | null | undefined>;

/** Ringkas error tanpa membawa isi query: pesan Prisma bisa memuat nilai input. */
export function ringkasError(error: unknown): Data {
  if (!(error instanceof Error)) return { error: String(error).slice(0, 200) };
  const kode = (error as { code?: unknown }).code;
  const amanDitampilkan = error.name !== "PrismaClientValidationError";
  return {
    error: error.name,
    kode: typeof kode === "string" ? kode : undefined,
    pesan: amanDitampilkan ? error.message.slice(0, 300) : undefined,
    stack: process.env.NODE_ENV === "production" ? undefined : error.stack?.split("\n").slice(1, 4).join(" | "),
  };
}

function tulis(level: Level, kejadian: string, data?: Data) {
  const baris = JSON.stringify({ waktu: new Date().toISOString(), level, kejadian, ...data });
  if (level === "error") console.error(baris);
  else if (level === "warn") console.warn(baris);
  else console.info(baris);
}

export const log = {
  info: (kejadian: string, data?: Data) => tulis("info", kejadian, data),
  warn: (kejadian: string, data?: Data) => tulis("warn", kejadian, data),
  error: (kejadian: string, error?: unknown, data?: Data) =>
    tulis("error", kejadian, { ...data, ...(error === undefined ? {} : ringkasError(error)) }),
};
