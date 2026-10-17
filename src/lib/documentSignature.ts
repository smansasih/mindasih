import QRCode from "qrcode";
import { supabase } from "@/lib/supabase";

export async function getAdminHeadmasterSignature(schoolId?: string | null): Promise<string | null> {
  try {
    if (schoolId) {
      const { data } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", `headmaster_signature_${schoolId}`)
        .maybeSingle();

      if (data?.value?.base64) {
        return data.value.base64;
      }
    }

    const { data: globalData } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "headmaster_signature")
      .maybeSingle();

    if (globalData?.value?.base64) {
      return globalData.value.base64;
    }
  } catch (err) {
    console.warn("Failed to fetch admin headmaster signature:", err);
  }
  return null;
}

export async function getTeacherSignature(
  teacherId?: string | null,
  teacherName?: string | null,
  teacherNip?: string | null
): Promise<string | null> {
  try {
    if (teacherId) {
      const { data } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", `user_signature_${teacherId}`)
        .maybeSingle();

      if (data?.value?.base64) return data.value.base64;
      if (data?.value?.url) return data.value.url;
    }

    if (teacherName && teacherName.trim()) {
      const cleanName = teacherName.trim().toLowerCase();
      const { data: list } = await supabase
        .from("app_settings")
        .select("key, value")
        .like("key", "user_signature_%");

      if (list && list.length > 0) {
        const found = list.find((item: any) => {
          const valName = item.value?.full_name?.trim().toLowerCase();
          const valNip = item.value?.employee_number?.trim();
          if (teacherNip && valNip && valNip === teacherNip.trim()) return true;
          if (valName && (valName === cleanName || cleanName.includes(valName) || valName.includes(cleanName))) return true;
          return false;
        });

        if (found?.value?.base64) return found.value.base64;
        if (found?.value?.url) return found.value.url;
      }
    }
  } catch (err) {
    console.warn("Failed to fetch teacher signature from app_settings:", err);
  }
  return null;
}

export type SignatureRole =
  | "headmaster"
  | "teacher"
  | "supervisor"
  | "respondent"
  | "signatory";

export interface DocumentSignaturePayload {
  docId: string;
  docType?: "rpp" | "rpp_landscape" | "principles" | "experience" | "mindset" | "schedule" | "custom" | string;
  documentTitle?: string;
  signerRole?: SignatureRole;
  signerName?: string;
  signerNip?: string;
  signerPosition?: string;
  teacherName?: string;
  teacherNip?: string;
  subject?: string;
  className?: string;
  headmasterName?: string;
  headmasterNip?: string;
  supervisorName?: string;
  supervisorNip?: string;
  schoolName?: string;
  analysisDate?: string | Date;
  signedDate?: string | Date;
  customNotes?: string;
  baseUrl?: string;
}

const DOC_TYPE_LABELS: Record<string, string> = {
  rpp: "Analisis Perencanaan Pembelajaran Terintegrasi PPB (Instrumen 1)",
  rpp_landscape: "Telaah Perencanaan Pembelajaran - 11 Aspek Supervisi (Instrumen 2)",
  principles: "Observasi Kelas: Prinsip Pembelajaran Mendalam (Instrumen 3)",
  experience: "Observasi Kelas: Pengalaman Belajar Deep Learning (Instrumen 4)",
  mindset: "Instrumen Pola Pikir & Budaya Bertumbuh Warga Sekolah",
  schedule: "Jadwal & Program Supervisi Akademik Guru",
};

export function formatSignatureDate(dateInput?: string | Date | null): string {
  if (!dateInput) {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());
  }
  try {
    const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
    if (isNaN(d.getTime())) return String(dateInput);
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(d);
  } catch {
    return String(dateInput);
  }
}

/**
 * Generates an official verified QR Code signature containing detailed, formatted text.
 * When scanned by any camera / Google Lens / QR Scanner, it clearly displays:
 * 1. Jenis Dokumen yang Disahkan
 * 2. Tanggal Pengesahan Resmi
 * 3. Identitas Lengkap Penandatangan & Peran (Kepala Sekolah, Guru, Pengawas, Responden)
 * 4. Pendidik Terkait, Mata Pelajaran & Kelas
 * 5. Unit Kerja & Kode Verifikasi Dokumen
 */
export async function generateDocumentSignatureQr(
  payload: DocumentSignaturePayload
): Promise<string> {
  const documentTitle =
    payload.documentTitle ||
    (payload.docType && DOC_TYPE_LABELS[payload.docType]) ||
    "Dokumen Supervisi & Pembelajaran MINDASIH";

  const signerRole = payload.signerRole || "headmaster";
  const school = payload.schoolName || "SMA Negeri 1 Sumberasih";
  const validationDate = formatSignatureDate(payload.signedDate || payload.analysisDate);
  const docCode = `MDS-DOC-${(payload.docId || "0000").replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toUpperCase()}`;

  const textLines: string[] = [
    "✓ TANDA TANGAN DIGITAL SAH (MINDASIH)",
    `Dokumen  : ${documentTitle}`,
  ];

  if (payload.teacherName && payload.teacherName !== "—") {
    const nipStr = payload.teacherNip && payload.teacherNip !== "—" ? ` (NIP. ${payload.teacherNip})` : "";
    textLines.push(`Guru     : ${payload.teacherName}${nipStr}`);
  }

  if (payload.subject && payload.subject !== "—") {
    const classStr = payload.className ? ` (Kelas ${payload.className})` : "";
    textLines.push(`Mapel    : ${payload.subject}${classStr}`);
  }

  if (signerRole === "headmaster") {
    const headmaster = payload.headmasterName || payload.signerName || "Muhlas Fauzi, S.Pd., M.Pd";
    const nip = payload.headmasterNip || payload.signerNip || "19770214 201001 1 013";
    textLines.push(`Pengesah : ${headmaster} (Kepala Sekolah)`);
    textLines.push(`NIP      : ${nip}`);
  } else if (signerRole === "supervisor") {
    const supervisor = payload.supervisorName || payload.signerName || "Ning Tyastutik, S.Pd";
    const nip = payload.supervisorNip || payload.signerNip || "123454321";
    textLines.push(`Pengesah : ${supervisor} (Pengawas Pembina)`);
    textLines.push(`NIP      : ${nip}`);
  } else if (signerRole === "teacher") {
    const teacher = payload.teacherName || payload.signerName || "Pendidik";
    const nip = payload.teacherNip || payload.signerNip || "—";
    textLines.push(`Pengesah : ${teacher} (Guru Mata Pelajaran)`);
    if (nip && nip !== "—") textLines.push(`NIP      : ${nip}`);
  } else if (signerRole === "respondent") {
    const respondent = payload.signerName || payload.teacherName || "Warga Sekolah";
    const idNum = payload.signerNip || payload.teacherNip || "—";
    const pos = payload.signerPosition || "Responden";
    textLines.push(`Pengesah : ${respondent} (${pos})`);
    if (idNum && idNum !== "—") textLines.push(`NIP/NISN : ${idNum}`);
  } else {
    const signer = payload.signerName || "Pejabat Terkait";
    const nip = payload.signerNip || "—";
    textLines.push(`Pengesah : ${signer}`);
    if (nip && nip !== "—") textLines.push(`NIP      : ${nip}`);
  }

  textLines.push(`Disahkan : ${validationDate}`);
  textLines.push(`Unit     : ${school}`);
  textLines.push(`Status   : SAH & TERDAFTAR RESMI`);
  textLines.push(`Kode Dok : ${docCode}`);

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
