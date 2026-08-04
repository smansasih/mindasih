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

  // 3. Sintesis Teks Analisis Ilmiah Berbasis Intervensi 8 Dimensi & Peran
  const strongText = strongestDims.map(d => `${d.name} (${d.score}%)`).join(" dan ");
  const weakText = weakestDims.map(d => `${d.name} (${d.score}%)`).join(" dan ");

  let baseText = "";
  let recommendations: string[] = [];
  let strengthReflection = "";
  let growthReflection = "";

  const topWeakName = weakestDims[0]?.name || "area intervensi";
  const topStrongName = strongestDims[0]?.name || "area kekuatan";

  if (isGuru) {
    baseText = `Berdasarkan analisis terintegrasi antara instrumen Tahap 1, 2 (8 Dimensi Profil Lulusan), dan 3, Anda tergolong ke dalam profil ${finalMindset}. Kekuatan utama Anda berada pada dimensi ${strongText}, yang menjadi modal kokoh dalam menciptakan suasana kelas inovatif dan responsif. Sementara area utama yang memerlukan intervensi dan pembinaan berada pada dimensi ${weakText}. Mengutip kerangka teoretis Dr. Carol Dweck, dorongan bertumbuh pada dimensi unggulan Anda memampukan Anda terus bertransformasi dalam metode pengajaran, namun penguatan pada dimensi intervensi akan menyempurnakan kompetensi pedagogik serta efikasi profesional Anda secara berkelanjutan.`;

    recommendations = [
      `Terapkan strategi evaluasi proses (Formative Assessment) yang berfokus pada perbaikan berkala murid, terkhusus penguatan pada dimensi ${topWeakName}.`,
      `Manfaatkan forum Komunitas Belajar (Kombel) atau MGMP sekolah untuk berkolaborasi dan berbagi praktik baik pembelajaran berbasis dimensi ${topStrongName}.`,
      `Susun Rencana Aksi Pengembangan Diri bulanan melalui refleksi dan coaching sejawat guna meningkatkan fleksibilitas pedagogik.`
    ];

    strengthReflection = `Manfaatkan keunggulan Anda pada dimensi ${strongText} sebagai pendorong utama dalam membangun atmosfer belajar yang inspiratif dan berfokus pada perkembangan murid.`;
    growthReflection = `Sadarilah bahwa tantangan pada dimensi ${weakText} bukanlah batas kemampuan Anda sebagai pendidik, melainkan ruang untuk bereksperimen dengan strategi pengajaran baru dan mengasah kompetensi secara berkelanjutan.`;

  } else if (isTendik) {
    baseText = `Hasil sintesis menyeluruh Tahap 1, 2, dan 3 menunjukkan profil ${finalMindset} dalam pelayanan kependidikan. Pilar utama profesionalisme Anda didukung secara kuat oleh dimensi ${strongText}, memampukan Anda menjaga ketertiban operasional dan kualitas administrasi sekolah. Untuk meningkatkan efisiensi tata kelola serta adaptabilitas birokrasi sekolah, area intervensi prioritas yang perlu dikembangkan adalah dimensi ${weakText}. Secara neurobiologis, melatih dimensi intervensi ini akan memperkuat fleksibilitas mental, daya adaptasi teknologi, serta efikasi kerja staf kependidikan.`;

    recommendations = [
      `Optimalkan alur administrasi dan penyederhanaan layanan sekolah dengan berfokus pada area pembenahan dimensi ${topWeakName}.`,
      `Ikuti program pengembangan staf internal (In-House Training) untuk mengasah fleksibilitas kerja dan adopsi aplikasi sekolah modern.`,
      `Tingkatkan komunikasi dan kerja sama inter-unit guna menjamin akuntabilitas serta kenyamanan pelayanan bagi seluruh warga sekolah.`
    ];

    strengthReflection = `Jadikan keunggulan pada dimensi ${strongText} sebagai aset profesional dalam menjaga mutu pelayanan publik dan efisiensi tata kelola sekolah.`;
    growthReflection = `Refleksikan bahwa kendala pada dimensi ${weakText} merupakan kesempatan berharga untuk mempelajari prosedur atau teknologi baru yang membuat pekerjaan Anda lebih efektif.`;

  } else if (isSiswa) {
    baseText = `Berdasarkan hasil pemetaan objektif Tahap 1, 2, dan 3, kamu memiliki profil ${finalMindset} sebagai pembelajar. Keunggulan diri terbaikmu terlihat jelas pada dimensi ${strongText}, yang membantumu tetap bersemangat dalam menuntut ilmu dan berinteraksi di sekolah. Agar prestasi akademik dan karakter diri berkembang semakin optimal, area yang perlu kamu fokuskan untuk latihan dan pendampingan adalah dimensi ${weakText}. Melatih area intervensi ini secara konsisten akan merangsang kemampuan otakmu untuk terus tumbuh, fleksibel, dan pantang menyerah saat menghadapi pelajaran yang sulit.`;

    recommendations = [
      `Jadikan setiap kesulitan tugas atau nilai ulangan yang belum maksimal sebagai petunjuk area yang perlu kamu pelajari kembali (Growth Reflection).`,
      `Bentuk kelompok belajar bersama teman sebaya untuk mengasah ketangguhan dan pemahaman pada dimensi ${topWeakName}.`,
      `Aktif berkonsultasi dengan Guru Mata Pelajaran atau Guru BK dalam menyusun jadwal dan strategi belajar mandiri yang efektif.`
    ];

    strengthReflection = `Gunakan keunggulanmu pada dimensi ${strongText} sebagai modal rasa percaya diri saat menghadapi tugas-tugas sekolah dan kegiatan organisasi.`;
    growthReflection = `Ingatlah bahwa belum mahir pada dimensi ${weakText} bukan berarti kamu tidak pintar. Otakmu seperti otot yang akan semakin kuat setiap kali kamu terus berlatih dan pantang menyerah!`;

  } else {
    baseText = `Sintesis objektif dari instrumen Tahap 1, 2, dan 3 menghasilkan diagnosis profil ${finalMindset}. Keunggulan dominan Anda tercermin pada dimensi ${strongText}, sedangkan fokus area intervensi pengembangan diri berada pada dimensi ${weakText}. Pendekatan terintegrasi ini memberikan landasan ilmiah yang presisi untuk tindak lanjut pembinaan dan pengembangan potensi.`;

    recommendations = [
      `Lakukan refleksi diri berkala untuk mengevaluasi capaian kinerja dan hambatan pada dimensi ${topWeakName}.`,
      `Manfaatkan dimensi ${topStrongName} sebagai penggerak utama dalam kepemimpinan dan kolaborasi kerja.`,
      `Agendakan sesi coaching atau tindak lanjut pendampingan guna menyusun langkah taktis pengembangan diri.`
    ];

    strengthReflection = `Gunakan dimensi ${strongText} sebagai daya ungkit utama dalam memimpin dan berkolaborasi.`;
    growthReflection = `Pandanglah dimensi ${weakText} sebagai fokus area pengembangan yang siap ditumbuhkan melalui komitmen dan strategi yang tepat.`;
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


