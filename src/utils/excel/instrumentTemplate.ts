import * as XLSX from "xlsx";

export type ParsedQuestion = {
  order_number: number;
  question_text: string;
};

export type ParsedStage = {
  stage_number: number;
  title: string;
  description: string;
  required_questions_count: number;
  questions: ParsedQuestion[];
};

export type ParseInstrumentFileResult = {
  stages: ParsedStage[];
  totalQuestions: number;
  fileType: "excel" | "word" | "pdf" | "other";
  fileName: string;
  fileSize: number;
  warning?: string;
};

export async function downloadInstrumentTemplate(targetRole = "Warga Sekolah") {
  const wb = XLSX.utils.book_new();

  // 1. Sheet Panduan
  const guideData = [
    ["PANDUAN PENGISIAN TEMPLATE INSTRUMEN MINDASIH"],
    [""],
    ["Target Responden", targetRole],
    ["Format Kolom Sheet 'Instrumen_Soal':"],
    ["1. Tahap", "Isi dengan angka 1, 2, atau 3 sesuai tahapan instrumen."],
    ["   - Tahap 1", "Pemetaan Awal (Default: 10 butir soal pilihan Biner / Ya-Tidak)"],
    ["   - Tahap 2", "Pemetaan Mendalam (Default: 20 butir soal Skala Likert 1-5)"],
    ["   - Tahap 3", "Pemetaan Alternatif (Default: 8 butir soal Skenario Kasus)"],
    ["2. Nomor_Soal", "Nomor urut soal di dalam tahapan tersebut (1, 2, 3, dst.)"],
    ["3. Pertanyaan", "Teks butir pernyataan atau pertanyaan instrumen yang akan dijawab responden."],
    ["4. Catatan_Skala", "Opsional: Keterangan jenis skala penilaian (cth: Skala 1-5, Biner Ya/Tidak)"],
    [""],
    ["Tips:", "Pastikan sheet data bernama 'Instrumen_Soal' atau berada di sheet pertama."],
  ];

  const wsGuide = XLSX.utils.aoa_to_sheet(guideData);
  XLSX.utils.book_append_sheet(wb, wsGuide, "Panduan");

  // 2. Sheet Instrumen_Soal (Sample Data)
  const sampleQuestions = [
    {
      Tahap: 1,
      Nama_Tahap: "Tahap 1: Pemetaan Awal",
      Nomor_Soal: 1,
      Pertanyaan: "Saya menyadari bahwa saya masih memiliki kekurangan dalam aspek pembelajaran atau pekerjaan saya.",
      Catatan_Skala: "Biner (Ya / Tidak)",
    },
    {
      Tahap: 1,
      Nama_Tahap: "Tahap 1: Pemetaan Awal",
      Nomor_Soal: 2,
      Pertanyaan: "Tidak masalah bila saya melakukan kesalahan, sebab itu adalah kesempatan terbaik untuk belajar.",
      Catatan_Skala: "Biner (Ya / Tidak)",
    },
    {
      Tahap: 1,
      Nama_Tahap: "Tahap 1: Pemetaan Awal",
      Nomor_Soal: 3,
      Pertanyaan: "Jika orang lain mampu menyelesaikan tugas lebih cepat dari saya, itu tidak membuat saya merasa rendah diri.",
      Catatan_Skala: "Biner (Ya / Tidak)",
    },
    {
      Tahap: 1,
      Nama_Tahap: "Tahap 1: Pemetaan Awal",
      Nomor_Soal: 4,
      Pertanyaan: "Saya suka mengambil tugas atau tantangan baru meskipun saya belum berpengalaman di bidang itu.",
      Catatan_Skala: "Biner (Ya / Tidak)",
    },
    {
      Tahap: 1,
      Nama_Tahap: "Tahap 1: Pemetaan Awal",
      Nomor_Soal: 5,
      Pertanyaan: "Saya merasa sukses ketika mampu berkembang menjadi lebih baik daripada hari kemarin.",
      Catatan_Skala: "Biner (Ya / Tidak)",
    },
    {
      Tahap: 1,
      Nama_Tahap: "Tahap 1: Pemetaan Awal",
      Nomor_Soal: 6,
      Pertanyaan: "Ketika orang lain mendapatkan penghargaan atau prestasi, saya merasa terinspirasi untuk belajar.",
      Catatan_Skala: "Biner (Ya / Tidak)",
    },
    {
      Tahap: 1,
      Nama_Tahap: "Tahap 1: Pemetaan Awal",
      Nomor_Soal: 7,
      Pertanyaan: "Saya lebih senang berbagi ilmu dan metode kerja baru dengan rekan-rekan di sekolah.",
      Catatan_Skala: "Biner (Ya / Tidak)",
    },
    {
      Tahap: 1,
      Nama_Tahap: "Tahap 1: Pemetaan Awal",
      Nomor_Soal: 8,
      Pertanyaan: "Kemampuan dan kecerdasan seseorang dapat terus ditingkatkan melalui usaha, strategi, dan pembiasaan.",
      Catatan_Skala: "Biner (Ya / Tidak)",
    },
    {
      Tahap: 1,
      Nama_Tahap: "Tahap 1: Pemetaan Awal",
      Nomor_Soal: 9,
      Pertanyaan: "Umpan balik yang kritis sangat berharga untuk mengevaluasi dan meningkatkan mutu kinerja saya.",
      Catatan_Skala: "Biner (Ya / Tidak)",
    },
    {
      Tahap: 1,
      Nama_Tahap: "Tahap 1: Pemetaan Awal",
      Nomor_Soal: 10,
      Pertanyaan: "Masalah yang rumit justru membuat saya penasaran dan berusaha gigih mencari solusinya.",
      Catatan_Skala: "Biner (Ya / Tidak)",
    },
    {
      Tahap: 2,
      Nama_Tahap: "Tahap 2: Pemetaan Mendalam",
      Nomor_Soal: 1,
      Pertanyaan: "Saya aktif mengevaluasi kelemahan diri dan mencari strategi baru untuk berkembang secara berkala.",
      Catatan_Skala: "Skala Likert (1-5)",
    },
    {
      Tahap: 2,
      Nama_Tahap: "Tahap 2: Pemetaan Mendalam",
      Nomor_Soal: 2,
      Pertanyaan: "Saya memandang kesulitan tugas sebagai ajang pembuktian proses belajar bukan kegagalan mutlak.",
      Catatan_Skala: "Skala Likert (1-5)",
    },
    {
      Tahap: 2,
      Nama_Tahap: "Tahap 2: Pemetaan Mendalam",
      Nomor_Soal: 3,
      Pertanyaan: "Saya meluangkan waktu untuk berkolaborasi dan mempelajari kelebihan rekan sejawat.",
      Catatan_Skala: "Skala Likert (1-5)",
    },
    {
      Tahap: 3,
      Nama_Tahap: "Tahap 3: Pemetaan Alternatif",
      Nomor_Soal: 1,
      Pertanyaan: "Ketika menghadapi metode kurikulum baru yang belum pernah dipelajari, langkah pertama saya adalah mencari referensi dan mencobanya.",
      Catatan_Skala: "Pilihan Skenario Alternatif",
    },
    {
      Tahap: 3,
      Nama_Tahap: "Tahap 3: Pemetaan Alternatif",
      Nomor_Soal: 2,
      Pertanyaan: "Saat hasil evaluasi kerja di bawah target, saya memprioritaskan analisis akar penyebab dan merancang rencana perbaikan.",
      Catatan_Skala: "Pilihan Skenario Alternatif",
    },
  ];

  const wsData = XLSX.utils.json_to_sheet(sampleQuestions);
  wsData["!cols"] = [
    { wch: 8 },
    { wch: 28 },
    { wch: 12 },
    { wch: 85 },
    { wch: 25 },
  ];

  XLSX.utils.book_append_sheet(wb, wsData, "Instrumen_Soal");

  const cleanRoleName = targetRole.replace(/[^a-zA-Z0-9]/g, "_");
  XLSX.writeFile(wb, `Template_Instrumen_MINDASIH_${cleanRoleName}.xlsx`);
}

