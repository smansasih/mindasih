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
    let strength = "-";
    let sScore = 0;
    let challenge = "-";
    let cScore = 0;

    if (item.stage2?.radarData && item.stage2.radarData.length > 0) {
      const sorted = [...item.stage2.radarData].sort((a: any, b: any) => b.A - a.A);
      strength = sorted[0]?.subject || "-";
      sScore = sorted[0]?.A || 0;
      challenge = sorted[sorted.length - 1]?.subject || "-";
      cScore = sorted[sorted.length - 1]?.A || 0;
    }

    return {
      "No": index + 1,
      "Nama Lengkap": item.name || "-",
      "Peran / Role": item.role || "-",
      "NIP / NIS": item.nip && item.nip !== "-" ? item.nip : item.nis || "-",
      "Jabatan / Kelas": item.jabatan && item.jabatan !== "-" ? item.jabatan : item.kelas || "-",
      "Kategori Mindset": item.mindset || "Belum Tes",
      "Skor Total (%)": item.score || 0,
      "Dimensi Keunggulan": strength,
      "Skor Keunggulan (%)": sScore,
      "Dimensi Tantangan": challenge,
      "Skor Tantangan (%)": cScore,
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
    { wch: 32 }, // Dimensi Keunggulan
    { wch: 18 }, // Skor Keunggulan
    { wch: 32 }, // Dimensi Tantangan
    { wch: 18 }, // Skor Tantangan
    { wch: 16 }, // Status Refleksi
    { wch: 20 }  // Status Pengembangan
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
