import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const schoolId = auth.profile.school_id || "global";

    // 1. Ambil Identitas Sekolah & Kepala Sekolah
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

    // 2. Ambil Semua Respon Warga Sekolah yang Masuk
    let profilesQuery = supabaseAdmin
      .from("profiles")
      .select("id, user_id, school_id, full_name, employee_number, student_number, positions!profiles_position_id_fkey(name), profile_roles(roles(code, name))");

    if (!auth.roleCodes.includes("SUPER_ADMIN") && auth.profile.school_id) {
      profilesQuery = profilesQuery.eq("school_id", auth.profile.school_id);
    }

    const { data: profilesData } = await profilesQuery;
    const profileMap = new Map<string, any>();
    if (profilesData) {
      profilesData.forEach((p: any) => {
        const role = Array.isArray(p.profile_roles?.[0]?.roles)
          ? p.profile_roles[0].roles[0]
          : p.profile_roles?.[0]?.roles;
        const pos = Array.isArray(p.positions) ? p.positions[0]?.name : p.positions?.name;
        const profObj = {
          ...p,
          roleCode: role?.code || "TEACHER",
          roleName: role?.name || "Guru",
          positionName: pos || "",
        };
        profileMap.set(p.user_id, profObj);
        profileMap.set(p.id, profObj);
      });
    }

    // 2. Ambil Instrumen Penjaringan Aspirasi Warga Satuan Pendidikan
    const { data: aspInst } = await supabaseAdmin
      .from("instruments")
      .select("id")
      .or("title.ilike.%Aspirasi%,target_role.eq.Warga Sekolah")
      .eq("is_active", true);

    const aspInstIds = aspInst?.map((i) => i.id) || [];

    // Ambil progress khusus instrumen aspirasi warga
    let progressList: any[] = [];
    if (aspInstIds.length > 0) {
      const { data: pList } = await supabaseAdmin
        .from("user_instrument_progress")
        .select("id, user_id, instrument_id, is_completed, instruments(title, target_role)")
        .in("instrument_id", aspInstIds);
      progressList = pList || [];
    }

    const progressIds = progressList?.map((p) => p.id) || [];

    // Ambil respon user (baik uraian maupun pilihan skor)
    let responses: any[] = [];
    if (progressIds.length > 0) {
      const { data: respData } = await supabaseAdmin
        .from("user_responses")
        .select("id, progress_id, score_value, text_response, answered_at, questions(order_number, question_text)")
        .in("progress_id", progressIds);
      responses = respData || [];
    }

    // Kelompokkan respon yang masuk berdasarkan grup warga sekolah
    const rawResponsesByGroup = {
      guru: [] as any[],
      siswa: [] as any[],
      orangTua: [] as any[],
      komite: [] as any[],
      tendik: [] as any[],
    };

    if (progressList && responses.length > 0) {
      const progMap = new Map<string, any>();
      progressList.forEach((p) => progMap.set(p.id, p));

      responses.forEach((r) => {
        const prog = progMap.get(r.progress_id);
        if (!prog) return;

        const prof = profileMap.get(prog.user_id);
        const roleCode = prof?.roleCode || "TEACHER";
        const targetRole = prog.instruments?.target_role || "";
        const posName = (prof?.positionName || "").toLowerCase();
        const roleName = (prof?.roleName || "").toLowerCase();

        let cleanQText = r.questions?.question_text || "";
        cleanQText = cleanQText.replace(/^\[TIPE:URAIAN\]\s*/i, "").replace(/^\[URAIAN\]\s*/i, "").trim();

        const item = {
          respondentName: prof?.full_name || "Responden",
          roleName: prof?.positionName || prof?.roleName || targetRole || "Warga Sekolah",
          questionText: cleanQText,
          textResponse: r.text_response || "",
          scoreValue: r.score_value,
          instrumentTitle: prog.instruments?.title || "Instrumen Kuesioner",
          answeredAt: r.answered_at,
        };

        if (
          posName.includes("wali") ||
          posName.includes("orang tua") ||
          roleName.includes("wali") ||
          roleName.includes("orang tua") ||
          targetRole === "Wali Siswa"
        ) {
          rawResponsesByGroup.orangTua.push(item);
        } else if (roleCode === "STUDENT" || targetRole === "Siswa" || roleName.includes("siswa")) {
          rawResponsesByGroup.siswa.push(item);
        } else if (roleCode === "STAFF" || targetRole === "Tendik" || roleName.includes("tendik") || roleName.includes("tenaga kependidikan")) {
          rawResponsesByGroup.tendik.push(item);
        } else if (roleCode === "COMMITTEE" || targetRole === "Komite" || targetRole === "Masyarakat" || roleName.includes("komite") || roleName.includes("masyarakat")) {
          rawResponsesByGroup.komite.push(item);
        } else {
          rawResponsesByGroup.guru.push(item);
        }
      });
    }

    // 3. Ambil Saved LK 05 Data dari Storage
    const storagePath = `aspiration_mapping/lk05_${schoolId}.json`;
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
      console.warn("Belum ada file LK 05 tersimpan, menggunakan template awal.");
    }

    const isSaved = Boolean(savedLkData);

    // Initial clean template jika belum pernah disimpan
    if (!savedLkData) {
      savedLkData = {
        metadata: {
          nomorLK: "LK 05. Pemetaan Aspirasi Warga Satuan Pendidikan",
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
            kelompok: "Guru",
            aspirasi: "",
            permasalahan: "",
            kaitanVisiMisi: "",
            catatan: "",
          },
          {
            kelompok: "Peserta Didik",
            aspirasi: "",
            permasalahan: "",
            kaitanVisiMisi: "",
            catatan: "",
          },
          {
            kelompok: "Orang Tua / Wali Siswa",
            aspirasi: "",
            permasalahan: "",
            kaitanVisiMisi: "",
            catatan: "",
          },
          {
            kelompok: "Komite / Masyarakat",
            aspirasi: "",
            permasalahan: "",
            kaitanVisiMisi: "",
            catatan: "",
          },
          {
            kelompok: "Tenaga Kependidikan",
            aspirasi: "",
            permasalahan: "",
            kaitanVisiMisi: "",
            catatan: "",
          },
        ],
        bagian2: [
          {
            tema: "Pembelajaran",
            uraian: "",
            sumber: "Guru, Peserta Didik",
          },
          {
            tema: "Lingkungan Belajar",
            uraian: "",
            sumber: "Peserta Didik, Orang Tua",
          },
          {
            tema: "Karakter Murid",
            uraian: "",
            sumber: "Guru, Orang Tua, Komite",
          },
          {
            tema: "Kemitraan",
            uraian: "",
            sumber: "Komite, Masyarakat, Orang Tua",
          },
          {
            tema: "Lainnya",
            uraian: "",
            sumber: "Tenaga Kependidikan",
          },
        ],
        bagian3: [
          {
            temuanUtama: "",
            implikasi: "",
          },
        ],
        bagian4: {
          pertanyaan1: "",
          pertanyaan2: "",
          pertanyaan3: "",
        },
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
        rawResponsesByGroup,
        totalResponsesCount: responses.length,
      },
    });
  } catch (err: any) {
    console.error("Gagal memuat LK 05 Pemetaan Aspirasi:", err);
    return NextResponse.json(
      { success: false, message: err.message || "Gagal memuat data pemetaan aspirasi." },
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
        { success: false, message: "Struktur data LK 05 tidak lengkap." },
        { status: 400 }
      );
    }

    const storagePath = `aspiration_mapping/lk05_${schoolId}.json`;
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
      message: "Data LK 05 Pemetaan Aspirasi berhasil disimpan!",
    });
  } catch (err: any) {
    console.error("Gagal menyimpan LK 05:", err);
    return NextResponse.json(
      { success: false, message: err.message || "Gagal menyimpan data." },
      { status: 500 }
    );
  }
}
