type Props = {
  total: number;
  headmaster: number;
  teacher: number;
  staff: number;
  student: number;
  committee?: number;
};

export default function UserStats({
  total,
  headmaster,
  teacher,
  staff,
  student,
  committee = 0,
}: Props) {
  const cards = [
    {
      title: "Total Pengguna",
      value: total,
    },
    {
      title: "Kepala Sekolah",
      value: headmaster,
    },
    {
      title: "Guru",
      value: teacher,
    },
    {
      title: "Tendik",
      value: staff,
    },
    {
      title: "Siswa",
      value: student,
    },
    {
      title: "Komite / Masyarakat",
      value: committee,
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {cards.map((card) => (
        <div
          key={card.title}
          className="glass-card p-3 sm:p-4 rounded-xl flex flex-col justify-center"
        >
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            {card.title}
          </p>

          <h2 className="mt-1 text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            {card.value}
          </h2>
        </div>
      ))}
    </div>
  );
}
