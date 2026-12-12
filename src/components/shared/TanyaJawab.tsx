const TANYA_JAWAB = [
  {
    tanya: "Bisa ditempati berdua?",
    jawab: "Berdua hanya untuk pasangan suami istri, dengan harga sewa yang sama. Selain itu satu kamar untuk satu orang.",
  },
  { tanya: "Apa yang perlu disiapkan?", jawab: "KTP atau KTM, nomor HP, dan satu kontak darurat." },
  {
    tanya: "Bagaimana cara memesan?",
    jawab: "Lewat WhatsApp dari halaman kamar. Ketersediaan dan waktu mulai tinggal disepakati langsung dengan pengelola.",
  },
  {
    tanya: "Bagaimana memantau tagihan setelah tinggal?",
    jawab: "Lewat akun penghuni. Tagihan bulanan, unggah bukti bayar, dan status verifikasinya ada di sana.",
  },
];

/** Pertanyaan umum berbentuk obrolan: ketuk pertanyaan, balasannya muncul. */
export function TanyaJawab({ linkTanya }: { linkTanya: string | null }) {
  return (
    <section aria-labelledby="tanya-judul" className="gulir grid items-start gap-6 lg:grid-cols-[1fr_1.6fr] lg:gap-12">
      <div className="flex flex-col items-start gap-3">
        <h2 id="tanya-judul" className="font-display text-[28px] leading-9">
          Sering ditanyakan
        </h2>
        <p className="max-w-sm text-redup">Yang biasa ditanya sebelum pindah kos. Ketuk salah satu untuk lihat jawabannya.</p>
      </div>

      <div className="w-full max-w-md justify-self-center overflow-hidden rounded-[44px] border-[10px] border-tinta bg-permukaan">
        <div className="flex flex-col bg-brand px-5 pb-3 text-white">
          <span aria-hidden="true" className="mx-auto mb-3 h-5 w-28 rounded-b-[14px] bg-tinta" />
          <span className="flex items-center gap-3">
          <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-full bg-brand-soft font-display text-xl text-brand">
            Z
          </span>
          <span className="font-semibold">Pengelola Zanjabila Kos</span>
          </span>
        </div>

        <div className="flex flex-col gap-3 bg-segmen p-4 sm:p-5">
          {TANYA_JAWAB.map((t, i) => (
            // `name` sama: hanya satu balasan terbuka dalam satu waktu.
            <details key={t.tanya} name="tanya-jawab" open={i === 0} className="group flex flex-col">
              <summary className="ml-auto flex min-h-11 w-fit max-w-[85%] cursor-pointer list-none items-center rounded-[14px] rounded-br-none border-2 border-brand bg-permukaan px-4 py-2 font-semibold text-brand transition-[translate,background-color] duration-150 group-open:bg-brand group-open:text-white hover:-translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
                {t.tanya}
              </summary>
              <div className="dari-kiri">
                <p className="mt-3 max-w-[85%] rounded-[14px] rounded-bl-none bg-permukaan px-4 py-3">{t.jawab}</p>
              </div>
            </details>
          ))}
        </div>

        {linkTanya && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-garis px-4 py-3">
            <p className="text-sm text-redup">Pertanyaanmu belum ada di sini?</p>
            <a
              href={linkTanya}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-brand"
            >
              Tanya lewat WhatsApp
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
