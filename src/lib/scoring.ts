export type Stage1Result = "PPT" | "PPB" | "Campuran" | null;

/**
 * Menghitung hasil profil Pola Pikir Tahap 1 berdasarkan jawaban user.
 * @param answers Array jawaban user (format: { order_number: number, score_value: number })
 * @returns "PPT", "PPB", "Campuran", atau null jika belum lengkap.
 */
export function calculateStage1(answers: { order_number: number, score_value: number }[]): Stage1Result {
  if (!answers || answers.length === 0) return null;

  let sumA = 0; // Ganjil (PPT)
  let sumB = 0; // Genap (PPB)

  answers.forEach(ans => {
    // Asumsi score_value 1 = Setuju, 0 = Tidak Setuju
    if (ans.score_value === 1) {
      if (ans.order_number % 2 !== 0) {
        sumA += 1; // Ganjil
      } else {
        sumB += 1; // Genap
      }
    }
  });

  if (sumA > sumB) return "PPT";
  if (sumA < sumB) return "PPB";
  return "Campuran";
}

export type Stage2Category = "F" | "FG" | "GF" | "G" | null;

export type DimensionData = {
  subject: string;
  shortSubject: string;
  A: number;
  fullMark: number;
};

export type Stage2Result = {
  totalScore: number;
  category: Stage2Category;
  categoryName: string;
  radarData: DimensionData[];
};

/**
 * Menghitung hasil profil Pola Pikir Tahap 2 berdasarkan 20 soal Likert.
 * @param answers Array jawaban user (format: { order_number: number, score_value: number })
 */
export function calculateStage2(answers: { order_number: number, score_value: number }[]): Stage2Result | null {
  if (!answers || answers.length < 20) return null;

  // Daftar nomor soal yang nilainya terbalik (Reverse)
  const reverseQuestions = [1, 4, 7, 8, 11, 12, 14, 16, 17, 20];
  let totalScore = 0;

  // Variabel untuk 8 Dimensi
  let d1 = 0, d2 = 0, d3 = 0, d4 = 0, d5 = 0, d6 = 0, d7 = 0, d8 = 0;

  answers.forEach(ans => {
    // Asumsi score_value dari UI: SS=3, S=2, TS=1, STS=0
    let trueScore = ans.score_value;
    
    if (reverseQuestions.includes(ans.order_number)) {
      // Balikkan skor: 3 jadi 0, 2 jadi 1, 1 jadi 2, 0 jadi 3
      trueScore = 3 - ans.score_value;
    }
    
    totalScore += trueScore;

    // Mapping ke 8 Dimensi
    if ([1, 2, 3].includes(ans.order_number)) d1 += trueScore;
    else if ([6, 7].includes(ans.order_number)) d2 += trueScore;
    else if ([4, 5, 10].includes(ans.order_number)) d3 += trueScore;
    else if ([8, 9, 19].includes(ans.order_number)) d4 += trueScore;
    else if ([15, 16, 20].includes(ans.order_number)) d5 += trueScore;
    else if ([13, 14].includes(ans.order_number)) d6 += trueScore;
    else if ([11, 17].includes(ans.order_number)) d7 += trueScore;
    else if ([12, 18].includes(ans.order_number)) d8 += trueScore;
  });

  // Konversi skor ke skala 100 agar seimbang di Radar Chart (8 Dimensi Profil Lulusan)
  const radarData: DimensionData[] = [
    { subject: "Spiritual (Keimanan dan Ketakwaan)", shortSubject: "Spiritual", A: Math.round((d1 / 9) * 100), fullMark: 100 },
    { subject: "Kebangsaan (Kewargaan)", shortSubject: "Kebangsaan", A: Math.round((d2 / 6) * 100), fullMark: 100 },
    { subject: "Kritis (Penalaran Kritis)", shortSubject: "Kritis", A: Math.round((d3 / 9) * 100), fullMark: 100 },
    { subject: "Kreatif (Kreativitas)", shortSubject: "Kreatif", A: Math.round((d4 / 9) * 100), fullMark: 100 },
    { subject: "Kolaboratif (Kolaborasi)", shortSubject: "Kolaboratif", A: Math.round((d5 / 9) * 100), fullMark: 100 },
    { subject: "Komunikatif (Komunikasi)", shortSubject: "Komunikatif", A: Math.round((d6 / 6) * 100), fullMark: 100 },
    { subject: "Mandiri (Kemandirian)", shortSubject: "Mandiri", A: Math.round((d7 / 6) * 100), fullMark: 100 },
    { subject: "Sehat (Kesehatan)", shortSubject: "Sehat", A: Math.round((d8 / 6) * 100), fullMark: 100 }
  ];

  let category: Stage2Category = null;
  let categoryName = "";

  if (totalScore >= 0 && totalScore <= 20) {
    category = "F";
    categoryName = "Fixed Mindset";
  } else if (totalScore >= 21 && totalScore <= 33) {
    category = "FG";
    categoryName = "Fixed Growth Mindset";
  } else if (totalScore >= 34 && totalScore <= 44) {
    category = "GF";
    categoryName = "Growth Fixed Mindset";
  } else if (totalScore >= 45 && totalScore <= 60) {
    category = "G";
    categoryName = "Growth Mindset";
  }

  return {
    totalScore,
    category,
    categoryName,
    radarData
  };
}

