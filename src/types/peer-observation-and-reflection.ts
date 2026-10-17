import { OFFICIAL_TEACHERS_REFERENCE, OfficialTeacherReference } from "./teacher-administration-supervision";

// ==========================================
// 1. OBSERVASI PEMBELAJARAN OLEH TEMAN SEJAWAT
// ==========================================

export interface PeerObservationItemDef {
  item_no: number;
  category: "A. PENDAHULUAN" | "B. KEGIATAN INTI" | "C. PENUTUP";
  aspect: string;
  description?: string;
}

export const PEER_OBSERVATION_ASPECTS: PeerObservationItemDef[] = [
  // A. PENDAHULUAN
  {
    item_no: 1,
    category: "A. PENDAHULUAN",
    aspect: "Memotivasi",
    description: "Membangkitkan minat, antusiasme, dan kesiapan mental belajar murid di awal pertemuan",
  },
  {
    item_no: 2,
    category: "A. PENDAHULUAN",
    aspect: "Memberi acuan",
    description: "Menyampaikan tujuan pembelajaran, garis besar kegiatan, dan kriteria penilaian",
  },
  {
    item_no: 3,
    category: "A. PENDAHULUAN",
    aspect: "Melaksanakan apersepsi",
    description: "Mengaitkan materi sebelumnya atau pengalaman kontekstual murid dengan topik pembelajaran baru",
  },

  // B. KEGIATAN INTI
  {
    item_no: 4,
    category: "B. KEGIATAN INTI",
    aspect: "Penjelasan/konsep/materi/contoh/ilustrasi",
    description: "Kejelasan penyampaian materi inti, ketepatan konsep, dan penyajian ilustrasi kontekstual",
  },
  {
    item_no: 5,
    category: "B. KEGIATAN INTI",
    aspect: "Pemberian penguatan",
    description: "Memberikan penguatan positif, apresiasi verbal maupun gestur terhadap partisipasi murid",
  },
  {
    item_no: 6,
    category: "B. KEGIATAN INTI",
    aspect: "Penggunaan media",
    description: "Pemanfaatan media pembelajaran interaktif/digital dan alat peraga secara efektif",
  },
  {
    item_no: 7,
    category: "B. KEGIATAN INTI",
    aspect: "Pemberian tugas/latihan",
    description: "Pemberian aktivitas/latihan bertahap untuk menguji pemahaman dan melatih daya nalar kritis",
  },
  {
    item_no: 8,
    category: "B. KEGIATAN INTI",
    aspect: "Umpan balik",
    description: "Memberikan bimbingan langsung, klarifikasi miskonsepsi, dan feedback konstruktif saat belajar",
  },

  // C. PENUTUP
  {
    item_no: 9,
    category: "C. PENUTUP",
    aspect: "Menyimpulkan",
    description: "Membimbing murid merangkum dan menarik kesimpulan butir-butir esensial pembelajaran",
  },
  {
    item_no: 10,
    category: "C. PENUTUP",
    aspect: "Evaluasi",
    description: "Melaksanakan asesmen formatif akhir/refleksi singkat ketercapaian tujuan belajar",
  },
  {
    item_no: 11,
    category: "C. PENUTUP",
    aspect: "Pemberian tugas",
    description: "Memberikan tindak lanjut, tugas pengayaan/mandiri, atau arahan persiapan sesi berikutnya",
  },
];

export interface PeerObservationItemResponse {
  item_no: number;
  category: "A. PENDAHULUAN" | "B. KEGIATAN INTI" | "C. PENUTUP";
  aspect: string;
  compliance: "sesuai" | "tidak_sesuai";
  notes: string; // Saran / Hasil Diskusi / Refleksi
}

/**
 * Penugasan Pasangan Observasi Teman Sejawat yang dikelola Kepala Sekolah
 */
export interface PeerObservationAssignment {
  id: string;
  // Guru Pengamat (Observer / Penilai)
  observer_name: string;
  observer_nip: string;
  observer_user_id?: string;
  // Guru Sasaran yang Diamati
  target_teacher_name: string;
  target_teacher_nip: string;
  target_user_id?: string;
  target_subject: string;
  target_class: string;
  observation_date: string; // "YYYY-MM-DD" e.g. "2026-07-22"
  observation_date_formatted?: string;
  room?: string;
  status: "pending" | "completed";
  updated_at?: string;
}

