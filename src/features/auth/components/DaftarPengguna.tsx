import { isRole, ROLE_LABEL } from "@/config/permissions";
import { cn } from "@/lib/cn";
import { formatTanggal } from "@/lib/format";

import { ROLE_DAPAT_DIBUAT } from "../schemas/pengguna-schema";
import type { PenggunaRingkas } from "../server/pengguna-queries";
import { AksiPengguna } from "./AksiPengguna";

type Props = { users: PenggunaRingkas[]; currentUserId: string };

function StatusAkun({ banned }: { banned: boolean | null }) {
  return (
    <span
      className={cn(
        "inline-block rounded px-2 py-0.5 text-xs font-medium",
        banned ? "bg-neutral-200 text-neutral-700" : "bg-brand-soft text-brand",
      )}
    >
      {banned ? "Nonaktif" : "Aktif"}
    </span>
  );
}

function bolehDiubah(user: PenggunaRingkas, currentUserId: string) {
  return user.id !== currentUserId && ROLE_DAPAT_DIBUAT.some((r) => r === user.role);
}

function Aksi({ user, currentUserId }: { user: PenggunaRingkas; currentUserId: string }) {
  if (user.id === currentUserId) return <span className="text-sm text-neutral-500">Akun Anda</span>;
  if (!bolehDiubah(user, currentUserId)) return null;
  return <AksiPengguna user={user} />;
}

function labelRole(role: string | null) {
  return isRole(role) ? ROLE_LABEL[role] : "Tidak dikenal";
}

export function DaftarPengguna({ users, currentUserId }: Props) {
  return (
    <>
      {/* Layar lebar: tabel */}
      <div className="hidden overflow-hidden rounded-lg border border-neutral-200 bg-white md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Nama</th>
              <th scope="col" className="px-4 py-3 font-medium">Jenis akun</th>
              <th scope="col" className="px-4 py-3 font-medium">Status</th>
              <th scope="col" className="px-4 py-3 font-medium">Dibuat</th>
              <th scope="col" className="px-4 py-3 font-medium">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {users.map((user) => (
              <tr key={user.id} className={cn(user.banned && "text-neutral-500")}>
                <td className="px-4 py-3">
                  <p className="font-medium">{user.name}</p>
                  <p className="text-neutral-500">{user.email}</p>
                </td>
                <td className="px-4 py-3">{labelRole(user.role)}</td>
                <td className="px-4 py-3">
                  <StatusAkun banned={user.banned} />
                </td>
                <td className="px-4 py-3 whitespace-nowrap">{formatTanggal(user.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end">
                    <Aksi user={user} currentUserId={currentUserId} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* HP: kartu */}
      <ul className="flex flex-col gap-3 md:hidden">
        {users.map((user) => (
          <li key={user.id} className="flex flex-col gap-3 rounded-lg border border-neutral-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium">{user.name}</p>
                <p className="truncate text-sm text-neutral-500">{user.email}</p>
              </div>
              <StatusAkun banned={user.banned} />
            </div>
            <p className="text-sm text-neutral-600">
              {labelRole(user.role)} · dibuat {formatTanggal(user.createdAt)}
            </p>
            <Aksi user={user} currentUserId={currentUserId} />
          </li>
        ))}
      </ul>
    </>
  );
}
