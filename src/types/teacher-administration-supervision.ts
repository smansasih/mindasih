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
