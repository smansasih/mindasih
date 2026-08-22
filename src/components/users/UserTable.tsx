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
    green: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    blue: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
    red: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
    yellow: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${colors[color]}`}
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
    <div className="glass-card overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col">
      <div className="responsive-table-container max-h-[calc(100vh-270px)] sm:max-h-[calc(100vh-280px)] overflow-y-auto overflow-x-auto custom-scrollbar">
        <table className="w-full min-w-[900px] text-xs border-collapse">
          <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-xs">
            <tr className="text-left font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider text-[10px]">
              <th className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-900">Pengguna</th>
              <th className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-900">Username</th>
              <th className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-900">NIP / NIS</th>
              <th className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-900">Jabatan</th>
              <th className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-900">Kelas</th>
              <th className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-900">Role</th>
              <th className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-900">Status</th>
              <th className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-900 text-right">Aksi</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {users.map((user) => {
              const isBusy = busyUserId === user.id;
              const role = user.profile_roles?.[0]?.roles;
              const roleCode = Array.isArray(role)
                ? role[0]?.code ?? "USER"
                : role?.code ?? "USER";
              const roleName = Array.isArray(role)
                ? role[0]?.name ?? "Pengguna"
                : role?.name ?? "Pengguna";

              const positionName = user.positions?.name || "-";
              const identifier = user.employee_number || user.student_number || "-";

              return (
                <tr
                  key={user.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  {/* Name & School */}
                  <td className="px-3.5 py-2.5">
                    <div className="font-bold text-slate-900 dark:text-white truncate max-w-[180px]">
                      {user.full_name}
                    </div>
                    {user.schools?.name && (
                      <div className="text-[10px] text-slate-400 truncate max-w-[180px]">
                        {user.schools.name}
                      </div>
                    )}
                  </td>

                  {/* Username */}
                  <td className="px-3.5 py-2.5 font-mono text-slate-600 dark:text-slate-300">
                    {user.username}
                  </td>

                  {/* NIP / NIS */}
                  <td className="px-3.5 py-2.5 text-slate-600 dark:text-slate-300">
                    {identifier}
                  </td>

                  {/* Jabatan */}
                  <td className="px-3.5 py-2.5 text-slate-600 dark:text-slate-300 truncate max-w-[150px]">
                    {positionName}
                  </td>

                  {/* Kelas */}
                  <td className="px-3.5 py-2.5 text-slate-600 dark:text-slate-300">
                    {user.class_name || "-"}
                  </td>

                  {/* Role */}
                  <td className="px-3.5 py-2.5">
                    <Badge
                      text={roleName}
                      color={
                        roleCode === "SUPER_ADMIN"
                          ? "red"
                          : roleCode === "ADMIN" || roleCode === "HEADMASTER"
                          ? "yellow"
                          : roleCode === "TEACHER"
                          ? "blue"
                          : "green"
                      }
                    />
                  </td>

                  {/* Status */}
                  <td className="px-3.5 py-2.5">
                    <Badge
                      text={user.is_active ? "Aktif" : "Nonaktif"}
                      color={user.is_active ? "green" : "red"}
                    />
                  </td>

                  {/* Actions */}
                  <td className="px-3.5 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onDetail(user)}
                        disabled={isBusy}
                        className="rounded-lg p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition"
                        title="Detail Pengguna"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        onClick={() => onEdit(user)}
                        disabled={isBusy}
                        className="rounded-lg p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/50 transition"
                        title="Edit Data"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        onClick={() => onResetPassword(user)}
                        disabled={isBusy}
                        className="rounded-lg p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition"
                        title="Reset Password"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleActive(user)}
                        disabled={isBusy}
                        className={`rounded-lg p-1.5 transition ${
                          user.is_active
                            ? "text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                            : "text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                        }`}
                        title={user.is_active ? "Nonaktifkan Akun" : "Aktifkan Akun"}
                      >
                        {user.is_active ? (
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                          </svg>
                        ) : (
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onDelete(user)}
                        disabled={isBusy}
                        className="rounded-lg p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 transition"
                        title="Hapus Akun"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
