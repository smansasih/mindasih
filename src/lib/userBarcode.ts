import QRCode from "qrcode";
import type { User } from "@/types/user";

export interface UserBarcodeTarget {
  id?: string;
  full_name: string;
  nip?: string | null;
  employee_number?: string | null;
  student_number?: string | null;
  role_code?: string | null;
  position_name?: string | null;
}

export interface UserBarcodeDataOptions {
  schoolName?: string;
  documentType?: string;
  customNotes?: string;
  issuedDate?: string | Date;
  baseUrl?: string;
}

export function extractBarcodeTarget(user: User): UserBarcodeTarget {
  const role = user.profile_roles?.[0]?.roles;
  const roleCode = Array.isArray(role) ? role[0]?.code : role?.code;
  return {
    id: user.id,
    full_name: user.full_name,
    nip: user.employee_number || user.student_number || null,
    employee_number: user.employee_number,
    student_number: user.student_number,
    role_code: roleCode || null,
    position_name: user.positions?.name || null,
  };
}

export function formatBarcodeDate(dateInput?: string | Date | null): string {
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
 * Generates an official verified personal electronic signature QR code for user/teacher/staff.
 * When scanned, it displays full name, NIP/ID, document/credential title, school unit, and validation date.
 */
export async function generateUserBarcode(
  userOrTarget: User | UserBarcodeTarget,
  options?: UserBarcodeDataOptions
): Promise<string> {
  const target: UserBarcodeTarget =
    "profile_roles" in userOrTarget
      ? extractBarcodeTarget(userOrTarget as User)
      : (userOrTarget as UserBarcodeTarget);

  const identifier =
    target.nip?.trim() || target.employee_number?.trim() || target.student_number?.trim() || "-";

  const defaultPosition =
    target.role_code === "HEADMASTER"
      ? "Kepala Sekolah"
      : target.role_code === "TEACHER"
      ? "Guru Mata Pelajaran"
      : target.role_code === "STAFF"
      ? "Tenaga Kependidikan"
      : target.role_code === "STUDENT"
      ? "Siswa"
      : "Pendidik";

  const positionName = target.position_name || defaultPosition;
  const unitKerja = options?.schoolName?.trim() || "SMA Negeri 1 Sumberasih";
  const docType = options?.documentType?.trim() || "Sertifikat Tanda Tangan Digital Pendidik & Tendik";
  const issuedDate = formatBarcodeDate(options?.issuedDate);
  const codeSuffix = (identifier !== "-" ? identifier : target.id || "0000").replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toUpperCase();

  const textLines = [
    "✓ TANDA TANGAN ELEKTRONIK SAH (MINDASIH)",
    `Dokumen    : ${docType}`,
    `Nama       : ${target.full_name}`,
    `NIP/ID     : ${identifier}`,
    `Jabatan    : ${positionName}`,
    `Unit Kerja : ${unitKerja}`,
    `Disahkan   : ${issuedDate}`,
    `Status     : SAH & TERDAFTAR RESMI`,
    `Kode Valid : MDS-SIG-${codeSuffix}`,
  ];

  const content = textLines.join("\n");

  // Format QR Code kepadatan tinggi (Level H)
  const dataUrl = await QRCode.toDataURL(content, {
    errorCorrectionLevel: "H",
    width: 600,
    margin: 3,
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
  });

  return dataUrl;
}
