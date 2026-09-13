type Props = {
  totalUsers: number;
  totalAdmin: number;
  totalHeadmaster: number;
  totalTeacher: number;
  totalStaff: number;
  totalStudent: number;
  totalCommittee?: number;
};

function Card({
  label,
  value,
  badgeColor = "text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800",
}: {
  label: string;
  value: number;
  badgeColor?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4 shadow-sm transition hover:border-indigo-300 dark:hover:border-indigo-700">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
          {label}
        </p>
      </div>
      <p className="mt-1 text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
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
  totalCommittee = 0,
}: Props) {
  return (
    <section className="mb-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 sm:gap-3">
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
        label="Tendik"
        value={totalStaff}
      />
      <Card
        label="Siswa"
        value={totalStudent}
      />
      <Card
        label="Komite / Masyarakat"
        value={totalCommittee}
      />
    </section>
  );
}
