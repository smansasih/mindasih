type Props = {
  totalUsers: number;
  totalAdmin: number;
  totalHeadmaster: number;
  totalTeacher: number;
  totalStaff: number;
  totalStudent: number;
};

function Card({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm dark:shadow-none">
      <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>

      <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
        {value}
      </p>
    </div>
  );
}

export default function UserStats({
  totalUsers,
  totalAdmin,
  totalHeadmaster,
  totalTeacher,
  totalStaff,
  totalStudent,
}: Props) {
  return (
    <section className="mb-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
      <Card
        label="Total Pengguna"
        value={totalUsers}
      />

      <Card
        label="Admin"
        value={totalAdmin}
      />

      <Card
        label="Kepala Sekolah"
        value={totalHeadmaster}
      />

      <Card
        label="Guru"
        value={totalTeacher}
      />

      <Card
        label="Tenaga Kependidikan"
        value={totalStaff}
      />

      <Card
        label="Siswa"
        value={totalStudent}
      />
    </section>
  );
}
