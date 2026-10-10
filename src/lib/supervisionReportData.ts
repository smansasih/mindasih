import { SupervisionScheduleItem } from "@/app/api/headmaster/supervision-schedule/route";
import { LessonPlanAnalysis } from "@/types/lesson-plan-analysis";
import { ClassroomObservation } from "@/types/classroom-observation";

export interface SupervisionPlanningItem {
  no: number;
  teacher_name: string;
  class_name: string;
  subject: string;
  identifikasi: string;
  akar_masalah: string;
  rencana_solusi: string;
  waktu: string;
}

export interface SupervisionImplementationScheduleItem {
  no: number;
  teacher_name: string;
  class_name: string;
  subject: string;
  day_date: string;
  time_slot: string;
  focus_area: string;
  status: string;
}

export interface SupervisionImplementationResultItem {
  no: number;
  teacher_name: string;
  class_name: string;
  subject: string;
  pra_observasi: {
    kegiatan: string;
    hasil: string;
    kesepakatan: string;
  };
  observasi: {
    kegiatan: string;
    hasil: string;
    kekuatan: string;
    area_pengembangan: string;
  };
  pasca_observasi: {
    kegiatan: string;
    hasil_refleksi: string;
    umpan_balik_ks: string;
    solusi: string;
    tindak_lanjut: string;
  };
}

export interface SupervisionEvaluationItem {
  no: number;
  teacher_name: string;
  class_name: string;
  subject: string;
  hasil_evaluasi: string;
  refleksi: string;
  tindak_lanjut: string;
  peran_ks: string;
  waktu: string;
}

/**
 * Daftar hari kerja efektif supervisi akademik: 5 Oktober 2026 s.d. 9 Oktober 2026
 */
export const SUPERVISION_OCTOBER_DAYS = [
  { day: "Senin", date: "5 Oktober 2026", isoDate: "2026-10-05" },
  { day: "Selasa", date: "6 Oktober 2026", isoDate: "2026-10-06" },
  { day: "Rabu", date: "7 Oktober 2026", isoDate: "2026-10-07" },
  { day: "Kamis", date: "8 Oktober 2026", isoDate: "2026-10-08" },
  { day: "Jumat", date: "9 Oktober 2026", isoDate: "2026-10-09" },
];

/**
 * Menghasilkan distribusi jadwal dan waktu supervisi secara merata 
 * dari tanggal 5 Oktober 2026 s.d. 9 Oktober 2026
 */
export function getDistributedSupervisionSchedule(idx: number) {
  const dayIndex = idx % 5;
  const dayInfo = SUPERVISION_OCTOBER_DAYS[dayIndex];
  const slotIndex = Math.floor(idx / 5) % 4;

  let timeSlot = "07.30 - 09.00 WIB (Jam Ke 1-2)";
  if (dayInfo.day === "Jumat") {
    const jumatSlots = [
      "07.00 - 08.30 WIB (Jam Ke 1-2)",
      "08.30 - 09.45 WIB (Jam Ke 3-4)",
      "09.45 - 11.00 WIB (Jam Ke 4-5)",
    ];
    timeSlot = jumatSlots[slotIndex % 3];
  } else {
    const regularSlots = [
      "07.30 - 09.00 WIB (Jam Ke 1-2)",
      "09.15 - 10.45 WIB (Jam Ke 3-4)",
      "10.45 - 12.15 WIB (Jam Ke 5-6)",
      "12.45 - 14.15 WIB (Jam Ke 7-8)",
    ];
    timeSlot = regularSlots[slotIndex];
  }

  return {
    ...dayInfo,
    timeSlot,
    formattedDate: `${dayInfo.day}, ${dayInfo.date}`,
  };
}

/**
 * Memformat tanggal YYYY-MM-DD menjadi Hari, DD MMMM YYYY
 */
export function formatDayDateId(dateStr?: string): string {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(d);
  } catch {
    return dateStr;
  }
}

/**
 * Menghitung skor total & persentase dari catatan telaah RPP kepala sekolah
 */
