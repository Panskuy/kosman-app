import { formatWaktu } from "@/lib/format";

import type { PengumumanTampil } from "../server/pengumuman-queries";

/** Id elemen satu pengumuman, dipakai tautan dari beranda (#pengumuman-...). */
export const idPengumuman = (id: string) => `pengumuman-${id}`;

/** Daftar pengumuman lengkap, terbaru di atas. Isi berupa teks biasa; baris baru dipertahankan. */
export function DaftarPengumuman({ pengumuman }: { pengumuman: PengumumanTampil[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {pengumuman.map((p) => (
        <li key={p.id}>
          <article
            id={idPengumuman(p.id)}
            aria-labelledby={`${idPengumuman(p.id)}-judul`}
            className="flex scroll-mt-6 flex-col gap-2 rounded-[14px] border border-garis bg-permukaan p-4 target:border-kuningan-garis sm:p-5"
          >
            <h3 id={`${idPengumuman(p.id)}-judul`} className="font-semibold break-words">
              {p.judul}
            </h3>
            <p className="text-sm text-redup">
              <time dateTime={p.createdAt.toISOString()}>{formatWaktu(p.createdAt)}</time>
              {p.penulis && <> · oleh {p.penulis}</>}
            </p>
            <p className="text-[15px] leading-[22px] break-words whitespace-pre-line">{p.isi}</p>
          </article>
        </li>
      ))}
    </ul>
  );
}
