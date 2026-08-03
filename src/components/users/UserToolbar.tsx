"use client";

type Props = {
  search: string;
  onSearchChange: (value: string) => void;

  roleFilter: string;
  onRoleFilterChange: (value: string) => void;

  statusFilter: string;
  onStatusFilterChange: (value: string) => void;

  onAddUser: () => void;
  onImport: () => void;
};

export default function UserToolbar({
  search,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  statusFilter,
  onStatusFilterChange,
  onAddUser,
  onImport,
}: Props) {
  return (
    <section className="mb-6 glass-card rounded-3xl p-5 shadow-2xl">

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

        <div className="flex flex-1 flex-col gap-4 md:flex-row">

          <input
            type="text"
            placeholder="Cari nama, username, email..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />

          <select
            value={roleFilter}
            onChange={(e) => onRoleFilterChange(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm text-slate-900 dark:text-white"
          >
            <option value="">Semua Role</option>
            <option value="SUPER_ADMIN">Admin</option>
            <option value="HEADMASTER">Kepala Sekolah</option>
            <option value="TEACHER">Guru</option>
            <option value="STAFF">Tenaga Kependidikan</option>
            <option value="STUDENT">Siswa</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm text-slate-900 dark:text-white"
          >
            <option value="">Semua Status</option>
            <option value="ACTIVE">Aktif</option>
            <option value="INACTIVE">Nonaktif</option>
          </select>

        </div>

        <div className="flex gap-3">

          <button
            onClick={onImport}
            className="rounded-xl border border-blue-600 px-4 py-3 text-sm font-semibold text-blue-600 dark:text-blue-300 transition hover:bg-blue-600 hover:text-white"
          >
            Import Excel
          </button>

          <button
            onClick={onAddUser}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            + Pengguna Baru
          </button>

        </div>

      </div>

    </section>
  );
}