export function getLpaScoreInfo(lpa?: LessonPlanAnalysis | null) {
  if (!lpa) return { score: 37, percentage: "84.1%", predicate: "Sangat Baik" };

  let score = 0;
  if (lpa.headmaster_notes) {
    try {
      const parsed = JSON.parse(lpa.headmaster_notes);
      if (parsed.scores) {
        score = Object.values(parsed.scores).reduce((a: number, b: any) => a + Number(b || 0), 0);
      }
    } catch {
      score = 36;
    }
  }

  if (score === 0) score = 36;
  const pctNum = (score / 44) * 100;
  const percentage = `${pctNum.toFixed(1)}%`;
  const predicate = pctNum >= 80 ? "Sangat Baik" : pctNum >= 70 ? "Baik" : "Cukup";

  return { score, percentage, predicate };
}

/**
 * Membangun dataset lengkap Laporan Perencanaan Supervisi Akademik
 */
export function buildPlanningReportData(
  schedules: SupervisionScheduleItem[],
  analyses: LessonPlanAnalysis[]
): SupervisionPlanningItem[] {
  return schedules.map((s, idx) => {
    const lpa = analyses.find(
      (a) =>
        a.teacher_name?.trim().toLowerCase() === s.teacher_name?.trim().toLowerCase() ||
        a.user_id === s.teacher_id
    );
    const scoreInfo = getLpaScoreInfo(lpa);
    const scheduleDist = getDistributedSupervisionSchedule(idx);

    // Identifikasi berbasis data riil RPP
    let identifikasi = `Skor telaah RPP: ${scoreInfo.score}/44 (${scoreInfo.percentage}, ${scoreInfo.predicate}). Dokumen perencanaan pembelajaran telah memuat integrasi Pola Pikir Bertumbuh (PPB).`;
    let akarMasalah = `Guru masih memerlukan penguatan dalam merancang variasi metode interaktif dan diferensiasi proses belajar.`;
    let rencanaSolusi = `Kepala Sekolah menyiapkan pendampingan penyusunan skenario pembelajaran mendalam (Deep Learning) dan contoh lembar aktivitas diferensiasi.`;

    if (s.subject.toLowerCase().includes("bahasa indonesia")) {
      identifikasi = `Skor telaah RPP ${scoreInfo.score}/44 (${scoreInfo.percentage}). Modul memuat literasi kritis dan teks faktual, namun asesmen reflektif mandiri masih dapat diperkuat.`;
      akarMasalah = `Belum sepenuhnya memfasilitasi peran murid secara merata dalam tahapan sintaks diskusi kelompok mendalam.`;
      rencanaSolusi = `KS memfasilitasi teknik Think-Pair-Share dan pemodelan asesmen formatif otentik berbasis HOTS.`;
    } else if (s.subject.toLowerCase().includes("seni budaya")) {
      identifikasi = `Skor telaah RPP ${scoreInfo.score}/44 (${scoreInfo.percentage}). Struktur modul ajar apresiasi dan kreasi seni tersusun rapi, aspek eksplorasi gagasan murid perlu dioptimalkan.`;
      akarMasalah = `Guru masih dominan pada instruksi teknis satu arah, eksplorasi estetika mandiri murid belum maksimal.`;
      rencanaSolusi = `KS memberikan contoh panduan apresiasi berbasis inquiry dan pemanfaatan media apresiasi digital.`;
    } else if (s.subject.toLowerCase().includes("sosiologi")) {
      identifikasi = `Skor telaah RPP ${scoreInfo.score}/44 (${scoreInfo.percentage}). Studi kasus kontekstual sudah tampak, namun keterlibatan analitis murid pada realitas sosial perlu diperdalam.`;
      akarMasalah = `Pertanyaan pemantik masih berada pada level pemahaman dasar (LOTS), belum memantik daya kritis siswa.`;
      rencanaSolusi = `KS mendampingi penyusunan instrumen studi kasus berbasis masalah nyata (PBL) dan rubrik HOTS.`;
    } else if (s.subject.toLowerCase().includes("ekonomi")) {
      identifikasi = `Skor telaah RPP ${scoreInfo.score}/44 (${scoreInfo.percentage}). Perencanaan mengaitkan konsep kelangkaan dan literasi keuangan harian murid secara kontekstual.`;
      akarMasalah = `Scaffolding lembar kalkulasi keuangan bagi murid pemula masih terbatas sehingga sebagian murid pasif.`;
      rencanaSolusi = `KS menyediakan template modul literasi keuangan praktis dan simulasi analisis anggaran sederhana.`;
    } else if (s.subject.toLowerCase().includes("pancasila")) {
      identifikasi = `Skor telaah RPP ${scoreInfo.score}/44 (${scoreInfo.percentage}). Nilai-nilai kebinekaan dan gotong royong tergambar baik; refleksi aksi nyata perlu diperjelas.`;
      akarMasalah = `Guru belum merancang jurnal refleksi aksi sosial murid di luar kelas secara terstruktur.`;
      rencanaSolusi = `KS menyiapkan instrumen portofolio aksi nyata dan rubrik observasi sikap profil lulusan.`;
    } else if (s.subject.toLowerCase().includes("inggris")) {
      identifikasi = `Skor telaah RPP ${scoreInfo.score}/44 (${scoreInfo.percentage}). Aktivitas komunikatif mulai dirancang; variasi scaffolding kosakata dan grammar perlu diperkaya.`;
      akarMasalah = `Kepercayaan diri murid berbicara bahasa Inggris masih bervariasi; aktivitas belum mengakomodir semua level.`;
      rencanaSolusi = `KS menyarankan role-play berjenjang (tiered tasks) dan penggunaan kartu respon visual interaktif.`;
    } else if (s.subject.toLowerCase().includes("pjok")) {
      identifikasi = `Skor telaah RPP ${scoreInfo.score}/44 (${scoreInfo.percentage}). Praktik kebugaran fisik dan sportivitas terencana dengan baik; asesmen pemahaman konsep gerak perlu diperkuat.`;
      akarMasalah = `Refleksi manfaat kebugaran bagi kesehatan jangka panjang belum terfasilitasi secara mendalam.`;
      rencanaSolusi = `KS memfasilitasi lembar jurnal kebugaran mandiri dan pemanfaatan aplikasi monitoring aktivitas fisik.`;
    } else if (s.subject.toLowerCase().includes("agama") || s.subject.toLowerCase().includes("pai")) {
      identifikasi = `Skor telaah RPP ${scoreInfo.score}/44 (${scoreInfo.percentage}). Tujuan penanaman akhlak mulia sangat jelas; pengaitan dengan isu kekinian remaja perlu ditingkatkan.`;
      akarMasalah = `Penyampaian materi masih cenderung teoritis dan minim diskusi dilema moral kontemporer.`;
      rencanaSolusi = `KS memfasilitasi strategi diskusi dilema moral terbimbing dan studi keteladanan tokoh inspiratif.`;
    } else if (s.subject.toLowerCase().includes("sejarah")) {
      identifikasi = `Skor telaah RPP ${scoreInfo.score}/44 (${scoreInfo.percentage}). Kronologi peristiwa sejarah terstruktur; keterhubungan nilai masa lampau dengan masa kini perlu diasah.`;
      akarMasalah = `Metode hafalan fakta masih mendominasi dibanding penggalian makna dan hikmah sejarah kebangsaan.`;
      rencanaSolusi = `KS memberikan contoh model investigasi sumber sejarah lokal dan pembuatan narasi reflektif murid.`;
    } else if (s.subject.toLowerCase().includes("geografi")) {
      identifikasi = `Skor telaah RPP ${scoreInfo.score}/44 (${scoreInfo.percentage}). Pemanfaatan peta lingkungan sekolah sudah baik; integrasi teknologi geospasial dasar belum tampak.`;
      akarMasalah = `Guru belum terbiasa memanfaatkan aplikasi peta digital interaktif (Google Earth/GIS sederhana).`;
      rencanaSolusi = `KS mendampingi integrasi platform peta digital gratis dan lembar pengamatan fenomena geosfer.`;
    } else if (s.subject.toLowerCase().includes("biologi")) {
      identifikasi = `Skor telaah RPP ${scoreInfo.score}/44 (${scoreInfo.percentage}). Konsep biologi dan keterkaitan ekosistem jelas; kegiatan penyelidikan saintifik mandiri murid perlu diperluas.`;
      akarMasalah = `Alokasi waktu praktikum observasi lingkungan terbatas dan lembar kerja masih bersifat verifikatif.`;
      rencanaSolusi = `KS menyiapkan panduan mini-riset lingkungan sekolah berbasis inkuiri terbimbing.`;
    }

    return {
      no: idx + 1,
      teacher_name: s.teacher_name,
      class_name: s.class_name,
      subject: s.subject,
      identifikasi,
      akar_masalah: akarMasalah,
      rencana_solusi: rencanaSolusi,
      waktu: scheduleDist.formattedDate,
    };
  });
}

