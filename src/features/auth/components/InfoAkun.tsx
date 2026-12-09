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
        <p className="truncate text-sm font-medium">{user.name}</p>
        <p className="truncate text-xs text-neutral-500">
          {ROLE_LABEL[role]} · {user.email}
        </p>
      </div>
      <LogoutButton />
    </div>
  );
}
