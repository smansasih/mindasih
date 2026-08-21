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