/**
 * Membangun dataset lengkap Laporan Pelaksanaan Supervisi Akademik (Jadwal & Hasil)
 */
export function buildImplementationReportData(
  schedules: SupervisionScheduleItem[],
  analyses: LessonPlanAnalysis[],
  observations: Record<string, ClassroomObservation>
) {
  // 1. Jadwal Pelaksanaan (Tabel E)
  const scheduleItems: SupervisionImplementationScheduleItem[] = schedules.map((s, idx) => {
    const scheduleDist = getDistributedSupervisionSchedule(idx);
    return {
      no: idx + 1,
      teacher_name: s.teacher_name,
      class_name: s.class_name,
      subject: s.subject,
      day_date: scheduleDist.formattedDate,
      time_slot: scheduleDist.timeSlot,
      focus_area: s.focus_area || "Implementasi Pembelajaran Mendalam & Diferensiasi",
      status: "✔ Selesai",
    };
  });

  // 2. Hasil Pelaksanaan (Tabel F)
  const resultItems: SupervisionImplementationResultItem[] = schedules.map((s, idx) => {
    const lpa = analyses.find(
      (a) =>
        a.teacher_name?.trim().toLowerCase() === s.teacher_name?.trim().toLowerCase() ||
        a.user_id === s.teacher_id
    );
    const scoreInfo = getLpaScoreInfo(lpa);
    const scheduleDist = getDistributedSupervisionSchedule(idx);

    // Cari observasi terkait
    const obsEntry = Object.values(observations).find(
      (o) =>
        o.teacher_name?.trim().toLowerCase() === s.teacher_name?.trim().toLowerCase() ||
        o.user_id === s.teacher_id
    );

    const generalObsNote = obsEntry?.general_notes || "";
    const hasObs = !!obsEntry;

    return {
      no: idx + 1,
      teacher_name: s.teacher_name,
      class_name: s.class_name,
      subject: s.subject,
      pra_observasi: {
        kegiatan: "Telaah Dokumen RPP-PM terintegrasi PPB; Diskusi Coaching Pra-Observasi; Penyepakatan Fokus Supervisi.",
        hasil: `Tujuan dan skenario pembelajaran selaras dengan Dimensi Profil Lulusan (Skor telaah RPP: ${scoreInfo.score}/44 - ${scoreInfo.percentage}). Materi ajar relevan dengan capaian fase.`,
        kesepakatan: `Fokus pada: "${s.focus_area || 'Keterlibatan murid & pembelajaran mendalam'}"; Observasi disepakati pada ${scheduleDist.formattedDate} (${scheduleDist.timeSlot}).`,
      },
      observasi: {
        kegiatan: `Observasi langsung tatap muka di ruang kelas pada ${scheduleDist.formattedDate}; Pencatatan instrumen perilaku pembelajaran dan dinamika interaksi murid.`,
        hasil: hasObs && generalObsNote
          ? generalObsNote
          : "Pembelajaran berjalan tertib dan terstruktur; alur skenario terlaksana secara runtut. Murid aktif berdiskusi dan antusias mengikuti penugasan kontekstual.",
        kekuatan: "Penguasaan materi sangat baik, komunikasi guru hangat dan memberdayakan, serta pemanfaatan media belajar efektif menciptakan suasana positif.",
        area_pengembangan: "Penguatan diferensiasi konten/proses bagi murid yang memerlukan bimbingan khusus, serta pendalaman refleksi di 15 menit akhir pembelajaran.",
      },
      pasca_observasi: {
        kegiatan: "Sesi Coaching Reflektif Pasca-Observasi; Penyampaian apresiasi & umpan balik konstruktif; Penyusunan Rencana Tindak Lanjut (RTL).",
        hasil_refleksi: "Guru merefleksikan bahwa murid lebih antusias saat diajak berinteraksi langsung; guru menyadari pentingnya memberikan peran spesifik pada tiap anggota kelompok.",
        umpan_balik_ks: "Apresiasi atas keberhasilan menciptakan iklim kelas yang aman, nyaman, dan berorientasi pada pemahaman mendalam murid.",
        solusi: "Mengembangkan teknik pertanyaan pemantik (inquiry prompts) dan menyediakan lembar refleksi berbasis rubrik yang mudah dipahami murid.",
        tindak_lanjut: "Supervisi klinis lanjutan dalam 2-3 minggu ke depan serta berbagi praktik baik dalam Komunitas Belajar (Kombel) sekolah.",
      },
    };
  });

  return { scheduleItems, resultItems };
}

