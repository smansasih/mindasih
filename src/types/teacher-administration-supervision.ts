export interface SupervisionItemDef {
  item_no: number;
  category?: string;
  sub_category?: string;
  name: string;
  description?: string;
}

// 1. INSTRUMEN SUPERVISI ADMINISTRASI PEMBELAJARAN (12 Komponen)
// Skor: 0 (Tidak Ada), 1 (Ada tetapi tidak sesuai), 2 (Ada dan sesuai). Maks: 24
export const ADMINISTRATION_SUPERVISION_ITEMS: SupervisionItemDef[] = [
  { item_no: 1, name: "Kalender Pendidikan", description: "Kesesuaian alokasi pekan efektif dan jadwal kegiatan sekolah" },
  { item_no: 2, name: "Program Tahunan (Prota)", description: "Rancangan alokasi waktu pembelajaran satu tahun ajaran" },
  { item_no: 3, name: "Program Semester (Promes)", description: "Distribusi alokasi waktu materi pembelajaran per semester" },
  { item_no: 4, name: "Alur Tujuan Pembelajaran (ATP)", description: "Alur tahapan kompetensi dan tujuan pembelajaran" },
  { item_no: 5, name: "Modul Ajar / RPP", description: "Perangkat rencana pembelajaran lengkap dan terintegrasi" },
  { item_no: 6, name: "Jadwal Tatap Muka", description: "Kesesuaian jadwal pembelajaran tatap muka di kelas" },
  { item_no: 7, name: "Agenda Mengajar / Jurnal Guru", description: "Catatan harian pelaksanaan pembelajaran dan kehadiran kelas" },
  { item_no: 8, name: "Daftar Nilai Siswa", description: "Dokumentasi rekap nilai asesmen formatif dan sumatif" },
  { item_no: 9, name: "Kriteria Ketercapaian Tujuan Pembelajaran (KKTP)", description: "Deskripsi atau interval kriteria ketercapaian tujuan belajar" },
  { item_no: 10, name: "Absensi Siswa", description: "Catatan rekap kehadiran dan presensi harian peserta didik" },
  { item_no: 11, name: "Buku Pegangan Guru", description: "Buku panduan guru atau sumber rujukan pembelajaran" },
  { item_no: 12, name: "Buku Teks Siswa", description: "Ketersediaan buku teks atau bahan ajar pegangan peserta didik" }
];