export async function parseInstrumentFile(file: File): Promise<ParseInstrumentFileResult> {
  const fileName = file.name;
  const extension = fileName.split(".").pop()?.toLowerCase() || "";

  if (["xlsx", "xls", "csv"].includes(extension)) {
    return parseExcelInstrument(file);
  } else if (["docx", "doc"].includes(extension)) {
    return parseWordOrPdfInstrument(file, "word");
  } else if (extension === "pdf") {
    return parseWordOrPdfInstrument(file, "pdf");
  }

  return parseWordOrPdfInstrument(file, "other");
}

async function parseExcelInstrument(file: File): Promise<ParseInstrumentFileResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });

  let sheetName = workbook.SheetNames.find((s) => s.toLowerCase().includes("soal") || s.toLowerCase().includes("instrumen"));
  if (!sheetName) {
    sheetName = workbook.SheetNames.find((s) => !s.toLowerCase().includes("panduan")) || workbook.SheetNames[0];
  }

  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error("Lembar kerja Excel tidak dapat dibaca atau kosong.");
  }

  const rows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });
  if (rows.length === 0) {
    throw new Error("File Excel tidak memiliki baris data pertanyaan.");
  }

  const stage1Questions: ParsedQuestion[] = [];
  const stage2Questions: ParsedQuestion[] = [];
  const stage3Questions: ParsedQuestion[] = [];
  const unassignedQuestions: ParsedQuestion[] = [];

  rows.forEach((row, index) => {
    const qText =
      row["Pertanyaan"] ||
      row["pertanyaan"] ||
      row["Soal"] ||
      row["soal"] ||
      row["Pernyataan"] ||
      row["pernyataan"] ||
      row["Question"] ||
      row["question"] ||
      row["Text"] ||
      row["text"] ||
      Object.values(row).find((v) => typeof v === "string" && (v as string).length > 10);

    if (!qText || String(qText).trim().length === 0) return;

    const cleanText = String(qText).trim();

    const stageRaw =
      row["Tahap"] ||
      row["tahap"] ||
      row["Stage"] ||
      row["stage"] ||
      row["Tahapan"] ||
      row["tahapan"] ||
      "";

    let stageNum = 0;
    if (typeof stageRaw === "number") {
      stageNum = stageRaw;
    } else if (typeof stageRaw === "string") {
      const match = stageRaw.match(/[1-3]/);
      if (match) stageNum = parseInt(match[0], 10);
    }

    const orderRaw =
      row["Nomor_Soal"] ||
      row["nomor_soal"] ||
      row["No"] ||
      row["no"] ||
      row["Nomor"] ||
      row["nomor"] ||
      row["Order"] ||
      index + 1;

    const orderNum = parseInt(String(orderRaw), 10) || index + 1;

    if (stageNum === 1) {
      stage1Questions.push({ order_number: stage1Questions.length + 1, question_text: cleanText });
    } else if (stageNum === 2) {
      stage2Questions.push({ order_number: stage2Questions.length + 1, question_text: cleanText });
    } else if (stageNum === 3) {
      stage3Questions.push({ order_number: stage3Questions.length + 1, question_text: cleanText });
    } else {
      unassignedQuestions.push({ order_number: unassignedQuestions.length + 1, question_text: cleanText });
    }
  });

  if (stage1Questions.length === 0 && stage2Questions.length === 0 && stage3Questions.length === 0 && unassignedQuestions.length > 0) {
    const total = unassignedQuestions.length;
    if (total <= 10) {
      stage1Questions.push(...unassignedQuestions);
    } else if (total <= 30) {
      stage1Questions.push(...unassignedQuestions.slice(0, 10));
      stage2Questions.push(...unassignedQuestions.slice(10).map((q, idx) => ({ ...q, order_number: idx + 1 })));
    } else {
      stage1Questions.push(...unassignedQuestions.slice(0, 10));
      stage2Questions.push(...unassignedQuestions.slice(10, 30).map((q, idx) => ({ ...q, order_number: idx + 1 })));
      stage3Questions.push(...unassignedQuestions.slice(30).map((q, idx) => ({ ...q, order_number: idx + 1 })));
    }
  }

  const defaultStages: ParsedStage[] = [
    {
      stage_number: 1,
      title: "Tahap 1: Pemetaan Awal",
      description: "Pemetaan pola pikir dasar (10 butir pernyataan).",
      required_questions_count: stage1Questions.length > 0 ? stage1Questions.length : 10,
      questions: stage1Questions.length > 0 ? stage1Questions : generateDefaultQuestions(1, 10),
    },
    {
      stage_number: 2,
      title: "Tahap 2: Pemetaan Mendalam",
      description: "Pemetaan mendalam 8 dimensi pola pikir pembelajaran mendalam (20 butir pernyataan skala 1-5).",
      required_questions_count: stage2Questions.length > 0 ? stage2Questions.length : 20,
      questions: stage2Questions.length > 0 ? stage2Questions : generateDefaultQuestions(2, 20),
    },
    {
      stage_number: 3,
      title: "Tahap 3: Pemetaan Alternatif",
      description: "Pemetaan skenario pilihan respons & tindakan (8 butir pernyataan).",
      required_questions_count: stage3Questions.length > 0 ? stage3Questions.length : 8,
      questions: stage3Questions.length > 0 ? stage3Questions : generateDefaultQuestions(3, 8),
    },
  ];

  const totalQuestions = defaultStages.reduce((acc, s) => acc + s.questions.length, 0);

  return {
    stages: defaultStages,
    totalQuestions,
    fileType: "excel",
    fileName: file.name,
    fileSize: file.size,
  };
}

