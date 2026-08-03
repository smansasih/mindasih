export default function UserToolbar() {
  return (
    <div className="flex items-center justify-between">

      <div>
        <h1 className="text-3xl font-bold">
          Manajemen Pengguna
        </h1>

        <p className="text-slate-500">
          Kelola akun guru, tendik, siswa, dan administrator.
        </p>
      </div>

      <div className="flex gap-3">

        <button className="rounded-lg border px-4 py-2">
          Export Template
        </button>

        <button className="rounded-lg border px-4 py-2">
          Import Excel
        </button>

        <button className="rounded-lg bg-blue-600 px-4 py-2 text-white">
          + Tambah Pengguna
        </button>

      </div>

    </div>
  );
}