// 2. INSTRUMEN SUPERVISI PENELAAHAN ALUR TUJUAN PEMBELAJARAN (ATP) (12 Butir)
// Skor: 0 (Tidak Sesuai / Tidak Ada), 1 (Kurang Sesuai), 2 (Ada dan Sesuai). Maks: 24
export const ATP_SUPERVISION_ITEMS: SupervisionItemDef[] = [
  // A. Identitas ATP
  {
    item_no: 1,
    category: "A. Identitas ATP",
    name: "Mencantumkan: nama sekolah, mata pelajaran, Kelas, Semester dan CP",
    description: "Kelengkapan komponen identitas dasar dokumen ATP"
  },
  // B. Peta Kompetensi dan Tujuan Pembelajaran
  {
    item_no: 2,
    category: "B. Peta Kompetensi dan Tujuan Pembelajaran",
    name: "Peta Kompetensi sesuai fase usia / pembelajaran",
    description: "Pemetaan kompetensi sesuai dengan capaian fase murid"
  },
  {
    item_no: 3,
    category: "B. Peta Kompetensi dan Tujuan Pembelajaran",
    name: "Capaian Pembelajaran (CP)",
    description: "Ketepatan rumusan Capaian Pembelajaran pada fase yang bersangkutan"
  },
  {
    item_no: 4,
    category: "B. Peta Kompetensi dan Tujuan Pembelajaran",
    name: "Tujuan Pembelajaran (TP)",
    description: "Ketepatan rumusan Tujuan Pembelajaran dari hasil penurunan CP"
  },
  // C. Komponen ATP
  {
    item_no: 5,
    category: "C. Komponen ATP",
    name: "ATP mencakup komponen kompetensi",
    description: "Memuat kemampuan konkret yang perlu didemonstrasikan murid"
  },
  {
    item_no: 6,
    category: "C. Komponen ATP",
    name: "ATP mencakup komponen konten",
    description: "Memuat konsep utama dan pengetahuan inti yang dipelajari"
  },
  {
    item_no: 7,
    category: "C. Komponen ATP",
    name: "ATP mencakup komponen variasi",
    description: "Keterampilan berpikir tingkat tinggi, kritis, kreatif, dan analitis"
  },
  // D. Kriteria ATP
  {
    item_no: 8,
    category: "D. Kriteria ATP",
    name: "Menggambarkan urutan pengembangan kompetensi yang harus dikuasai peserta didik",
    description: "Gradasi dan hierarki alur dari mudah ke kompleks"
  },
  {
    item_no: 9,
    category: "D. Kriteria ATP",
    name: "Alur tujuan pembelajaran dalam satu fase menggambarkan cakupan dan tahapan pembelajaran yang linear dari awal hingga akhir fase",
    description: "Kontinuitas dan koherensi pembelajaran sepanjang fase"
  },
  {
    item_no: 10,
    category: "D. Kriteria ATP",
    name: "Alur tujuan pembelajaran pada keseluruhan fase menggambarkan cakupan dan tahapan pembelajaran yang menggambarkan tahapan perkembangan kompetensi antarfase dan jenjang",
    description: "Artikulasi antarfase dan kesinambungan kurikulum"
  },
  {
    item_no: 11,
    category: "D. Kriteria ATP",
    name: "Identifikasi elemen dan atau sub elemen Profil Pelajar Pancasila yang sesuai dengan tujuan pembelajaran yang dirumuskan",
    description: "Integrasi dimensi dimensi Profil Pelajar Pancasila"
  },
  {
    item_no: 12,
    category: "D. Kriteria ATP",
    name: "Alur Tujuan Pembelajaran tersusun secara sistematis dan aplikatif",
    description: "Struktur alur jelas, realistis, dan mudah diimplementasikan guru"
  }
];

