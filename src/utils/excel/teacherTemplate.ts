import { USER_CLASS_OPTIONS, USER_ROLE_OPTIONS } from "@/constants/users";
import { autoWidth, styleHeaderRow } from "./styles";

const TEMPLATE_FILE_NAME = "Template_Import_Pengguna_MINDASIH.xlsx";

export async function downloadUserImportTemplate() {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();

  workbook.creator = "MINDASIH";
  workbook.company = "SMA Negeri 1 Sumberasih";
  workbook.subject = "Template Import Pengguna";
  workbook.title = "Template Import Pengguna MINDASIH";

  const sheet = workbook.addWorksheet("Import Pengguna");

  sheet.addRow([
    "Nama Lengkap",
    "Username",
    "Role",
    "NIP",
    "NIS",
    "Jabatan",
    "Kelas",
    "Email",
  ]);

  styleHeaderRow(sheet);

  sheet.addRow([
    "Muhlas Fauzi, S.Pd., M.Pd",
    "197702142010011013",
    "Kepala Sekolah",
    "197702142010011013",
    "",
    "Kepala Sekolah",
    "",
    "",
  ]);

  sheet.addRow([
    "Ahmad Hidayat, S.Pd",
    "198700000001",
    "Guru",
    "198700000001",
    "",
    "Guru Matematika",
    "",
    "",
  ]);

  sheet.addRow([
    "Siti Aminah",
    "198500000001",
    "Tenaga Kependidikan",
    "198500000001",
    "",
    "Tenaga Kependidikan",
    "",
    "",
  ]);

  sheet.addRow([
    "Budi Santoso",
    "20260001",
    "Siswa",
    "",
    "20260001",
    "",
    "X-A",
    "",
  ]);

  sheet.autoFilter = {
    from: "A1",
    to: "H1",
  };

  sheet.views = [
    {
      state: "frozen",
      ySplit: 1,
    },
  ];

  sheet.getColumn(4).numFmt = "@";
  sheet.getColumn(5).numFmt = "@";

  for (let rowNumber = 2; rowNumber <= 501; rowNumber += 1) {
    sheet.getCell(`C${rowNumber}`).dataValidation = {
      type: "list",
      allowBlank: false,
      formulae: [`"${USER_ROLE_OPTIONS.map((role) => role.label).join(",")}"`],
    };

    sheet.getCell(`G${rowNumber}`).dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: [`"${USER_CLASS_OPTIONS.join(",")}"`],
    };
  }

  autoWidth(sheet);

  const petunjuk = workbook.addWorksheet("Petunjuk");

  petunjuk.addRow(["PETUNJUK PENGISIAN"]);
  petunjuk.addRow([]);

  petunjuk.addRow([
    "1. Isi data pada sheet Import Pengguna mulai baris 2."
  ]);

  petunjuk.addRow([
    "2. Username dapat diisi manual atau dikosongkan (otomatis menggunakan NIP untuk Guru/Tendik/Kepsek/Admin dan NIS untuk Siswa)."
  ]);

  petunjuk.addRow([
    "3. Password awal otomatis memakai NIP untuk Admin/Kepala Sekolah/Guru/Tenaga Kependidikan."
  ]);

  petunjuk.addRow([
    "4. Password awal otomatis memakai NIS untuk Siswa."
  ]);

  petunjuk.addRow([
    "5. Jabatan harus sesuai data jabatan yang sudah tersedia di database."
  ]);

  petunjuk.addRow([
    "6. Untuk Siswa, kelas wajib salah satu dari daftar kelas berikut:"
  ]);
  petunjuk.addRow([USER_CLASS_OPTIONS.join(", ")]);
  petunjuk.addRow([]);
  petunjuk.addRow(["ROLE YANG TERSEDIA"]);

  USER_ROLE_OPTIONS.forEach((role) => {
    petunjuk.addRow([role.label, role.code]);
  });

  autoWidth(petunjuk);

  const buffer = await workbook.xlsx.writeBuffer();

  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const url = window.URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = TEMPLATE_FILE_NAME;

  document.body.appendChild(link);
  link.click();

  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

export const downloadTeacherTemplate = downloadUserImportTemplate;