export type Stage3Result = "PPT" | "PPB" | "Campuran" | null;

/**
 * Menghitung hasil profil Pola Pikir Tahap 3 (8 Soal Awal/Akhir).
 * @param answers Array jawaban user (format: { order_number: number, score_value: number })
 */
export function calculateStage3(answers: { order_number: number, score_value: number }[]): Stage3Result {
  if (!answers || answers.length === 0) return null;

  let sumGrowth = 0; // Ganjil (PPB) - Soal 1,3,5,7
  let sumFixed = 0; // Genap (PPT) - Soal 2,4,6,8

  answers.forEach(ans => {
    // Asumsi score_value 1 = Setuju, 0 = Tidak Setuju
    if (ans.score_value === 1) {
      if (ans.order_number % 2 !== 0) {
        sumGrowth += 1; // Ganjil = Growth
      } else {
        sumFixed += 1; // Genap = Fixed
      }
    }
  });

  if (sumGrowth > sumFixed) return "PPB";
  if (sumGrowth < sumFixed) return "PPT";
  return "Campuran";
}

export type CumulativeResult = {
  finalMindset: string;
  scientificData: string;
  strongestDimensions?: { name: string; score: number }[];
  weakestDimensions?: { name: string; score: number }[];
  averageDimensionScore?: number;
};

/**
 * Merumuskan Kesimpulan Kumulatif dari Tahap 1, 2 (8 Dimensi), dan 3.
 * Hasil 8 Dimensi Profil Lulusan diintervensikan secara otomatis untuk memperkuat kesimpulan ilmiah yang objektif.
 */
