"use client";

import { User } from "@/types/user";

type Props = {
  users: User[];

  onDetail: (user: User) => void;

  onEdit: (user: User) => void;

  onResetPassword: (user: User) => void;

  onToggleActive: (user: User) => void;

  onDelete: (user: User) => void;

  busyUserId?: string | null;
};

function Badge({
  text,
  color,
}: {
  text: string;
  color: "green" | "blue" | "red" | "yellow";
}) {
  const colors = {
    green: "bg-green-500/10 text-green-300",
    blue: "bg-blue-500/10 text-blue-300",
    red: "bg-red-500/10 text-red-300",
    yellow: "bg-yellow-500/10 text-yellow-300",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${colors[color]}`}
    >
      {text}
    </span>
  );
}

export default function UserTable({
  users,
  onDetail,
  onEdit,
  onResetPassword,
  onToggleActive,
  onDelete,
  busyUserId,
}: Props) {
  return (
    <div className="glass-card overflow-hidden rounded-3xl border-t border-l shadow-2xl">

      <div className="responsive-table-container">

        <table className="w-full min-w-[1000px]">

          <thead className="bg-slate-50 dark:bg-slate-950">

            <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-sm font-semibold text-slate-700 dark:text-slate-400">

              <th className="px-5 py-4">Pengguna</th>

              <th className="px-5 py-4">Username</th>

              <th className="px-5 py-4">NIP / NIS</th>

              <th className="px-5 py-4">Jabatan</th>

              <th className="px-5 py-4">Kelas</th>

              <th className="px-5 py-4">Role</th>

              <th className="px-5 py-4">Status</th>

              <th className="px-5 py-4 text-right">
                Aksi
              </th>

            </tr>

          </thead>

          <tbody>

            {users.map((user) => {

              const isBusy = busyUserId === user.id;
              const role =
                user.profile_roles?.[0]?.roles?.name ??
                "-";

              return (

                <tr
                  key={user.id}
                  className="border-b border-slate-200 dark:border-slate-800 transition hover:bg-slate-50 dark:hover:bg-slate-800/40 text-sm text-slate-600 dark:text-slate-300"
                >

                  <td className="px-5 py-4">

                    <div className="font-medium text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                      <span>{user.full_name}</span>
                      {user.schools?.name && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300">
                          {user.schools.name}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-500">
                      {user.email}
                    </div>

                  </td>

                  <td className="px-5 py-4">

                    {user.username ?? "-"}

                  </td>

                  <td className="px-5 py-4">

                    {user.employee_number ??
                      user.student_number ??
                      "-"}

                  </td>

                  <td className="px-5 py-4">

                    <div>
                      {user.positions?.name ?? "-"}
                    </div>
                    {user.additional_positions?.name && (
                      <div className="text-xs text-slate-500 mt-1">
                        + {user.additional_positions.name}
                      </div>
                    )}

                  </td>

                  <td className="px-5 py-4">

                    {user.class_name ?? "-"}

                  </td>

                  <td className="px-5 py-4">

                    <Badge
                      text={role}
                      color="blue"
                    />

                  </td>

                  <td className="px-5 py-4">

                    {user.is_active ? (
                      <Badge
                        text="Aktif"
                        color="green"
                      />
                    ) : (
                      <Badge
                        text="Nonaktif"
                        color="red"
                      />
                    )}

                  </td>

                  <td className="px-5 py-4">

                    <div className="flex justify-end gap-2">

                      <button
                        onClick={() => onDetail(user)}
                        disabled={isBusy}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        Detail
                      </button>

                      <button
                        onClick={() => onEdit(user)}
                        disabled={isBusy}
                        className="rounded-lg border border-blue-300 dark:border-blue-700 px-3 py-2 text-xs text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() =>
                          onResetPassword(user)
                        }
                        disabled={isBusy}
                        className="rounded-lg border border-amber-400 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/20 px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/30 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isBusy ? "Proses..." : "Password"}
                      </button>

                      <button
                        onClick={() =>
                          onToggleActive(user)
                        }
                        disabled={isBusy}
                        className={`rounded-lg border px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50 ${
                          user.is_active
                            ? "border-red-400 dark:border-red-700 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20"
                            : "border-green-400 dark:border-green-700 text-green-700 dark:text-green-300 hover:bg-green-50 dark:hover:bg-green-900/20"
                        }`}
                      >
                        {isBusy
                          ? "Proses..."
                          : user.is_active
                            ? "Nonaktifkan"
                            : "Aktifkan"}
                      </button>

                      <button
                        onClick={() => onDelete(user)}
                        disabled={isBusy}
                        className="rounded-lg border border-red-500 dark:border-red-700 bg-red-50 dark:bg-red-950/20 px-3 py-2 text-xs text-red-700 dark:text-red-200 hover:bg-red-100 dark:hover:bg-red-900/30 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isBusy ? "Proses..." : "Hapus"}
                      </button>

                    </div>

                  </td>

                </tr>

              );
            })}

            {users.length === 0 && (

              <tr>

                <td
                  colSpan={8}
                  className="py-12 text-center text-slate-500"
                >
                  Belum ada pengguna.
                </td>

              </tr>

            )}

          </tbody>

        </table>

      </div>

    </div>
  );
}
