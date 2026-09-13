import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const schoolId = auth.profile.school_id || "global";

    // 1. Identitas Sekolah & Kepala Sekolah
    const { data: config } = await supabaseAdmin
      .from("app_config")
      .select("school_name, academic_year, active_semester, school_logo_url")
      .eq("id", 1)
      .maybeSingle();

    const profileSchoolName = Array.isArray(auth.profile.schools)
      ? auth.profile.schools[0]?.name
      : (auth.profile.schools as any)?.name;

    const schoolName = config?.school_name || profileSchoolName || "SMA Negeri 1 Sumberasih";
    const headmasterName = auth.profile.full_name || "Muhlas Fauzi, S.Pd., M.Pd";
    const headmasterNip = auth.profile.employee_number || "-";

    // Ambil tanda tangan kepala sekolah dari app_settings
    const { data: signSetting } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .or(`key.eq.user_signature_${auth.profile.user_id},key.eq.user_signature_${auth.profile.id}`)
      .maybeSingle();

    const headmasterSignatureUrl = signSetting?.value?.url || signSetting?.value?.base64 || null;

    // 2. Ambil Data Sumber Terpadu: LK 05 (Aspirasi) & LK 06 (Perumusan)
    let lk05Data = null;
    let lk06Data = null;

    try {
      const { data: f05 } = await supabaseAdmin.storage
        .from("public_assets")
        .download(`aspiration_mapping/lk05_${schoolId}.json`);
      if (f05) lk05Data = JSON.parse(await f05.text());
    } catch (e) {
      console.warn("LK 05 file not found for fusion.");
    }

    try {
      const { data: f06 } = await supabaseAdmin.storage
        .from("public_assets")
        .download(`vision_mission/lk06_${schoolId}.json`);
      if (f06) lk06Data = JSON.parse(await f06.text());
    } catch (e) {
      console.warn("LK 06 file not found for fusion.");
    }

    // 3. Ambil Saved LK 07 dari Storage
    const storagePath = `vision_mission/lk07_${schoolId}.json`;
    let savedLkData = null;

    try {
      const { data: fileData, error: fileError } = await supabaseAdmin.storage
        .from("public_assets")
        .download(storagePath);

      if (!fileError && fileData) {
        const text = await fileData.text();
        savedLkData = JSON.parse(text);
      }
    } catch (e) {
      console.warn("Belum ada file LK 07 tersimpan.");
    }

    const isSaved = Boolean(savedLkData);

    // Initial clean template jika belum tersimpan
    if (!savedLkData) {
      savedLkData = {
        metadata: {
          nomorLK: "LK 07. Review, Finalisasi, dan Integrasi Visi, Misi, dan Tujuan Satuan Pendidikan Dalam Perencanaan Satuan Pendidikan",
          namaPeserta: headmasterName,
          namaSekolah: schoolName,
          kabupaten: "Probolinggo",
          fase: "Implementasi",
          tanggalDokumen: new Date().toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
          }),
        },
        bagian1: [
          {
            komponen: "Visi",
            rumusanSebelumnya: "",
            masukanWarga: "",
            perbaikan: "",
            rumusanFinal: "",
          },
          {
            komponen: "Misi",
            rumusanSebelumnya: "",
            masukanWarga: "",
            perbaikan: "",
            rumusanFinal: "",
          },
          {
            komponen: "Tujuan",
            rumusanSebelumnya: "",
            masukanWarga: "",
            perbaikan: "",
            rumusanFinal: "",
          },
        ],
        bagian2: [
          {
            komponen: "Visi",
            program: "",
            kegiatan: "",
            tujuanKegiatan: "",
            kaitanPPB: "",
          },
          {
            komponen: "Misi",
            program: "",
            kegiatan: "",
            tujuanKegiatan: "",
            kaitanPPB: "",
          },
          {
            komponen: "Tujuan",
            program: "",
            kegiatan: "",
            tujuanKegiatan: "",
            kaitanPPB: "",
          },
        ],
        bagian3: [
          {
            program: "",
            kegiatan: "",
            indikatorKeberhasilan: "",
            masukRKS: "Ya",
            masukRKAS: "Ya",
            keterangan: "",
          },
          {
            program: "",
            kegiatan: "",
            indikatorKeberhasilan: "",
            masukRKS: "Ya",
            masukRKAS: "Ya",
            keterangan: "",
          },
        ],
        bagian4: [
          {
            programPrioritas: "",
            alasanPrioritas: "",
            dampakVisiMisi: "",
          },
        ],
      };
    }

    return NextResponse.json({
      success: true,
      data: {
        schoolName,
        headmasterName,
        headmasterNip,
        headmasterSignatureUrl,
        savedLkData,
        isSaved,
        sources: {
          lk05: lk05Data,
          lk06: lk06Data,
        },
      },
    });
  } catch (err: any) {
    console.error("Gagal memuat LK 07 Integrasi Visi Misi:", err);
    return NextResponse.json(
      { success: false, message: err.message || "Gagal memuat data LK 07." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const schoolId = auth.profile.school_id || "global";
    const body = await request.json();

    if (!body || !body.bagian1 || !body.bagian2 || !body.bagian3 || !body.bagian4) {
      return NextResponse.json(
        { success: false, message: "Struktur data LK 07 tidak lengkap." },
        { status: 400 }
      );
    }

    const storagePath = `vision_mission/lk07_${schoolId}.json`;
    const payload = {
      ...body,
      updatedAt: new Date().toISOString(),
      updatedBy: auth.profile.full_name || auth.profile.id,
    };

    const { error: uploadError } = await supabaseAdmin.storage
      .from("public_assets")
      .upload(storagePath, Buffer.from(JSON.stringify(payload, null, 2)), {
        upsert: true,
        contentType: "application/json",
      });

    if (uploadError) {
      throw uploadError;
    }

    return NextResponse.json({
      success: true,
      message: "Data LK 07 Review, Finalisasi, dan Integrasi Visi, Misi & Tujuan berhasil disimpan!",
    });
  } catch (err: any) {
    console.error("Gagal menyimpan LK 07:", err);
    return NextResponse.json(
      { success: false, message: err.message || "Gagal menyimpan data." },
      { status: 500 }
    );
  }
}
