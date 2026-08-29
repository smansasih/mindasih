/**
 * Modul Analisis Psikometrik & Rumus Penilaian
 * INSTRUMEN POLA PIKIR & BUDAYA BERTUMBUH WARGA SEKOLAH (10 Butir Aspek)
 */

export type UniversalQuestionItem = {
  order_number: number;
  text: string;
  dimensionKey: "resilience" | "openness" | "collaboration";
  dimensionName: string;
};

export const UNIVERSAL_QUESTIONS_META: UniversalQuestionItem[] = [
  {
    order_number: 1,
    text: "Saya yakin bahwa kecerdasan, bakat, dan keterampilan saya dapat terus berkembang melalui latihan teratur dan kerja keras.",
    dimensionKey: "resilience",
    dimensionName: "Sikap & Resiliensi Mandiri",
  },
  {
    order_number: 2,
    text: "Ketika menghadapi tantangan atau kesulitan baru, saya melihatnya sebagai kesempatan berharga untuk belajar, bukan beban yang menakutkan.",
    dimensionKey: "resilience",
    dimensionName: "Sikap & Resiliensi Mandiri",
  },
  {
    order_number: 3,
    text: "Saat mengalami kegagalan atau melakukan kesalahan, saya berfokus mencari tahu letak kekurangannya dan mencoba strategi baru yang lebih efektif.",
    dimensionKey: "resilience",
    dimensionName: "Sikap & Resiliensi Mandiri",
  },
  {
    order_number: 4,
    text: "Saya menyambut baik kritik membangun dan saran dari orang lain dengan lapang dada untuk memperbaiki kualitas diri saya.",
    dimensionKey: "openness",
    dimensionName: "Keterbukaan & Eksplorasi",
  },
  {
    order_number: 5,
    text: "Melihat keberhasilan dan prestasi rekan warga sekolah menginspirasi dan memotivasi saya untuk terus memajukan potensi diri.",
    dimensionKey: "openness",
    dimensionName: "Keterbukaan & Eksplorasi",
  },
  {
    order_number: 6,
    text: "Saya senang bekerja sama, berbagi pengetahuan, dan saling membantu dengan sesama warga sekolah demi mencapai tujuan bersama.",
    dimensionKey: "collaboration",
    dimensionName: "Iklim Sosial & Kolaborasi",
  },
  {
    order_number: 7,
    text: "Bagi saya, proses perjuangan, ketekunan, dan usaha yang sungguh-sungguh jauh lebih penting daripada sekadar hasil akhir yang instan.",
    dimensionKey: "resilience",
    dimensionName: "Sikap & Resiliensi Mandiri",
  },
  {
    order_number: 8,
    text: "Saya memiliki antusiasme dan rasa ingin tahu yang tinggi untuk terus mengeksplorasi wawasan dan hal-hal positif baru.",
    dimensionKey: "openness",
    dimensionName: "Keterbukaan & Eksplorasi",
  },
  {
    order_number: 9,
    text: "Saya berinisiatif aktif untuk menciptakan suasana sekolah yang ramah, saling menghargai, dan saling mendukung satu sama lain.",
    dimensionKey: "collaboration",
    dimensionName: "Iklim Sosial & Kolaborasi",
  },
  {
    order_number: 10,
    text: "Saya terbiasa meluangkan waktu untuk mengevaluasi diri tentang apa yang telah berjalan baik dan apa yang masih perlu saya tingkatkan.",
    dimensionKey: "resilience",
    dimensionName: "Sikap & Resiliensi Mandiri",
  },
];

export type UniversalCategoryCode =
  | "STRONG_GROWTH"
  | "DEVELOPING_GROWTH"
  | "MIXED"
  | "FIXED";

export type UniversalDimensionResult = {
  key: "resilience" | "openness" | "collaboration";
  name: string;
  shortName: string;
  questions: number[];
  score: number;
  maxScore: number;
  percentage: number;
  status: string;
  description: string;
};

export type UniversalAnalysisResult = {
  totalScore: number;
  maxScore: number;
  percentage: number;
  category: string;
  categoryCode: UniversalCategoryCode;
  badgeClass: string;
  colorHex: string;
  description: string;
  dimensions: UniversalDimensionResult[];
  recommendations: string[];
  summaryNotes: string;
};

