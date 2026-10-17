import {
  TeacherAdminSupervisionRecord,
  TeacherAdminSupervisionType,
  TeacherAdminSupervisionScheduleItem,
  OfficialTeacherReference,
  OFFICIAL_TEACHER_ADMIN_SCHEDULES,
  OFFICIAL_TEACHERS_REFERENCE,
  calculateSupervisionScore,
} from "@/types/teacher-administration-supervision";

export type SupervisionAutoFillPreset = "sangat_baik" | "baik" | "sempurna";

/**
 * Subject-specific pedagogical descriptors and focus areas
 */
export function getSubjectPedagogicalProfile(subjectName: string = "") {
  const s = subjectName.toLowerCase();

  if (s.includes("inggris") || s.includes("english")) {
    return {
      focus: "Penguasaan literasi komunikatif, teks fungsional, dan keterampilan berbicara (speaking/listening)",
      media: "Audio visual authentic materials, dialog interaktif, dan lembar kerja percakapan",
      admNotes: "Administrasi pembelajaran Bahasa Inggris tersusun sangat sistematis. Modul ajar telah memuat diferensiasi keterampilan reseptif dan produktif.",
      atpNotes: "Alur Tujuan Pembelajaran Bahasa Inggris memetakan elemen Menyimak-Berbicara, Membaca-Memirsa, dan Menulis-Mempresentasikan secara seimbang.",
      pelaksanaanNotes: "Proses pembelajaran di kelas aktif menggunakan bahasa sasaran (English in use), siswa antusias berpartisipasi dalam roleplay dan diskusi kelompok.",
      followUp: "Disarankan untuk terus mengoptimalkan penilaian performa autentik (authentic assessment) dan pembiasaan English day di lingkungan sekolah.",
    };
  }

  if (s.includes("indonesia")) {
    return {
      focus: "Pengembangan literasi kritis, teks multimodal, apresiasi sastra, dan kemampuan retorika",
      media: "Teks multimodal berita/cerpen, lembar telaah kaidah kebahasaan, dan proyektor presentasi",
      admNotes: "Perangkat administrasi Bahasa Indonesia sangat lengkap. Program semester dan modul ajar terstruktur rapi dengan asesmen literasi yang kuat.",
      atpNotes: "ATP Bahasa Indonesia menguraikan alur capaian kompetensi berbahasa dari membaca kritis hingga memproduksi karya tulis kreatif dengan jelas.",
      pelaksanaanNotes: "Interaksi pembelajaran sangat santun dan komunikatif. Guru memfasilitasi siswa menganalisis struktur dan kaidah kebahasaan secara mendalam.",
      followUp: "Dianjurkan mendokumentasikan karya tulis siswa menjadi buku antologi mini kelas dan berbagi modul di MGMP Bahasa Indonesia.",
    };
  }

  if (s.includes("matematika")) {
    return {
      focus: "Penalaran logis, pemecahan masalah kontekstual, pemodelan matematika, dan literasi numerasi",
      media: "Alat peraga grafis/geometri, lembar kerja terstruktur, kalkulator saintifik, dan aplikasi geogebra/slide",
      admNotes: "Administrasi pembelajaran Matematika terstruktur sangat rapi. Penurunan KKTP berbasis interval kompetensi numerasi sangat terukur.",
      atpNotes: "ATP Matematika menyajikan alur hierarkis dari konsep aljabar/fungsi dasar menuju aplikasi pemecahan masalah kompleks dan pemodelan.",
      pelaksanaanNotes: "Guru memberikan scaffolding yang sangat baik dalam membimbing langkah penyelesaian soal. Siswa aktif berkolaborasi dan bernalar kritis.",
      followUp: "Pertahankan bimbingan berpikir komputasional dan berikan pengayaan soal kontekstual berbasis Asesmen Nasional (AKM numerasi).",
    };
  }

  if (s.includes("fisika") || s.includes("kimia") || s.includes("biologi")) {
    return {
      focus: "Penyelidikan ilmiah (scientific inquiry), keterampilan proses sains, praktikum laboratorium, dan analisis data",
      media: "Perangkat kit praktikum sains, video animasi molekuler/fenomena alam, dan lembar kerja eksperimen",
      admNotes: "Perangkat administrasi sains terpadu dengan panduan keselamatan kerja laboratorium dan rubrik asesmen unjuk kerja praktikum yang detail.",
      atpNotes: "Alur TP memadukan pemahaman konsep ilmiah dengan keterampilan proses (mengamati, memprediksi, menguji, dan menyimpulkan).",
      pelaksanaanNotes: "Aktivitas inquiry dan eksplorasi laboratorium berjalan kondusif. Guru secara konsisten mengingatkan prosedur keselamatan dan ketelitian analisis.",
      followUp: "Tingkatkan integrasi isu-isu lingkungan terkini (green chemistry / bioetika / energi terbarukan) dalam modul ajar berbasis proyek.",
    };
  }

  if (s.includes("sejarah") || s.includes("sosiologi") || s.includes("geografi") || s.includes("ekonomi")) {
    return {
      focus: "Analisis kritis fenomena sosial-humaniora, kesadaran spasial/historis, literasi finansial, dan pemecahan isu sosial",
      media: "Peta tematik, sumber sejarah primer/sekunder, grafik data ekonomi, dan artikel studi kasus aktual",
      admNotes: "Administrasi pembelajaran IPS/Humaniora tertata sangat komprehensif. Modul ajar memuat studi kasus kontekstual kehidupan bermasyarakat.",
      atpNotes: "ATP merangkai pemahaman konsep dasar menuju penalaran analitis fenomena sosial kemasyarakatan dan wawasan kebangsaan yang utuh.",
      pelaksanaanNotes: "Diskusi kelas berlangsung sangat dinamis. Guru lihai melontarkan pertanyaan pemantik yang merangsang empati sosial dan nalar kritis siswa.",
      followUp: "Disarankan untuk terus mengaitkan materi dengan isu aktual di masyarakat sekitar dan memperluas asesmen berbasis riset mini siswa.",
    };
  }

  if (s.includes("pancasila") || s.includes("pkn")) {
    return {
      focus: "Penguatan karakter Profil Pelajar Pancasila, kesadaran hukum, hak asasi manusia, dan partisipasi warga negara yang demokratis",
      media: "Video dokumenter konstitusi, infografis hak dan kewajiban, serta naskah studi kasus dilema etika",
      admNotes: "Perangkat administrasi sangat kuat dalam menanamkan dimensi Profil Pelajar Pancasila dan pembiasaan budaya musyawarah mufakat.",
      atpNotes: "ATP memetakan elemen Pancasila, UUD 1945, Bhinneka Tunggal Ika, dan NKRI secara berkesinambungan dan aplikatif.",
      pelaksanaanNotes: "Suasana kelas demokratis dan dialogis. Guru berhasil menanamkan sikap toleransi dan tanggung jawab moral dalam setiap sesi diskusi.",
      followUp: "Dorong aksi nyata projek kewarganegaraan sederhana di lingkungan sekolah sebagai wujud internalisasi nilai Pancasila.",
    };
  }

  if (s.includes("agama") || s.includes("pabp")) {
    return {
      focus: "Penanaman akidah, akhlak mulia, pemahaman fikih/ibadah praktis, dan moderasi beragama",
      media: "Mushaf Al-Qur'an/literatur keagamaan, tayangan multimedia sejarah peradaban, dan panduan praktik ibadah",
      admNotes: "Administrasi pembelajaran Pendidikan Agama sangat tertib. Dilengkapi catatan pembiasaan ibadah harian dan rekap pembinaan akhlak siswa.",
      atpNotes: "ATP merumuskan keterpaduan antara pengetahuan syariat, penguatan keimanan, dan implementasi akhlak terpuji dalam interaksi sosial.",
      pelaksanaanNotes: "Pembelajaran dimulai dan diakhiri dengan doa khusyuk. Guru memberikan teladan tutur kata santun dan mengulas hikmah secara mendalam.",
      followUp: "Pertahankan keteladanan akhlak dan koordinasikan pembinaan rohani berkala dengan wali kelas serta orang tua murid.",
    };
  }

  if (s.includes("jasmani") || s.includes("pjok") || s.includes("olahraga")) {
    return {
      focus: "Kebugaran jasmani, sportivitas, keterampilan gerak fundamental, dan pola hidup sehat",
      media: "Peralatan olahraga lapangan, stopwatch, matras, cone, dan peluit",
      admNotes: "Perangkat administrasi PJOK sangat rapi dengan memperhatikan mitigasi cedera dan protokol kesehatan berolahraga.",
      atpNotes: "ATP PJOK menyusun transisi kompetensi gerak dari teknik dasar menuju permainan beregu dan pemahaman kebugaran jasmani jangka panjang.",
      pelaksanaanNotes: "Pemanasan terstruktur, instruksi peragaan gerak sangat jelas, serta penanaman sportivitas dan kerjasama regu berjalan optimal.",
      followUp: "Lanjutkan pemantauan kebugaran berkala siswa dan pastikan seluruh siswa aktif berpartisipasi sesuai kapasitas fisiknya.",
    };
  }

  if (s.includes("informatika")) {
    return {
      focus: "Berpikir komputasional (computational thinking), literasi digital, analisis data, algoritma dan etika siber",
      media: "Komputer lab, proyektor, simulator algoritma, slide visual, dan koneksi internet",
      admNotes: "Administrasi Informatika mutakhir dan sesuai tren teknologi. Modul ajar dilengkapi instruksi praktikum komputer yang sistematis.",
      atpNotes: "ATP Informatika memetakan pilar Berpikir Komputasional, Teknologi Informasi, Jaringan Komputer, dan Analisis Data secara runtut.",
      pelaksanaanNotes: "Siswa sangat antusias melakukan hands-on practice di laboratorium komputer. Bimbingan guru dalam problem-solving algoritma sangat efektif.",
      followUp: "Kembangkan latihan berbasis tantangan logika siber / olimpiade informatika dan integrasikan etika kecerdasan buatan (AI literacy).",
    };
  }

  if (s.includes("seni") || s.includes("pkwu") || s.includes("prakarya")) {
    return {
      focus: "Kreativitas estetika, eksplorasi media seni/karya inovatif, apresiasi budaya, dan jiwa kewirausahaan",
      media: "Alat dan bahan berkarya, contoh produk jadi, galeri visual karya, dan panduan pembuatan portofolio",
      admNotes: "Administrasi pembelajaran seni dan karya sangat kreatif. Rubrik penilaian portofolio dan unjuk kerja disusun rinci.",
      atpNotes: "ATP mengarahkan proses dari apresiasi, eksplorasi gagasan, perancangan, pembuatan karya, hingga presentasi pameran secara terpadu.",
      pelaksanaanNotes: "Guru menciptakan atmosfer kebebasan berekspresi yang positif. Siswa dengan bangga menampilkan dan menjelaskan karya yang dibuat.",
      followUp: "Agendakan pameran karya siswa pada akhir semester sebagai ruang apresiasi warga sekolah dan orang tua murid.",
    };
  }

  // Default General Profile
  return {
    focus: "Penguasaan konsep esensial, literasi mata pelajaran, penalaran kritis, dan kemandirian belajar",
    media: "Bahan ajar teks, presentasi multimedia, lembar diskusi, dan instrumen asesmen",
    admNotes: "Administrasi pembelajaran tertata rapi, sistematis, dan selaras dengan panduan kurikulum operasional sekolah.",
    atpNotes: "Alur Tujuan Pembelajaran tersusun runtut dari kompetensi awal hingga kompetensi lanjutan dengan alokasi waktu proporsional.",
    pelaksanaanNotes: "Interaksi pembelajaran berjalan kondusif, menyenangkan, dan menumbuhkan partisipasi aktif peserta didik.",
    followUp: "Pertahankan konsistensi perangkat ajar dan kembangkan diferensiasi pembelajaran sesuai kebutuhan peserta didik.",
  };
}

