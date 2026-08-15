export type Stage1Result = "PPT" | "PPB" | "Campuran" | null;

export type Stage1Details = {
  result: Stage1Result;
  sumA: number; // Ganjil (PPT)
  sumB: number; // Genap (PPB)
};


/**
 * Menghitung hasil profil Pola Pikir Tahap 1 beserta detail skor A dan B.
 */
export function calculateStage1Details(answers: { order_number: number, score_value: number }[]): Stage1Details | null {
  if (!answers || answers.length === 0) return null;

  let sumA = 0;
  let sumB = 0;

  answers.forEach(ans => {
    if (ans.score_value === 1) {
      if (ans.order_number % 2 !== 0) {
        sumA += 1;
      } else {
        sumB += 1;
      }
    }
  });

  let result: Stage1Result = "Campuran";
  if (sumA > sumB) result = "PPT";
  else if (sumA < sumB) result = "PPB";

  return { result, sumA, sumB };
}

/**
 * Menghitung hasil profil Pola Pikir Tahap 1 berdasarkan jawaban user.
 * @param answers Array jawaban user (format: { order_number: number, score_value: number })
 * @returns "PPT", "PPB", "Campuran", atau null jika belum lengkap.
 */
export function calculateStage1(answers: { order_number: number, score_value: number }[]): Stage1Result {
  const details = calculateStage1Details(answers);
  return details ? details.result : null;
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

export type Stage3Details = {
  result: Stage3Result;
  sumGrowth: number; // Ganjil (PPB)
  sumFixed: number;  // Genap (PPT)
};

/**
 * Menghitung hasil profil Pola Pikir Tahap 3 beserta detail skor Growth (Ganjil) dan Fixed (Genap).
 */
export function calculateStage3Details(answers: { order_number: number, score_value: number }[]): Stage3Details | null {
  if (!answers || answers.length === 0) return null;

  let sumGrowth = 0; // Ganjil (PPB) - Soal 1,3,5,7
  let sumFixed = 0;  // Genap (PPT) - Soal 2,4,6,8

  answers.forEach(ans => {
    if (ans.score_value === 1) {
      if (ans.order_number % 2 !== 0) {
        sumGrowth += 1;
      } else {
        sumFixed += 1;
      }
    }
  });

  let result: Stage3Result = "Campuran";
  if (sumGrowth > sumFixed) result = "PPB";
  else if (sumGrowth < sumFixed) result = "PPT";

  return { result, sumGrowth, sumFixed };
}

/**
 * Menghitung hasil profil Pola Pikir Tahap 3 (8 Soal Awal/Akhir).
 * @param answers Array jawaban user (format: { order_number: number, score_value: number })
 */
export function calculateStage3DetailsLegacy(answers: { order_number: number, score_value: number }[]): Stage3Result {
  const details = calculateStage3Details(answers);
  return details ? details.result : null;
}

export function calculateStage3(answers: { order_number: number, score_value: number }[]): Stage3Result {
  const details = calculateStage3Details(answers);
  return details ? details.result : null;
}


export type CumulativeResult = {
  finalMindset: string;
  scientificData: string;
  recommendations: string[];
  strongestDimensions: { name: string; score: number }[];
  weakestDimensions: { name: string; score: number }[];
  averageDimensionScore: number;
  selfAwarenessPrompt: {
    strengthReflection: string;
    growthReflection: string;
  };
};

export type AnswerItem = { order_number: number; score_value: number };

/**
 * Merumuskan Kesimpulan Kumulatif dari Tahap 1, 2, dan 3.
 * Area Pengembangan Prioritas (Tantangan) diekstraksi dari Pemetaan Tahap 1 dan Pemetaan Tahap 2.
 */
export function calculateCumulative(
  s1: Stage1Result,
  s2: Stage2Result | null,
  s3: Stage3Result,
  roleName: string = "",
  stage1Answers?: AnswerItem[],
  stage2Answers?: AnswerItem[]
): CumulativeResult | null {
  if (!s1 || !s2 || !s3) return null; // Hanya tampil jika ketiga tahap selesai

  // Peta Nama Aspek Tahap 1 (Ganjil = PPT / Fixed Mindset, Genap = PPB / Growth Mindset jika score_value === 1)
  const stage1AspectNames: Record<number, string> = {
    1: "Bakat Alami vs Usaha (Tahap 1)",
    3: "Batas Kemampuan Diri (Tahap 1)",
    5: "Resiliensi Terhadap Kegagalan (Tahap 1)",
    7: "Keterbukaan Kritik & Saran (Tahap 1)",
    9: "Daya Tahan Menghadapi Hambatan (Tahap 1)"
  };

  const stage1GrowthAspectNames: Record<number, string> = {
    2: "Pengembangan Potensi Diri (Tahap 1)",
    4: "Proses & Usaha Pembelajaran (Tahap 1)",
    6: "Orientasi Menghadapi Tantangan (Tahap 1)",
    8: "Inspirasi Kesuksesan Sesama (Tahap 1)",
    10: "Kegigihan Evaluasi Diri (Tahap 1)"
  };

  // Peta Nama Aspek Butir Tahap 2
  const stage2AspectNames: Record<number, string> = {
    1: "Integritas & Keimanan (Tahap 2)",
    2: "Kesadaran Etika (Tahap 2)",
    3: "Penerapan Nilai Spiritual (Tahap 2)",
    4: "Penalaran Logis (Tahap 2)",
    5: "Analisis Masalah (Tahap 2)",
    6: "Tanggung Jawab Kebangsaan (Tahap 2)",
    7: "Kepedulian Kewargaan (Tahap 2)",
    8: "Gagasan Inovatif (Tahap 2)",
    9: "Daya Cipta Solutif (Tahap 2)",
    10: "Refleksi Kritis (Tahap 2)",
    11: "Inisiatif Mandiri (Tahap 2)",
    12: "Resiliensi Mental (Tahap 2)",
    13: "Komunikasi Adaptif (Tahap 2)",
    14: "Keterbukaan Gagasan (Tahap 2)",
    15: "Kolaborasi Tim (Tahap 2)",
    16: "Kerja Sama Kemitraan (Tahap 2)",
    17: "Kemandirian Tantangan (Tahap 2)",
    18: "Kebugaran & Resiliensi (Tahap 2)",
    19: "Eksplorasi Ide Baru (Tahap 2)",
    20: "Sinergi Komunitas (Tahap 2)"
  };

  const sumScores = s2.radarData.reduce((acc, curr) => acc + curr.A, 0);
  const avgDimScore = Math.round(sumScores / s2.radarData.length);

  // 1. Ekstraksi Kekuatan Utama (Strongest) dari Pemetaan Tahap 1 & Pemetaan Tahap 2
  let strongestDims: { name: string; score: number }[] = [];
  const stage1GrowthAspects: { name: string; score: number }[] = [];
  const stage2HighAspects: { name: string; score: number }[] = [];

  if (stage1Answers && stage1Answers.length > 0) {
    stage1Answers.forEach(ans => {
      if (ans.score_value === 1 && ans.order_number % 2 === 0) {
        const aspectName = stage1GrowthAspectNames[ans.order_number] || `Indikator Bertumbuh Soal ${ans.order_number} (Tahap 1)`;
        stage1GrowthAspects.push({ name: aspectName, score: 100 });
      }
    });
  }

  if (stage2Answers && stage2Answers.length > 0) {
    const reverseQuestions = [1, 4, 7, 8, 11, 12, 14, 16, 17, 20];
    stage2Answers.forEach(ans => {
      let trueScore = ans.score_value;
      if (reverseQuestions.includes(ans.order_number)) {
        trueScore = 3 - ans.score_value;
      }
      if (trueScore >= 2) {
        const aspectName = stage2AspectNames[ans.order_number] || `Indikator Soal ${ans.order_number} (Tahap 2)`;
        const percentage = Math.round((trueScore / 3) * 100);
        stage2HighAspects.push({ name: aspectName, score: percentage });
      }
    });
  }

  const combinedStrongAspects = [...stage1GrowthAspects, ...stage2HighAspects.sort((a, b) => b.score - a.score)];

  if (combinedStrongAspects.length >= 2) {
    strongestDims = combinedStrongAspects.slice(0, 2);
  } else if (combinedStrongAspects.length === 1) {
    strongestDims = combinedStrongAspects;
    if (s1 === "PPB") {
      strongestDims.push({ name: "Orientasi Bertumbuh Awal (Tahap 1)", score: 90 });
    } else {
      strongestDims.push({ name: "Komitmen Pengembangan Diri (Tahap 2)", score: 75 });
    }
  } else {
    // Fallback jika tidak ada skor tinggi ekstrem
    if (s1 === "PPB") {
      strongestDims.push({ name: "Pola Pikir Bertumbuh Awal (Tahap 1)", score: 85 });
    } else {
      strongestDims.push({ name: "Adaptabilitas Perilaku (Tahap 1)", score: 70 });
    }

    if (s2.category === "G" || s2.category === "GF") {
      strongestDims.push({ name: "Akselerasi Kapasitas Pembelajaran (Tahap 2)", score: 80 });
    } else {
      strongestDims.push({ name: "Potensi Keunggulan Bertumbuh (Tahap 2)", score: 65 });
    }
  }

  // 2. Ekstraksi Area Pengembangan Prioritas (Tantangan) dari Pemetaan Tahap 1 & Tahap 2
  let weakestDims: { name: string; score: number }[] = [];
  const stage1FixedAspects: { name: string; score: number }[] = [];
  const stage2LowAspects: { name: string; score: number }[] = [];

  if (stage1Answers && stage1Answers.length > 0) {
    stage1Answers.forEach(ans => {
      if (ans.score_value === 1 && ans.order_number % 2 !== 0) {
        const aspectName = stage1AspectNames[ans.order_number] || `Indikator Terpaku Soal ${ans.order_number} (Tahap 1)`;
        stage1FixedAspects.push({ name: aspectName, score: 0 });
      }
    });
  }

  if (stage2Answers && stage2Answers.length > 0) {
    const reverseQuestions = [1, 4, 7, 8, 11, 12, 14, 16, 17, 20];
    stage2Answers.forEach(ans => {
      let trueScore = ans.score_value;
      if (reverseQuestions.includes(ans.order_number)) {
        trueScore = 3 - ans.score_value;
      }
      if (trueScore <= 1) {
        const aspectName = stage2AspectNames[ans.order_number] || `Indikator Soal ${ans.order_number} (Tahap 2)`;
        const percentage = Math.round((trueScore / 3) * 100);
        stage2LowAspects.push({ name: aspectName, score: percentage });
      }
    });
  }

  const combinedAspects = [...stage1FixedAspects, ...stage2LowAspects.sort((a, b) => a.score - b.score)];

  if (combinedAspects.length >= 2) {
    weakestDims = combinedAspects.slice(0, 2);
  } else if (combinedAspects.length === 1) {
    weakestDims = combinedAspects;
    if (s1 === "PPT" || s1 === "Campuran") {
      weakestDims.push({ name: "Keterbukaan Pola Pikir Awal (Tahap 1)", score: 25 });
    } else {
      weakestDims.push({ name: "Penguatan Orientasi Bertumbuh (Tahap 2)", score: 35 });
    }
  } else {
    // Fallback dari indikator Tahap 1 dan Tahap 2
    if (s1 === "PPT") {
      weakestDims.push({ name: "Pengalihan Persepsi Pola Pikir Terpaku (Tahap 1)", score: 20 });
    } else {
      weakestDims.push({ name: "Konsistensi Resiliensi Perilaku (Tahap 1)", score: 40 });
    }

    if (s2.category === "F" || s2.category === "FG") {
      weakestDims.push({ name: "Peningkatan Efikasi & Akselerasi Belajar (Tahap 2)", score: 30 });
    } else {
      weakestDims.push({ name: "Pengembangan Kapasitas Adaptif (Tahap 2)", score: 45 });
    }
  }

  // 3. Hitung dominasi mindset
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
  const rLower = roleName.toLowerCase();
  const isGuru = rLower.includes("guru") || rLower.includes("teacher");
  const isTendik = rLower.includes("tenaga kependidikan") || rLower.includes("tendik") || rLower.includes("staff") || rLower.includes("kependidikan");
  const isSiswa = rLower.includes("siswa") || rLower.includes("student") || rLower.includes("murid");

  if (growthPoints >= 3) {
    finalMindset = "Growth Mindset";
  } else if (fixedPoints >= 3) {
    finalMindset = "Fixed Mindset";
  } else if (growthPoints >= fixedPoints) {
    finalMindset = "Growth Fixed Mindset";
  } else {
    finalMindset = "Fixed Growth Mindset";
  }

  // 4. Sintesis Teks Analisis Ilmiah Berbasis Tahap 1, 2 & Peran
  const strongText = strongestDims.map(d => `${d.name} (${d.score}%)`).join(" dan ");
  const weakText = weakestDims.map(d => `${d.name} (${d.score}%)`).join(" dan ");

  let baseText = "";
  let recommendations: string[] = [];
  let strengthReflection = "";
  let growthReflection = "";

  const topWeakName = weakestDims[0]?.name || "area intervensi Tahap 1 & 2";
  const topStrongName = strongestDims[0]?.name || "area kekuatan";

  if (isGuru) {
    baseText = `Berdasarkan analisis terintegrasi antara instrumen Pemetaan Tahap 1 (Orientasi Awal), Tahap 2 (Pemetaan Mendalam), dan Tahap 3 (Konsistensi), Anda tergolong ke dalam profil ${finalMindset}. Kekuatan utama Anda didukung oleh aspek ${strongText}, yang menjadi modal kokoh dalam menciptakan suasana kelas inovatif dan responsif. Sementara area utama yang memerlukan intervensi dan pembinaan prioritas dari pemetaan Tahap 1 & 2 berada pada aspek ${weakText}. Mengutip kerangka teoretis Dr. Carol Dweck, dorongan bertumbuh pada area unggulan Anda memampukan Anda terus bertransformasi dalam metode pengajaran, namun penguatan pada area intervensi Tahap 1 & 2 akan menyempurnakan kompetensi pedagogik serta efikasi profesional Anda secara berkelanjutan.`;

    recommendations = [
      `Terapkan strategi evaluasi proses (Formative Assessment) yang berfokus pada perbaikan berkala murid, terkhusus penguatan pada aspek ${topWeakName}.`,
      `Manfaatkan forum Komunitas Belajar (Kombel) atau MGMP sekolah untuk berkolaborasi dan berbagi praktik baik pembelajaran berbasis aspek ${topStrongName}.`,
      `Susun Rencana Aksi Pengembangan Diri bulanan melalui refleksi dan coaching sejawat guna meningkatkan fleksibilitas pedagogik.`
    ];

    strengthReflection = `Manfaatkan keunggulan Anda pada aspek ${strongText} sebagai pendorong utama dalam membangun atmosfer belajar yang inspiratif dan berfokus pada perkembangan murid.`;
    growthReflection = `Sadarilah bahwa tantangan pada aspek ${weakText} (Tahap 1 & 2) bukanlah batas kemampuan Anda sebagai pendidik, melainkan ruang untuk bereksperimen dengan strategi pengajaran baru dan mengasah kompetensi secara berkelanjutan.`;

  } else if (isTendik) {
    baseText = `Hasil sintesis menyeluruh Pemetaan Tahap 1, 2, dan 3 menunjukkan profil ${finalMindset} dalam pelayanan kependidikan. Pilar utama profesionalisme Anda didukung secara kuat oleh aspek ${strongText}, memampukan Anda menjaga ketertiban operasional dan kualitas administrasi sekolah. Untuk meningkatkan efisiensi tata kelola serta adaptabilitas birokrasi sekolah, area intervensi prioritas dari Pemetaan Tahap 1 & 2 yang perlu dikembangkan adalah aspek ${weakText}. Secara neurobiologis, melatih aspek intervensi ini akan memperkuat fleksibilitas mental, daya adaptasi teknologi, serta efikasi kerja staf kependidikan.`;

    recommendations = [
      `Optimalkan alur administrasi dan penyederhanaan layanan sekolah dengan berfokus pada area pembenahan aspek ${topWeakName}.`,
      `Ikuti program pengembangan staf internal (In-House Training) untuk mengasah fleksibilitas kerja dan adopsi aplikasi sekolah modern.`,
      `Tingkatkan komunikasi dan kerja sama inter-unit guna menjamin akuntabilitas serta kenyamanan pelayanan bagi seluruh warga sekolah.`
    ];

    strengthReflection = `Jadikan keunggulan pada aspek ${strongText} sebagai aset profesional dalam menjaga mutu pelayanan publik dan efisiensi tata kelola sekolah.`;
    growthReflection = `Refleksikan bahwa kendala pada aspek ${weakText} merupakan kesempatan berharga untuk mempelajari prosedur atau teknologi baru yang membuat pekerjaan Anda lebih efektif.`;

  } else if (isSiswa) {
    baseText = `Berdasarkan hasil pemetaan objektif Tahap 1, 2, dan 3, kamu memiliki profil ${finalMindset} sebagai pembelajar. Keunggulan diri terbaikmu terlihat jelas pada aspek ${strongText}, yang membantumu tetap bersemangat dalam menuntut ilmu dan berinteraksi di sekolah. Agar prestasi akademik dan karakter diri berkembang semakin optimal, area yang perlu kamu fokuskan untuk latihan dan pendampingan dari Pemetaan Tahap 1 & 2 adalah aspek ${weakText}. Melatih area intervensi ini secara konsisten akan merangsang kemampuan otakmu untuk terus tumbuh, fleksibel, dan pantang menyerah saat menghadapi pelajaran yang sulit.`;

    recommendations = [
      `Jadikan setiap kesulitan tugas atau nilai ulangan yang belum maksimal sebagai petunjuk area yang perlu kamu pelajari kembali (Growth Reflection).`,
      `Bentuk kelompok belajar bersama teman sebaya untuk mengasah ketangguhan dan pemahaman pada aspek ${topWeakName}.`,
      `Aktif berkonsultasi dengan Guru Mata Pelajaran atau Guru BK dalam menyusun jadwal dan strategi belajar mandiri yang efektif.`
    ];

    strengthReflection = `Gunakan keunggulanmu pada aspek ${strongText} sebagai modal rasa percaya diri saat menghadapi tugas-tugas sekolah dan kegiatan organisasi.`;
    growthReflection = `Ingatlah bahwa belum mahir pada aspek ${weakText} bukan berarti kamu tidak pintar. Otakmu seperti otot yang akan semakin kuat setiap kali kamu terus berlatih dan pantang menyerah!`;

  } else {
    baseText = `Sintesis objektif dari instrumen Tahap 1, 2, dan 3 menghasilkan diagnosis profil ${finalMindset}. Keunggulan dominan Anda tercermin pada aspek ${strongText}, sedangkan fokus area intervensi pengembangan diri dari Pemetaan Tahap 1 & 2 berada pada aspek ${weakText}. Pendekatan terintegrasi ini memberikan landasan ilmiah yang presisi untuk tindak lanjut pembinaan dan pengembangan potensi.`;

    recommendations = [
      `Lakukan refleksi diri berkala untuk mengevaluasi capaian kinerja dan hambatan pada aspek ${topWeakName}.`,
      `Manfaatkan aspek ${topStrongName} sebagai penggerak utama dalam kepemimpinan dan kolaborasi kerja.`,
      `Agendakan sesi coaching atau tindak lanjut pendampingan guna menyusun langkah taktis pengembangan diri.`
    ];

    strengthReflection = `Gunakan aspek ${strongText} sebagai daya ungkit utama dalam memimpin dan berkolaborasi.`;
    growthReflection = `Pandanglah aspek ${weakText} sebagai fokus area pengembangan yang siap ditumbuhkan melalui komitmen dan strategi yang tepat.`;
  }

  return {
    finalMindset,
    scientificData: baseText,
    recommendations,
    strongestDimensions: strongestDims,
    weakestDimensions: weakestDims,
    averageDimensionScore: avgDimScore,
    selfAwarenessPrompt: {
      strengthReflection,
      growthReflection
    }
  };
}