/**
 * Record Laporan Observasi Teman Sejawat
 */
export interface PeerObservationRecord {
  id: string;
  assignment_id?: string;
  school_name: string;
  // Guru Sasaran (Yang Diobservasi / Dinilai)
  target_teacher_name: string;
  target_teacher_nip: string;
  target_teacher_id?: string;
  subject: string;
  class_name: string;
  observation_date: string;
  observation_date_formatted: string;
  // Guru Pengamat (Observer / Penilai / Teman Sejawat)
  observer_name: string;
  observer_nip: string;
  observer_user_id?: string;
  // Detail Isian
  items: PeerObservationItemResponse[];
  general_follow_up_advice: string; // Saran tindak lanjut secara umum
  // Metadata & Pengesahan
  status: "draft" | "submitted";
  submitted_at?: string;
  headmaster_notes?: string;
  headmaster_feedback?: string;
  headmaster_signature?: string;
  created_at: string;
  updated_at: string;
}

// ==========================================
// 2. REFLEKSI DIRI GURU
// ==========================================

export interface TeacherCompetencyDef {
  item_no: number;
  domain: "PEDAGOGIK" | "KEPRIBADIAN" | "SOSIAL" | "PROFESIONAL";
  competency: string;
  guide_description: string;
}

export const TEACHER_14_CORE_COMPETENCIES: TeacherCompetencyDef[] = [
  // PEDAGOGIK
  {
    item_no: 1,
    domain: "PEDAGOGIK",
    competency: "Menguasai Karakteristik peserta didik",
    guide_description: "Memahami aspek fisik, moral, spiritual, sosial, kultural, emosional, dan intelektual murid",
  },
  {
    item_no: 2,
    domain: "PEDAGOGIK",
    competency: "Menguasai teori belajar dan prinsip-prinsip belajar yang mendidik",
    guide_description: "Menerapkan berbagai pendekatan, strategi, metode, dan teknik pembelajaran mendidik secara kreatif",
  },
  {
    item_no: 3,
    domain: "PEDAGOGIK",
    competency: "Pengembangan kurikulum",
    guide_description: "Mampu menyusun silabus/ATP dan modul ajar sesuai capaian kurikulum yang berlaku",
  },
  {
    item_no: 4,
    domain: "PEDAGOGIK",
    competency: "Kegiatan belajar yang mendidik",
    guide_description: "Merancang dan melaksanakan pembelajaran mendalam yang berkesadaran, bermakna, dan menggembirakan",
  },
  {
    item_no: 5,
    domain: "PEDAGOGIK",
    competency: "Pengembangan potensi peserta didik",
    guide_description: "Memfasilitasi peserta didik untuk mengaktualisasikan berbagai potensi akademik dan non-akademik",
  },
  {
    item_no: 6,
    domain: "PEDAGOGIK",
    competency: "Komunikasi dengan peserta didik",
    guide_description: "Berkomunikasi secara efektif, empatik, santun, dan saling memuliakan dengan peserta didik",
  },
  {
    item_no: 7,
    domain: "PEDAGOGIK",
    competency: "Penilaian dan evaluasi",
    guide_description: "Menyelenggarakan penilaian proses dan hasil belajar yang objektif, transparan, dan autentik",
  },

  // KEPRIBADIAN
  {
    item_no: 8,
    domain: "KEPRIBADIAN",
    competency: "Bertindak sesuai norma agama, hukum, sosial, dan kebudayaan nasional",
    guide_description: "Menghargai keberagaman serta menjunjung tinggi etika kedinasan dan moral Pancasila",
  },
  {
    item_no: 9,
    domain: "KEPRIBADIAN",
    competency: "Menunjukkan pribadi yang dewasa dan teladan",
    guide_description: "Menampilkan kemandirian bertindak, kedewasaan emosi, dan keteladanan budi pekerti luhur",
  },
  {
    item_no: 10,
    domain: "KEPRIBADIAN",
    competency: "Etos kerja, tanggung jawab yang tinggi, dan rasa bangga menjadi guru",
    guide_description: "Menunjukkan komitmen tinggi, disiplin waktu, loyalitas profesi, dan percaya diri sebagai pendidik",
  },

  // SOSIAL
  {
    item_no: 11,
    domain: "SOSIAL",
    competency: "Bersifat inklusif, bertindak obyektif serta tidak diskriminatif",
    guide_description: "Memperlakukan semua murid dan warga sekolah adil tanpa membedakan latar belakang sosial atau suku",
  },
  {
    item_no: 12,
    domain: "SOSIAL",
    competency: "Komunikasi dengan sesama guru, tendik, orang tua, peserta didik, dan masyarakat",
    guide_description: "Membangun relasi kolaboratif harmonis dengan komunitas sekolah dan orang tua murid",
  },

  // PROFESIONAL
  {
    item_no: 13,
    domain: "PROFESIONAL",
    competency: "Penguasaan materi, struktur, konsep, dan pola pikir keilmuan pendukung mata pelajaran",
    guide_description: "Menguasai substansi materi dan metodologi keilmuan secara komprehensif dan mutakhir",
  },
  {
    item_no: 14,
    domain: "PROFESIONAL",
    competency: "Pengembangan keprofesionalan melalui tindakan yang reflektif",
    guide_description: "Melakukan refleksi berkelanjutan atas kinerja dan memanfaatkan hasil refleksi untuk perbaikan mutu",
  },
];