/**
 * Menghitung analisis capaian instrumen universal pola pikir warga sekolah (10 butir)
 * Skala penilaian: 1 (Sangat Tidak Setuju) hingga 4 (Sangat Setuju)
 */
export function calculateUniversalAnalysis(
  answers: { order_number: number; score_value: number }[]
): UniversalAnalysisResult | null {
  if (!answers || answers.length === 0) return null;

  // Map jawaban berdasarkan order_number
  const answerMap: Record<number, number> = {};
  answers.forEach((ans) => {
    answerMap[ans.order_number] = ans.score_value;
  });

  // Hitung total skor (10 butir x maks 4 = 40)
  let totalScore = 0;
  UNIVERSAL_QUESTIONS_META.forEach((q) => {
    const val = answerMap[q.order_number] || 0;
    totalScore += val;
  });

  const maxScore = 40;
  const percentage = Math.round((totalScore / maxScore) * 100);

  // 1. Hitung Dimensi 1: Sikap & Resiliensi Mandiri (Butir 1, 2, 3, 7, 10 -> Max 20)
  const d1Questions = [1, 2, 3, 7, 10];
  const d1Score = d1Questions.reduce((acc, q) => acc + (answerMap[q] || 0), 0);
  const d1Max = 20;
  const d1Pct = Math.round((d1Score / d1Max) * 100);

  // 2. Hitung Dimensi 2: Keterbukaan & Eksplorasi (Butir 4, 5, 8 -> Max 12)
  const d2Questions = [4, 5, 8];
  const d2Score = d2Questions.reduce((acc, q) => acc + (answerMap[q] || 0), 0);
  const d2Max = 12;
  const d2Pct = Math.round((d2Score / d2Max) * 100);

  // 3. Hitung Dimensi 3: Iklim Sosial & Kolaborasi (Butir 6, 9 -> Max 8)
  const d3Questions = [6, 9];
  const d3Score = d3Questions.reduce((acc, q) => acc + (answerMap[q] || 0), 0);
  const d3Max = 8;
  const d3Pct = Math.round((d3Score / d3Max) * 100);

  const getDimensionStatus = (pct: number) => {
    if (pct >= 85) return "Sangat Optimal";
    if (pct >= 70) return "Berkembang Baik";
    if (pct >= 55) return "Cukup / Perlu Stimulasi";
    return "Perlu Bimbingan Khusus";
  };

  const dimensions: UniversalDimensionResult[] = [
    {
      key: "resilience",
      name: "Sikap & Resiliensi Mandiri",
      shortName: "Resiliensi & Proses",
      questions: d1Questions,
      score: d1Score,
      maxScore: d1Max,
      percentage: d1Pct,
      status: getDimensionStatus(d1Pct),
      description:
        "Tingkat keyakinan terhadap evolusi potensi diri, dedikasi pada proses belajar, ketabahan menghadapi kendala, serta kematangan refleksi diri.",
    },
    {
      key: "openness",
      name: "Keterbukaan & Eksplorasi",
      shortName: "Keterbukaan Belajar",
      questions: d2Questions,
      score: d2Score,
      maxScore: d2Max,
      percentage: d2Pct,
      status: getDimensionStatus(d2Pct),
      description:
        "Kesiapan menyambut umpan balik (feedback), terinspirasi oleh pencapaian rekan, serta antusiasme mempelajari hal-hal baru.",
    },
    {
      key: "collaboration",
      name: "Iklim Sosial & Kolaborasi",
      shortName: "Kolaborasi & Iklim",
      questions: d3Questions,
      score: d3Score,
      maxScore: d3Max,
      percentage: d3Pct,
      status: getDimensionStatus(d3Pct),
      description:
        "Komitmen untuk bergotong royong, berbagi kebaikan, dan aktif membangun atmosfer sekolah yang positif, inklusif, dan saling mendukung.",
    },
  ];

  // Penentuan Kategori Utama
  let category = "";
  let categoryCode: UniversalCategoryCode = "MIXED";
  let badgeClass = "";
  let colorHex = "#3b82f6";
  let description = "";
  const recommendations: string[] = [];

  if (percentage >= 85) {
    category = "Budaya Bertumbuh Sangat Kuat (Strong Growth Mindset)";
    categoryCode = "STRONG_GROWTH";
    badgeClass =
      "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-700";
    colorHex = "#10b981";
    description =
      "Responden menunjukkan profil budaya bertumbuh yang sangat matang. Memandang tantangan sebagai peluang belajar, konsisten melakukan refleksi diri, serta aktif menjadi inspirator positif di lingkungan sekolah.";
    recommendations.push(
      "Pertahankan komitmen belajar dan jadilah mentor/penggerak budaya belajar positif bagi rekan sejawat.",
      "Dokumentasikan praktik-praktik baik (best practices) dalam menghadapi tantangan untuk dibagikan ke komunitas sekolah.",
      "Perluas jejaring kolaborasi lintas kelompok di sekolah untuk memperkuat ekosistem pembelajaran yang inklusif."
    );
  } else if (percentage >= 70) {
    category = "Budaya Bertumbuh Berkembang (Developing Growth Mindset)";
    categoryCode = "DEVELOPING_GROWTH";
    badgeClass =
      "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-700";
    colorHex = "#3b82f6";
    description =
      "Responden telah memiliki fondasi pola pikir bertumbuh yang kokoh dan terbuka terhadap masukan. Terus perkuat ketahanan mental ketika menghadapi kegagalan yang tidak terduga.";
    recommendations.push(
      "Tingkatkan ketahanan diri ketika hasil yang diharapkan belum tercapai; jadikan kegagalan sebagai laboratorium belajar.",
      "Secara aktif meminta masukan spesifik dari rekan atau pimpinan guna mempercepat proses pengembangan kapasitas diri.",
      "Lebih percaya diri dalam mengambil inisiatif pemecahan masalah baru di sekolah."
    );
  } else if (percentage >= 55) {
    category = "Pola Pikir Campuran / Transisi (Mixed Mindset)";
    categoryCode = "MIXED";
    badgeClass =
      "bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-700";
    colorHex = "#f59e0b";
    description =
      "Responden berada dalam fase transisi. Pada situasi nyaman menunjukkan sikap adaptif, namun cenderung ragu atau cemas ketika dihadapkan pada kritik tajam atau target yang kompleks.";
    recommendations.push(
      "Bangun pemahaman bahwa kesalahan adalah bagian wajar dan alami dari tahapan belajar.",
      "Gunakan strategi refleksi berkala (seperti jurnal mingguan) untuk mengenali trigger rasa ragu dan mengubahnya menjadi aksi konkret.",
      "Ikuti kegiatan kolaboratif bersama rekan yang suportif untuk menumbuhkan rasa percaya diri."
    );
  } else {
    category = "Pola Pikir Tetap / Butuh Penguatan (Fixed Mindset Tendency)";
    categoryCode = "FIXED";
    badgeClass =
      "bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-700";
    colorHex = "#ef4444";
    description =
      "Responden cenderung memandang potensi diri bersifat permanen dan rentan merasa terbebani oleh tantangan. Membutuhkan pendampingan suportif dan atmosfer apresiatif.";
    recommendations.push(
      "Dibutuhkan pendampingan personal (coaching/mentoring) yang berfokus pada penguatan konsep diri dan apresiasi usaha (effort).",
      "Mulailah dari target-target kecil yang terukur untuk membangun kembali rasa keberhasilan (small wins).",
      "Ciptakan ruang aman psikologis agar tidak merasa takut dinilai saat mencoba hal baru."
    );
  }

  const summaryNotes = `Capaian Indeks Budaya Bertumbuh sebesar ${percentage}% (${totalScore}/${maxScore} Poin). Resiliensi: ${d1Pct}%, Keterbukaan: ${d2Pct}%, Kolaborasi: ${d3Pct}%.`;

  return {
    totalScore,
    maxScore,
    percentage,
    category,
    categoryCode,
    badgeClass,
    colorHex,
    description,
    dimensions,
    recommendations,
    summaryNotes,
  };
}
