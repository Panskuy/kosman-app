import { PelatKamar } from "@/components/ui/PelatKamar";
import { cn } from "@/lib/cn";

/** Deretan pintu di hero: pintu tengah terbuka (kamar kosong), semua berayun saat disorot. Hanya gambar. */
export function TigaPintu({ kiri, tengah, kanan }: { kiri?: string; tengah?: string; kanan?: string }) {
  return (
    <div aria-hidden="true" className="flex items-end justify-center gap-2 border-b-2 border-kuningan-garis sm:gap-3">
      <Pintu nomor={kiri} jeda={200} />
      <Pintu nomor={tengah} jeda={450} terbuka />
      <Pintu nomor={kanan} jeda={700} />
    </div>
  );
}

function Pintu({ nomor, jeda, terbuka = false }: { nomor?: string; jeda: number; terbuka?: boolean }) {
  return (
    <div
      className={cn(
        "pintu-naik group w-1/3 rounded-t-[14px] bg-brand-soft p-1.5 pb-0 sm:p-2 sm:pb-0",
        terbuka ? "max-w-40" : "max-w-32",
      )}
      style={{ animationDelay: `${jeda}ms` }}
    >
      {/* Di balik daun pintu: ruang terang. Ayunan masuk di lapisan luar, ayunan hover di daun pintu. */}
      <div className="rounded-t-[10px] bg-kuningan">
        <div
          className={cn("origin-left", terbuka && "pintu-terbuka")}
          style={terbuka ? { animationDelay: "1400ms" } : undefined}
        >
          <div
            className={cn(
              "flex origin-left flex-col items-center rounded-t-[10px] border border-b-0 border-kuningan-garis px-2 pt-4 sm:px-3",
              "transition-transform duration-500 ease-out",
              terbuka
                ? "h-64 bg-brand-hover group-hover:[transform:perspective(700px)_rotateY(-42deg)] sm:h-80"
                : "h-52 bg-brand group-hover:[transform:perspective(700px)_rotateY(-48deg)] sm:h-64",
            )}
          >
            {nomor && <PelatKamar nomor={nomor} className="text-sm sm:text-base" />}
            <div className="mt-4 h-1/3 w-full rounded-[6px] border border-brand-soft/25" />
            <div className="mt-3 size-3 self-end rounded-full bg-kuningan transition-transform duration-300 group-hover:scale-150" />
            <div className="mt-3 mb-4 w-full flex-1 rounded-[6px] border border-brand-soft/25" />
          </div>
        </div>
      </div>
    </div>
  );
}