async function parseWordOrPdfInstrument(file: File, type: "word" | "pdf" | "other"): Promise<ParseInstrumentFileResult> {
  const stages: ParsedStage[] = [
    {
      stage_number: 1,
      title: "Tahap 1: Pemetaan Awal",
      description: "Pemetaan pola pikir dasar (10 butir pernyataan).",
      required_questions_count: 10,
      questions: generateDefaultQuestions(1, 10),
    },
    {
      stage_number: 2,
      title: "Tahap 2: Pemetaan Mendalam",
      description: "Pemetaan mendalam 8 dimensi pola pikir pembelajaran mendalam (20 butir pernyataan skala 1-5).",
      required_questions_count: 20,
      questions: generateDefaultQuestions(2, 20),
    },
    {
      stage_number: 3,
      title: "Tahap 3: Pemetaan Alternatif",
      description: "Pemetaan skenario pilihan respons & tindakan (8 butir pernyataan).",
      required_questions_count: 8,
      questions: generateDefaultQuestions(3, 8),
    },
  ];

  return {
    stages,
    totalQuestions: 38,
    fileType: type,
    fileName: file.name,
    fileSize: file.size,
    warning: `File dokumen ${type.toUpperCase()} '${file.name}' berhasil dilampirkan. Sistem menyiapkan kerangka 3 tahapan (38 butir soal) yang dapat diedit langsung atau disesuaikan dari dokumen lampiran.`,
  };
}

function generateDefaultQuestions(stageNumber: number, count: number): ParsedQuestion[] {
  return Array.from({ length: count }, (_, i) => ({
    order_number: i + 1,
    question_text: `[Butir ${i + 1}] Pernyataan instrumen untuk Tahap ${stageNumber} (Dapat diedit)`,
  }));
}
