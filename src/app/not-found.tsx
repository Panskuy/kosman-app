import type { Metadata } from "next";
import Link from "next/link";

import { HalamanPintu } from "@/components/shared/HalamanPintu";
import { buttonStyles } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

export default function NotFound() {
  return (
    <HalamanPintu
      kode="404"
      judul="Kamar ini tidak ada"
      pesan="Halaman yang kamu cari tidak ditemukan. Alamatnya mungkin salah ketik, atau datanya sudah dipindahkan atau dihapus."
    >
      <Link href="/kamar" className={buttonStyles()}>
        Lihat daftar kamar
      </Link>
      {/* /login meneruskan pengguna yang sudah masuk ke beranda sesuai rolenya. */}
      <Link href="/login" className={buttonStyles({ variant: "secondary" })}>
        Ke akun saya
      </Link>
    </HalamanPintu>
  );
}
