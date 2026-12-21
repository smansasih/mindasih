import { USER_CLASS_OPTIONS } from "@/constants/users";
import {
  createUserWithInitialPassword,
  type CreateUserRequest,
  type UserFormOptions,
} from "./users";

type RawImportRow = {
  full_name: string;
  username: string;
  role: string;
  employee_number: string;
  student_number: string;
  position_name: string;
  class_name: string;
  email: string;
  employee_type: string;
};

export type ParsedImportUser = {
  rowNumber: number;
  full_name: string;
  username: string;
  email: string | null;
  employee_number: string | null;
  student_number: string | null;
  position_name: string | null;
  position_id: string | null;
  class_name: string | null;
  role_code: string;
};

export type ImportValidationError = {
  rowNumber: number;
  username: string;
  message: string;
};

export type ParseImportResult = {
  rows: ParsedImportUser[];
  errors: ImportValidationError[];
};

export type ImportUserResult = {
  rowNumber: number;
  full_name: string;
  username: string;
  status: "success" | "error";
  message: string;
  initial_password?: string;
};

export type ImportUsersResult = {
  total: number;
  success: number;
  failed: number;
  results: ImportUserResult[];
};

const HEADER_ALIASES: Record<string, keyof RawImportRow> = {
  email: "email",
  jabatan: "position_name",
  kelas: "class_name",
  nama: "full_name",
  "nama lengkap": "full_name",
  nip: "employee_number",
  nis: "student_number",
  password: "employee_number",
  peran: "role",
  role: "role",
  username: "username",
  "jenis pegawai": "employee_type",
};

const ROLE_ALIASES: Record<string, string> = {
  admin: "ADMIN",
  kepala_sekolah: "HEADMASTER",
  headmaster: "HEADMASTER",
  guru: "TEACHER",
  teacher: "TEACHER",
  homeroom: "TEACHER",
  staff: "STAFF",
  tenaga_pendidikan: "STAFF",
  tenaga_kependidikan: "STAFF",
  tendik: "STAFF",
  siswa: "STUDENT",
  student: "STUDENT",
  komite: "COMMITTEE",
  masyarakat: "COMMITTEE",
  committee: "COMMITTEE",
  komite_masyarakat: "COMMITTEE",
  komite_sekolah: "COMMITTEE",
  tokoh_masyarakat: "COMMITTEE",
};

function normalizeText(value: unknown) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeKey(value: unknown) {
  return normalizeText(value).toLowerCase();
}

