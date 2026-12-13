import { Chip } from "@/components/ui/Chip";
import { isRole, ROLE_LABEL } from "@/config/permissions";
import { cn } from "@/lib/cn";
import { formatTanggal } from "@/lib/format";

import { ROLE_DAPAT_DIBUAT } from "../schemas/pengguna-schema";
import type { PenggunaRingkas } from "../server/pengguna-queries";
import { AksiPengguna } from "./AksiPengguna";

type Props = { users: PenggunaRingkas[]; currentUserId: string };

function StatusAkun({ banned }: { banned: boolean | null }) {
  return banned ? <Chip nada="netral">Nonaktif</Chip> : <Chip nada="ok">Aktif</Chip>;
}

function bolehDiubah(user: PenggunaRingkas, currentUserId: string) {
  return user.id !== currentUserId && ROLE_DAPAT_DIBUAT.some((r) => r === user.role);
}

function Aksi({ user, currentUserId, size }: { user: PenggunaRingkas; currentUserId: string; size: "md" | "sm" }) {
  // Pemilik boleh mengubah nama/email siapa pun. Reset password dan nonaktifkan hanya untuk Penjaga/Penghuni lain.
  const penuh = bolehDiubah(user, currentUserId);
  return (
    <div className="flex flex-col gap-2">
      {user.id === currentUserId && <span className="text-sm text-redup">Akun Anda</span>}
      <AksiPengguna user={user} size={size} hanyaUbah={!penuh} akunSendiri={user.id === currentUserId} />
    </div>
  );
}

function labelRole(role: string | null) {
  return isRole(role) ? ROLE_LABEL[role] : "Tidak dikenal";
}

export function DaftarPengguna({ users, currentUserId }: Props) {
  return (
    <>
      {/* Layar lebar: tabel */}
      <div className="hidden overflow-hidden rounded-[20px] border border-garis bg-permukaan md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-garis bg-latar text-redup">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Nama</th>
              <th scope="col" className="px-4 py-3 font-semibold">Jenis akun</th>
              <th scope="col" className="px-4 py-3 font-semibold">Status</th>
              <th scope="col" className="px-4 py-3 font-semibold">Dibuat</th>
              <th scope="col" className="px-4 py-3 font-semibold">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-garis">
            {users.map((user) => (
              <tr key={user.id} className={cn(user.banned && "text-redup")}>
                <td className="px-4 py-3">
                  <p className="font-semibold">{user.name}</p>
                  <p className="break-all text-redup">{user.email}</p>
                </td>
                <td className="px-4 py-3">{labelRole(user.role)}</td>
                <td className="px-4 py-3">
                  <StatusAkun banned={user.banned} />
                </td>
                <td className="px-4 py-3 whitespace-nowrap">{formatTanggal(user.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end">
                    <Aksi user={user} currentUserId={currentUserId} size="sm" />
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
          <li key={user.id} className="flex flex-col gap-3 rounded-[20px] border border-garis bg-permukaan p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">{user.name}</p>
                <p className="truncate text-sm text-redup">{user.email}</p>
              </div>
              <StatusAkun banned={user.banned} />
            </div>
            <p className="text-sm text-redup">
              {labelRole(user.role)} · dibuat {formatTanggal(user.createdAt)}
            </p>
            <Aksi user={user} currentUserId={currentUserId} size="md" />
          </li>
        ))}
      </ul>
    </>
  );
}
