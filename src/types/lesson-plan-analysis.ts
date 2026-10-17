export type LessonPlanItem = {
  item_no: number;
  aspect: string;
  choice: "Ya" | "Tidak" | "";
  evidence: string;
  critical_notes: string;
  improvement_suggestion: string;
};

export type LessonPlanAnalysis = {
  id: string;
  user_id: string;
  teacher_name: string;
  subject: string;
  class_name: string;
  analysis_date: string;
  pdf_file_url?: string | null;
  pdf_file_name?: string | null;
  items: LessonPlanItem[];
  status: "draft" | "submitted" | "revision" | "approved" | "reviewed";
  headmaster_id?: string | null;
  headmaster_notes?: string | null;
  headmaster_reviewed_at?: string | null;
  created_at: string;
  updated_at: string;
  profile?: {
    full_name: string;
    employee_number?: string | null;
    email?: string;
  };
};

export const LESSON_PLAN_PPB_ASPECTS: { number: number; aspect: string }[] = [
  {
    number: 1,
    aspect:
      "Kegiatan pembelajaran diawali dengan pertanyaan pemantik yang mengaitkan materi dengan kehidupan nyata murid agar murid menyadari relevansi materi tersebut bagi kehidupannya.",
  },
  {
    number: 2,
    aspect:
      "Kegiatan pembelajaran memuat tugas/proyek/aktivitas dengan tingkat kesulitan berjenjang (scaffolding), di mana murid berkesempatan untuk mencoba dan berusaha.",
  },
  {
    number: 3,
    aspect:
      "Kegiatan pembelajaran memberi ruang murid memetakan potensi kesulitan yang mungkin muncul, sehingga mental mereka siap (resilien) dan tidak kaget saat benar-benar menghadapi hambatan.",
  },
  {
    number: 4,
    aspect:
      "Kegiatan pembelajaran memberikan tantangan berpikir pada murid.",
  },
  {
    number: 5,
    aspect:
      "Kegiatan pembelajaran memberikan ruang bagi murid untuk mencoba dan melakukan kesalahan.",
  },
  {
    number: 6,
    aspect:
      "Kegiatan pembelajaran memberikan kesempatan dan dorongan untuk mengevaluasi strategi berpikirnya.",
  },
  {
    number: 7,
    aspect:
      "Kegiatan pembelajaran dapat memberikan lingkungan aman bagi murid untuk mencoba dan gagal.",
  },
  {
    number: 8,
    aspect:
      "Terdapat ruang bagi murid untuk melakukan refleksi atas proses dan hasil belajar.",
  },
  {
    number: 9,
    aspect:
      "Terdapat ruang bagi pendidik untuk memberikan umpan balik yang berfokus pada strategi dan usaha murid.",
  },
  {
    number: 10,
    aspect:
      "Kegiatan pembelajaran di akhiri dengan pertanyaan pemantik yang lebih mendalam sehingga murid menyadari evolusi belajarnya.",
  },
];

export const createInitialLessonPlanItems = (): LessonPlanItem[] => {
  return LESSON_PLAN_PPB_ASPECTS.map((item) => ({
    item_no: item.number,
    aspect: item.aspect,
    choice: "",
    evidence: "",
    critical_notes: "",
    improvement_suggestion: "",
  }));
};

export type Instrument2AspectItem = {
  item_no: number;
  title: string;
  text: string;
};

export const INSTRUMENT_2_ASPECTS: Instrument2AspectItem[] = [
  { item_no: 1, title: "Keselarasan 8 DPL", text: "Tujuan pembelajaran, langkah pembelajaran, dan asesmen pembelajaran sudah mengarah pada pencapaian Dimensi Profil Lulusan" },
  { item_no: 2, title: "Kerangka Pembelajaran", text: "Praktik pedagogis yang dituliskan sudah tergambar pada langkah pembelajaran dan/atau asesmen pembelajaran" },
  { item_no: 3, title: "Kerangka Pembelajaran", text: "Lingkungan belajar yang dituliskan sudah tergambar pada langkah pembelajaran dan/atau asesmen pembelajaran" },
  { item_no: 4, title: "Kerangka Pembelajaran", text: "Kemitraan pembelajaran yang dituliskan sudah tergambar pada langkah pembelajaran dan/atau asesmen pembelajaran" },
  { item_no: 5, title: "Kerangka Pembelajaran", text: "Pemanfaatan digital yang dituliskan sudah tergambar pada langkah pembelajaran dan/atau asesmen pembelajaran" },
  { item_no: 6, title: "Langkah Pembelajaran (Pengalaman Belajar)", text: "Langkah pembelajaran dapat memfasilitasi murid untuk merasakan pengalaman belajar MEMAHAMI..." },
  { item_no: 7, title: "Langkah Pembelajaran (Pengalaman Belajar)", text: "Langkah pembelajaran dapat memfasilitasi murid untuk merasakan pengalaman belajar MENGAPLIKASI..." },
  { item_no: 8, title: "Langkah Pembelajaran (Pengalaman Belajar)", text: "Langkah pembelajaran dapat memfasilitasi murid untuk merasakan pengalaman belajar MEREFLEKSI..." },
  { item_no: 9, title: "Langkah Pembelajaran (Pengalaman Belajar)", text: "Langkah perencanaan pembelajaran dapat memfasilitasi tindakan saling MEMULIAKAN antara pendidik-Murid, Murid-pendidik, Murid-Murid yang tercermin dalam bahasa verbal dan nonverbal" },
  { item_no: 10, title: "Langkah Pembelajaran (Pengalaman Belajar)", text: "Prinsip pembelajaran mendalam berupa berkesadaran, bermakna, dan/atau menggembirakan sudah tergambar pada setiap pengalaman belajar di langkah pembelajaran" },
  { item_no: 11, title: "Langkah Pembelajaran (Pengalaman Belajar)", text: "Perencanaan pembelajaran sudah mengakomodir pengalaman belajar yang sesuai dengan karakteristik peserta didik" },
];
