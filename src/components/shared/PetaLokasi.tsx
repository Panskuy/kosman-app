import { buttonStyles } from "@/components/ui/Button";

/** Kata kunci peta bila ALAMAT_KOS belum diisi: Google Maps mencarinya berdasarkan nama. */
const NAMA_DI_PETA = "Zanjabila Kos";

/**
 * Lokasi kos: peta Google (tanpa API key) dan alamat bila sudah diisi.
 * Domain peta diizinkan lewat `frame-src` di next.config.ts.
 */
export function PetaLokasi({ alamat }: { alamat: string | null }) {
  const cari = encodeURIComponent(alamat ?? NAMA_DI_PETA);

  return (
    <section aria-labelledby="lokasi-judul" className="pita gulir flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="lokasi-judul" className="font-display text-[28px] leading-9">
            Lokasi kos
          </h2>
          {alamat && <address className="mt-1 max-w-lg whitespace-pre-line text-redup not-italic">{alamat}</address>}
        </div>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${cari}`}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonStyles({ variant: "secondary" })}
        >
          Buka di Google Maps
        </a>
      </div>
      <div className="relative pt-6">
        <svg
          viewBox="0 0 40 52"
          aria-hidden="true"
          className="absolute top-0 left-1/2 z-10 h-14 w-11 -translate-x-1/2 text-brand"
        >
          <path d="M20 0C9 0 0 8.6 0 19.5 0 34 20 52 20 52s20-18 20-32.5C40 8.600 31 0 20 0Z" fill="currentColor" />
          <circle cx="20" cy="19" r="8" className="fill-kuningan" />
        </svg>
        <iframe
        title="Peta lokasi Zanjabila Kos"
        src={`https://www.google.com/maps?q=${cari}&output=embed`}
        loading="lazy"
        className="h-80 w-full rounded-tl-[96px] rounded-br-[96px] border-4 border-brand bg-foto sm:h-[28rem]"
        />
      </div>
    </section>
  );
}
