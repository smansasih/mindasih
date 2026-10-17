/**
 * Lazy-loaded Excel export utilities.
 * xlsx (SheetJS) is imported dynamically so it is NOT included in
 * the initial page bundle — it is fetched only when the user clicks
 * an export button (~250 kB savings on heavy pages).
 */

/**
 * Export report/pemetaan data to .xlsx
 */
export async function exportReportsToExcel(reportData: any[], userCategory: string = "semua") {
  if (!reportData || reportData.length === 0) {
    alert("Tidak ada data untuk diekspor.");
    return;
  }

  // Dynamic import — loaded only on demand
  const XLSX = await import("xlsx");

  const rows = reportData.map((item, index) => {
    const s1Label = item.stage1 === "PPB" ? "Pola Pikir Bertumbuh" : item.stage1 === "PPT" ? "Pola Pikir Terpaku" : item.stage1 === "Campuran" ? "Campuran" : "-";
    const s2Label = item.stage2?.categoryName || "-";
    const s2Score = item.stage2?.totalScore !== undefined ? `${item.stage2.totalScore} / 60` : "-";
    const s3Label = item.stage3 === "PPB" ? "Konsisten Bertumbuh" : item.stage3 === "PPT" ? "Konsisten Terpaku" : item.stage3 === "Campuran" ? "Respon Berimbang" : "-";

    return {
      "No": index + 1,
      "Nama Lengkap": item.name || "-",
      "Peran / Role": item.role || "-",
      "NIP / NIS": item.nip && item.nip !== "-" ? item.nip : item.nis || "-",
      "Jabatan / Kelas": item.jabatan && item.jabatan !== "-" ? item.jabatan : item.kelas || "-",
      "Kategori Mindset": (item.mindset && !item.mindset.startsWith("Belum")) ? item.mindset : "Belum Selesai",
      "Skor Indeks (%)": item.score || 0,
      "Tahap 1 (Pemetaan Awal)": s1Label,
      "Tahap 2 (Kedalaman Mindset)": s2Label,
      "Skor Tahap 2": s2Score,
      "Tahap 3 (Uji Konsistensi)": s3Label,
      "Status Refleksi": item.has_reflection ? "Sudah Diisi" : "Belum",
      "Status Pengembangan": item.action_plan_status || "Belum Dimulai"
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);

  worksheet["!cols"] = [
    { wch: 5 },  // No
    { wch: 28 }, // Nama
    { wch: 20 }, // Peran
    { wch: 20 }, // NIP/NIS
    { wch: 20 }, // Jabatan/Kelas
    { wch: 24 }, // Kategori Mindset
    { wch: 15 }, // Skor
    { wch: 26 }, // Tahap 1
    { wch: 26 }, // Tahap 2
    { wch: 14 }, // Skor Tahap 2
    { wch: 26 }, // Tahap 3
    { wch: 16 }, // Status Refleksi
    { wch: 22 }, // Status Pengembangan
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Hasil Pemetaan");

  const catSuffix = userCategory === "guru" ? "_Guru" : userCategory === "tendik" ? "_Tendik" : userCategory === "siswa" ? "_Siswa" : "";
  const dateStr = new Date().toISOString().split("T")[0];
  XLSX.writeFile(workbook, `MINDASIH_Laporan_Pemetaan${catSuffix}_${dateStr}.xlsx`);
}

/**
 * Export user management data to .xlsx
 */
export async function exportUsersToExcel(usersData: any[], filenamePrefix: string = "Data_Pengguna") {
  if (!usersData || usersData.length === 0) {
    alert("Tidak ada data pengguna untuk diekspor.");
    return;
  }

  // Dynamic import — loaded only on demand
  const XLSX = await import("xlsx");

  const rows = usersData.map((u, index) => {
    // Support both flat shape (headmaster users page) and nested shape (UserManagement)
    const roleName =
      u.roleName ||
      u.role ||
      (Array.isArray(u.profile_roles) && u.profile_roles[0]?.roles?.name) ||
      "-";

    return {
      "No": index + 1,
      "Nama Lengkap": u.full_name || u.name || "-",
      "Peran": roleName,
      "Username": u.username || "-",
      "NIP / Employee No": u.employee_number || "-",
      "NIS / Student No": u.student_number || "-",
      "Status": u.is_active ? "Aktif" : "Non-Aktif"
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);

  worksheet["!cols"] = [
    { wch: 5 },  // No
    { wch: 28 }, // Nama
    { wch: 22 }, // Peran
    { wch: 20 }, // Username
    { wch: 20 }, // NIP
    { wch: 20 }, // NIS
    { wch: 12 }  // Status
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Data Pengguna");

  const dateStr = new Date().toISOString().split("T")[0];
  XLSX.writeFile(workbook, `MINDASIH_${filenamePrefix}_${dateStr}.xlsx`);
}

/**
 * Export teacher administration supervision data to .xlsx
 */
export async function exportTeacherAdminSupervisionToExcel(
  records: any[],
  filenamePrefix: string = "Supervisi_Administrasi_Guru"
) {
  if (!records || records.length === 0) {
    alert("Tidak ada data supervisi untuk diekspor.");
    return;
  }

  const XLSX = await import("xlsx");

  const rows = records.map((r, index) => {
    const typeLabel =
      r.instrument_type === "administrasi"
        ? "1. Administrasi Pembelajaran"
        : r.instrument_type === "atp"
        ? "2. Penelaahan ATP"
        : "3. Pelaksanaan Pembelajaran";

    return {
      No: index + 1,
      "Nama Guru": r.teacher_name || "-",
      "NIP Guru": r.teacher_nip || "-",
      "Mata Pelajaran": r.subject || "-",
      Kelas: r.class_name || "-",
      "Jenis Instrumen": typeLabel,
      "Skor Perolehan": r.total_score ?? 0,
      "Skor Maksimal": r.max_score ?? 0,
      "Ketercapaian (%)": r.percentage ?? 0,
      Predikat: r.predicate || "-",
      "Catatan / Rekomendasi": r.general_notes || "-",
      "Tindak Lanjut": r.follow_up || "-",
      "Tanggal Supervisi": r.supervision_date || "-",
      "Nama Supervisor": r.supervisor_name || "-",
      "NIP Supervisor": r.supervisor_nip || "-",
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);

  worksheet["!cols"] = [
    { wch: 5 },  // No
    { wch: 28 }, // Nama Guru
    { wch: 22 }, // NIP Guru
    { wch: 20 }, // Mapel
    { wch: 12 }, // Kelas
    { wch: 28 }, // Jenis Instrumen
    { wch: 14 }, // Skor Perolehan
    { wch: 14 }, // Skor Maks
    { wch: 16 }, // Ketercapaian
    { wch: 14 }, // Predikat
    { wch: 35 }, // Catatan
    { wch: 35 }, // Tindak Lanjut
    { wch: 16 }, // Tanggal
    { wch: 25 }, // Supervisor
    { wch: 22 }, // NIP Supervisor
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Supervisi Guru");

  const dateStr = new Date().toISOString().split("T")[0];
  XLSX.writeFile(workbook, `MINDASIH_${filenamePrefix}_${dateStr}.xlsx`);
}

/**
 * Export Teacher Administration Supervision Schedules to .xlsx
 */
export async function exportTeacherAdminScheduleToExcel(
  schedules: any[],
  filenamePrefix: string = "Jadwal_Supervisi_Administrasi_Guru"
) {
  if (!schedules || schedules.length === 0) {
    alert("Tidak ada jadwal supervisi untuk diekspor.");
    return;
  }

  const XLSX = await import("xlsx");

  const rows = schedules.map((s, index) => {
    return {
      No: index + 1,
      "Hari / Tanggal": s.date_formatted || s.date || "-",
      "Waktu / Sesi": s.time_slot || "-",
      "Sesi Pelaksanaan": s.session_name || "-",
      "Nama Guru": s.teacher_name || "-",
      "NIP Guru": s.teacher_nip || "-",
      "Mata Pelajaran": s.subject || "-",
      Kelas: s.class_name || "-",
      "Fokus Supervisi": s.focus_area || "-",
      "Ruang / Tempat": s.room || "Ruang Kepala Sekolah",
      "Nama Supervisor": s.supervisor_name || "Muhlas Fauzi, S.Pd., M.Pd",
      "NIP Supervisor": s.supervisor_nip || "19770214 201001 1 013",
      Status: s.status === "completed" ? "Selesai" : s.status === "in_progress" ? "Sedang Berlangsung" : "Terjadwal Resmi",
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);

  worksheet["!cols"] = [
    { wch: 5 },  // No
    { wch: 22 }, // Hari/Tanggal
    { wch: 20 }, // Waktu
    { wch: 18 }, // Sesi
    { wch: 30 }, // Nama Guru
    { wch: 22 }, // NIP Guru
    { wch: 22 }, // Mapel
    { wch: 10 }, // Kelas
    { wch: 45 }, // Fokus
    { wch: 22 }, // Ruang
    { wch: 28 }, // Supervisor
    { wch: 22 }, // NIP Supervisor
    { wch: 18 }, // Status
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Jadwal Supervisi");

  const dateStr = new Date().toISOString().split("T")[0];
  XLSX.writeFile(workbook, `MINDASIH_${filenamePrefix}_${dateStr}.xlsx`);
}

/**
 * Export Rekapitulasi Hasil Supervisi Akademik to .xlsx
 */
export async function exportAcademicSupervisionMasterRecapToExcel(
  items: any[],
  filenamePrefix: string = "Rekapitulasi_Hasil_Supervisi_Akademik"
) {
  if (!items || items.length === 0) {
    alert("Tidak ada data rekapitulasi supervisi akademik untuk diekspor.");
    return;
  }

  const XLSX = await import("xlsx");

  const rows = items.map((it, index) => {
    return {
      No: index + 1,
      "Nama Guru": it.teacher_name || "-",
      "NIP Guru": it.teacher_nip || "-",
      "Mata Pelajaran": it.subject || "-",
      "Administrasi": it.administrasi_score ?? 0,
      "Observasi Pembelajaran di Kelas": it.observasi_score ?? 0,
      "Perencanaan": it.perencanaan_score ?? 0,
      "Pelaksanaan Pembelajaran": it.pelaksanaan_score ?? 0,
      "Evaluasi": it.evaluasi_score ?? 0,
      "Rata-Rata": it.average_display || it.average_score || 0,
      "Rencana Tindak Lanjut": it.follow_up_plan || "-",
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);

  worksheet["!cols"] = [
    { wch: 5 },  // No
    { wch: 30 }, // Nama Guru
    { wch: 24 }, // NIP Guru
    { wch: 22 }, // Mapel
    { wch: 14 }, // Administrasi
    { wch: 28 }, // Observasi Pembelajaran di Kelas
    { wch: 15 }, // Perencanaan
    { wch: 25 }, // Pelaksanaan Pembelajaran
    { wch: 12 }, // Evaluasi
    { wch: 14 }, // Rata-Rata
    { wch: 55 }, // Rencana Tindak Lanjut
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Rekap Supervisi Akademik");

  const dateStr = new Date().toISOString().split("T")[0];
  XLSX.writeFile(workbook, `MINDASIH_${filenamePrefix}_${dateStr}.xlsx`);
}
