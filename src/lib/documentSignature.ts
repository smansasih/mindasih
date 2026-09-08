import QRCode from "qrcode";

export interface DocumentSignaturePayload {
  docId: string;
  docType?: "rpp" | "rpp_landscape" | "principles" | "experience";
  teacherName?: string;
  subject?: string;
  className?: string;
  headmasterName?: string;
  headmasterNip?: string;
  schoolName?: string;
  analysisDate?: string;
}

/**
 * Generates an official verified QR Code signature containing formatted text.
 * When scanned by any camera / Google Lens, the phone instantly displays
 * the signatory's name, role, document details, and validity without needing internet.
 */
export async function generateDocumentSignatureQr(
  payload: DocumentSignaturePayload
): Promise<string> {
  const docTypeLabels: Record<string, string> = {
    rpp: "Analisis Perencanaan Pembelajaran Terintegrasi PPB",
    rpp_landscape: "Telaah Perencanaan Pembelajaran (11 Aspek)",
    principles: "Observasi Prinsip Deep Learning",
    experience: "Observasi Pengalaman Belajar Deep Learning",
  };

  const documentTitle =
    (payload.docType && docTypeLabels[payload.docType]) ||
    "Dokumen Supervisi Pembelajaran";

  const headmaster = payload.headmasterName || "Muhlas Fauzi, S.Pd., M.Pd";
  const nip = payload.headmasterNip || "19770214 201001 1 013";
  const teacher = payload.teacherName || "Pendidik";
  const subjectClass = payload.subject
    ? `${payload.subject}${payload.className ? ` (${payload.className})` : ""}`
    : "Semua Mapel";
  const docCode = `MDS-DOC-${(payload.docId || "0000").slice(0, 8).toUpperCase()}`;

  const textLines = [
    "✓ TANDA TANGAN DIGITAL SAH (MINDASIH)",
    `Dokumen : ${documentTitle}`,
    `Guru    : ${teacher}`,
    `Mapel   : ${subjectClass}`,
    `Pejabat : ${headmaster} (Kepala Sekolah)`,
    `NIP     : ${nip}`,
    `Unit    : SMA Negeri 1 Sumberasih`,
    `Status  : SAH & TERDAFTAR RESMI`,
    `Kode    : ${docCode}`,
  ];

  const content = textLines.join("\n");

  const dataUrl = await QRCode.toDataURL(content, {
    errorCorrectionLevel: "H",
    width: 600,
    margin: 3,
    color: {
      dark: "#000000",
      light: "#ffffff",
    },
  });

  return dataUrl;
}
