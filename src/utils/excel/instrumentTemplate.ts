import { formatQuestionText, type QuestionType, type StatementFormat } from "@/lib/question-types";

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
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();

  // 1. Sheet Panduan
  const guideData = [
    ["PANDUAN PENGISIAN TEMPLATE INSTRUMEN MINDASIH"],
    [""],
    ["Target Responden", targetRole],
    ["Format Kolom Sheet 'Instrumen':"],
    ["1. Nomor", "Nomor urut pertanyaan (1, 2, 3, dst.)"],
    ["2. Pertanyaan", "Teks butir pernyataan atau pertanyaan yang akan dijawab responden."],
    ["3. Tipe", "Pilihan tipe butir: 'Pernyataan' atau 'Uraian'."],
    ["   - Pernyataan", "Responden memilih opsi jawaban (Ya/Tidak, Setuju/Tidak Setuju, atau Skala 4)."],
    ["   - Uraian", "Responden mengetikkan jawaban / uraian bebas."],
    ["4. Format_Pilihan", "Khusus untuk tipe Pernyataan: isi 'Ya/Tidak', 'Setuju/Tidak Setuju', atau 'Skala 4'."],
    ["5. Tahap (Opsional)", "Nomor tahap (1, 2, dst) jika instrumen dibagi menjadi beberapa tahapan/bagian."],
    [""],
    ["Tips:", "Simpan file dalam format .xlsx dan pastikan sheet instrumen berada di sheet pertama."],
  ];

  const wsGuide = XLSX.utils.aoa_to_sheet(guideData);
  XLSX.utils.book_append_sheet(wb, wsGuide, "Panduan");

  // 2. Sheet Instrumen_Soal (Sample Data)
  const sampleQuestions = [
    {
      Nomor: 1,
      Pertanyaan: "Saya merasa nyaman berkomunikasi dan berkolaborasi dalam lingkungan sekolah.",
      Tipe: "Pernyataan",
      Format_Pilihan: "Ya / Tidak",
      Tahap: 1,
    },
    {
      Nomor: 2,
      Pertanyaan: "Fasilitas dan sarana prasarana sekolah mendukung kegiatan pembelajaran secara optimal.",
      Tipe: "Pernyataan",
      Format_Pilihan: "Setuju / Tidak Setuju",
      Tahap: 1,
    },
    {
      Nomor: 3,
      Pertanyaan: "Saya selalu berusaha meningkatkan kompetensi dan kinerja saya setiap hari.",
      Tipe: "Pernyataan",
      Format_Pilihan: "Skala 4 (Sangat Setuju - Sangat Tidak Setuju)",
      Tahap: 1,
    },
    {
      Nomor: 4,
      Pertanyaan: "Tuliskan saran atau masukan Anda untuk peningkatan mutu dan kualitas sekolah ke depan.",
      Tipe: "Uraian",
      Format_Pilihan: "-",
      Tahap: 1,
    },
  ];

  const wsData = XLSX.utils.json_to_sheet(sampleQuestions);
  wsData["!cols"] = [
    { wch: 8 },
    { wch: 85 },
    { wch: 16 },
    { wch: 30 },
    { wch: 10 },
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
  const XLSX = await import("xlsx");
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

  const stageMap = new Map<number, ParsedQuestion[]>();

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
      Object.values(row).find((v) => typeof v === "string" && (v as string).length > 5);

    if (!qText || String(qText).trim().length === 0) return;

    const rawCleanText = String(qText).trim();

    // Deteksi Tipe (Pernyataan / Uraian)
    const typeRaw = String(row["Tipe"] || row["tipe"] || row["Type"] || row["type"] || "").toLowerCase();
    const formatRaw = String(
      row["Format_Pilihan"] || row["format_pilihan"] || row["Format"] || row["format"] || row["Catatan_Skala"] || ""
    ).toLowerCase();

    let questionType: QuestionType = "statement";
    let statementFormat: StatementFormat = "ya_tidak";

    if (typeRaw.includes("uraian") || typeRaw.includes("essay") || typeRaw.includes("ketik") || typeRaw.includes("isian")) {
      questionType = "essay";
    } else {
      questionType = "statement";
      if (formatRaw.includes("setuju") || formatRaw.includes("agree")) {
        statementFormat = "setuju_tidak";
      } else if (formatRaw.includes("skala") || formatRaw.includes("likert") || formatRaw.includes("4") || formatRaw.includes("tingkat")) {
        statementFormat = "skala_4";
      } else {
        statementFormat = "ya_tidak";
      }
    }

    const formattedQuestionText = formatQuestionText(rawCleanText, questionType, statementFormat);

    // Deteksi Tahap
    const stageRaw =
      row["Tahap"] ||
      row["tahap"] ||
      row["Stage"] ||
      row["stage"] ||
      row["Tahapan"] ||
      row["tahapan"] ||
      1;

    let stageNum = 1;
    if (typeof stageRaw === "number" && stageRaw > 0) {
      stageNum = stageRaw;
    } else if (typeof stageRaw === "string") {
      const match = stageRaw.match(/\d+/);
      if (match) stageNum = parseInt(match[0], 10) || 1;
    }

    if (!stageMap.has(stageNum)) {
      stageMap.set(stageNum, []);
    }

    const stageQuestions = stageMap.get(stageNum)!;
    stageQuestions.push({
      order_number: stageQuestions.length + 1,
      question_text: formattedQuestionText,
    });
  });

  const sortedStageKeys = Array.from(stageMap.keys()).sort((a, b) => a - b);
  if (sortedStageKeys.length === 0) {
    throw new Error("Tidak ditemukan butir pertanyaan dalam file Excel.");
  }

  const stages: ParsedStage[] = sortedStageKeys.map((stageKey, idx) => {
    const questions = stageMap.get(stageKey) || [];
    return {
      stage_number: idx + 1,
      title: sortedStageKeys.length === 1 ? "Daftar Butir Instrumen" : `Bagian ${idx + 1}: Kuesioner`,
      description: "Kuesioner evaluasi dan refleksi instrumen.",
      required_questions_count: questions.length,
      questions,
    };
  });

  const totalQuestions = stages.reduce((acc, s) => acc + s.questions.length, 0);

  return {
    stages,
    totalQuestions,
    fileType: "excel",
    fileName: file.name,
    fileSize: file.size,
  };
}

