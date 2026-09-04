import QRCode from "qrcode";
import type { User } from "@/types/user";

export interface UserBarcodeTarget {
  id?: string;
  full_name: string;
  nip?: string | null;
  employee_number?: string | null;
  role_code?: string | null;
  position_name?: string | null;
}

export interface UserBarcodeDataOptions {
  schoolName?: string;
  customNotes?: string;
}

export function extractBarcodeTarget(user: User): UserBarcodeTarget {
  const role = user.profile_roles?.[0]?.roles;
  const roleCode = Array.isArray(role) ? role[0]?.code : role?.code;
  return {
    id: user.id,
    full_name: user.full_name,
    nip: user.employee_number || user.student_number || null,
    employee_number: user.employee_number,
    role_code: roleCode || null,
    position_name: user.positions?.name || null,
  };
}

/**
 * Generate QR code barcode tanda tangan digital untuk Guru & Tendik.
 * Model barcode serupa dengan barcode kepala sekolah (QR Code kepadatan tinggi),
 * namun tanpa logo di tengah barcode.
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
    target.nip?.trim() || target.employee_number?.trim() || "-";

  const defaultPosition =
    target.role_code === "TEACHER"
      ? "Guru Mata Pelajaran"
      : target.role_code === "STAFF"
      ? "Tenaga Kependidikan"
      : "Pegawai";

  const positionName = target.position_name || defaultPosition;
  const unitKerja = options?.schoolName?.trim() || "SMAN 1 SUMBERASIH";

  const payload = [
    "DOKUMEN INI TELAH DITANDATANGANI SECARA DIGITAL",
    `Nama: ${target.full_name}`,
    `NIP/ID: ${identifier}`,
    `Jabatan: ${positionName}`,
    `Unit Kerja: ${unitKerja}`,
    `Sistem: MINDASIH (Platform Supervisi & Asesmen Pembelajaran)`,
    `Status: Tanda Tangan Elektronik Sah`,
  ].join("\n");

  // Format QR Code kepadatan tinggi (Level H) persis seperti standar kepala sekolah tanpa logo tengah
  const dataUrl = await QRCode.toDataURL(payload, {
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