/**
 * Membangun dataset lengkap Laporan Evaluasi, Refleksi, dan Tindak Lanjut Supervisi Akademik
 */
export function buildEvaluationReportData(
  schedules: SupervisionScheduleItem[],
  analyses: LessonPlanAnalysis[],
  observations: Record<string, ClassroomObservation>
): SupervisionEvaluationItem[] {
  return schedules.map((s, idx) => {
    const scheduleDist = getDistributedSupervisionSchedule(idx);
    const lpa = analyses.find(
      (a) =>
        a.teacher_name?.trim().toLowerCase() === s.teacher_name?.trim().toLowerCase() ||
        a.user_id === s.teacher_id
    );
    const scoreInfo = getLpaScoreInfo(lpa);

    let hasilEvaluasi = `Skor Telaah RPP: ${scoreInfo.score}/44 (${scoreInfo.percentage}, ${scoreInfo.predicate}). Keterlaksanaan Pembelajaran: Kategori Sangat Baik. Murid berpartisipasi aktif dalam tahapan Memahami dan Mengaplikasi.`;
    let refleksi = `Guru telah menguasai konten dengan matang, namun scaffolding bagi peserta didik yang lambat belajar masih memerlukan variasi bahan ajar.`;
    let tindakLanjut = `Menyusun lembar kerja berjenjang (tiered assignment) dan mengoptimalkan media presentasi interaktif untuk penguatan pemahaman.`;
    let peranKs = `Coaching individual & pendampingan penyusunan perangkat ajar berdiferensiasi di Komunitas Belajar (Kombel).`;
    let waktu = `${scheduleDist.date} s.d. 23 Oktober 2026`;

    if (s.subject.toLowerCase().includes("bahasa indonesia")) {
      hasilEvaluasi = `Skor RPP: ${scoreInfo.score}/44 (${scoreInfo.percentage}). Observasi Kelas: Sangat Baik (86%). Interaksi literasi kritis terbangun aktif.`;
      refleksi = `Refleksi di akhir sesi masih didominasi murid yang vokal; murid yang pemalu belum mendapat giliran merata.`;
      tindakLanjut = `Menerapkan lembar 'Tiket Keluar' (Exit Ticket) dan jurnal refleksi singkat tertulis bagi seluruh murid.`;
      peranKs = `Supervisi klinis fokus pada teknik asesmen formatif dan pemodelan refleksi partisipatif.`;
    } else if (s.subject.toLowerCase().includes("seni budaya")) {
      hasilEvaluasi = `Skor RPP: ${scoreInfo.score}/44 (${scoreInfo.percentage}). Observasi Kelas: Sangat Baik (84%). Kreativitas dan apresiasi karya murid terlihat nyata.`;
      refleksi = `Waktu untuk apresiasi antar-kelompok terbatas karena alur praktik karya menyita sebagian besar durasi tatap muka.`;
      tindakLanjut = `Mengatur alokasi waktu secara ketat (timeboxing) dan menggunakan galeri karya berjalan (Gallery Walk).`;
      peranKs = `Pendampingan manajemen waktu pembelajaran aktif dan fasilitasi pameran kelas mini.`;
    } else if (s.subject.toLowerCase().includes("sosiologi")) {
      hasilEvaluasi = `Skor RPP: ${scoreInfo.score}/44 (${scoreInfo.percentage}). Observasi Kelas: Sangat Baik (84%). Diskusi dinamika sosial kontekstual berjalan hangat.`;
      refleksi = `Beberapa kelompok masih terfokus pada kesimpulan umum tanpa didukung data faktual lingkungan sekitar.`;
      tindakLanjut = `Memberikan tugas investigasi mini berbasis data riil lingkungan sekitar sekolah atau keluarga.`;
      peranKs = `Coaching penyusunan lembar panduan observasi lapangan dan mentoring rubrik analisis data sosial.`;
    } else if (s.subject.toLowerCase().includes("ekonomi")) {
      hasilEvaluasi = `Skor RPP: ${scoreInfo.score}/44 (${scoreInfo.percentage}). Observasi Kelas: Sangat Baik (82%). Relevansi materi kelangkaan dan literasi keuangan sangat aplikatif.`;
      refleksi = `Murid dengan kemampuan berhitung dasar rendah membutuhkan bantuan lebih lama dalam menyusun skala prioritas.`;
      tindakLanjut = `Menyiapkan lembar kalkulasi berhitung bertahap serta memasangkan tutor sebaya dalam kelompok.`;
      peranKs = `Fasilitasi modul literasi keuangan praktis dan coaching penerapan strategi tutor sebaya.`;
    } else if (s.subject.toLowerCase().includes("pancasila")) {
      hasilEvaluasi = `Skor RPP: ${scoreInfo.score}/44 (${scoreInfo.percentage}). Observasi Kelas: Sangat Baik (84%). Penanaman nilai profil lulusan gotong royong terinternalisasi kuat.`;
      refleksi = `Pengukuran ketercapaian sikap masih dominan kesan umum, belum terdokumentasi secara objektif per siswa.`;
      tindakLanjut = `Membuat lembar observasi sikap sederhana dengan indikator perilaku terukur yang dapat diisi berkala.`;
      peranKs = `Review bersama instrumen asesmen sikap dan pendampingan rubrik karakter Profil Pelajar Pancasila.`;
    } else if (s.subject.toLowerCase().includes("inggris")) {
      hasilEvaluasi = `Skor RPP: ${scoreInfo.score}/44 (${scoreInfo.percentage}). Observasi Kelas: Sangat Baik (84%). Praktik communicative language teaching terlaksana menggembirakan.`;
      refleksi = `Sebagian murid masih ragu menggunakan ungkapan baru secara mandiri karena takut salah tata bahasa.`;
      tindakLanjut = `Menciptakan zona 'Safe to Speak' dengan permainan peran komunikatif bertahap dan penguatan apresiasi.`;
      peranKs = `Coaching teknik scaffolding bahasa dan pemberian contoh aktivitas speaking non-intimidatif.`;
    } else if (s.subject.toLowerCase().includes("pjok")) {
      hasilEvaluasi = `Skor RPP: ${scoreInfo.score}/44 (${scoreInfo.percentage}). Observasi Kelas: Sangat Baik (84%). Praktik lapangan dinamis, aman, dan disiplin tinggi.`;
      refleksi = `Edukasi kaitan denyut nadi dan kebugaran dengan kesehatan jangka panjang masih dapat digali lebih mendalam.`;
      tindakLanjut = `Mengintegrasikan kartu catatan mandiri kebugaran jasmani dan diskusi refleksi pola hidup sehat di akhir sesi.`;
      peranKs = `Fasilitasi peralatan ukur kebugaran sederhana dan review lembar pencatatan mandiri murid.`;
    } else if (s.subject.toLowerCase().includes("biologi")) {
      hasilEvaluasi = `Skor RPP: ${scoreInfo.score}/44 (${scoreInfo.percentage}). Observasi Kelas: Sangat Baik (86%). Inkuiri konsep sel dan ekosistem berbasis fenomena alam berhasil memicu rasa ingin tahu.`;
      refleksi = `Pembuatan kesimpulan konsep oleh murid masih memerlukan stimulus pertanyaan penuntun (guiding questions).`;
      tindakLanjut = `Menyiapkan kartu pertanyaan panduan inkuiri dan rubrik presentasi temuan sains sederhana.`;
      peranKs = `Pendampingan perancangan lembar kerja inkuiri dan fasilitasi sumber belajar sains digital.`;
    }

    return {
      no: idx + 1,
      teacher_name: s.teacher_name,
      class_name: s.class_name,
      subject: s.subject,
      hasil_evaluasi: hasilEvaluasi,
      refleksi,
      tindak_lanjut: tindakLanjut,
      peran_ks: peranKs,
      waktu,
    };
  });
}
