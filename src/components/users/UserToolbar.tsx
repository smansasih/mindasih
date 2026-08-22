"use client";

type Props = {
  search: string;
  onSearchChange: (value: string) => void;

  roleFilter: string;
  onRoleFilterChange: (value: string) => void;

  schoolFilter?: string;
  onSchoolFilterChange?: (value: string) => void;
  schoolOptions?: { id: string; name: string }[];

  statusFilter: string;
  onStatusFilterChange: (value: string) => void;

  onAddUser: () => void;
  onImport: () => void;
  onExport: () => void;
};

export default function UserToolbar({
  search,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  schoolFilter,
  onSchoolFilterChange,
  schoolOptions,
  statusFilter,
  onStatusFilterChange,
  onAddUser,
  onImport,
  onExport,
}: Props) {
  return (
    <section className="mb-6 glass-card rounded-3xl p-5 shadow-2xl">

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

        <div className="flex flex-1 flex-col gap-3 md:flex-row md:flex-wrap lg:flex-nowrap">

          <input
            type="text"
            placeholder="Cari nama, username, email, NIP..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />

          {schoolOptions && schoolOptions.length > 0 && onSchoolFilterChange && (
            <select
              value={schoolFilter || ""}
              onChange={(e) => onSchoolFilterChange(e.target.value)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm text-slate-900 dark:text-white outline-none"
            >
              <option value="">Semua Sekolah</option>
              {schoolOptions.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          )}

          <select
            value={roleFilter}
            onChange={(e) => onRoleFilterChange(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm text-slate-900 dark:text-white"
          >
            <option value="">Semua Role</option>
            <option value="SUPER_ADMIN">Super Admin</option>
            <option value="ADMIN">Admin Sekolah</option>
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

        <div className="flex flex-wrap sm:flex-nowrap gap-2.5 sm:gap-3 w-full lg:w-auto">

          <button
            onClick={onExport}
            className="flex-1 sm:flex-none justify-center rounded-xl border border-emerald-600 px-3.5 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400 transition hover:bg-emerald-600 hover:text-white flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            Ekspor Excel
          </button>

          <button
            onClick={onImport}
            className="flex-1 sm:flex-none justify-center rounded-xl border border-blue-600 px-3.5 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-300 transition hover:bg-blue-600 hover:text-white flex items-center"
          >
            Import Excel
          </button>

          <button
            onClick={onAddUser}
            className="w-full sm:w-auto justify-center rounded-xl bg-blue-600 px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-white transition hover:bg-blue-500 flex items-center"
          >
            + Pengguna Baru
          </button>

        </div>

      </div>

    </section>
  );
}