// 3. INSTRUMEN SUPERVISI PELAKSANAAN PEMBELAJARAN (13 Indikator)
// Skor: 0 (Tidak), 1 (Kurang Lengkap / Sesuai), 2 (Sudah Lengkap / Sesuai). Maks: 26
export const LEARNING_EXECUTION_ITEMS: SupervisionItemDef[] = [
  // A. Kegiatan Pendahuluan
  {
    item_no: 1,
    category: "A. Kegiatan Pendahuluan",
    sub_category: "1. Orientasi",
    name: "Guru menyiapkan fisik dan psikis peserta didik dengan menyapa dan memberi salam",
    description: "Pengkondisian awal kelas dan kesiapan emosional belajar"
  },
  {
    item_no: 2,
    category: "A. Kegiatan Pendahuluan",
    sub_category: "1. Orientasi",
    name: "Guru menyampaikan rencana kegiatan baik individual, kerja kelompok, dan melakukan observasi",
    description: "Penyampaian skenario alur aktivitas pembelajaran"
  },
  {
    item_no: 3,
    category: "A. Kegiatan Pendahuluan",
    sub_category: "2. Motivasi",
    name: "Guru mengajukan pertanyaan yang menantang untuk memotivasi Peserta Didik",
    description: "Pemberian stimulasi pemantik minat dan rasa ingin tahu"
  },
  {
    item_no: 4,
    category: "A. Kegiatan Pendahuluan",
    sub_category: "2. Motivasi",
    name: "Guru menyampaikan manfaat materi pembelajaran",
    description: "Koneksi materi dengan relevansi kehidupan nyata murid"
  },
  {
    item_no: 5,
    category: "A. Kegiatan Pendahuluan",
    sub_category: "3. Apersepsi",
    name: "Guru menyampaikan kompetensi yang akan dicapai peserta didik",
    description: "Pemberian pemahaman tujuan dan target capaian belajar"
  },
  {
    item_no: 6,
    category: "A. Kegiatan Pendahuluan",
    sub_category: "3. Apersepsi",
    name: "Guru mengaitkan materi dengan materi pembelajaran sebelumnya",
    description: "Menjembatani pengetahuan prasyarat dengan konsep baru"
  },
  {
    item_no: 7,
    category: "A. Kegiatan Pendahuluan",
    sub_category: "3. Apersepsi",
    name: "Guru mendemonstrasikan sesuatu yang terkait dengan materi pembelajaran",
    description: "Pengantar visual / peragaan awal yang memantik fokus kelas"
  },
  // B. Kegiatan Inti
  {
    item_no: 8,
    category: "B. Kegiatan Inti",
    sub_category: "1. Penguasaan materi pembelajaran",
    name: "Guru menyesuaikan materi dengan tujuan pembelajaran",
    description: "Kesesuaian substansi ajar dengan target TP"
  },
  {
    item_no: 9,
    category: "B. Kegiatan Inti",
    sub_category: "1. Penguasaan materi pembelajaran",
    name: "Guru mengkaitkan materi dengan pengetahuan lain yang relevan, perkembangan iptek dan kehidupan nyata",
    description: "Integrasi kontekstual dan sains teknologi"
  },
  {
    item_no: 10,
    category: "B. Kegiatan Inti",
    sub_category: "1. Penguasaan materi pembelajaran",
    name: "Guru menyajikan pembahasan materi pembelajaran dengan tepat",
    description: "Ketepatan konsep, teori, dan fakta keilmuan tanpa miskonsepsi"
  },
  {
    item_no: 11,
    category: "B. Kegiatan Inti",
    sub_category: "1. Penguasaan materi pembelajaran",
    name: "Guru menyajikan materi secara sistematis (mudah ke sulit, dari konkrit ke abstrak)",
    description: "Penerapan scaffolding alur pemahaman peserta didik"
  },
  {
    item_no: 12,
    category: "B. Kegiatan Inti",
    sub_category: "2. Penerapan strategi pembelajaran yang mendidik",
    name: "Guru melaksanakan pembelajaran sesuai dengan kompetensi yang akan dicapai",
    description: "Efektivitas sintaks model / metode pembelajaran"
  },
  {
    item_no: 13,
    category: "B. Kegiatan Inti",
    sub_category: "2. Penerapan strategi pembelajaran yang mendidik",
    name: "Guru melaksanakan pembelajaran yang menumbuhkan partisipasi aktif peserta didik",
    description: "Pelibatan murid secara aktif, kolaboratif, dan reflektif"
  }
];

export type TeacherAdminSupervisionType = "administrasi" | "atp" | "pelaksanaan";

export interface TeacherAdminSupervisionRecord {
  id: string;
  instrument_type: TeacherAdminSupervisionType;
  teacher_id?: string;
  teacher_name: string;
  teacher_nip: string;
  subject: string;
  class_name: string;
  teaching_hours?: string; // Khusus Administrasi Pembelajaran
  topic?: string;          // Khusus Pelaksanaan Pembelajaran
  supervision_date: string;
  academic_year: string;
  semester: string;
  scores: Record<number, number>;
  notes_per_item?: Record<number, string>;
  general_notes: string;
  follow_up: string;
  total_score: number;
  max_score: number;
  percentage: number;
  predicate: "Sangat Baik" | "Baik" | "Cukup" | "Kurang";
  supervisor_name: string;
  supervisor_nip: string;
  created_at: string;
  updated_at: string;
}