function normalizeLookup(value: unknown) {
  return normalizeKey(value)
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function emptyRawRow(): RawImportRow {
  return {
    full_name: "",
    username: "",
    role: "",
    employee_number: "",
    student_number: "",
    position_name: "",
    class_name: "",
    email: "",
    employee_type: "",
  };
}

function mapRawRow(rawRow: Record<string, unknown>) {
  const mapped = emptyRawRow();

  for (const [header, value] of Object.entries(rawRow)) {
    const alias = HEADER_ALIASES[normalizeKey(header)];

    if (alias) {
      mapped[alias] = normalizeText(value);
    }
  }

  return mapped;
}

function isEmptyRow(row: RawImportRow) {
  return Object.values(row).every((value) => !value);
}

function buildRoleLookup(options: UserFormOptions) {
  const lookup = new Map<string, string>();

  for (const [alias, code] of Object.entries(ROLE_ALIASES)) {
    lookup.set(alias, code);
  }

  for (const role of options.roles) {
    lookup.set(normalizeLookup(role.code), role.code);
    lookup.set(normalizeLookup(role.name), role.code);
  }

  return lookup;
}

function resolveRoleCode(row: RawImportRow, options: UserFormOptions) {
  const lookup = buildRoleLookup(options);
  const candidates = [
    row.role,
    ...row.role.split(","),
    row.employee_type,
    row.position_name,
  ];

  for (const candidate of candidates) {
    const roleCode = lookup.get(normalizeLookup(candidate));

    if (roleCode) {
      return roleCode;
    }
  }

  return null;
}

function buildPositionLookup(options: UserFormOptions) {
  return new Map(
    options.positions.map((position) => [
      normalizeLookup(position.name),
      position.id,
    ])
  );
}

function addDuplicateError(
  errors: ImportValidationError[],
  rowNumber: number,
  username: string,
  label: string
) {
  errors.push({
    rowNumber,
    username,
    message: `${label} duplikat di file import.`,
  });
}

function validateDuplicates(
  rows: ParsedImportUser[],
  errors: ImportValidationError[]
) {
  const usernames = new Set<string>();
  const emails = new Set<string>();
  const employeeNumbers = new Set<string>();
  const studentNumbers = new Set<string>();

  for (const row of rows) {
    const username = normalizeLookup(row.username);
    const email = normalizeKey(row.email);
    const employeeNumber = row.employee_number ?? "";
    const studentNumber = row.student_number ?? "";

    if (usernames.has(username)) {
      addDuplicateError(errors, row.rowNumber, row.username, "Username");
    }

    if (email && emails.has(email)) {
      addDuplicateError(errors, row.rowNumber, row.username, "Email");
    }

    if (employeeNumber && employeeNumbers.has(employeeNumber)) {
      addDuplicateError(errors, row.rowNumber, row.username, "NIP");
    }

    if (studentNumber && studentNumbers.has(studentNumber)) {
      addDuplicateError(errors, row.rowNumber, row.username, "NIS");
    }

    usernames.add(username);
    if (email) emails.add(email);
    if (employeeNumber) employeeNumbers.add(employeeNumber);
    if (studentNumber) studentNumbers.add(studentNumber);
  }
}

export async function parseUserImportFile(
  file: File,
  options: UserFormOptions
): Promise<ParseImportResult> {
  const XLSX = await import("xlsx");
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, {
    type: "array",
    cellText: true,
    cellDates: false,
  });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  if (!sheet) {
    return {
      rows: [],
      errors: [
        {
          rowNumber: 1,
          username: "-",
          message: "Sheet pertama tidak ditemukan.",
        },
      ],
    };
  }

  const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
    blankrows: false,
    raw: false,
  });

  const positionLookup = buildPositionLookup(options);
  const errors: ImportValidationError[] = [];
  const rows: ParsedImportUser[] = [];

  jsonRows.forEach((jsonRow, index) => {
    const rowNumber = index + 2;
    const rawRow = mapRawRow(jsonRow);

    if (isEmptyRow(rawRow)) {
      return;
    }

    const roleCode = resolveRoleCode(rawRow, options);
    const positionName = rawRow.position_name || null;
    const positionId = positionName
      ? positionLookup.get(normalizeLookup(positionName)) ?? null
      : null;
    const className = rawRow.class_name || null;
    const employeeNumber = rawRow.employee_number || null;
    const studentNumber = rawRow.student_number || null;
    const username = rawRow.username || (roleCode === "STUDENT" ? studentNumber : employeeNumber) || "";
    const rowErrors: string[] = [];

    if (!rawRow.full_name) {
      rowErrors.push("Nama lengkap wajib diisi.");
    }

    if (!username) {
      rowErrors.push(
        roleCode === "STUDENT"
          ? "NIS atau Username wajib diisi."
          : "NIP atau Username wajib diisi."
      );
    }

    if (!roleCode) {
      rowErrors.push("Role wajib diisi dengan role yang valid.");
    }

    if (roleCode === "STUDENT") {
      if (!studentNumber) {
        rowErrors.push("NIS wajib diisi untuk Siswa.");
      }

      if (!className) {
        rowErrors.push("Kelas wajib diisi untuk Siswa.");
      } else if (!USER_CLASS_OPTIONS.includes(className)) {
        rowErrors.push(`Kelas ${className} tidak tersedia.`);
      }
    } else if (roleCode === "COMMITTEE") {
      // Untuk Komite / Masyarakat, NIP/NIK bersifat opsional
    } else if (!employeeNumber) {
      rowErrors.push("NIP wajib diisi untuk role ini.");
    }

    if (roleCode !== "STUDENT" && roleCode !== "COMMITTEE" && positionName && !positionId) {
      rowErrors.push(`Jabatan ${positionName} belum ada di database.`);
    }

    const initialPassword =
      roleCode === "STUDENT" ? studentNumber : (employeeNumber || username || "Komite123#");

    if (initialPassword && initialPassword.length < 6) {
      rowErrors.push("Password awal dari NIP/NIS/Username minimal 6 karakter.");
    }

    if (rowErrors.length > 0) {
      errors.push({
        rowNumber,
        username: username || "-",
        message: rowErrors.join(" "),
      });
      return;
    }

    rows.push({
      rowNumber,
      full_name: rawRow.full_name,
      username,
      email: rawRow.email || null,
      employee_number: roleCode === "STUDENT" ? null : employeeNumber,
      student_number: roleCode === "STUDENT" ? studentNumber : null,
      position_name: positionName,
      position_id: roleCode === "STUDENT" ? null : positionId,
      class_name: roleCode === "STUDENT" ? className : null,
      role_code: roleCode ?? "TEACHER",
    });
  });

  validateDuplicates(rows, errors);

  if (jsonRows.length === 0) {
    errors.push({
      rowNumber: 1,
      username: "-",
      message: "File Excel belum memiliki data pengguna.",
    });
  }

  return {
    rows: errors.length > 0 ? [] : rows,
    errors,
  };
}

function toCreateUserRequest(row: ParsedImportUser): CreateUserRequest {
  return {
    full_name: row.full_name,
    username: row.username,
    email: row.email,
    employee_number: row.employee_number,
    student_number: row.student_number,
    class_name: row.class_name,
    school_id: null,
    position_id: row.position_id,
    role_code: row.role_code,
  };
}

export async function importParsedUsers(
  rows: ParsedImportUser[]
): Promise<ImportUsersResult> {
  const results: ImportUserResult[] = [];

  for (const row of rows) {
    try {
      const result = await createUserWithInitialPassword(
        toCreateUserRequest(row)
      );

      results.push({
        rowNumber: row.rowNumber,
        full_name: row.full_name,
        username: row.username,
        status: "success",
        message: "Berhasil dibuat.",
        initial_password: result.initial_password,
      });
    } catch (error) {
      results.push({
        rowNumber: row.rowNumber,
        full_name: row.full_name,
        username: row.username,
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Gagal membuat pengguna.",
      });
    }
  }

  return {
    total: rows.length,
    success: results.filter((result) => result.status === "success").length,
    failed: results.filter((result) => result.status === "error").length,
    results,
  };
}
