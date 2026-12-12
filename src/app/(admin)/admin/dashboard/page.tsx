import type { Metadata } from "next";
import Link from "next/link";

import { Ikon } from "@/components/shared/Ikon";
import { buttonStyles } from "@/components/ui/Button";
import { roleHasPermission } from "@/config/permissions";
import { PanelPerluTindakan } from "@/features/dashboard/components/PanelPerluTindakan";
import { LegendaKamar, PapanKamar, type KamarTampil } from "@/features/dashboard/components/PapanKamar";
import { labelBayar } from "@/features/dashboard/rekap";
import { ambilPerluTindakan, ambilRekapKamar, type RekapKamar } from "@/features/dashboard/server/dashboard-queries";
import { TIPE_KAMAR_LABEL } from "@/features/kamar/schemas/kamar-schema";
import { labelPeriode } from "@/features/pembayaran/periode";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { requirePermission } from "@/server/auth/session";

export const metadata: Metadata = { title: "Dashboard Kamar" };

function keTampilan(k: RekapKamar): KamarTampil {
  const p = k.penghuni;
  return {
    id: k.id,
    nomor: k.nomor,
    slug: k.slug,
    tipe: TIPE_KAMAR_LABEL[k.tipe],
    status: k.status,
    harga: formatRupiah(k.harga),
    fasilitas: k.fasilitas,
    komplain: {
      jumlah: k.komplainAktif.jumlah,
      daftar: k.komplainAktif.daftar.map((c) => ({
        id: c.id,
        judul: c.judul,
        status: c.status,
        dilaporkan: formatTanggal(c.createdAt),
      })),
    },
    penghuni: p && {
      id: p.id,
      nama: p.nama,
      noHp: p.noHp,
      masuk: formatTanggal(p.tanggalMasuk),
      hariJatuhTempo: p.hariJatuhTempo,
      jenisIdentitas: p.jenisIdentitas,
      fotoIdentitas: p.fotoIdentitas,
      bayar: labelBayar(p.bayar),
      tagihan: p.tagihan && { nominal: formatRupiah(p.tagihan.nominal), jatuhTempo: formatTanggal(p.tagihan.jatuhTempo) },
    },
  };
}

export default async function AdminDashboardPage() {
  const session = await requirePermission({ dashboard: ["read"] });
  const bolehKelolaKamar = roleHasPermission(session.role, { kamar: ["update-status"] });
  const bolehTambahKamar = roleHasPermission(session.role, { kamar: ["create"] });

  const sekarang = new Date();
  const [rekap, tindakan] = await Promise.all([ambilRekapKamar(sekarang), ambilPerluTindakan(sekarang)]);
  const { ringkas } = rekap;

  return (
    <div className="flex flex-col gap-8">
      <div className="kepala-admin">
        <h1 className="text-[30px] leading-9">Dashboard Kamar</h1>
        <p className="mt-1 text-sm text-redup">Keadaan kos pada {labelPeriode(rekap.periode)}.</p>
        <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: "Semua kamar", nilai: ringkas.total, ikon: "petak" as const, warna: "bg-brand-soft text-brand" },
            { label: "Kosong", nilai: ringkas.kosong, ikon: "pintu" as const, warna: "bg-ok-soft text-ok" },
            { label: "Terbooking", nilai: ringkas.terbooking, ikon: "tanggal" as const, warna: "bg-warn-soft text-warn" },
            { label: "Terisi", nilai: ringkas.terisi, ikon: "orang" as const, warna: "bg-netral-soft text-netral" },
          ].map((r) => (
            <div key={r.label} className="flex items-center gap-3 rounded-[14px] bg-permukaan p-3">
              <Ikon nama={r.ikon} className={r.warna} />
              <div>
                <dt className="text-[13px] leading-[19px] text-redup">{r.label}</dt>
                <dd className="font-display text-2xl leading-7 tabular-nums">{r.nilai}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>

      <PanelPerluTindakan baris={tindakan} />

      <section aria-labelledby="kamar-judul" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id="kamar-judul" className="font-display text-lg leading-6">
            Semua kamar
          </h2>
          {ringkas.total > 0 && <LegendaKamar />}
        </div>

        {ringkas.total === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-[20px] border border-garis bg-permukaan p-4 text-sm">
            <p>
              Belum ada kamar yang dicatat. Ubin kamar, status bayar, dan komplain akan muncul di sini setelah kamar
              ditambahkan{bolehTambahKamar ? "." : " oleh pemilik."}
            </p>
            {bolehTambahKamar && (
              <Link href="/admin/kamar" className={buttonStyles({ variant: "secondary" })}>
                Buka daftar kamar
              </Link>
            )}
          </div>
        ) : (
          <>
            <p className="text-sm text-redup">
              Pilih kamar untuk melihat harga, fasilitas, penghuni, dan komplainnya.
              {!rekap.bolehLihatIdentitas && " Foto identitas penghuni hanya bisa dilihat pemilik."}
            </p>
            <PapanKamar kamar={rekap.kamar.map(keTampilan)} bolehKelolaKamar={bolehKelolaKamar} />
          </>
        )}
      </section>
    </div>
  );
}
