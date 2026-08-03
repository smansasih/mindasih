export default function UserFilter() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">

      <div className="grid gap-4 md:grid-cols-4">

        <input
          type="text"
          placeholder="Cari nama..."
          className="rounded-lg border px-4 py-2"
        />

        <select className="rounded-lg border px-4 py-2">
          <option>Semua Role</option>
          <option>Admin</option>
          <option>Kepala Sekolah</option>
          <option>Guru</option>
          <option>Tenaga Kependidikan</option>
          <option>Siswa</option>
        </select>

        <select className="rounded-lg border px-4 py-2">
          <option>Semua Status</option>
          <option>Aktif</option>
          <option>Nonaktif</option>
        </select>

        <button className="rounded-lg bg-blue-600 text-white">
          Cari
        </button>

      </div>

    </div>
  );
}