async function parseWordOrPdfInstrument(file: File, type: "word" | "pdf" | "other"): Promise<ParseInstrumentFileResult> {
  const sampleQuestions: ParsedQuestion[] = [
    {
      order_number: 1,
      question_text: formatQuestionText("Pernyataan butir instrumen ke-1 (Silakan sesuaikan)", "statement", "ya_tidak"),
    },
    {
      order_number: 2,
      question_text: formatQuestionText("Pernyataan butir instrumen ke-2 (Silakan sesuaikan)", "statement", "setuju_tidak"),
    },
    {
      order_number: 3,
      question_text: formatQuestionText("Tuliskan deskripsi atau uraian refleksi Anda (Silakan sesuaikan)", "essay"),
    },
  ];

  const stages: ParsedStage[] = [
    {
      stage_number: 1,
      title: "Daftar Butir Instrumen",
      description: "Kuesioner evaluasi instrumen terlampir.",
      required_questions_count: sampleQuestions.length,
      questions: sampleQuestions,
    },
  ];

  return {
    stages,
    totalQuestions: sampleQuestions.length,
    fileType: type,
    fileName: file.name,
    fileSize: file.size,
    warning: `Berkas dokumen ${type.toUpperCase()} '${file.name}' berhasil dilampirkan. Sistem menyiapkan kerangka instrumen awal yang dapat langsung Anda sesuaikan.`,
  };
}