export interface TeacherCompetencyEvaluationItem {
  item_no: number;
  domain: "PEDAGOGIK" | "KEPRIBADIAN" | "SOSIAL" | "PROFESIONAL";
  competency: string;
  self_evaluation: string; // Evaluasi Diri Terhadap Evaluasi Terkait
}

/**
 * 4 Bagian Pengembangan Keprofesian & Penunjang
 */
export interface TeacherPkbSection {
  efforts: string; // Usaha-usaha yang telah dilakukan
  challenges: string; // Kendala yang dihadapi
  achievements: string; // Keberhasilan yang dicapai
  future_needs?: string; // Pengembangan yang masih dibutuhkan (khusus bag II)
}

/**
 * Record Laporan Refleksi Diri Guru Lengkap
 */
export interface TeacherSelfReflectionRecord {
  id: string;
  school_name: string;
  teacher_name: string;
  teacher_nip: string;
  teacher_id?: string;
  user_id?: string;
  subject: string;
  execution_date: string; // Tanggal Pelaksanaan
  execution_date_formatted: string;
  // Bagian I: Evaluasi Diri 14 Kompetensi
  competencies: TeacherCompetencyEvaluationItem[];
  // Bagian II: Pemenuhan & Peningkatan 14 Kompetensi Inti
  core_competency_development: TeacherPkbSection;
  // Bagian III: Kompetensi Menghasilkan Publikasi Ilmiah
  scientific_publication: TeacherPkbSection;
  // Bagian IV: Kompetensi Menghasilkan Karya Inovatif
  innovative_work: TeacherPkbSection;
  // Bagian V: Kompetensi Menunjang Pembelajaran Berkualitas (TIK, Bahasa Asing, dsb)
  quality_learning_support: TeacherPkbSection;
  // Catatan & Pengesahan
  headmaster_feedback?: string;
  status: "draft" | "submitted";
  submitted_at?: string;
  created_at: string;
  updated_at: string;
}

/**
 * Default Pasangan Observasi Teman Sejawat untuk 17 Guru Resmi SMA Negeri 1 Sumberasih
 * Pasangan disusun teratur antar rumpun/sejawat agar saling memperkaya perspektif pedagogis
 */