/**
 * Generate complete form auto-fill data for a single teacher and instrument
 */
export function generateSupervisionFormData(params: {
  instrumentType: TeacherAdminSupervisionType;
  teacherName: string;
  subject: string;
  preset?: SupervisionAutoFillPreset;
}) {
  const { instrumentType, teacherName, subject, preset = "sangat_baik" } = params;
  const profile = getSubjectPedagogicalProfile(subject);

  const scores: Record<number, number> = {};
  const notes_per_item: Record<number, string> = {};
  let general_notes = "";
  let follow_up = "";
  let topic = "";
  let teaching_hours = "24 Jam Tatap Muka";

  if (instrumentType === "administrasi") {
    // 12 Komponen (skor 0, 1, 2)
    // Preset sangat_baik: mostly 2 (score 24/24 or 23/24)
    // Preset baik: combination of 2s and select 1s (score 20/24 or 21/24)
    // Preset sempurna: all 2 (score 24/24)
    const items = [
      { no: 1, name: "Kalender Pendidikan", note: "Kalender pendidikan sekolah telah dianalisis untuk perhitungan alokasi pekan efektif." },
      { no: 2, name: "Program Tahunan (Prota)", note: "Alokasi jam tatap muka setahun telah didistribusikan sesuai struktur kurikulum." },
      { no: 3, name: "Program Semester (Promes)", note: "Distribusi alokasi materi per bab terperinci rapi per pekan pembelajaran." },
      { no: 4, name: "Alur Tujuan Pembelajaran (ATP)", note: "ATP memetakan alur kompetensi secara bertahap dari pemahaman hingga aplikasi." },
      { no: 5, name: "Modul Ajar / RPP", note: "Modul ajar memuat langkah pembelajaran interaktif, asesmen autentik, dan diferensiasi." },
      { no: 6, name: "Jadwal Tatap Muka", note: "Jadwal pembelajaran kelas sesuai dengan SK pembagian tugas mengajar resmi." },
      { no: 7, name: "Agenda Mengajar / Jurnal Guru", note: "Catatan riil pelaksanaan mengajar dan perkembangan kelas terisi secara konsisten." },
      { no: 8, name: "Daftar Nilai Siswa", note: "Dokumentasi asesmen formatif dan sumatif lengkap dengan rekapitulasi capaian." },
      { no: 9, name: "Kriteria Ketercapaian TP (KKTP)", note: "KKTP dirumuskan menggunakan deskripsi kriteria dan interval kompetensi yang jelas." },
      { no: 10, name: "Absensi Siswa", note: "Presensi harian siswa tertata rapi dan digunakan memantau kedisiplinan kelas." },
      { no: 11, name: "Buku Pegangan Guru", note: "Buku panduan guru dan literatur rujukan Kurikulum Merdeka tersedia lengkap." },
      { no: 12, name: "Buku Teks Siswa", note: "Buku siswa digital dan fisik terfasilitasi dengan baik untuk sumber belajar." },
    ];

    items.forEach((it) => {
      let scoreVal = 2;
      if (preset === "baik") {
        // Items 7 and 9 set to 1 for "Baik" preset
        if (it.no === 7 || it.no === 9) scoreVal = 1;
      }
      scores[it.no] = scoreVal;
      notes_per_item[it.no] = it.note;
    });

    general_notes = `Perangkat administrasi pembelajaran guru untuk mata pelajaran ${subject} tersusun sangat tertib, rapi, dan sesuai dengan standar Kurikulum Merdeka. ${profile.admNotes}`;
    follow_up = `${profile.followUp} Terus pertahankan kelengkapan jurnal mengajar dan dokumentasi asesmen formatif secara berkala.`;
    teaching_hours = "24 Jam Tatap Muka";
  } else if (instrumentType === "atp") {
    // 12 Butir Penelaahan ATP (skor 0, 1, 2)
    const items = [
      { no: 1, note: "Identitas sekolah, mata pelajaran, fase, dan kelas dicantumkan secara lengkap dan jelas." },
      { no: 2, note: "Peta kompetensi disusun selaras dengan karakteristik fase dan tingkat kesiapan belajar siswa." },
      { no: 3, note: "Rumusan Capaian Pembelajaran (CP) dikutip secara utuh sesuai standar BSKAP Kemendikbud." },
      { no: 4, note: "Tujuan Pembelajaran memuat kompetensi konkret dan lingkup konten materi yang terukur." },
      { no: 5, note: "Komponen kompetensi mencerminkan kecakapan berpikir kritis, analitis, dan aplikatif." },
      { no: 6, note: "Komponen konten menguraikan pengetahuan inti dan konsep esensial mata pelajaran." },
      { no: 7, note: "Menyediakan variasi strategi pemecahan masalah dan stimulasi nalar tingkat tinggi (HOTS)." },
      { no: 8, note: "Urutan kompetensi tersusun dari konsep dasar menuju penalaran yang lebih kompleks." },
      { no: 9, note: "Alur tahapan pembelajaran linear, logis, dan koheren sepanjang fase pembelajaran." },
      { no: 10, note: "Menunjukkan kesinambungan materi prasyarat antarfase sebagai landasan apersepsi." },
      { no: 11, note: "Integrasi dimensi Profil Pelajar Pancasila tertuang nyata dalam target capaian pembelajaran." },
      { no: 12, note: "Dokumen ATP disusun sistematis, mudah dipahami, dan sangat aplikatif sebagai panduan mengajar." },
    ];

    items.forEach((it) => {
      let scoreVal = 2;
      if (preset === "baik") {
        if (it.no === 7 || it.no === 10) scoreVal = 1;
      }
      scores[it.no] = scoreVal;
      notes_per_item[it.no] = it.note;
    });

    general_notes = `Hasil penelaahan ATP menunjukkan perencanaan alur kurikulum yang matang dan berbobot. ${profile.atpNotes}`;
    follow_up = `Gunakan ATP ini sebagai pedoman operasional dalam merancang modul ajar harian. ${profile.followUp}`;
  } else {
    // 13 Indikator Pelaksanaan Pembelajaran (skor 0, 1, 2)
    const items = [
      { no: 1, note: "Guru membuka proses belajar dengan salam ramah, berdoa bersama, dan memastikan kesiapan kelas." },
      { no: 2, note: "Guru menyampaikan skenario aktivitas, teknik kolaborasi kelompok, dan alur penilaian." },
      { no: 3, note: "Mengajukan pertanyaan pemantik kontekstual yang mengasah rasa ingin tahu siswa." },
      { no: 4, note: "Menjelaskan relevansi dan manfaat langsung materi dalam kehidupan sehari-hari." },
      { no: 5, note: "Siswa memahami indikator kompetensi dan target capaian yang harus dikuasai hari ini." },
      { no: 6, note: "Menghubungkan konsep hari ini dengan pengalaman belajar sebelumnya secara apik." },
      { no: 7, note: "Menampilkan demonstrasi / media visual yang memusatkan perhatian seluruh siswa." },
      { no: 8, note: "Materi pelajaran disajikan terarah dan selaras dengan tujuan pembelajaran yang ditetapkan." },
      { no: 9, note: "Mengaitkan materi dengan perkembangan iptek, sains, dan konteks lingkungan nyata." },
      { no: 10, note: "Penjelasan guru tepat, ilmiah, tidak terdapat miskonsepsi, dan mudah dimengerti." },
      { no: 11, note: "Menyajikan materi secara bertahap dari pemahaman dasar menuju penalaran mandiri." },
      { no: 12, note: "Model pembelajaran interaktif terlaksana sesuai tahapan sintaks pedagogis." },
      { no: 13, note: "Peserta didik berpartisipasi aktif dalam diskusi kelompok, presentasi, dan saling memberi tanggapan." },
    ];

    items.forEach((it) => {
      let scoreVal = 2;
      if (preset === "baik") {
        if (it.no === 3 || it.no === 9) scoreVal = 1;
      }
      scores[it.no] = scoreVal;
      notes_per_item[it.no] = it.note;
    });

    general_notes = `Pelaksanaan pembelajaran di kelas berlangsung komunikatif, interaktif, dan berpusat pada peserta didik. ${profile.pelaksanaanNotes}`;
    follow_up = `Pertahankan iklim belajar yang apresiatif dan kondusif. ${profile.followUp}`;
    topic = profile.focus;
  }

  return {
    scores,
    notes_per_item,
    general_notes,
    follow_up,
    topic,
    teaching_hours,
  };
}

