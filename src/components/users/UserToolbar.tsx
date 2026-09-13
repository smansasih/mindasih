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
    <section className="mb-4 glass-card rounded-2xl p-3 sm:p-4 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        
        {/* Search & Filters */}
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:flex-wrap lg:flex-nowrap">
          <div className="relative flex-1 min-w-[200px]">
            <input
              type="text"
              placeholder="Cari nama, username, NIP/NIS..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white outline-none transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {schoolOptions && schoolOptions.length > 1 && onSchoolFilterChange && (
            <select
              value={schoolFilter || ""}
              onChange={(e) => onSchoolFilterChange(e.target.value)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white outline-none"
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
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white outline-none"
          >
            <option value="">Semua Role</option>
            <option value="SUPER_ADMIN">Super Admin</option>
            <option value="ADMIN">Admin Sekolah</option>
            <option value="HEADMASTER">Kepala Sekolah</option>
            <option value="TEACHER">Guru</option>
            <option value="STAFF">Tendik</option>
            <option value="STUDENT">Siswa</option>
            <option value="COMMITTEE">Komite / Masyarakat</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white outline-none"
          >
            <option value="">Semua Status</option>
            <option value="ACTIVE">Aktif</option>
            <option value="INACTIVE">Nonaktif</option>
          </select>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap sm:flex-nowrap gap-2 w-full lg:w-auto pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onExport}
            className="flex-1 sm:flex-none justify-center rounded-xl border border-emerald-600 px-3 py-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 transition hover:bg-emerald-600 hover:text-white flex items-center gap-1.5"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            <span>Ekspor Excel</span>
          </button>

          <button
            type="button"
            onClick={onImport}
            className="flex-1 sm:flex-none justify-center rounded-xl border border-indigo-600 px-3 py-2 text-xs font-bold text-indigo-600 dark:text-indigo-400 transition hover:bg-indigo-600 hover:text-white flex items-center gap-1.5"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
            <span>Impor Excel</span>
          </button>

          <button
            type="button"
            onClick={onAddUser}
            className="w-full sm:w-auto justify-center rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-500 flex items-center gap-1.5"
          >
            <span>+</span>
            <span>Tambah Pengguna</span>
          </button>
        </div>

      </div>
    </section>
  );
}
