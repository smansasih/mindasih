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

  // Konversi skor ke skala 100 agar seimbang di Radar Chart, ditambahkan terjemahan B. Indo
  const radarData: DimensionData[] = [
    { subject: "Growth (Orientasi Berkembang)", A: Math.round((d1 / 9) * 100), fullMark: 100 },
    { subject: "Agility (Ketangkasan Belajar)", A: Math.round((d2 / 6) * 100), fullMark: 100 },
    { subject: "Efficacy (Keyakinan Diri)", A: Math.round((d3 / 9) * 100), fullMark: 100 },
    { subject: "Motivation (Motivasi Prestasi)", A: Math.round((d4 / 9) * 100), fullMark: 100 },
    { subject: "Resilience (Ketangguhan/Grit)", A: Math.round((d5 / 9) * 100), fullMark: 100 },
    { subject: "Collaboration (Kolaborasi)", A: Math.round((d6 / 6) * 100), fullMark: 100 },
    { subject: "Innovation (Inovasi & Kreativitas)", A: Math.round((d7 / 6) * 100), fullMark: 100 },
    { subject: "Integrity (Integritas & Tanggung Jawab)", A: Math.round((d8 / 6) * 100), fullMark: 100 }
  ];

  let category: Stage2Category = null;
  let categoryName = "";

  if (totalScore >= 0 && totalScore <= 20) {
    category = "F";
    categoryName = "Pola Pikir Tetap (Fixed Mindset)";
  } else if (totalScore >= 21 && totalScore <= 33) {
    category = "FG";
    categoryName = "Pola Pikir Campuran Dominan Tetap (Fixed-Growth Mindset)";
  } else if (totalScore >= 34 && totalScore <= 44) {
    category = "GF";
    categoryName = "Pola Pikir Campuran Dominan Bertumbuh (Growth-Fixed Mindset)";
  } else if (totalScore >= 45 && totalScore <= 60) {
    category = "G";
    categoryName = "Pola Pikir Bertumbuh (Growth Mindset)";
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
};

/**
 * Merumuskan Kesimpulan Kumulatif dari Tahap 1, 2, dan 3.
 */
