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

/**
 * Tingkat keparahan anomali data respons:
 * - "none": tidak ada indikasi anomali
 * - "warning": pola mencurigakan, perlu diperhatikan
 * - "critical": pola sangat menyimpang, data tidak dapat diandalkan
 */
export type AnomalySeverity = "none" | "warning" | "critical";

export type AnomalyFlag = {
  isAnomaly: boolean;
  severity: AnomalySeverity;
  reasons: string[];
};

/**
 * Mendeteksi anomali psikometrik dari jawaban Tahap 2.
 * Memeriksa: pola skor sempurna, straight-lining, reverse-gaming,
 * dan keseragaman jawaban yang tidak wajar.
 */
export function detectAnomalyFlag(
  answers: { order_number: number; score_value: number }[]
): AnomalyFlag {
  const reasons: string[] = [];
  const reverseQuestions = [1, 4, 7, 8, 11, 12, 14, 16, 17, 20];

  // -- 1. Hitung trueScore per soal --
  const trueScores = answers.map((ans) => {
    const ts = reverseQuestions.includes(ans.order_number)
      ? 3 - ans.score_value
      : ans.score_value;
    return { ...ans, trueScore: ts };
  });

  // -- 2. Cek Straight-lining: semua raw score_value identik --
  const uniqueRaw = new Set(answers.map((a) => a.score_value));
  if (uniqueRaw.size === 1) {
    reasons.push(
      "Responden menjawab dengan nilai yang sama persis pada seluruh 20 butir instrumen (Straight-lining)."
    );
  }

  // -- 3. Cek Reverse-Gaming + Perfect Score:
  //    semua trueScore = 3 berarti responden paham soal reverse DAN memilih ekstrem semua --
  const allTrueMax = trueScores.every((t) => t.trueScore === 3);
  if (allTrueMax) {
    reasons.push(
      "Seluruh 20 skor setelah koreksi reverse mendapatkan nilai maksimum (3/3), menunjukkan pola Reverse-Gaming atau jawaban yang tidak autentik."
    );
  }

  // -- 4. Cek dimensi dengan skor 100% --
  // Hitung skor per dimensi untuk mengetahui berapa dimensi yang perfect
  const dimMapping: Record<number, number[]> = {
    1: [1, 2, 3],   // d1 Spiritual
    2: [6, 7],       // d2 Kebangsaan
    3: [4, 5, 10],  // d3 Kritis
    4: [8, 9, 19],  // d4 Kreatif
    5: [15, 16, 20],// d5 Kolaboratif
    6: [13, 14],    // d6 Komunikatif
    7: [11, 17],    // d7 Mandiri
    8: [12, 18],    // d8 Sehat
  };
  const maxPerDim: Record<number, number> = {
    1: 9, 2: 6, 3: 9, 4: 9, 5: 9, 6: 6, 7: 6, 8: 6,
  };

  let perfectDimCount = 0;
  let highDimCount = 0; // >= 95%

  for (let dim = 1; dim <= 8; dim++) {
    const soalList = dimMapping[dim];
    const rawSum = trueScores
      .filter((t) => soalList.includes(t.order_number))
      .reduce((acc, t) => acc + t.trueScore, 0);
    const pct = (rawSum / maxPerDim[dim]) * 100;
    if (pct === 100) perfectDimCount++;
    if (pct >= 95) highDimCount++;
  }

  if (perfectDimCount === 8) {
    reasons.push(
      "Seluruh 8 Dimensi Profil Lulusan memperoleh skor 100% — situasi yang secara psikometrik hampir tidak mungkin terjadi secara autentik."
    );
  } else if (perfectDimCount >= 6) {
    reasons.push(
      `${perfectDimCount} dari 8 Dimensi Profil Lulusan memperoleh skor 100% — menunjukkan pola jawaban yang tidak proporsional dengan variasi natural manusia.`
    );
  } else if (highDimCount >= 7) {
    reasons.push(
      `${highDimCount} dari 8 dimensi memperoleh skor ≥ 95% — keseragaman ekstrem yang tidak umum pada responden yang menjawab secara jujur.`
    );
  }

  // -- 5. Cek variansi jawaban sangat rendah (semua sama atau hampir sama) --
  const rawValues = answers.map((a) => a.score_value);
  const mean = rawValues.reduce((a, b) => a + b, 0) / rawValues.length;
  const variance =
    rawValues.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) /
    rawValues.length;
  if (variance < 0.15 && uniqueRaw.size <= 2) {
    reasons.push(
      "Variasi jawaban sangat rendah (hampir semua nilai sama) — mengindikasikan responden tidak mendiskriminasi antar pernyataan."
    );
  }

  // -- 6. Tentukan tingkat keparahan --
  let severity: AnomalySeverity = "none";
  if (reasons.length === 0) {
    severity = "none";
  } else if (
    allTrueMax ||
    perfectDimCount === 8 ||
    (perfectDimCount >= 6 && uniqueRaw.size <= 2)
  ) {
    severity = "critical";
  } else {
    severity = "warning";
  }

  return {
    isAnomaly: reasons.length > 0,
    severity,
    reasons,
  };
}