export function calculateSupervisionScore(
  instrumentType: TeacherAdminSupervisionType,
  scores: Record<number, number>
) {
  let itemsCount = 12;
  let maxScore = 24;

  if (instrumentType === "administrasi") {
    itemsCount = 12;
    maxScore = 24;
  } else if (instrumentType === "atp") {
    itemsCount = 12;
    maxScore = 24;
  } else if (instrumentType === "pelaksanaan") {
    itemsCount = 13;
    maxScore = 26;
  }

  let totalScore = 0;
  for (let i = 1; i <= itemsCount; i++) {
    const val = Number(scores[i] ?? 0);
    totalScore += val;
  }

  const percentage = maxScore > 0 ? Number(((totalScore / maxScore) * 100).toFixed(1)) : 0;

  let predicate: "Sangat Baik" | "Baik" | "Cukup" | "Kurang" = "Kurang";
  if (percentage >= 91) predicate = "Sangat Baik";
  else if (percentage >= 81) predicate = "Baik";
  else if (percentage >= 71) predicate = "Cukup";
  else predicate = "Kurang";

  return { totalScore, maxScore, percentage, predicate };
}

export interface OfficialTeacherReference {
  id?: string;
  user_id?: string;
  full_name: string;
  employee_number: string;
  subject: string;
  teaching_hours?: string;
  class_name?: string;
  positions?: { id?: string; name: string } | null;
}

/**
 * Data Guru & Mata Pelajaran Resmi SMA Negeri 1 Sumberasih
 * Diambil dari dokumen resmi DATA GURU MATA PELAJARAN.pdf & sinkronisasi Manajemen Pengguna
 */
export const OFFICIAL_TEACHERS_REFERENCE: OfficialTeacherReference[] = [
  {
    full_name: "Sri Yunati, S.Pd",
    employee_number: "197601012007012043",
    subject: "Bahasa Inggris",
    teaching_hours: "24 Jam Tatap Muka",
    class_name: "X",
  },
  {
    full_name: "Sucik Ambarwati, S.Pd., M.Pd",
    employee_number: "197304152011012001",
    subject: "Sejarah",
    teaching_hours: "19 Jam Tatap Muka",
    class_name: "X",
  },
  {
    full_name: "Novi Mudhofiroh, S.Pd",
    employee_number: "198111262009032002",
    subject: "Fisika",
    teaching_hours: "24 Jam Tatap Muka",
    class_name: "X",
  },
  {
    full_name: "Fathur Rakhman, S.Pd",
    employee_number: "198402102011011007",
    subject: "Geografi",
    teaching_hours: "24 Jam Tatap Muka",
    class_name: "X",
  },
  {
    full_name: "Lina Rachmawati, S.Si",
    employee_number: "198505072011012010",
    subject: "Biologi",
    teaching_hours: "29 Jam Tatap Muka",
    class_name: "X",
  },
  {
    full_name: "Ujik Rachmatul Hijriyah, S.Pd",
    employee_number: "199101012019032018",
    subject: "Bahasa Indonesia",
    teaching_hours: "32 Jam Tatap Muka",
    class_name: "X",
  },
  {
    full_name: "Dewi Suprobo Rini, S.Pd",
    employee_number: "198610162022212021",
    subject: "Ekonomi",
    teaching_hours: "15 Jam Tatap Muka",
    class_name: "X",
  },
  {
    full_name: "Herni Lindawati, S.Pd",
    employee_number: "198402062022212030",
    subject: "Matematika",
    teaching_hours: "32 Jam Tatap Muka",
    class_name: "X",
  },
  {
    full_name: "Moch. Fariet Catur Anggun Basony, S.Pd",
    employee_number: "198405232022211011",
    subject: "PJOK",
    teaching_hours: "24 Jam Tatap Muka",
    class_name: "X",
  },
  {
    full_name: "Hesti Lestia Wulandari, S.Pd",
    employee_number: "198806052022212020",
    subject: "Pendidikan Pancasila",
    teaching_hours: "32 Jam Tatap Muka",
    class_name: "X",
  },
  {
    full_name: "Muhammad Usamah Rasyidi, S.Sos",
    employee_number: "198604302022211016",
    subject: "Sosiologi",
    teaching_hours: "24 Jam Tatap Muka",
    class_name: "X",
  },
  {
    full_name: "Made Malvinas Primadona, S.Pd",
    employee_number: "198206032022211014",
    subject: "Seni Budaya",
    teaching_hours: "12 Jam Tatap Muka",
    class_name: "X",
  },
  {
    full_name: "Nurwati, S.E",
    employee_number: "198401282024212014",
    subject: "Ekonomi",
    teaching_hours: "19 Jam Tatap Muka",
    class_name: "X",
  },
  {
    full_name: "Ayu Ilmiah, S.Pd.I",
    employee_number: "199501092025212024",
    subject: "Pendidikan Agama dan Budi Pekerti",
    teaching_hours: "12 Jam Tatap Muka",
    class_name: "X",
  },
  {
    full_name: "Devi Damaianti, S.Pd",
    employee_number: "199704282025212123",
    subject: "Seni Budaya",
    teaching_hours: "14 Jam Tatap Muka",
    class_name: "X",
  },
  {
    full_name: "Fatimah, S.Pd.I",
    employee_number: "198812292025212038",
    subject: "Pendidikan Agama dan Budi Pekerti",
    teaching_hours: "12 Jam Tatap Muka",
    class_name: "X",
  },
  {
    full_name: "Abdur Rahman Rizqi, S.Pd",
    employee_number: "3574022301010001",
    subject: "Kimia",
    teaching_hours: "19 Jam Tatap Muka",
    class_name: "X",
  },
];

