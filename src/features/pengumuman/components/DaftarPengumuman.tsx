import { KotakTanggal } from "@/components/shared/KotakTanggal";
import { formatTanggal, formatWaktu } from "@/lib/format";

import type { PengumumanTampil } from "../server/pengumuman-queries";

/** Id elemen satu pengumuman, dipakai tautan dari beranda (#pengumuman-...). */
export const idPengumuman = (id: string) => `pengumuman-${id}`;

function Tanggal({ tanggal }: { tanggal: Date }) {
  const [hari, bulan] = formatTanggal(tanggal).split(" ");
  return <KotakTanggal atas={hari} bawah={bulan} />;
}

/** Daftar pengumuman lengkap, terbaru di atas. Isi berupa teks biasa; baris baru dipertahankan. */
export function DaftarPengumuman({
  pengumuman,
  bertanggal = false,
}: {
  pengumuman: PengumumanTampil[];
  /** Kotak tanggal di samping isi. */
  bertanggal?: boolean;
}) {
  return (
    <ul className="flex flex-col gap-3">
      {pengumuman.map((p) => (
        <li key={p.id}>
          <article
            id={idPengumuman(p.id)}
            aria-labelledby={`${idPengumuman(p.id)}-judul`}
            className="flex scroll-mt-20 gap-4 rounded-[20px] border border-garis bg-permukaan p-4 target:border-2 target:border-kuningan-garis sm:p-5"
          >
            {bertanggal && <Tanggal tanggal={p.createdAt} />}
            <div className="flex min-w-0 flex-1 flex-col gap-2">
            <h3 id={`${idPengumuman(p.id)}-judul`} className="font-semibold break-words">
              {p.judul}
            </h3>
            <p className="text-sm text-redup">
              <time dateTime={p.createdAt.toISOString()}>{formatWaktu(p.createdAt)}</time>
              {p.penulis && <> · oleh {p.penulis}</>}
            </p>
            <p className="text-[15px] leading-[22px] break-words whitespace-pre-line">{p.isi}</p>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
