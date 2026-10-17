import {
  PEER_OBSERVATION_ASPECTS,
  PeerObservationRecord,
  TEACHER_14_CORE_COMPETENCIES,
  TeacherSelfReflectionRecord,
  TeacherPkbSection,
} from "@/types/peer-observation-and-reflection";
import { OfficialTeacherReference } from "@/types/teacher-administration-supervision";

/**
 * Mendapatkan kluster rumpun mata pelajaran untuk memberikan catatan telaah yang kontekstual
 */
function getSubjectCluster(subject: string): "mipa" | "bahasa" | "sosial" | "olahraga" | "seni" | "agama" | "umum" {
  const s = subject.toLowerCase();
  if (s.includes("fisika") || s.includes("kimia") || s.includes("biologi") || s.includes("matematika")) return "mipa";
  if (s.includes("indonesia") || s.includes("inggris") || s.includes("bahasa")) return "bahasa";
  if (s.includes("sejarah") || s.includes("geografi") || s.includes("ekonomi") || s.includes("sosiologi")) return "sosial";
  if (s.includes("pjok") || s.includes("olahraga")) return "olahraga";
  if (s.includes("seni") || s.includes("budaya")) return "seni";
  if (s.includes("agama") || s.includes("budi pekerti")) return "agama";
  return "umum";
}

/**
 * Generator Cerdas Hasil Observasi Pembelajaran Oleh Teman Sejawat
 */