/**
 * Generates a full ready-to-save TeacherAdminSupervisionRecord for a specific teacher
 */
export function generateRecordForTeacher(params: {
  teacher: OfficialTeacherReference | TeacherAdminSupervisionScheduleItem;
  instrumentType: TeacherAdminSupervisionType;
  preset?: SupervisionAutoFillPreset;
  supervisorName?: string;
  supervisorNip?: string;
  supervisionDate?: string;
}): TeacherAdminSupervisionRecord {
  const {
    teacher,
    instrumentType,
    preset = "sangat_baik",
    supervisorName = "Muhlas Fauzi, S.Pd., M.Pd",
    supervisorNip = "19770214 201001 1 013",
  } = params;

  const teacherName = ("full_name" in teacher ? teacher.full_name : teacher.teacher_name) || "";
  const teacherNip = ("employee_number" in teacher ? teacher.employee_number : teacher.teacher_nip) || "";
  const teacherId = teacher.id || "";
  const subject = teacher.subject || "";
  const className = teacher.class_name || "X";

  // Resolve schedule date if matching schedule item exists
  const scheduleMatch = OFFICIAL_TEACHER_ADMIN_SCHEDULES.find(
    (s) => s.teacher_name.toLowerCase().trim() === teacherName.toLowerCase().trim()
  );
  const dateStr = params.supervisionDate || scheduleMatch?.date || "2026-07-15";

  const autoData = generateSupervisionFormData({
    instrumentType,
    teacherName,
    subject,
    preset,
  });

  const { totalScore, maxScore, percentage, predicate } = calculateSupervisionScore(
    instrumentType,
    autoData.scores
  );

  const now = new Date().toISOString();
  const recId = `tas-${instrumentType}-${teacherId || teacherName.replace(/[^a-zA-Z0-9]/g, "_")}`;

  return {
    id: recId,
    instrument_type: instrumentType,
    teacher_id: teacherId,
    teacher_name: teacherName,
    teacher_nip: teacherNip,
    subject,
    class_name: className,
    teaching_hours: autoData.teaching_hours,
    topic: autoData.topic || scheduleMatch?.focus_area,
    supervision_date: dateStr,
    academic_year: "2026/2027",
    semester: "Ganjil",
    scores: autoData.scores,
    notes_per_item: autoData.notes_per_item,
    general_notes: autoData.general_notes,
    follow_up: autoData.follow_up,
    total_score: totalScore,
    max_score: maxScore,
    percentage,
    predicate,
    supervisor_name: supervisorName,
    supervisor_nip: supervisorNip,
    created_at: now,
    updated_at: now,
  };
}

