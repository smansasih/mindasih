export type QuestionType = "statement" | "essay";
export type StatementFormat = "ya_tidak" | "setuju_tidak" | "skala_4" | "default";

export type ParsedQuestionInfo = {
  cleanText: string;
  type: QuestionType;
  statementFormat: StatementFormat;
  options?: Array<{ label: string; value: number }>;
};

/**
 * Mem-parsing teks butir pertanyaan untuk mengekstrak tipe dan format opsinya.
 */
export function parseQuestionInfo(
  rawText: string,
  stageNumber?: number
): ParsedQuestionInfo {
  let text = (rawText || "").trim();
  let type: QuestionType = "statement";
  let statementFormat: StatementFormat = "default";

  if (text.startsWith("[TIPE:URAIAN]") || text.startsWith("[URAIAN]")) {
    type = "essay";
    text = text.replace(/^\[TIPE:URAIAN\]\s*/i, "").replace(/^\[URAIAN\]\s*/i, "").trim();
  } else if (text.startsWith("[TIPE:PERNYATAAN:YA_TIDAK]") || text.startsWith("[YA_TIDAK]")) {
    type = "statement";
    statementFormat = "ya_tidak";
    text = text.replace(/^\[TIPE:PERNYATAAN:YA_TIDAK\]\s*/i, "").replace(/^\[YA_TIDAK\]\s*/i, "").trim();
  } else if (text.startsWith("[TIPE:PERNYATAAN:SETUJU_TIDAK]") || text.startsWith("[SETUJU_TIDAK_SETUJU]")) {
    type = "statement";
    statementFormat = "setuju_tidak";
    text = text.replace(/^\[TIPE:PERNYATAAN:SETUJU_TIDAK\]\s*/i, "").replace(/^\[SETUJU_TIDAK_SETUJU\]\s*/i, "").trim();
  } else if (text.startsWith("[TIPE:PERNYATAAN:SKALA_4]") || text.startsWith("[SKALA_4]")) {
    type = "statement";
    statementFormat = "skala_4";
    text = text.replace(/^\[TIPE:PERNYATAAN:SKALA_4\]\s*/i, "").replace(/^\[SKALA_4\]\s*/i, "").trim();
  }

  // Pilihan opsi jawaban untuk tipe pernyataan
  let options: Array<{ label: string; value: number }> | undefined = undefined;
  if (type === "statement") {
    if (statementFormat === "ya_tidak") {
      options = [
        { label: "Ya", value: 1 },
        { label: "Tidak", value: 0 },
      ];
    } else if (statementFormat === "setuju_tidak") {
      options = [
        { label: "Setuju", value: 1 },
        { label: "Tidak Setuju", value: 0 },
      ];
    } else if (statementFormat === "skala_4") {
      options = [
        { label: "Sangat Setuju", value: 3 },
        { label: "Setuju", value: 2 },
        { label: "Tidak Setuju", value: 1 },
        { label: "Sangat Tidak Setuju", value: 0 },
      ];
    } else {
      // Default berdasarkan tahapan instrumen
      if (stageNumber === 2) {
        options = [
          { label: "Sangat Setuju", value: 3 },
          { label: "Setuju", value: 2 },
          { label: "Tidak Setuju", value: 1 },
          { label: "Sangat Tidak Setuju", value: 0 },
        ];
      } else {
        options = [
          { label: "Setuju", value: 1 },
          { label: "Tidak Setuju", value: 0 },
        ];
      }
    }
  }

  return {
    cleanText: text,
    type,
    statementFormat,
    options,
  };
}

/**
 * Memformat teks pertanyaan dengan tag tipe sebelum disimpan ke database.
 */
export function formatQuestionText(
  cleanText: string,
  type: QuestionType,
  statementFormat: StatementFormat = "default"
): string {
  const trimmed = cleanText.trim();
  if (type === "essay") {
    return `[TIPE:URAIAN] ${trimmed}`;
  }
  if (statementFormat === "ya_tidak") {
    return `[TIPE:PERNYATAAN:YA_TIDAK] ${trimmed}`;
  }
  if (statementFormat === "setuju_tidak") {
    return `[TIPE:PERNYATAAN:SETUJU_TIDAK] ${trimmed}`;
  }
  if (statementFormat === "skala_4") {
    return `[TIPE:PERNYATAAN:SKALA_4] ${trimmed}`;
  }
  return trimmed;
}
