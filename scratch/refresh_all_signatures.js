const { createClient } = require("@supabase/supabase-js");
const QRCode = require("qrcode");
const fs = require("fs");
const path = require("path");
const envPath = path.resolve(__dirname, "..", ".env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  envContent.split("\n").forEach((line) => {
    const [k, ...v] = line.trim().split("=");
    if (k && v.length > 0) {
      process.env[k.trim()] = v.join("=").trim().replace(/^["']|["']$/g, "");
    }
  });
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function formatIndonesianDate(d = new Date()) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

async function refreshAllSignatures() {
  console.log("Fetching all profiles...");
  const { data: profiles, error } = await supabase
    .from("profiles")
    .select(`
      id,
      user_id,
      full_name,
      employee_number,
      student_number,
      schools (
        name
      ),
      positions:position_id (
        name
      ),
      profile_roles (
        roles (
          code,
          name
        )
      )
    `);

  if (error) {
    console.error("Error fetching profiles:", error);
    return;
  }

  const currentDateFormatted = await formatIndonesianDate();
  console.log(`Found ${profiles.length} profiles. Updating signatures with Date: ${currentDateFormatted}...`);

  const upsertRows = [];

  for (const p of profiles) {
    const rawRole = p.profile_roles?.[0]?.roles;
    const roleCode = Array.isArray(rawRole) ? rawRole[0]?.code : rawRole?.code || "TEACHER";
    const defaultPos =
      roleCode === "HEADMASTER"
        ? "Kepala Sekolah"
        : roleCode === "TEACHER"
        ? "Guru Mata Pelajaran"
        : roleCode === "STAFF"
        ? "Tenaga Kependidikan"
        : roleCode === "STUDENT"
        ? "Siswa"
        : "Pendidik";

    const positionName = p.positions?.name || defaultPos;
    const schoolName = p.schools?.name || "SMA Negeri 1 Sumberasih";
    const identifier = p.employee_number || p.student_number || "-";
    const codeSuffix = (identifier !== "-" ? identifier : p.id || "0000").replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toUpperCase();

    const textLines = [
      "✓ TANDA TANGAN ELEKTRONIK SAH (MINDASIH)",
      `Dokumen    : Sertifikat Tanda Tangan Digital Pendidik & Tendik`,
      `Nama       : ${p.full_name}`,
      `NIP/ID     : ${identifier}`,
      `Jabatan    : ${positionName}`,
      `Unit Kerja : ${schoolName}`,
      `Disahkan   : ${currentDateFormatted}`,
      `Status     : SAH & TERDAFTAR RESMI`,
      `Kode Valid : MDS-SIG-${codeSuffix}`,
    ];

    const content = textLines.join("\n");
    const dataUrl = await QRCode.toDataURL(content, {
      errorCorrectionLevel: "H",
      width: 600,
      margin: 3,
      color: { dark: "#000000", light: "#ffffff" },
    });

    const recordValue = {
      base64: dataUrl,
      updated_at: new Date().toISOString(),
    };

    upsertRows.push({ key: `user_signature_${p.id}`, value: recordValue });
    if (p.user_id) {
      upsertRows.push({ key: `user_signature_${p.user_id}`, value: recordValue });
    }
  }

  // Also update master headmaster signature
  const hmTextLines = [
    "✓ TANDA TANGAN DIGITAL SAH (MINDASIH)",
    "Dokumen    : Dokumen Supervisi & Pembelajaran MINDASIH",
    "Pengesah   : Muhlas Fauzi, S.Pd., M.Pd (Kepala Sekolah)",
    "NIP        : 19770214 201001 1 013",
    "Unit Kerja : SMA Negeri 1 Sumberasih",
    `Disahkan   : ${currentDateFormatted}`,
    "Status     : SAH & TERDAFTAR RESMI",
    "Kode Valid : MDS-SIG-HEADMASTER",
  ];
  const hmQr = await QRCode.toDataURL(hmTextLines.join("\n"), {
    errorCorrectionLevel: "H",
    width: 600,
    margin: 3,
    color: { dark: "#000000", light: "#ffffff" },
  });
  upsertRows.push({ key: "headmaster_signature", value: { base64: hmQr, updated_at: new Date().toISOString() } });

  console.log(`Upserting ${upsertRows.length} signature records to app_settings...`);
  const { error: upsertErr } = await supabase
    .from("app_settings")
    .upsert(upsertRows, { onConflict: "key" });

  if (upsertErr) {
    console.error("Upsert error:", upsertErr);
  } else {
    console.log("Successfully updated all signature records with complete document metadata & validation date!");
  }
}

refreshAllSignatures();
