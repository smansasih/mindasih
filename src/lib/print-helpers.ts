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
  const title = formatPrintFileName(instrumentName, userName);
  if (typeof document !== "undefined") {
    document.title = title;
  }
  return title;
}
