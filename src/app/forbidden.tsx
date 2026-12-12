import Link from "next/link";

import { HalamanPintu } from "@/components/shared/HalamanPintu";
import { buttonStyles } from "@/components/ui/Button";

export default function Forbidden() {
  return (
    <HalamanPintu
      kode="403"
      judul="Pintu ini terkunci"
      pesan="Akun ini tidak punya izin untuk membuka halaman tersebut. Kalau seharusnya bisa, hubungi pemilik kos."
      terkunci
    >
      {/* /login meneruskan pengguna yang sudah masuk ke beranda sesuai rolenya. */}
      <Link href="/login" className={buttonStyles()}>
        Ke akun saya
      </Link>
      <Link href="/kamar" className={buttonStyles({ variant: "secondary" })}>
        Lihat daftar kamar
      </Link>
    </HalamanPintu>
  );
}