export type Stage2Result = {
  totalScore: number;
  category: Stage2Category;
  categoryName: string;
  radarData: DimensionData[];
  anomalyFlag: AnomalyFlag;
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
    radarData,
    anomalyFlag: detectAnomalyFlag(answers),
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
  _stage2Answers?: AnswerItem[]
): CumulativeResult | null {
  if (!s1 || !s2 || !s3) return null; // Hanya tampil jika ketiga tahap selesai

  // Hitung persentase murni Tahap 2 (Skor 0-60)
  const stage2Pct = Math.round((s2.totalScore / 60) * 100);
  const avgDimScore = stage2Pct;

  // Peta Nama Indikator Tahap 1 (Aspek Perilaku Dasar)
  const stage1FixedAspectNames: Record<number, string> = {
    1: "Persepsi Bakat Alami vs Usaha",
    3: "Persepsi Batas Kemampuan Diri",
    5: "Resiliensi Terhadap Kegagalan",
    7: "Keterbukaan Kritik & Saran",
    9: "Daya Tahan Menghadapi Hambatan"
  };

  const stage1GrowthAspectNames: Record<number, string> = {
    2: "Pengembangan Potensi Diri",
    4: "Proses & Usaha Pembelajaran",
    6: "Orientasi Menghadapi Tantangan",
    8: "Inspirasi Kesuksesan Sesama",
    10: "Kegigihan Evaluasi Diri"
  };

  // 1. Ekstraksi Modal Keunggulan Utama (Strongest Aspects) dari Tahap 1 & Tahap 3
  let strongestDims: { name: string; score: number }[] = [];
  const growthAspects: { name: string; score: number }[] = [];

  if (stage1Answers && stage1Answers.length > 0) {
    stage1Answers.forEach(ans => {
      if (ans.score_value === 1 && ans.order_number % 2 === 0) {
        const aspectName = stage1GrowthAspectNames[ans.order_number] || `Indikator Perilaku Bertumbuh Butir ${ans.order_number}`;
        growthAspects.push({ name: aspectName, score: 95 });
      }
    });
  }

  if (s3 === "PPB" || s3 === "Campuran") {
    growthAspects.push({ name: "Ketangguhan Skenario Dilema Nyata", score: 90 });
    growthAspects.push({ name: "Resiliensi Keputusan Bertumbuh", score: 85 });
  }

  if (growthAspects.length >= 2) {
    strongestDims = growthAspects.slice(0, 2);
  } else if (growthAspects.length === 1) {
    strongestDims = growthAspects;
    strongestDims.push({ name: "Komitmen Orientasi Bertumbuh", score: 80 });
  } else {
    if (s1 === "PPB") {
      strongestDims.push({ name: "Pola Pikir Bertumbuh Awal", score: 85 });
      strongestDims.push({ name: "Adaptabilitas Respon Tantangan", score: 80 });
    } else {
      strongestDims.push({ name: "Potensi Keunggulan Bertumbuh", score: 70 });
      strongestDims.push({ name: "Adaptabilitas Perilaku", score: 65 });
    }
  }

  // 2. Ekstraksi Area Fokus Bertumbuh (Growth Opportunity Areas) dari Tahap 1 & Tahap 3
  let weakestDims: { name: string; score: number }[] = [];
  const fixedAspects: { name: string; score: number }[] = [];

  if (stage1Answers && stage1Answers.length > 0) {
    stage1Answers.forEach(ans => {
      if (ans.score_value === 1 && ans.order_number % 2 !== 0) {
        const aspectName = stage1FixedAspectNames[ans.order_number] || `Indikator Kendala Perilaku Butir ${ans.order_number}`;
        fixedAspects.push({ name: aspectName, score: 25 });
      }
    });
  }

  if (s3 === "PPT" || s3 === "Campuran") {
    fixedAspects.push({ name: "Keterbukaan Eksperimentasi pada Skenario Sulit", score: 30 });
    fixedAspects.push({ name: "Konsistensi Resiliensi Perilaku", score: 35 });
  }

  if (fixedAspects.length >= 2) {
    weakestDims = fixedAspects.slice(0, 2);
  } else if (fixedAspects.length === 1) {
    weakestDims = fixedAspects;
    weakestDims.push({ name: "Penguatan Orientasi Bertumbuh", score: 40 });
  } else {
    if (s1 === "PPT") {
      weakestDims.push({ name: "Fleksibilitas Persepsi Kemampuan Diri", score: 20 });
      weakestDims.push({ name: "Keterbukaan Terhadap Evaluasi & Umpan Balik", score: 30 });
    } else {
      weakestDims.push({ name: "Konsistensi Efikasi & Resiliensi", score: 45 });
      weakestDims.push({ name: "Pengembangan Kapasitas Adaptif", score: 50 });
    }
  }

  // 3. Hitung Dominasi Mindset Kumulatif
  let growthPoints = 0;
  let fixedPoints = 0;

  // Evaluasi Tahap 1 (10 Soal Awal)
  if (s1 === "PPB") growthPoints += 1;
  else if (s1 === "PPT") fixedPoints += 1;
  else { growthPoints += 0.5; fixedPoints += 0.5; }

  // Evaluasi Tahap 3 (8 Soal Konsistensi Tindakan)
  if (s3 === "PPB") growthPoints += 1;
  else if (s3 === "PPT") fixedPoints += 1;
  else { growthPoints += 0.5; fixedPoints += 0.5; }

  // Evaluasi Tahap 2 (Skor Kedalaman 0-60)
  if (s2.category === "G") growthPoints += 2;
  else if (s2.category === "GF") { growthPoints += 1.2; fixedPoints += 0.8; }
  else if (s2.category === "FG") { fixedPoints += 1.2; growthPoints += 0.8; }
  else if (s2.category === "F") fixedPoints += 2;

  // Intervensi Persentase Skor Tahap 2
  if (stage2Pct >= 75) growthPoints += 0.5;
  else if (stage2Pct <= 45) fixedPoints += 0.5;

  let finalMindset = "Campuran";
  const rLower = roleName.toLowerCase();
  const isGuru = rLower.includes("guru") || rLower.includes("teacher");
  const isTendik = rLower.includes("tenaga kependidikan") || rLower.includes("tendik") || rLower.includes("staff") || rLower.includes("kependidikan");
  const isSiswa = rLower.includes("siswa") || rLower.includes("student") || rLower.includes("murid");
  const isWaliSiswa = rLower.includes("wali") || rLower.includes("orang tua") || rLower.includes("parent");
  const isMasyarakat = (rLower.includes("masyarakat") || rLower.includes("mitra") || rLower.includes("tokoh")) && !isWaliSiswa;
  const isKomite = rLower.includes("komite") || rLower.includes("committee");

  if (growthPoints >= 3) {
    finalMindset = "Growth Mindset";
  } else if (fixedPoints >= 3) {
    finalMindset = "Fixed Mindset";
  } else if (growthPoints >= fixedPoints) {
    finalMindset = "Growth Fixed Mindset";
  } else {
    finalMindset = "Fixed Growth Mindset";
  }

  // Analisis Konsistensi Triangulasi (Tahap 1, 2, 3)
  let consistencyText = "";
  if (s1 === "PPB" && s3 === "PPB") {
    consistencyText = "Hasil ini menunjukkan tingkat konsistensi yang sangat kuat dan autentik antara keyakinan awal dengan kesiapan mengambil tindakan bertumbuh saat dihadapkan pada skenario dilema nyata.";
  } else if (s1 === "PPT" && s3 === "PPT") {
    consistencyText = "Pola respon menunjukkan kecenderungan yang konsisten dalam mempertahankan pola kerja yang sudah familiar dan berhati-hati terhadap perubahan situasi baru.";
  } else if (s1 === "PPB" && s3 === "PPT") {
    consistencyText = "Terdapat dinamika yang menarik: Anda memiliki kesadaran awal yang sangat positif terhadap konsep pola pikir bertumbuh, namun saat dihadapkan pada skenario dilema/tekanan nyata, muncul kecenderungan untuk bersikap defensif atau memilih jalur aman.";
  } else if (s1 === "PPT" && s3 === "PPB") {
    consistencyText = "Pola respon memperlihatkan adaptabilitas praktis yang luar biasa: meskipun persepsi awal Anda cenderung terikat pada batas kemampuan, tindakan nyata Anda saat menghadapi skenario tugas berat justru sangat tangguh dan berorientasi pada proses bertumbuh.";
  } else {
    consistencyText = "Respon Anda mencerminkan profil adaptif yang terus bertumbuh secara dinamis sesuai konteks situasi dan tantangan yang dihadapi.";
  }

  // 4. Sintesis Teks Analisis Ilmiah Berbasis Aset (Asset-Based) & Peran Spesifik
  const strongText = strongestDims.map(d => d.name).join(" dan ");
  const weakText = weakestDims.map(d => d.name).join(" dan ");

  let baseText = "";
  let recommendations: string[] = [];
  let strengthReflection = "";
  let growthReflection = "";

  const topWeakName = weakestDims[0]?.name || "area fokus bertumbuh";
  const topStrongName = strongestDims[0]?.name || "modal keunggulan";

  if (isGuru) {
    baseText = `Berdasarkan sintesis terintegrasi (Tahap 1: Pemetaan Awal, Tahap 2: Kedalaman Mindset ${s2.totalScore}/60, dan Tahap 3: Uji Konsistensi Skenario Tindakan), Anda tergolong ke dalam profil ${finalMindset}. ${consistencyText} Modal keunggulan utama Anda didukung oleh aspek ${strongText}, yang menjadi fondasi kokoh dalam menciptakan suasana kelas inovatif, dialogis, dan responsif. Sementara itu, area prioritas yang siap ditumbuhkan lebih lanjut berada pada aspek ${weakText}. Keberhasilan pada area unggulan ini menjadi modal nyata bagi Anda untuk terus berinovasi dalam metode pengajaran, sedangkan penguatan pada area fokus bertumbuh akan menyempurnakan efikasi pengajaran dan diferensiasi pembelajaran di kelas secara berkelanjutan.`;

    recommendations = [
      `Tuangkan komitmen dan pemaknaan hasil ini melalui jurnal pada menu 'Refleksi Diri' guna memperkuat kesadaran metakognitif sebagai pendidik.`,
      `Susun 2 target aksi konkret pada menu 'Rencana Aksi Pengembangan Diri' yang berfokus pada penguatan aspek ${topWeakName}.`,
      `Diskusikan praktik baik pembelajaran berbasis aspek ${topStrongName} dalam forum Komunitas Belajar (Kombel) / MGMP dan telaah RPP-PM bersama Kepala Sekolah.`
    ];

    strengthReflection = `Manfaatkan modal keunggulan Anda pada aspek ${strongText} sebagai daya dorong utama dalam membangun atmosfer kelas yang inspiratif dan berfokus pada proses kemajuan murid.`;
    growthReflection = `Pandanglah area ${weakText} bukan sebagai batas kemampuan mengajar, melainkan sebagai ruang bertumbuh yang siap diasah melalui eksperimen strategi pedagogik baru.`;

  } else if (isTendik) {
    baseText = `Hasil sintesis menyeluruh Pemetaan Tahap 1, 2, dan 3 menunjukkan profil ${finalMindset} dalam pelayanan dan tata kelola kependidikan. ${consistencyText} Pilar keunggulan profesionalitas Anda ditopang secara kokoh oleh aspek ${strongText}, memampukan Anda menjaga akuntabilitas operasional dan mutu administrasi sekolah. Untuk semakin meningkatkan efisiensi layanan dan fleksibilitas birokrasi, area fokus bertumbuh yang siap dikembangkan berada pada aspek ${weakText}. Penguatan pada aspek ini akan meningkatkan kelincahan adaptasi terhadap sistem kerja baru serta meningkatkan kualitas pelayanan prima bagi seluruh warga sekolah.`;

    recommendations = [
      `Lakukan refleksi berkala pada menu 'Refleksi Diri' mengenai dinamika pelayanan dan alur kerja harian.`,
      `Tetapkan target perbaikan alur administrasi pada menu 'Rencana Aksi' dengan fokus pembenahan pada aspek ${topWeakName}.`,
      `Perkuat sinergi komunikasi antar-unit kerja berbasis modal keunggulan ${topStrongName} guna mewujudkan ekosistem sekolah yang prima dan inklusif.`
    ];

    strengthReflection = `Jadikan keunggulan pada aspek ${strongText} sebagai aset profesional dalam menjaga mutu tata kelola dan efisiensi layanan sekolah.`;
    growthReflection = `Refleksikan bahwa area ${weakText} adalah peluang berharga untuk mempelajari metode atau aplikasi modern yang mempermudah rutinitas tugas Anda.`;

  } else if (isSiswa) {
    baseText = `Berdasarkan hasil pemetaan objektif Tahap 1, 2, dan 3, kamu memiliki profil ${finalMindset} sebagai pembelajar. ${consistencyText} Modal keunggulan terbaikmu terlihat jelas pada aspek ${strongText}, yang membantumu tetap optimis dalam menuntut ilmu dan berinteraksi dengan teman serta guru. Agar prestasi dan potensi dirimu berkembang semakin maksimal, area latihan yang siap kamu asah adalah aspek ${weakText}. Melatih area ini secara rutin akan membantumu semakin tangguh, percaya diri, dan pantang menyerah saat menghadapi materi pelajaran yang menantang.`;

    recommendations = [
      `Tuliskan pengalaman belajar dan target pribadimu pada menu 'Refleksi Diri' setelah menyelesaikan tugas-tugas sekolah yang menantang.`,
      `Susun langkah belajar mandiri pada menu 'Rencana Aksi' untuk meningkatkan pemahaman pada aspek ${topWeakName}.`,
      `Manfaatkan kelebihanmu pada aspek ${topStrongName} saat berdiskusi kelompok dan jangan ragu berkonsultasi dengan Guru saat menghadapi kendala belajar.`
    ];

    strengthReflection = `Gunakan rasa percaya diri dari keunggulanmu pada aspek ${strongText} sebagai modal utama saat menghadapi ujian atau kegiatan sekolah.`;
    growthReflection = `Ingatlah bahwa belum menguasai aspek ${weakText} bukan berarti kamu tidak bisa. Kemampuanmu akan semakin terasah setiap kali kamu terus mencoba dan berlatih!`;

  } else if (isWaliSiswa) {
    baseText = `Hasil pemetaan objektif Tahap 1, 2, dan 3 mencerminkan profil ${finalMindset} dalam pendampingan belajar ananda di rumah dan kemitraan dengan sekolah. ${consistencyText} Modal keunggulan Anda terlihat sangat kuat pada aspek ${strongText}, yang menjadi sumber motivasi dan rasa aman bagi putra/putri Anda saat menghadapi tantangan belajar. Ruang penguatan kemitraan yang siap ditumbuhkan bersama berada pada aspek ${weakText}. Penguatan aspek ini akan menyelaraskan pembiasaan pola pikir bertumbuh antara lingkungan rumah dan sekolah.`;

    recommendations = [
      `Tuliskan refleksi pengalaman mendampingi belajar ananda di rumah melalui menu 'Refleksi Diri'.`,
      `Rencanakan pembiasaan positif di rumah pada menu 'Rencana Aksi' yang berfokus pada penguatan aspek ${topWeakName}.`,
      `Jalin komunikasi terbuka dan berkala dengan Wali Kelas/Guru berbasis modal keunggulan ${topStrongName} demi mendukung kemajuan belajar ananda.`
    ];

    strengthReflection = `Jadikan modal keunggulan pada aspek ${strongText} sebagai inspirasi utama dalam memberikan apresiasi atas proses dan usaha belajar ananda.`;
    growthReflection = `Pandang aspek ${weakText} sebagai sarana mempererat kolaborasi dengan pihak sekolah dalam mendampingi tumbuh kembang ananda.`;

  } else if (isMasyarakat) {
    baseText = `Hasil pemetaan terintegrasi Tahap 1, 2, dan 3 memperlihatkan profil ${finalMindset} dalam partisipasi dan dukungan komunitas terhadap ekosistem pendidikan. ${consistencyText} Pilar kekuatan Anda ditunjukkan melalui aspek ${strongText}, yang memampukan Anda menjadi jembatan pemberdayaan dan kemitraan strategis bagi sekolah. Peluang sinergi komunitas yang siap dioptimalkan berada pada aspek ${weakText}. Penguatan ini akan memperluas jejaring dukungan dan dampak positif lingkungan sekitar bagi kemajuan pendidikan.`;

    recommendations = [
      `Tuangkan ide dan masukan kemitraan lingkungan sekitar melalui menu 'Refleksi Diri'.`,
      `Susun inisiatif kolaborasi atau dukungan sumber daya komunitas pada menu 'Rencana Aksi' yang berfokus pada aspek ${topWeakName}.`,
      `Optimalkan keunggulan pada aspek ${topStrongName} untuk menggerakkan kepedulian masyarakat terhadap program-program sekolah.`
    ];

    strengthReflection = `Manfaatkan kekuatan pada aspek ${strongText} sebagai modal sosial untuk membangun jejaring kemitraan yang bermakna bagi sekolah.`;
    growthReflection = `Jadikan aspek ${weakText} sebagai peluang memperluas kolaborasi demi menciptakan lingkungan belajar yang aman dan kondusif di luar sekolah.`;

  } else if (isKomite) {
    baseText = `Hasil pemetaan komprehensif Tahap 1, 2, dan 3 mencerminkan profil ${finalMindset} dalam partisipasi dan kemitraan ekosistem sekolah. ${consistencyText} Modal keunggulan utama Anda ditunjukkan melalui aspek ${strongText}, yang menjadi pilar penting dalam memperkuat kolaborasi antara sekolah, keluarga, dan masyarakat. Sementara itu, peluang penguatan kemitraan berada pada aspek ${weakText}. Penguatan pada aspek ini akan memperkokoh sinergi dan dukungan komunitas terhadap kemajuan mutu pendidikan sekolah.`;

    recommendations = [
      `Tuangkan pandangan dan aspirasi kemitraan sekolah melalui menu 'Refleksi Diri'.`,
      `Rumuskan inisiatif dukungan komunitas pada menu 'Rencana Aksi' dengan menitikberatkan pada aspek ${topWeakName}.`,
      `Manfaatkan keunggulan pada aspek ${topStrongName} untuk menjembatani komunikasi harmonis antara pihak sekolah, orang tua, dan masyarakat sekitar.`
    ];

    strengthReflection = `Jadikan keunggulan pada aspek ${strongText} sebagai modal sosial yang kuat dalam mendukung program-program pemajuan sekolah.`;
    growthReflection = `Pandang aspek ${weakText} sebagai peluang kolaborasi baru guna memperluas kontribusi positif bagi kemajuan lingkungan belajar.`;

  } else {
    baseText = `Sintesis objektif dari instrumen Tahap 1, 2, dan 3 menghasilkan diagnosis profil ${finalMindset}. ${consistencyText} Modal keunggulan dominan Anda tercermin pada aspek ${strongText}, sedangkan fokus area yang siap ditumbuhkan berada pada aspek ${weakText}. Pendekatan terintegrasi ini memberikan dasar yang presisi untuk tindak lanjut pembinaan dan aktualisasi potensi kerja.`;

    recommendations = [
      `Tuliskan pemaknaan hasil pemetaan pada menu 'Refleksi Diri' sebagai dasar evaluasi diri berkelanjutan.`,
      `Rumuskan target taktis pengembangan potensi pada menu 'Rencana Aksi Pengembangan Diri' dengan fokus pada aspek ${topWeakName}.`,
      `Jadikan modal keunggulan ${topStrongName} sebagai daya ungkit utama dalam kepemimpinan dan kolaborasi tim.`
    ];

    strengthReflection = `Gunakan aspek ${strongText} sebagai penggerak utama dalam memimpin dan berkolaborasi secara produktif.`;
    growthReflection = `Pandanglah aspek ${weakText} sebagai fokus area pengembangan yang siap ditumbuhkan melalui komitmen dan strategi yang terarah.`;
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


