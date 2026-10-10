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
 * Format nama kepala sekolah resmi untuk pengesahan & dokumen:
 * Nama huruf kapital, gelar sesuai kaidah EYD (contoh: MUHLAS FAUZI, S.Pd., M.Pd)
 */
export function formatHeadmasterFormalName(name?: string | null): string {
  if (!name) return "MUHLAS FAUZI, S.Pd., M.Pd";
  const cleaned = formatPersonNameWithTitle(name);
  const commaIndex = cleaned.indexOf(",");
  if (commaIndex !== -1) {
    const rawName = cleaned.substring(0, commaIndex).trim().toUpperCase();
    const rawTitles = cleaned.substring(commaIndex + 1).trim();
    return `${rawName}, ${formatPersonNameWithTitle(rawTitles)}`;
  }
  return cleaned.toUpperCase();
}

/**
 * Membentuk format penamaan file cetak/PDF: namalengkappengguna_namainstrumen (misal: budi_santoso_analisis_rpp)
 * @param instrumentName Nama instrumen (contoh: "analisis_rpp_modul", "skor_telaah_rpp", "prinsip_pembelajaran_mendalam", "pengalaman_belajar")
 * @param userName Nama lengkap pengguna/guru/siswa
 * @param userFirst Menempatkan nama pengguna di awal (default: true)
 */
export function formatPrintFileName(
  instrumentName: string,
  userName?: string | null,
  userFirst: boolean = true
): string {
  const cleanInstrument = sanitizeForFilename(instrumentName) || "dokumen";
  const cleanUser = userName ? sanitizeForFilename(userName) : "";

  if (cleanUser) {
    if (userFirst) {
      return `${cleanUser}_${cleanInstrument}`;
    }
    return `${cleanInstrument}_${cleanUser}`;
  }
  return cleanInstrument;
}

/**
 * Mengatur document.title sebelum window.print() sehingga default nama file saat
 * Save as PDF / Cetak di browser otomatis sesuai format yang diinginkan: nama guru_nama instrumen.
 */
export function setDocumentPrintTitle(
  instrumentName: string,
  userName?: string | null,
  userFirst: boolean = true
): string {
  const formattedName = userName ? formatPersonNameWithTitle(userName) : "";
  const title = formatPrintFileName(instrumentName, formattedName, userFirst);
  if (typeof document !== "undefined") {
    document.title = title;
  }
  return title;
}
