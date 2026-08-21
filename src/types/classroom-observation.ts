export type ObservationIndicatorItem = {
  item_no: number;
  indicator: string;
  teacher_actions: string; // Tindakan guru
  teacher_words: string;   // Perkataan guru
};

export type PrincipleCategoryData = {
  question: string;
  items: ObservationIndicatorItem[];
};

export type DeepLearningPrinciplesData = {
  berkesadaran: PrincipleCategoryData;
  bermakna: PrincipleCategoryData;
  menggembirakan: PrincipleCategoryData;
};

export type DeepLearningExperienceData = {
  memahami: PrincipleCategoryData;
  mengaplikasi: PrincipleCategoryData;
  merefleksi: PrincipleCategoryData;
};

export type ClassroomObservation = {
  id: string;
  lesson_plan_analysis_id?: string | null;
  user_id: string; // Guru yang diobservasi
  headmaster_id?: string | null;
  teacher_name: string;
  subject: string;
  class_name: string;
  observation_date: string;
  principles_data: DeepLearningPrinciplesData;
  experience_data: DeepLearningExperienceData;
  principles_notes?: string | null;
  experience_notes?: string | null;
  general_notes?: string | null;
  status: "draft" | "completed";
  created_at: string;
  updated_at: string;
  teacher_profile?: {
    full_name: string;
    employee_number?: string | null;
  };
  headmaster_profile?: {
    full_name: string;
    employee_number?: string | null;
  };
};

// MASTER DATA FOR PRINSIP PEMBELAJARAN MENDALAM
export const MASTER_DEEP_LEARNING_PRINCIPLES: DeepLearningPrinciplesData = {
  berkesadaran: {
    question: "“Apa yang harus guru lakukan agar murid mencapai kondisi berkesadaran?”",
    items: [
      {
        item_no: 1,
        indicator: "Guru mendorong murid untuk fokus, selalu memperhatikan guru dan kegiatan pembelajaran",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 2,
        indicator: "Guru membantu murid memahami tujuan pembelajaran yang akan dicapai.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 3,
        indicator: "Guru mendorong murid untuk menyadari proses belajar dan perkembangan pemahamannya.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 4,
        indicator: "Guru memberikan kesempatan kepada murid untuk menetapkan strategi dalam menyelesaikan tugas pembelajaran.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 5,
        indicator: "Guru memberikan umpan balik yang membantu murid mengetahui kekuatan dan bagian yang masih perlu diperbaiki.",
        teacher_actions: "",
        teacher_words: "",
      },
    ],
  },
  bermakna: {
    question: "“Apa yang harus guru lakukan agar murid mencapai pembelajaran yang bermakna?”",
    items: [
      {
        item_no: 1,
        indicator: "Guru menyajikan materi secara kontekstual dan relevan dengan kehidupan nyata.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 2,
        indicator: "Guru mengaitkan pengetahuan baru dengan pengalaman atau pengetahuan yang telah dimiliki murid.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 3,
        indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi nyata.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 4,
        indicator: "Guru mendorong murid untuk menemukan hubungan antara materi pembelajaran dengan kehidupan sehari-hari.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 5,
        indicator: "Guru memberikan kesempatan kepada murid untuk menghasilkan karya atau solusi berdasarkan pemahamannya.",
        teacher_actions: "",
        teacher_words: "",
      },
    ],
  },
  menggembirakan: {
    question: "“Apa yang harus guru lakukan agar murid mencapai kondisi menggembirakan saat belajar?”",
    items: [
      {
        item_no: 1,
        indicator: "Guru membangun lingkungan pembelajaran yang interaktif.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 2,
        indicator: "Guru menciptakan suasana belajar yang aman, nyaman, dan membuat murid berani berpendapat.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 3,
        indicator: "Guru menggunakan variasi metode dan aktivitas pembelajaran yang menarik.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 4,
        indicator: "Guru memberikan kesempatan kepada murid untuk berkolaborasi dan saling membantu dalam pembelajaran.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 5,
        indicator: "Guru memberikan apresiasi terhadap usaha, partisipasi, dan perkembangan belajar murid.",
        teacher_actions: "",
        teacher_words: "",
      },
    ],
  },
};

// MASTER DATA FOR PENGALAMAN BELAJAR PEMBELAJARAN MENDALAM
export const MASTER_DEEP_LEARNING_EXPERIENCE: DeepLearningExperienceData = {
  memahami: {
    question: "“Apa yang harus guru lakukan agar murid memahami materi ajar ?”",
    items: [
      {
        item_no: 1,
        indicator: "Guru memberi stimulasi belajar pada murid.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 2,
        indicator: "Guru membantu murid mengidentifikasi informasi atau konsep penting dari materi yang dipelajari.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 3,
        indicator: "Guru mengajukan pertanyaan yang mendorong murid menghubungkan informasi untuk membangun pemahaman.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 4,
        indicator: "Guru memberikan kesempatan kepada murid untuk menjelaskan kembali materi dengan bahasa sendiri.",
        teacher_actions: "",
        teacher_words: "",
      },
    ],
  },
  mengaplikasi: {
    question: "“Apa yang harus guru lakukan agar murid mengaplikasi pengetahuan yang sudah dipahaminya?”",
    items: [
      {
        item_no: 1,
        indicator: "Guru memfasilitasi murid untuk menghubungkan konsep baru dengan pengetahuan sebelumnya.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 2,
        indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi nyata atau kontekstual.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 3,
        indicator: "Guru memberikan tugas yang memungkinkan murid menggunakan konsep untuk menghasilkan solusi atau karya.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 4,
        indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi yang berbeda.",
        teacher_actions: "",
        teacher_words: "",
      },
    ],
  },
  merefleksi: {
    question: "“Apa yang harus guru lakukan agar murid merefleksi pembelajaran yang sudah dipahami dan diaplikasikannya?”",
    items: [
      {
        item_no: 1,
        indicator: "Guru memfasilitasi murid untuk menilai kemampuan dirinya sendiri ketika mempelajari sebuah topik.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 2,
        indicator: "Guru memfasilitasi murid untuk mengidentifikasi kesulitan dan faktor yang memengaruhi proses belajarnya.",
        teacher_actions: "",
        teacher_words: "",
      },
      {
        item_no: 3,
        indicator: "Guru memfasilitasi murid untuk merumuskan rencana perbaikan pembelajaran berikutnya.",
        teacher_actions: "",
        teacher_words: "",
      },
    ],
  },
};

export const createInitialObservationData = () => ({
  principles_data: JSON.parse(JSON.stringify(MASTER_DEEP_LEARNING_PRINCIPLES)) as DeepLearningPrinciplesData,
  experience_data: JSON.parse(JSON.stringify(MASTER_DEEP_LEARNING_EXPERIENCE)) as DeepLearningExperienceData,
});