export const DEFAULT_PEER_OBSERVATION_ASSIGNMENTS: PeerObservationAssignment[] = [
  {
    id: "assign-peer-1",
    observer_name: "Sri Yunati, S.Pd",
    observer_nip: "197601012007012043",
    target_teacher_name: "Ujik Rachmatul Hijriyah, S.Pd",
    target_teacher_nip: "199101012019032018",
    target_subject: "Bahasa Indonesia",
    target_class: "X",
    observation_date: "2026-07-20",
    observation_date_formatted: "Senin, 20 Juli 2026",
    room: "Ruang Kelas X-A",
    status: "pending",
  },
  {
    id: "assign-peer-2",
    observer_name: "Ujik Rachmatul Hijriyah, S.Pd",
    observer_nip: "199101012019032018",
    target_teacher_name: "Sri Yunati, S.Pd",
    target_teacher_nip: "197601012007012043",
    target_subject: "Bahasa Inggris",
    target_class: "X",
    observation_date: "2026-07-21",
    observation_date_formatted: "Selasa, 21 Juli 2026",
    room: "Ruang Kelas X-B",
    status: "pending",
  },
  {
    id: "assign-peer-3",
    observer_name: "Sucik Ambarwati, S.Pd., M.Pd",
    observer_nip: "197304152011012001",
    target_teacher_name: "Muhammad Usamah Rasyidi, S.Sos",
    target_teacher_nip: "198604302022211016",
    target_subject: "Sosiologi",
    target_class: "X",
    observation_date: "2026-07-20",
    observation_date_formatted: "Senin, 20 Juli 2026",
    room: "Ruang Kelas X-C",
    status: "pending",
  },
  {
    id: "assign-peer-4",
    observer_name: "Muhammad Usamah Rasyidi, S.Sos",
    observer_nip: "198604302022211016",
    target_teacher_name: "Sucik Ambarwati, S.Pd., M.Pd",
    target_teacher_nip: "197304152011012001",
    target_subject: "Sejarah",
    target_class: "X",
    observation_date: "2026-07-21",
    observation_date_formatted: "Selasa, 21 Juli 2026",
    room: "Ruang Kelas X-D",
    status: "pending",
  },
  {
    id: "assign-peer-5",
    observer_name: "Novi Mudhofiroh, S.Pd",
    observer_nip: "198111262009032002",
    target_teacher_name: "Abdur Rahman Rizqi, S.Pd",
    target_teacher_nip: "3574022301010001",
    target_subject: "Kimia",
    target_class: "X",
    observation_date: "2026-07-22",
    observation_date_formatted: "Rabu, 22 Juli 2026",
    room: "Laboratorium Kimia",
    status: "pending",
  },
  {
    id: "assign-peer-6",
    observer_name: "Abdur Rahman Rizqi, S.Pd",
    observer_nip: "3574022301010001",
    target_teacher_name: "Novi Mudhofiroh, S.Pd",
    target_teacher_nip: "198111262009032002",
    target_subject: "Fisika",
    target_class: "X",
    observation_date: "2026-07-23",
    observation_date_formatted: "Kamis, 23 Juli 2026",
    room: "Laboratorium Fisika",
    status: "pending",
  },
  {
    id: "assign-peer-7",
    observer_name: "Lina Rachmawati, S.Si",
    observer_nip: "198505072011012010",
    target_teacher_name: "Herni Lindawati, S.Pd",
    target_teacher_nip: "198402062022212030",
    target_subject: "Matematika",
    target_class: "X",
    observation_date: "2026-07-22",
    observation_date_formatted: "Rabu, 22 Juli 2026",
    room: "Ruang Kelas X-E",
    status: "pending",
  },
  {
    id: "assign-peer-8",
    observer_name: "Herni Lindawati, S.Pd",
    observer_nip: "198402062022212030",
    target_teacher_name: "Lina Rachmawati, S.Si",
    target_teacher_nip: "198505072011012010",
    target_subject: "Biologi",
    target_class: "X",
    observation_date: "2026-07-23",
    observation_date_formatted: "Kamis, 23 Juli 2026",
    room: "Laboratorium Biologi",
    status: "pending",
  },
  {
    id: "assign-peer-9",
    observer_name: "Fathur Rakhman, S.Pd",
    observer_nip: "198402102011011007",
    target_teacher_name: "Dewi Suprobo Rini, S.Pd",
    target_teacher_nip: "198610162022212021",
    target_subject: "Ekonomi",
    target_class: "X",
    observation_date: "2026-07-24",
    observation_date_formatted: "Jumat, 24 Juli 2026",
    room: "Ruang Kelas X-F",
    status: "pending",
  },
  {
    id: "assign-peer-10",
    observer_name: "Dewi Suprobo Rini, S.Pd",
    observer_nip: "198610162022212021",
    target_teacher_name: "Nurwati, S.E",
    target_teacher_nip: "198401282024212014",
    target_subject: "Ekonomi",
    target_class: "X",
    observation_date: "2026-07-27",
    observation_date_formatted: "Senin, 27 Juli 2026",
    room: "Ruang Kelas XI-IPS",
    status: "pending",
  },
  {
    id: "assign-peer-11",
    observer_name: "Nurwati, S.E",
    observer_nip: "198401282024212014",
    target_teacher_name: "Fathur Rakhman, S.Pd",
    target_teacher_nip: "198402102011011007",
    target_subject: "Geografi",
    target_class: "X",
    observation_date: "2026-07-28",
    observation_date_formatted: "Selasa, 28 Juli 2026",
    room: "Ruang Kelas XI-IPS 2",
    status: "pending",
  },
  {
    id: "assign-peer-12",
    observer_name: "Moch. Fariet Catur Anggun Basony, S.Pd",
    observer_nip: "198405232022211011",
    target_teacher_name: "Hesti Lestia Wulandari, S.Pd",
    target_teacher_nip: "198806052022212020",
    target_subject: "Pendidikan Pancasila",
    target_class: "X",
    observation_date: "2026-07-24",
    observation_date_formatted: "Jumat, 24 Juli 2026",
    room: "Ruang Kelas X-G",
    status: "pending",
  },
  {
    id: "assign-peer-13",
    observer_name: "Hesti Lestia Wulandari, S.Pd",
    observer_nip: "198806052022212020",
    target_teacher_name: "Moch. Fariet Catur Anggun Basony, S.Pd",
    target_teacher_nip: "198405232022211011",
    target_subject: "PJOK",
    target_class: "X",
    observation_date: "2026-07-27",
    observation_date_formatted: "Senin, 27 Juli 2026",
    room: "Lapangan Olahraga / Ruang Teori",
    status: "pending",
  },
  {
    id: "assign-peer-14",
    observer_name: "Made Malvinas Primadona, S.Pd",
    observer_nip: "198206032022211014",
    target_teacher_name: "Devi Damaianti, S.Pd",
    target_teacher_nip: "199704282025212123",
    target_subject: "Seni Budaya",
    target_class: "X",
    observation_date: "2026-07-28",
    observation_date_formatted: "Selasa, 28 Juli 2026",
    room: "Ruang Seni Budaya",
    status: "pending",
  },
  {
    id: "assign-peer-15",
    observer_name: "Devi Damaianti, S.Pd",
    observer_nip: "199704282025212123",
    target_teacher_name: "Made Malvinas Primadona, S.Pd",
    target_teacher_nip: "198206032022211014",
    target_subject: "Seni Budaya",
    target_class: "X",
    observation_date: "2026-07-29",
    observation_date_formatted: "Rabu, 29 Juli 2026",
    room: "Ruang Seni Budaya",
    status: "pending",
  },
  {
    id: "assign-peer-16",
    observer_name: "Ayu Ilmiah, S.Pd.I",
    observer_nip: "199501092025212024",
    target_teacher_name: "Fatimah, S.Pd.I",
    target_teacher_nip: "198812292025212038",
    target_subject: "Pendidikan Agama dan Budi Pekerti",
    target_class: "X",
    observation_date: "2026-07-29",
    observation_date_formatted: "Rabu, 29 Juli 2026",
    room: "Ruang Agama / Musholla Sekolah",
    status: "pending",
  },
  {
    id: "assign-peer-17",
    observer_name: "Fatimah, S.Pd.I",
    observer_nip: "198812292025212038",
    target_teacher_name: "Ayu Ilmiah, S.Pd.I",
    target_teacher_nip: "199501092025212024",
    target_subject: "Pendidikan Agama dan Budi Pekerti",
    target_class: "X",
    observation_date: "2026-07-30",
    observation_date_formatted: "Kamis, 30 Juli 2026",
    room: "Ruang Agama / Musholla Sekolah",
    status: "pending",
  },
];