export function calculateCumulative(s1: Stage1Result, s2: Stage2Result | null, s3: Stage3Result, roleName: string = ""): CumulativeResult | null {
  if (!s1 || !s2 || !s3) return null; // Hanya tampil jika ketiga tahap selesai

  // 1. Ekstraksi Intervensi 8 Dimensi Profil Lulusan
  const sortedDims = [...s2.radarData].sort((a, b) => b.A - a.A);
  const strongestDims = sortedDims.slice(0, 2).map(d => ({ name: d.subject.split("(")[0].trim(), score: d.A }));
  const weakestDims = sortedDims.slice(-2).reverse().map(d => ({ name: d.subject.split("(")[0].trim(), score: d.A }));
  
  const sumScores = s2.radarData.reduce((acc, curr) => acc + curr.A, 0);
  const avgDimScore = Math.round(sumScores / s2.radarData.length);

  // 2. Hitung dominasi mindset dengan intervensi 8 Dimensi
  let growthPoints = 0;
  let fixedPoints = 0;

  // Evaluasi Tahap 1 (10 Soal Awal)
  if (s1 === "PPB") growthPoints += 1;
  else if (s1 === "PPT") fixedPoints += 1;
  else { growthPoints += 0.5; fixedPoints += 0.5; }

  // Evaluasi Tahap 3 (8 Soal Konsistensi)
  if (s3 === "PPB") growthPoints += 1;
  else if (s3 === "PPT") fixedPoints += 1;
  else { growthPoints += 0.5; fixedPoints += 0.5; }

  // Evaluasi Tahap 2 (Skor Kategori 20 Soal)
  if (s2.category === "G") growthPoints += 2;
  else if (s2.category === "GF") { growthPoints += 1.2; fixedPoints += 0.8; }
  else if (s2.category === "FG") { fixedPoints += 1.2; growthPoints += 0.8; }
  else if (s2.category === "F") fixedPoints += 2;

  // Intervensi Rata-rata 8 Dimensi Profil Lulusan
  if (avgDimScore >= 70) growthPoints += 0.5;
  else if (avgDimScore <= 50) fixedPoints += 0.5;

  let finalMindset = "Campuran";
  const isGuru = roleName.toLowerCase().includes("guru") || roleName.toLowerCase().includes("teacher");
  const isTendik = roleName.toLowerCase().includes("tenaga kependidikan") || roleName.toLowerCase().includes("tendik") || roleName.toLowerCase().includes("staff");
  const isSiswa = roleName.toLowerCase().includes("siswa") || roleName.toLowerCase().includes("student");

  if (growthPoints >= 3) {
    finalMindset = "Growth Mindset";
  } else if (fixedPoints >= 3) {
    finalMindset = "Fixed Mindset";
  } else if (growthPoints >= fixedPoints) {
    finalMindset = "Growth Fixed Mindset";
  } else {
    finalMindset = "Fixed Growth Mindset";
  }

  // 3. Sintesis Teks Analisis Ilmiah Berbasis Intervensi 8 Dimensi
  const strongText = strongestDims.map(d => `${d.name} (${d.score}%)`).join(" dan ");
  const weakText = weakestDims.map(d => `${d.name} (${d.score}%)`).join(" dan ");

  let baseText = "";
  if (isGuru) {
    baseText = `Berdasarkan analisis terintegrasi antara instrumen Tahap 1, Tahap 2, Tahap 3 dan Dimensi Profil Lulusan, Anda tergolong ke dalam ${finalMindset}. Kekuatan utama Anda berada pada dimensi ${strongText}. Sementara area utama yang memerlukan intervensi dan coaching pengembangan berada pada dimensi ${weakText}. Sesuai teori Dr. Carol Dweck (Stanford University), orientasi bertumbuh pada dimensi unggulan Anda memampukan Anda terus berinovasi dalam mengajar, namun penguatan pada area intervensi akan menyempurnakan kompetensi pedagogik dan profesional Anda.`;
  } else if (isTendik) {
    baseText = `Hasil sintesis menyeluruh Tahap 1, Tahap 2, Tahap 3 dan Dimensi Profil Lulusan menunjukkan profil ${finalMindset}. Pilar utama pelayanan Anda didukung secara kuat oleh dimensi ${strongText}. Untuk meningkatkan efisiensi dan adaptabilitas birokrasi sekolah, area intervensi prioritas yang perlu ditingkatkan adalah dimensi ${weakText}. Secara neurobiologis, melatih dimensi intervensi ini akan memperkuat fleksibilitas mental dan efikasi kerja Anda.`;
  } else if (isSiswa) {
    baseText = `Berdasarkan hasil pemetaan objektif Tahap 1, Tahap 2, Tahap 3 dan Dimensi Profil Lulusan, kamu memiliki profil ${finalMindset}. Keunggulan diri terbaikmu terlihat jelas pada dimensi ${strongText}. Agar prestasi dan karaktermu berkembang semakin sempurna, area yang perlu difokuskan untuk latihan dan pendampingan adalah dimensi ${weakText}. Melatih area intervensi ini akan merangsang neuroplastisitas otakmu untuk terus tumbuh dan pantang menyerah.`;
  } else {
    baseText = `Sintesis objektif dari instrumen Tahap 1, Tahap 2, Tahap 3 dan Dimensi Profil Lulusan menghasilkan diagnosis ${finalMindset}. Keunggulan dominan Anda tercermin pada dimensi ${strongText}, sedangkan fokus area intervensi pengembangan diri berada pada dimensi ${weakText}. Pendekatan terintegrasi ini memberikan landasan saintifik yang presisi untuk tindak lanjut coaching.`;
  }

  return {
    finalMindset,
    scientificData: baseText,
    strongestDimensions: strongestDims,
    weakestDimensions: weakestDims,
    averageDimensionScore: avgDimScore
  };
}
