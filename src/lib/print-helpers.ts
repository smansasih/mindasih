/**
 * Helper untuk format penamaan file cetak / Save as PDF:
 * Format: namainstrumen_namalengkappengguna
 */

/**
 * Membersihkan string agar aman dijadikan nama file:
 * - Menghapus karakter ilegal untuk sistem operasi (/ \ : * ? " < > |)
 * - Mengganti spasi atau whitespace berlebih dengan garis bawah (_)
 * - Menghapus garis bawah berulang
 */
export function sanitizeForFilename(str: string): string {
  if (!str) return "";
  return str
    .trim()
    .replace(/[\/\\:*?"<>|]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/**
 * Menstandarisasi penulisan gelar akademik sesuai kaidah EYD bahasa Indonesia:
 * - M.PD -> M.Pd
 * - S.PD -> S.Pd
 * - S.PD.I / S.Pd.i -> S.Pd.I
 * - S.SI -> S.Si
 * - S.SOS -> S.Sos
 * - A.MD -> A.Md
 */
export function formatPersonNameWithTitle(name?: string | null): string {
  if (!name) return "";
  return name
    .replace(/\bS\.PD\.I\b/gi, "S.Pd.I")
    .replace(/\bS\.Pd\.i\b/g, "S.Pd.I")
    .replace(/\bS\.PD\b/gi, "S.Pd")
    .replace(/\bM\.PD\b/gi, "M.Pd")
    .replace(/\bS\.SI\b/gi, "S.Si")
    .replace(/\bS\.SOS\b/gi, "S.Sos")
    .replace(/\bA\.MD\b/gi, "A.Md")
    .replace(/\bS\.E\b/gi, "S.E");
}

/**
 * Membentuk format penamaan file cetak/PDF: namainstrumen_namalengkappengguna
 * @param instrumentName Nama instrumen (contoh: "pola_pikir", "telaah_rpp", "prinsip_pembelajaran_mendalam")
 * @param userName Nama lengkap pengguna/guru/siswa
 */
export function formatPrintFileName(instrumentName: string, userName?: string | null): string {
  const cleanInstrument = sanitizeForFilename(instrumentName) || "dokumen";
  const cleanUser = userName ? sanitizeForFilename(userName) : "";

  if (cleanUser) {
    return `${cleanInstrument}_${cleanUser}`;
  }
  return cleanInstrument;
}

/**
 * Mengatur document.title sebelum window.print() sehingga default nama file saat
 * Save as PDF / Cetak di browser otomatis sesuai format yang diinginkan.
 */
export function setDocumentPrintTitle(instrumentName: string, userName?: string | null): string {
  const formattedName = userName ? formatPersonNameWithTitle(userName) : "";
  const title = formatPrintFileName(instrumentName, formattedName);
  if (typeof document !== "undefined") {
    document.title = title;
  }
  return title;
}
