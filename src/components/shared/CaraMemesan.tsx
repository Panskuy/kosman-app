import type { ReactNode } from "react";

const LANGKAH: { judul: string; isi: string; gambar: ReactNode }[] = [
  {
    judul: "Pilih kamar",
    isi: "Bandingkan foto, ukuran, fasilitas, dan harga kamar yang masih kosong.",
    gambar: <GambarPilih />,
  },
  {
    judul: "Chat pengelola",
    isi: "Tombol di halaman kamar membuka WhatsApp dengan pesan berisi detail kamarnya.",
    gambar: <GambarChat />,
  },
  {
    judul: "Daftar sebagai penghuni",
    isi: "Setelah sepakat, pemilik mencatat datamu dan membuatkan akun.",
    gambar: <GambarKunci />,
  },
];

/** Tiga langkah memesan kamar di landing page. Gambarnya hiasan; isinya ada di judul dan teks. */
export function CaraMemesan() {
  return (
    <section aria-labelledby="pesan-judul" className="pita gulir flex flex-col gap-8">
      <div className="text-center">
        <h2 id="pesan-judul" className="font-display text-[28px] leading-9">
          Cara memesan
        </h2>
        <p className="mt-1 text-redup">Dari lihat-lihat sampai pegang kunci, tiga langkah.</p>
      </div>

      <ol className="gulir-anak relative grid gap-7 md:grid-cols-3 md:gap-6">
        {/* Jalur berkelok penghubung antar langkah, hanya di layar lebar. */}
        <li aria-hidden="true" className="absolute inset-x-[16%] top-12 hidden h-24 md:block">
          <svg viewBox="0 0 600 80" preserveAspectRatio="none" className="size-full text-kuningan-garis">
            <path
              d="M0 40C75 -20 225 -20 300 40S525 100 600 40"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeDasharray="2 14"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </li>
        {LANGKAH.map((l, i) => (
          <li
            key={l.judul}
            className={`group relative flex items-center gap-4 md:flex-col md:gap-0 md:text-center ${i === 1 ? "md:mt-14" : ""}`}
          >
            <div
              aria-hidden="true"
              className="relative size-24 shrink-0 rounded-full border-4 border-kuningan bg-permukaan transition-[scale,rotate] duration-300 group-hover:scale-105 md:size-48 md:border-8"
            >
              <span className="relative block size-full overflow-hidden rounded-full">
                {/* Gambar dibuat untuk bidang 176 px, di HP diperkecil separuh. */}
                <span className="absolute top-1/2 left-1/2 flex size-44 -translate-x-1/2 -translate-y-1/2 scale-50 items-center justify-center md:scale-100">
                  {l.gambar}
                </span>
              </span>
              <span className="absolute -top-2 -left-2 flex size-9 items-center justify-center rounded-full bg-brand font-display text-lg text-white transition-[rotate] duration-500 group-hover:rotate-[360deg] md:size-14 md:text-2xl">
                {i + 1}
              </span>
            </div>
            <div className="min-w-0 flex-1 md:flex-none">
              <h3 className="font-display text-lg md:mt-5 md:text-xl">{l.judul}</h3>
              <p className="mt-1 text-sm text-redup md:mt-2 md:max-w-64 md:text-base">{l.isi}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Deretan pintu kecil dengan kaca pembesar yang bergeser saat disorot. */
function GambarPilih() {
  return (
    <div className="relative flex items-end gap-2 self-end pb-4">
      {[0, 1, 2].map((i) => (
        <span key={i} className="relative block h-24 w-14 rounded-t-[10px] border-4 border-b-0 border-permukaan bg-brand">
          <span className="absolute top-1/2 right-1.5 size-2 rounded-full bg-kuningan" />
        </span>
      ))}
      <svg
        viewBox="0 0 48 48"
        className="absolute top-4 -left-2 size-20 text-tinta transition-[translate] duration-500 ease-out group-hover:translate-x-[7.5rem]"
      >
        <circle cx="20" cy="20" r="13" className="fill-brand-soft/60" stroke="currentColor" strokeWidth="4" />
        <path d="m30 30 12 12" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      </svg>
    </div>
  );
}

/** Dua gelembung obrolan yang bergantian naik saat disorot. */
function GambarChat() {
  return (
    <div className="flex w-44 flex-col gap-3">
      <span className="flex w-32 flex-col gap-2 self-end rounded-[14px] rounded-br-none bg-brand p-3 transition-[translate] duration-300 group-hover:-translate-y-1.5">
        <span className="h-2 w-full rounded-full bg-brand-soft" />
        <span className="h-2 w-2/3 rounded-full bg-brand-soft" />
      </span>
      <span className="flex gap-1.5 self-start rounded-[14px] rounded-bl-none bg-segmen px-4 py-3.5">
        {["delay-0", "delay-100", "delay-200"].map((jeda) => (
          <span key={jeda} className={`size-2.5 rounded-full bg-garis-input transition-[translate] duration-300 group-hover:-translate-y-1.5 ${jeda}`} />
        ))}
      </span>
    </div>
  );
}

/** Kunci kamar yang memutar saat disorot. */
function GambarKunci() {
  return (
    <svg viewBox="0 0 96 96" className="size-28 text-brand transition-[rotate] duration-500 ease-out group-hover:-rotate-45">
      <circle cx="32" cy="32" r="18" className="fill-kuningan" stroke="currentColor" strokeWidth="7" />
      <circle cx="28" cy="28" r="5" fill="currentColor" />
      <path d="M45 45 78 78M66 66l9-9m1 19 8-8" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}