export function generatePeerObservationRecord(
  targetTeacher: {
    teacher_name: string;
    teacher_nip: string;
    subject: string;
    class_name?: string;
  },
  observerTeacher: {
    teacher_name: string;
    teacher_nip: string;
  },
  schoolName: string = "SMA NEGERI 1 SUMBERASIH",
  observationDate: string = "2026-07-22"
): PeerObservationRecord {
  const cluster = getSubjectCluster(targetTeacher.subject);

  // Bank catatan kontekstual per aspek sesuai rumpun
  const notesByAspect: Record<number, string> = {
    // 1. Memotivasi
    1: cluster === "mipa"
      ? "Motivasi awal sangat menarik dengan menampilkan teka-teki logika ilmiah dan fenomena alam keseharian yang memantik rasa penasaran murid."
      : cluster === "bahasa"
      ? "Apersepsi pemantik berupa kutipan inspiratif dan video singkat berhasil menggugah minat literasi dan keberanian murid berbicara."
      : cluster === "sosial"
      ? "Penyajian studi kasus isu sosial aktual di masyarakat membuat peserta didik langsung antusias berpendapat sejak awal."
      : "Pemberian motivasi diawali dengan ice breaking terarah dan penguatan afirmasi positif yang mencairkan suasana belajar.",

    // 2. Memberi acuan
    2: "Tujuan pembelajaran (TP), tahapan aktivitas belajar kelompok, serta kriteria ketercapaian disampaikan dengan sangat jelas dan terstruktur.",

    // 3. Melaksanakan apersepsi
    3: cluster === "mipa"
      ? "Mengaitkan konsep dasar prasyarat dengan materi baru melalui tanya jawab interaktif yang menguji daya ingat dan pemahaman konsep awal."
      : cluster === "sosial"
      ? "Menghubungkan dinamika materi sebelumnya dengan realitas sosial terkini di lingkungan sekitar murid secara kontekstual."
      : "Apersepsi berjalan efektif menggali pemahaman awal peserta didik melalui pertanyaan pemantik bermakna.",

    // 4. Penjelasan/konsep/materi/contoh/ilustrasi
    4: cluster === "mipa"
      ? "Konsep materi inti diterangkan secara runtut, analogi yang digunakan relevan, serta dibersamai peragaan/simulasi visual yang memudahkan abstraksi rumus/teori."
      : cluster === "bahasa"
      ? "Pemodelan teks dan tata bahasa disajikan secara komunikatif disertai contoh karya autentik murid yang mudah dipahami."
      : "Pemaparan materi menggunakan bahasa komunikatif, terstruktur dari konkret ke abstrak, serta kaya contoh kontekstual.",

    // 5. Pemberian penguatan
    5: "Guru sangat apresiatif terhadap pendapat murid; memberikan pujian verbal, apresiasi tepuk tangan, dan dorongan moral bagi murid yang ragu menjawab.",

    // 6. Penggunaan media
    6: cluster === "mipa"
      ? "Pemanfaatan proyektor LCD, aplikasi kalkulator ilmiah/simulasi interaktif (PhET), dan LKPD berbasis saintifik sangat efektif."
      : cluster === "bahasa"
      ? "Integrasi media audiovisual digital (padlet/canva dan rekaman dialog) mendukung partisipasi aktif murid dalam menyimak dan berbicara."
      : "Penggunaan media slide presentasi interaktif dan modul cetak terkelola dengan tertib serta memperjelas fokus belajar.",

    // 7. Pemberian tugas/latihan
    7: "LKPD terstruktur bertingkat (dari tingkat pemahaman dasar hingga penalaran kritis HOTS) dikerjakan secara kolaboratif dalam kelompok.",

    // 8. Umpan balik
    8: "Guru berkeliling memfasilitasi kelompok, mengonfirmasi kendala murid, membimbing scaffolding pada kelompok yang lambat, dan memberi umpan balik langsung.",

    // 9. Menyimpulkan
    9: "Guru memfasilitasi perwakilan murid menyampaikan kesimpulan dengan kata-kata sendiri sebelum penguatan kesimpulan komprehensif dari guru.",

    // 10. Evaluasi
    10: "Asesmen formatif di akhir pertemuan terlaksana dengan kuis ringkas yang mengukur ketercapaian tujuan belajar secara objektif.",

    // 11. Pemberian tugas
    11: "Memberikan arahan tindak lanjut yang terukur untuk pendalaman mandiri serta menginformasikan materi pokok pada pertemuan berikutnya.",
  };

  const generalAdvices: Record<string, string> = {
    mipa: "Secara umum proses pembelajaran terlaksana sangat efektif dan menyenangkan. Disarankan untuk terus mempertahankan pendekatan berbasis eksperimen/inkuiri terbimbing dan dapat menambahkan diferensiasi konten untuk murid dengan kecepatan belajar tinggi.",
    bahasa: "Praktik pembelajaran sangat hidup dengan interaksi komunikatif dua arah. Disarankan untuk terus mengoptimalkan forum gelar wicara/presentasi murid agar kepercayaan diri berbahasa semakin merata di seluruh peserta didik.",
    sosial: "Pembelajaran sangat kontekstual dan kritis mengulas fenomena nyata. Disarankan memperbanyak aktivitas debat terstruktur atau analisis data riil untuk mengasah kemampuan analitis dan empati sosial murid.",
    olahraga: "Manajemen waktu antara penguasaan teori di kelas dan praktik lapangan sangat proporsional. Disarankan mempertahankan aspek keselamatan gerak dan pembiasaan budaya sportifitas yang sudah berjalan amat baik.",
    seni: "Apresiasi estetika dan kebebasan berekspresi peserta didik terfasilitasi sangat baik. Disarankan untuk memamerkan karya visual/kreatif murid di ruang apresiasi sekolah sebagai penguatan kepercayaan diri.",
    agama: "Pembiasaan nilai-nilai religius dan pengamalan budi pekerti terintegrasi dengan santun dan harmonis. Disarankan terus mengedepankan pendekatan keteladanan dan kontekstualisasi nilai toleransi.",
    umum: "Pelaksanaan pembelajaran telah memenuhi seluruh aspek pedagogis dengan sangat baik. Manajemen kelas tertata kondusif, interaksi murid positif, dan alur sintaks mengajar selaras utuh dengan Modul Ajar/RPP yang direncanakan.",
  };

  const items = PEER_OBSERVATION_ASPECTS.map((aspectDef) => ({
    item_no: aspectDef.item_no,
    category: aspectDef.category,
    aspect: aspectDef.aspect,
    compliance: "sesuai" as const,
    notes: notesByAspect[aspectDef.item_no] || "Telah dilaksanakan dengan baik dan selaras dengan perencanaan RPP/Modul Ajar.",
  }));

  const dateObj = new Date(observationDate);
  const dayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const monthNames = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const dayName = isNaN(dateObj.getTime()) ? "Rabu" : dayNames[dateObj.getDay()];
  const formattedDate = isNaN(dateObj.getTime())
    ? `${observationDate}`
    : `${dayName}, ${dateObj.getDate()} ${monthNames[dateObj.getMonth()]} ${dateObj.getFullYear()}`;

  return {
    id: `peer-obs-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    school_name: schoolName,
    target_teacher_name: targetTeacher.teacher_name,
    target_teacher_nip: targetTeacher.teacher_nip,
    subject: targetTeacher.subject,
    class_name: targetTeacher.class_name || "X",
    observation_date: observationDate,
    observation_date_formatted: formattedDate,
    observer_name: observerTeacher.teacher_name,
    observer_nip: observerTeacher.teacher_nip,
    items,
    general_follow_up_advice: generalAdvices[cluster] || generalAdvices.umum,
    status: "submitted",
    submitted_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

/**
 * Generator Cerdas Refleksi Diri Guru 14 Kompetensi Inti + 4 Aspek Pengembangan
 */
export function generateTeacherSelfReflectionRecord(
  teacher: OfficialTeacherReference | {
    full_name: string;
    employee_number: string;
    subject: string;
    class_name?: string;
  },
  schoolName: string = "SMA NEGERI 1 SUMBERASIH",
  executionDate: string = "2026-07-28"
): TeacherSelfReflectionRecord {
  const teacherName = "full_name" in teacher ? teacher.full_name : (teacher as any).teacher_name;
  const teacherNip = "employee_number" in teacher ? teacher.employee_number : (teacher as any).teacher_nip;
  const subject = teacher.subject || "Mata Pelajaran";
  const cluster = getSubjectCluster(subject);

  // 14 Evaluasi Diri Kompetensi Inti
  const selfEvaluations: Record<number, string> = {
    // PEDAGOGIK
    1: "Saya telah melakukan asesmen diagnostik kognitif dan non-kognitif di awal tahun ajaran untuk memetakan modalitas belajar (visual, auditori, kinestetik) serta latar belakang sosial-emosional peserta didik sehingga pembelajaran dapat terakomodasi dengan baik.",
    2: "Saya secara konsisten menerapkan prinsip pembelajaran mendalam (Deep Learning) yang berkesadaran, bermakna, dan menggembirakan melalui pendekatan active learning, inkuiri, dan problem-based learning.",
    3: "Saya menyusun Alur Tujuan Pembelajaran (ATP) dan Modul Ajar secara mandiri yang diselaraskan dengan Capaian Pembelajaran Kurikulum Nasional dan karakteristik satuan pendidikan di SMA Negeri 1 Sumberasih.",
    4: "Saya mengelola ruang kelas dengan suasana kondusif, demokratis, dan interaktif yang mendorong keterlibatan aktif seluruh murid tanpa rasa takut berpendapat atau salah dalam belajar.",
    5: "Saya memfasilitasi pengembangan bakat dan minat murid melalui bimbingan tugas proyek berdiferensiasi, pembinaan olimpiade/ekstrakurikuler, serta pameran hasil karya peserta didik.",
    6: "Saya berkomunikasi secara empatik, santun, dan terbuka dengan murid, membiasakan budaya saling memuliakan (mutual respect) baik di dalam kelas maupun saat konsultasi personal.",
    7: "Saya menerapkan asesmen formatif berkelanjutan untuk memantau proses belajar serta asesmen sumatif yang variatif (berbasis produk, portofolio, dan performa), disertai pemberian umpan balik konstruktif.",

    // KEPRIBADIAN
    8: "Saya senantiasa berpedoman pada nilai-nilai keimanan, mematuhi regulasi kedinasan, menjaga integritas profesi, serta menghormati keberagaman latar belakang budaya dan suku peserta didik.",
    9: "Saya menampilkan keteladanan budi pekerti, kedewasaan sikap dalam menghadapi persoalan kelas, bersikap tenang, sabar, dan bertutur kata santun yang layak dicontoh murid.",
    10: "Saya memiliki komitmen dan etos kerja yang tinggi, hadir tepat waktu di kelas, mempersiapkan perangkat ajar sebelum mengajar, dan bangga mendedikasikan diri sebagai guru pembelajar.",

    // SOSIAL
    11: "Saya memperlakukan seluruh peserta didik secara adil, tidak diskriminatif berdasarkan gender, kemampuan ekonomi, maupun status sosial, serta mengedepankan pendekatan inklusif di kelas.",
    12: "Saya aktif menjalin koordinasi yang harmonis dengan rekan sejawat, pimpinan madrasah/sekolah, tenaga kependidikan, serta berkomunikasi berkala dengan orang tua murid perihal kemajuan belajar putra-putrinya.",

    // PROFESIONAL
    13: cluster === "mipa"
      ? `Saya senantiasa memperdalam konsep keilmuan ${subject}, mengikuti perkembangan riset sains mutakhir, mengintegrasikan STEM, dan menguasai aplikasi pemodelan digital untuk mendukung materi ajar.`
      : cluster === "bahasa"
      ? `Saya memperkaya wawasan kebahasaan dan kesusastraan ${subject}, menguasai literasi kritis, kaidah kebahasaan terkini, dan strategi pemerolehan bahasa modern.`
      : cluster === "sosial"
      ? `Saya menguasai konsep dasar dan dinamika metodologi keilmuan ${subject}, menghubungkan teori dengan studi kasus fenomena sosiokultural serta ekonomi terkini.`
      : `Saya menguasai struktur keilmuan dan kompetensi esensial mata pelajaran ${subject} secara komprehensif, mendalam, dan relevan dengan kehidupan nyata.`,
    14: "Saya rutin melakukan refleksi tertulis setiap selesai satu bab materi ajar, menganalisis faktor keberhasilan maupun hambatan belajar, serta memanfaatkannya untuk perbaikan sintaks pembelajaran berikutnya.",
  };

  const competencies = TEACHER_14_CORE_COMPETENCIES.map((c) => ({
    item_no: c.item_no,
    domain: c.domain,
    competency: c.competency,
    self_evaluation: selfEvaluations[c.item_no] || `Melaksanakan kompetensi ${c.competency} dengan penuh tanggung jawab dan terus melakukan evaluasi perbaikan mutu berkala.`,
  }));

  // Bagian II: Pemenuhan & Peningkatan 14 Kompetensi Inti
  const coreDevelopment: TeacherPkbSection = {
    efforts: "Aktif berpartisipasi dalam kegiatan Komunitas Belajar (Kombel) Guru di sekolah, mengikuti webinar di Platform Merdeka Mengajar (PMM), serta berdiskusi dalam Musyawarah Guru Mata Pelajaran (MGMP) Kabupaten Probolinggo.",
    challenges: "Tantangan utama adalah manajemen waktu antara beban mengajar, administrasi kedinasan, dan alokasi waktu untuk eksplorasi literatur mutakhir, serta heterogenitas kemampuan awal murid yang cukup lebar.",
    achievements: "Mampu merancang modul ajar berdiferensiasi yang aplikatif, terciptanya peningkatan motivasi dan partisipasi aktif murid di kelas hingga 85%, serta terdokumentasikannya asesmen autentik dengan rapi.",
    future_needs: "Membutuhkan pelatihan lanjutan mengenai integrasi kecerdasan buatan (AI) dalam asesmen adaptif dan teknik konseling pedagogis untuk murid dengan kebutuhan belajar khusus.",
  };

  // Bagian III: Publikasi Ilmiah
  const publication: TeacherPkbSection = {
    efforts: "Menyusun draf laporan Penelitian Tindakan Kelas (PTK) berbasis model Deep Learning pada mata pelajaran yang diampu, serta menulis artikel ilmiah populer untuk buletin pendidikan sekolah.",
    challenges: "Keterbatasan waktu dalam pengolahan data statistik kelas dan pemilihan jurnal ilmiah terindeks yang sesuai dengan tema penelitian tindakan.",
    achievements: "Tersusunnya satu modul ajar mandiri ber-ISBN/tervalidasi MGMP dan draf naskah artikel PTK yang siap diajukan untuk diseminasi di tingkat kabupaten.",
  };

  // Bagian IV: Karya Inovatif
  const innovative: TeacherPkbSection = {
    efforts: "Membuat media ajar interaktif digital (Canva for Education, kuis interaktif Quizizz/Wordwall), serta merancang alat peraga sederhana berbahan ramah lingkungan untuk simulasi materi.",
    challenges: "Keterbatasan sarana gawai pribadi murid dan kestabilan koneksi internet saat kegiatan pembelajaran daring atau tes interaktif serentak di kelas.",
    achievements: "Karya media pembelajaran interaktif berhasil meningkatkan keterlibatan dan daya serap murid serta mendapat apresiasi dari rekan guru sejawat rumpun mata pelajaran.",
  };

  // Bagian V: Penunjang Pembelajaran Berkualitas (TIK/Bahasa)
  const supportQuality: TeacherPkbSection = {
    efforts: "Mengikuti kursus mandiri pemanfaatan Google Workspace for Education, penggunaan spreadsheet untuk rekapitulasi nilai analitis, dan mempelajari istilah akademik bahasa Inggris terkait mata pelajaran.",
    challenges: "Perkembangan tools teknologi digital yang sangat cepat memerlukan pembiasaan adaptif dan verifikasi sumber yang tepat.",
    achievements: "Telah menguasai pembuatan media presentasi multimedia berbasis cloud, optimalisasi Google Drive sekolah, serta mampu membaca dan mengutip jurnal referensi berbahasa Inggris dengan baik.",
  };

  const dateObj = new Date(executionDate);
  const monthNames = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const formattedDate = isNaN(dateObj.getTime())
    ? `${executionDate}`
    : `${dateObj.getDate()} ${monthNames[dateObj.getMonth()]} ${dateObj.getFullYear()}`;

  return {
    id: `self-ref-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    school_name: schoolName,
    teacher_name: teacherName,
    teacher_nip: teacherNip,
    subject: subject,
    execution_date: executionDate,
    execution_date_formatted: formattedDate,
    competencies,
    core_competency_development: coreDevelopment,
    scientific_publication: publication,
    innovative_work: innovative,
    quality_learning_support: supportQuality,
    headmaster_feedback: "Refleksi diri telah disusun dengan sangat jujur, komprehensif, dan menunjukkan komitmen tinggi terhadap peningkatan mutu profesional berkelanjutan. Sangat direkomendasikan untuk berbagi praktik baik ini di Komunitas Belajar sekolah.",
    status: "submitted",
    submitted_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}
