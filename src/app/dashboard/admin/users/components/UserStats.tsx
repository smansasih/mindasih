type Props = {
  total: number;
  headmaster: number;
  teacher: number;
  staff: number;
  student: number;
};

export default function UserStats({
  total,
  headmaster,
  teacher,
  staff,
  student,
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
      title: "Tenaga Kependidikan",
      value: staff,
    },
    {
      title: "Siswa",
      value: student,
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-5">
      {cards.map((card) => (
        <div
          key={card.title}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <p className="text-sm text-slate-500">
            {card.title}
          </p>

          <h2 className="mt-2 text-3xl font-bold">
            {card.value}
          </h2>
        </div>
      ))}
    </div>
  );
}
