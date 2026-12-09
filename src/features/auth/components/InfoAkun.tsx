import Link from "next/link";

import { ROLE_LABEL, type Role } from "@/config/permissions";

import { LogoutButton } from "./LogoutButton";

type Props = {
  user: { name: string; email: string };
  role: Role;
};

/** Nama, role, email, dan tombol keluar untuk bagian bawah menu. */
export function InfoAkun({ user, role }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{user.name}</p>
        <p className="truncate text-xs text-redup">
          {ROLE_LABEL[role]} · {user.email}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link href="/admin/akun" className="inline-flex min-h-11 items-center text-sm text-tinta underline underline-offset-2 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          Ganti password
        </Link>
        <LogoutButton />
      </div>
    </div>
  );
}