/**
 * Interface Item Jadwal Pelaksanaan Supervisi Administrasi Guru
 */
export interface TeacherAdminSupervisionScheduleItem {
  id: string;
  teacher_id?: string;
  teacher_name: string;
  teacher_nip: string;
  subject: string;
  class_name: string;
  day_name: string; // e.g. "Rabu", "Kamis", "Jumat", "Senin", "Selasa"
  date: string; // "YYYY-MM-DD" e.g. "2026-07-15"
  date_formatted: string; // e.g. "Rabu, 15 Juli 2026"
  time_slot: string; // e.g. "08.00 - 09.30 WIB"
  session_name: string; // e.g. "Sesi 1 (Pagi)"
  room: string; // e.g. "Ruang Kepala Sekolah"
  focus_area: string; // e.g. "Kelengkapan Modul Ajar, Prota, Promes & ATP"
  supervisor_name: string;
  supervisor_nip: string;
  status?: "scheduled" | "completed" | "in_progress";
}

/**
 * Master Jadwal Resmi Supervisi Administrasi Guru SMA Negeri 1 Sumberasih
 * Periode: Pertengahan Juli s/d Akhir Juli 2026 (15 Juli - 28 Juli 2026)
 * Jadwal bebas benturan, libur hari Sabtu & Minggu dihindari sepenuhnya.
 */