export function calculateCumulative(s1: Stage1Result, s2: Stage2Result | null, s3: Stage3Result, roleName: string = ""): CumulativeResult | null {
  if (!s1 || !s2 || !s3) return null; // Hanya tampil jika ketiga tahap selesai

  // Hitung dominasi mindset
  let growthPoints = 0;
  let fixedPoints = 0;

  // Evaluasi Tahap 1
  if (s1 === "PPB") growthPoints += 1;
  else if (s1 === "PPT") fixedPoints += 1;
  else { growthPoints += 0.5; fixedPoints += 0.5; }

  // Evaluasi Tahap 3
  if (s3 === "PPB") growthPoints += 1;
  else if (s3 === "PPT") fixedPoints += 1;
  else { growthPoints += 0.5; fixedPoints += 0.5; }

  // Evaluasi Tahap 2 (Bobot lebih besar karena 20 soal komprehensif)
  if (s2.category === "G") growthPoints += 2;
  else if (s2.category === "GF") { growthPoints += 1.2; fixedPoints += 0.8; }
  else if (s2.category === "FG") { fixedPoints += 1.2; growthPoints += 0.8; }
  else if (s2.category === "F") fixedPoints += 2;

  let finalMindset = "Campuran";
  let scientificData = "";

  const isGuru = roleName.toLowerCase().includes("guru") || roleName.toLowerCase().includes("teacher");
  const isTendik = roleName.toLowerCase().includes("tenaga kependidikan") || roleName.toLowerCase().includes("tendik") || roleName.toLowerCase().includes("staff");
  const isSiswa = roleName.toLowerCase().includes("siswa") || roleName.toLowerCase().includes("student");

  if (growthPoints >= 3) {
    finalMindset = "Pola Pikir Bertumbuh (Growth Mindset)";
    
    if (isGuru) {
      scientificData = "Menurut penelitian Dr. Carol Dweck (Stanford University), individu dengan Growth Mindset meyakini kecerdasan dan kemampuan dapat dikembangkan. Sebagai Guru, pola pikir ini sangat ideal karena Anda secara neurobiologis akan terus mencari strategi pengajaran baru saat siswa kesulitan, menjadi fasilitator yang tangguh, dan menjadi teladan pembelajaran sepanjang hayat bagi murid Anda. Anda melihat kegagalan metodologi sebagai umpan balik (feedback) berharga, bukan ancaman.";
    } else if (isTendik) {
      scientificData = "Individu dengan Growth Mindset meyakini kemampuan adaptasi dapat terus dikembangkan. Sebagai Tenaga Kependidikan, hal ini memampukan Anda untuk selalu proaktif menyesuaikan diri dengan teknologi administrasi baru, mencari solusi efisien untuk birokrasi sekolah, dan memberikan pelayanan prima terlepas dari berbagai rintangan sistemik. Otak Anda secara tangkas membentuk koneksi baru untuk mengatasi tantangan prosedural.";
    } else if (isSiswa) {
      scientificData = "Sebagai Siswa, Growth Mindset adalah modal terbaik meraih kesuksesan akademis maupun karakter. Secara sains, sel-sel saraf (neuron) Anda akan menyala terang dan membentuk koneksi baru (neuroplastisitas) setiap Anda menghadapi tantangan berat. Anda tidak mudah putus asa saat mendapat nilai kurang memuaskan, melainkan menjadikannya evaluasi untuk belajar lebih keras dengan strategi baru. Anda menyadari bahwa kecerdasan ibarat otot yang harus dilatih.";
    } else {
      scientificData = "Menurut penelitian Dr. Carol Dweck, individu dengan Growth Mindset meyakini kecerdasan dapat dikembangkan melalui strategi dan kerja keras. Anda memandang kegagalan sebagai batu loncatan dan umpan balik (feedback) berharga untuk belajar. Otak Anda memiliki neuroplastisitas (kemampuan otak membentuk koneksi baru) yang tinggi saat merespons tantangan, sehingga Anda dapat terus beradaptasi dengan baik.";
    }
    
  } else if (fixedPoints >= 3) {
    finalMindset = "Pola Pikir Tetap (Fixed Mindset)";

    if (isGuru) {
      scientificData = "Berdasarkan kerangka teori Dweck, individu dengan Fixed Mindset cenderung meyakini kapasitas intelektual adalah bawaan statis. Sebagai Guru, ini dapat menjadi hambatan serius: Anda mungkin cepat menyerah pada siswa yang dianggap 'lambat', kurang inovatif memvariasikan metode mengajar, dan merasa terancam (defensif) oleh masukan dari rekan sejawat. Sangat disarankan untuk mengevaluasi ulang pendekatan Anda dengan menyadari bahwa kapasitas otak setiap murid dapat terus dikembangkan.";
    } else if (isTendik) {
      scientificData = "Pola pikir Fixed Mindset membuat seseorang percaya bahwa kemampuan dasar tidak bisa diubah. Sebagai Tenaga Kependidikan, ini menghambat fleksibilitas Anda saat sekolah menuntut prosedur operasional (SOP) atau teknologi baru. Anda cenderung menyukai rutinitas aman dan menghindari tugas yang mewajibkan Anda mempelajari keterampilan baru dari nol. Anda perlu merelaksasikan batasan diri untuk berani menerima perubahan.";
    } else if (isSiswa) {
      scientificData = "Secara neurosains, Fixed Mindset membuat otak Anda kurang merespons saat terjadi kesalahan, sehingga peluang perbaikan hilang. Sebagai Siswa, pola pikir ini sangat berisiko karena Anda cenderung menghindari mata pelajaran sulit agar tidak terlihat 'bodoh', memilih jalan pintas (seperti mencontek) demi nilai instan, dan mudah hancur semangatnya saat gagal. Mulailah berlatih menghargai 'proses' belajar lebih dari sekadar 'hasil' nilai akhir.";
    } else {
      scientificData = "Berdasarkan kerangka teori Dweck, Fixed Mindset memicu keyakinan bahwa kecerdasan dan bakat adalah statis. Hal ini sering membuat seseorang menghindari tantangan agar tidak terlihat gagal. Secara neurosains, pola pikir ini membatasi otak merespons kesalahan secara mendalam (gelombang otak menunjukkan aktivitas rendah saat membuat kesalahan), sehingga peluang pembelajaran menjadi kurang optimal.";
    }
    
  } else {
    finalMindset = "Pola Pikir Campuran (Mixed Mindset)";

    if (isGuru) {
      scientificData = "Anda memiliki Mixed Mindset. Di satu sisi, Anda inovatif dan berkembang pada materi ajar yang Anda kuasai (Growth). Di sisi lain, Anda mungkin merasa buntu dan defensif saat menghadapi kurikulum baru atau siswa dengan kendala khusus (Fixed). Mengidentifikasi pemicu (trigger) munculnya pola pikir tetap—kapan Anda merasa terancam—adalah kunci saintifik bagi profesionalitas pengajaran Anda.";
    } else if (isTendik) {
      scientificData = "Dalam teori Dweck, profil Mixed Mindset menandakan bahwa Anda adaptif di area tertentu, namun stagnan di area lain. Sebagai Tenaga Kependidikan, Anda mungkin sangat sigap pada beban kerja harian yang biasa Anda kerjakan, namun tiba-tiba merasa pasrah atau menghindar ketika dihadapkan pada tugas yang sistemnya sama sekali baru. Sadari transisi ini untuk mulai merespons tugas baru secara lebih bertumbuh.";
    } else if (isSiswa) {
      scientificData = "Tidak ada individu yang 100% ekstrem. Anda memiliki Mixed Mindset. Sebagai Siswa, Anda mungkin pantang menyerah luar biasa di mata pelajaran atau ekstrakurikuler favorit Anda (Growth), namun Anda sangat mudah pasrah (bahkan sebelum mencoba) pada pelajaran yang Anda anggap sulit, misal Matematika (Fixed). Tantangan saintifik Anda adalah membawa semangat juang dari zona nyaman Anda ke zona yang selama ini Anda hindari.";
    } else {
      scientificData = "Dalam teori perkembangan pola pikir, Anda berada pada spektrum Mixed Mindset. Anda adaptif (Growth) di beberapa konteks, sementara di area spesifik lain Anda masih bersikap tertutup (Fixed). Kesadaran (awareness) tingkat tinggi terhadap kapan rasa tidak nyaman (Fixed Mindset) itu muncul adalah kunci ilmiah untuk mengkalibrasi ulang sirkuit saraf otak Anda menuju pribadi yang sepenuhnya bertumbuh.";
    }
  }

  return {
    finalMindset,
    scientificData
  };
}