/**
 * Batch generate records for all 17 teachers across selected instruments
 */
export function generateBatchSupervisionRecords(options?: {
  instrumentTypes?: TeacherAdminSupervisionType[];
  preset?: SupervisionAutoFillPreset;
  onlyMissing?: boolean;
  existingRecords?: TeacherAdminSupervisionRecord[];
  supervisorName?: string;
  supervisorNip?: string;
}): TeacherAdminSupervisionRecord[] {
  const types: TeacherAdminSupervisionType[] = options?.instrumentTypes || [
    "administrasi",
    "atp",
    "pelaksanaan",
  ];
  const existing = options?.existingRecords || [];
  const onlyMissing = options?.onlyMissing ?? false;

  const generatedList: TeacherAdminSupervisionRecord[] = [];

  for (const schedule of OFFICIAL_TEACHER_ADMIN_SCHEDULES) {
    for (const instType of types) {
      if (onlyMissing) {
        const alreadyExists = existing.some(
          (r) =>
            r.instrument_type === instType &&
            (r.teacher_name.toLowerCase().trim() === schedule.teacher_name.toLowerCase().trim() ||
              (r.teacher_id && schedule.teacher_id && r.teacher_id === schedule.teacher_id))
        );
        if (alreadyExists) continue;
      }

      const rec = generateRecordForTeacher({
        teacher: schedule,
        instrumentType: instType,
        preset: options?.preset || "sangat_baik",
        supervisorName: options?.supervisorName,
        supervisorNip: options?.supervisorNip,
        supervisionDate: schedule.date,
      });

      generatedList.push(rec);
    }
  }

  return generatedList;
}