export const OFFICIAL_TEACHER_ADMIN_SCHEDULES: TeacherAdminSupervisionScheduleItem[] = [
  {
    id: "sched-tas-1",
    teacher_name: "Sri Yunati, S.Pd",
    teacher_nip: "197601012007012043",
    subject: "Bahasa Inggris",
    class_name: "X",
    day_name: "Rabu",
    date: "2026-07-15",
    date_formatted: "Rabu, 15 Juli 2026",
    time_slot: "08.00 - 09.30 WIB",
    session_name: "Sesi 1 (Pagi)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Kelengkapan Modul Ajar, Prota, Promes & ATP Bahasa Inggris",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
  {
    id: "sched-tas-2",
    teacher_name: "Sucik Ambarwati, S.Pd., M.Pd",
    teacher_nip: "197304152011012001",
    subject: "Sejarah",
    class_name: "X",
    day_name: "Rabu",
    date: "2026-07-15",
    date_formatted: "Rabu, 15 Juli 2026",
    time_slot: "10.00 - 11.30 WIB",
    session_name: "Sesi 2 (Siang)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Alur Tujuan Pembelajaran (ATP) & Agenda Mengajar Sejarah",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
  {
    id: "sched-tas-3",
    teacher_name: "Novi Mudhofiroh, S.Pd",
    teacher_nip: "198111262009032002",
    subject: "Fisika",
    class_name: "X",
    day_name: "Kamis",
    date: "2026-07-16",
    date_formatted: "Kamis, 16 Juli 2026",
    time_slot: "08.00 - 09.30 WIB",
    session_name: "Sesi 1 (Pagi)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Modul Ajar Eksperimen Fisika & Rubrik Penilaian KKTP",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
  {
    id: "sched-tas-4",
    teacher_name: "Fathur Rakhman, S.Pd",
    teacher_nip: "198402102011011007",
    subject: "Geografi",
    class_name: "X",
    day_name: "Kamis",
    date: "2026-07-16",
    date_formatted: "Kamis, 16 Juli 2026",
    time_slot: "10.00 - 11.30 WIB",
    session_name: "Sesi 2 (Siang)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Peta Konsep Kompetensi Geografi & Alokasi Waktu Promes",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
  {
    id: "sched-tas-5",
    teacher_name: "Lina Rachmawati, S.Si",
    teacher_nip: "198505072011012010",
    subject: "Biologi",
    class_name: "X",
    day_name: "Jumat",
    date: "2026-07-17",
    date_formatted: "Jumat, 17 Juli 2026",
    time_slot: "08.00 - 09.30 WIB",
    session_name: "Sesi Pagi (Jumat Berkah)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Perangkat Ajar Biologi, Lembar Kerja Praktikum & Presensi",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
  {
    id: "sched-tas-6",
    teacher_name: "Ujik Rachmatul Hijriyah, S.Pd",
    teacher_nip: "199101012019032018",
    subject: "Bahasa Indonesia",
    class_name: "X",
    day_name: "Senin",
    date: "2026-07-20",
    date_formatted: "Senin, 20 Juli 2026",
    time_slot: "08.00 - 09.30 WIB",
    session_name: "Sesi 1 (Pagi)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Perangkat Teks Literasi, Penilaian Formatif & Modul Ajar",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
  {
    id: "sched-tas-7",
    teacher_name: "Dewi Suprobo Rini, S.Pd",
    teacher_nip: "198610162022212021",
    subject: "Ekonomi",
    class_name: "X",
    day_name: "Senin",
    date: "2026-07-20",
    date_formatted: "Senin, 20 Juli 2026",
    time_slot: "10.00 - 11.30 WIB",
    session_name: "Sesi 2 (Siang)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Penelaahan Alur Tujuan Pembelajaran (ATP) & Modul Ajar Ekonomi",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
  {
    id: "sched-tas-8",
    teacher_name: "Herni Lindawati, S.Pd",
    teacher_nip: "198402062022212030",
    subject: "Matematika",
    class_name: "X",
    day_name: "Selasa",
    date: "2026-07-21",
    date_formatted: "Selasa, 21 Juli 2026",
    time_slot: "08.00 - 09.30 WIB",
    session_name: "Sesi 1 (Pagi)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Daftar Nilai, KKTP & Alur Tujuan Pembelajaran Matematika",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
  {
    id: "sched-tas-9",
    teacher_name: "Moch. Fariet Catur Anggun Basony, S.Pd",
    teacher_nip: "198405232022211011",
    subject: "PJOK",
    class_name: "X",
    day_name: "Selasa",
    date: "2026-07-21",
    date_formatted: "Selasa, 21 Juli 2026",
    time_slot: "10.00 - 11.30 WIB",
    session_name: "Sesi 2 (Siang)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Rencana Praktik Lapangan PJOK, Keselamatan & Asesmen Fisik",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
  {
    id: "sched-tas-10",
    teacher_name: "Hesti Lestia Wulandari, S.Pd",
    teacher_nip: "198806052022212020",
    subject: "Pendidikan Pancasila",
    class_name: "X",
    day_name: "Rabu",
    date: "2026-07-22",
    date_formatted: "Rabu, 22 Juli 2026",
    time_slot: "08.00 - 09.30 WIB",
    session_name: "Sesi 1 (Pagi)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Integrasi Profil Pelajar Pancasila & Modul Ajar Kewarganegaraan",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
  {
    id: "sched-tas-11",
    teacher_name: "Muhammad Usamah Rasyidi, S.Sos",
    teacher_nip: "198604302022211016",
    subject: "Sosiologi",
    class_name: "X",
    day_name: "Rabu",
    date: "2026-07-22",
    date_formatted: "Rabu, 22 Juli 2026",
    time_slot: "10.00 - 11.30 WIB",
    session_name: "Sesi 2 (Siang)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Telaah ATP Sosiologi & Lembar Pengamatan Gejala Sosial",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
  {
    id: "sched-tas-12",
    teacher_name: "Made Malvinas Primadona, S.Pd",
    teacher_nip: "198206032022211014",
    subject: "Seni Budaya",
    class_name: "X",
    day_name: "Kamis",
    date: "2026-07-23",
    date_formatted: "Kamis, 23 Juli 2026",
    time_slot: "08.00 - 09.30 WIB",
    session_name: "Sesi 1 (Pagi)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Rancangan Proyek Karya Seni Budaya & Rubrik Penilaian Estetika",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
  {
    id: "sched-tas-13",
    teacher_name: "Nurwati, S.E",
    teacher_nip: "198401282024212014",
    subject: "Ekonomi",
    class_name: "X",
    day_name: "Kamis",
    date: "2026-07-23",
    date_formatted: "Kamis, 23 Juli 2026",
    time_slot: "10.00 - 11.30 WIB",
    session_name: "Sesi 2 (Siang)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Modul Ajar Manajemen Keuangan & Media Ajar Kontekstual",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
  {
    id: "sched-tas-14",
    teacher_name: "Ayu Ilmiah, S.Pd.I",
    teacher_nip: "199501092025212024",
    subject: "Pendidikan Agama dan Budi Pekerti",
    class_name: "X",
    day_name: "Jumat",
    date: "2026-07-24",
    date_formatted: "Jumat, 24 Juli 2026",
    time_slot: "08.00 - 09.30 WIB",
    session_name: "Sesi Pagi (Jumat Berkah)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Perangkat Pembelajaran PABP, Penilaian Sikap & Modul Ajar",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
  {
    id: "sched-tas-15",
    teacher_name: "Devi Damaianti, S.Pd",
    teacher_nip: "199704282025212123",
    subject: "Seni Budaya",
    class_name: "X",
    day_name: "Senin",
    date: "2026-07-27",
    date_formatted: "Senin, 27 Juli 2026",
    time_slot: "08.00 - 09.30 WIB",
    session_name: "Sesi 1 (Pagi)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Modul Ajar Seni Musik/Tari & Kelengkapan Administrasi Semester",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
  {
    id: "sched-tas-16",
    teacher_name: "Fatimah, S.Pd.I",
    teacher_nip: "198812292025212038",
    subject: "Pendidikan Agama dan Budi Pekerti",
    class_name: "X",
    day_name: "Senin",
    date: "2026-07-27",
    date_formatted: "Senin, 27 Juli 2026",
    time_slot: "10.00 - 11.30 WIB",
    session_name: "Sesi 2 (Siang)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Penelaahan ATP PABP, Jurnal Mengajar & Instrumen Asesmen",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
  {
    id: "sched-tas-17",
    teacher_name: "Abdur Rahman Rizqi, S.Pd",
    teacher_nip: "3574022301010001",
    subject: "Kimia",
    class_name: "X",
    day_name: "Selasa",
    date: "2026-07-28",
    date_formatted: "Selasa, 28 Juli 2026",
    time_slot: "08.00 - 09.30 WIB",
    session_name: "Sesi 1 (Pagi)",
    room: "Ruang Kepala Sekolah",
    focus_area: "Kelengkapan Modul Ajar Kimia, KKTP & Panduan Praktikum Lab",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "scheduled",
  },
];

