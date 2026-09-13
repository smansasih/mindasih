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

    // 2. Ambil Sumber Data: Supervisi Akademik (Telaah RPP, Observasi Prinsip PM, Observasi Pengalaman Belajar PM)
    const [rppResult, obsResult] = await Promise.all([
      supabaseAdmin
        .from("lesson_plan_analyses")
        .select(`*, profiles:user_id(full_name, employee_number, email, class_name)`)
        .order("created_at", { ascending: false }),
      supabaseAdmin
        .from("classroom_observations")
        .select(`*`)
        .order("created_at", { ascending: false }),
    ]);

    const rppList = rppResult.data || [];
    const obsList = obsResult.data || [];

    const rppSummaries = rppList.map((rpp) => {
      let headmasterNotes = "";
      if (rpp.headmaster_notes) {
        if (typeof rpp.headmaster_notes === "string" && rpp.headmaster_notes.startsWith("{")) {
          try {
            const parsed = JSON.parse(rpp.headmaster_notes);
            headmasterNotes = parsed.general_notes || "";
          } catch (e) {
            headmasterNotes = rpp.headmaster_notes;
          }
        } else {
          headmasterNotes = rpp.headmaster_notes;
        }
      }

      const items = Array.isArray(rpp.items) ? rpp.items : [];
      const criticalPoints = items
        .filter((it: any) => it.critical_notes || it.improvement_suggestion)
        .map((it: any) => ({
          itemNo: it.item_no,
          aspect: it.aspect_name || it.aspect || `Aspek ${it.item_no}`,
          criticalNotes: it.critical_notes || "",
          improvementSuggestion: it.improvement_suggestion || "",
          choice: it.choice_label || it.choice || "",
        }));

      return {
        id: rpp.id,
        teacherName: rpp.profiles?.full_name || rpp.teacher_name || "Guru",
        subject: rpp.subject || "Mata Pelajaran",
        className: rpp.class_name || rpp.profiles?.class_name || "Kelas",
        topic: rpp.topic || "-",
        status: rpp.status,
        score: rpp.final_score || rpp.score || 0,
        conclusion: rpp.conclusion || "Penerapan pembelajaran aktif dan integrasi Pembelajaran Mendalam (PPB) pada modul ajar.",
        headmasterNotes,
        criticalPoints,
        reviewedAt: rpp.headmaster_reviewed_at || rpp.updated_at,
      };
    });

    // 2b. Ekstraksi Observasi Prinsip PM (Berkesadaran, Bermakna, Menggembirakan)
    const principlesSummaries = obsList.map((obs) => {
      const pd = obs.principles_data || {};
      const berkesadaran = pd.berkesadaran?.items || [];
      const bermakna = pd.bermakna?.items || [];
      const menggembirakan = pd.menggembirakan?.items || [];

      return {
        id: obs.id,
        teacherName: obs.teacher_name || "Guru",
        subject: obs.subject || "Mata Pelajaran",
        className: obs.class_name || "Kelas",
        observationDate: obs.observation_date,
        berkesadaran: berkesadaran.map((it: any) => ({
          indicator: it.indicator,
          teacherWords: it.teacher_words,
          teacherActions: it.teacher_actions,
        })),
        bermakna: bermakna.map((it: any) => ({
          indicator: it.indicator,
          teacherWords: it.teacher_words,
          teacherActions: it.teacher_actions,
        })),
        menggembirakan: menggembirakan.map((it: any) => ({
          indicator: it.indicator,
          teacherWords: it.teacher_words,
          teacherActions: it.teacher_actions,
        })),
        notes: obs.principles_notes || obs.general_notes || "",
      };
    });

    // 2c. Ekstraksi Observasi Pengalaman Belajar PM (Memahami, Mengaplikasi, Merefleksi)
    const experienceSummaries = obsList.map((obs) => {
      const ed = obs.experience_data || {};
      const memahami = ed.memahami?.items || [];
      const mengaplikasi = ed.mengaplikasi?.items || [];
      const merefleksi = ed.merefleksi?.items || [];

      return {
        id: obs.id,
        teacherName: obs.teacher_name || "Guru",
        subject: obs.subject || "Mata Pelajaran",
        className: obs.class_name || "Kelas",
        observationDate: obs.observation_date,
        memahami: memahami.map((it: any) => ({
          indicator: it.indicator,
          teacherWords: it.teacher_words,
          teacherActions: it.teacher_actions,
        })),
        mengaplikasi: mengaplikasi.map((it: any) => ({
          indicator: it.indicator,
          teacherWords: it.teacher_words,
          teacherActions: it.teacher_actions,
        })),
        merefleksi: merefleksi.map((it: any) => ({
          indicator: it.indicator,
          teacherWords: it.teacher_words,
          teacherActions: it.teacher_actions,
        })),
        notes: obs.experience_notes || obs.general_notes || "",
      };
    });

    // 3. Ambil Saved LK 06 dari Storage
    const storagePath = `vision_mission/lk06_${schoolId}.json`;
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
      console.warn("Belum ada file LK 06 tersimpan.");
    }

    const isSaved = Boolean(savedLkData);

    // Initial clean template jika belum tersimpan
    if (!savedLkData) {
      savedLkData = {
        metadata: {
          nomorLK: "LK 06. Perumusan Visi, Misi, dan Tujuan Satuan Pendidikan",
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
            temuanRpp: "",
            kesesuaianPPB: "Sebagian",
            catatan: "",
          },
          {
            komponen: "Misi",
            temuanRpp: "",
            kesesuaianPPB: "Sebagian",
            catatan: "",
          },
          {
            komponen: "Tujuan",
            temuanRpp: "",
            kesesuaianPPB: "Sebagian",
            catatan: "",
          },
        ],
        bagian2: [
          {
            komponen: "Visi",
            kesenjangan: "",
            dampak: "",
          },
          {
            komponen: "Misi",
            kesenjangan: "",
            dampak: "",
          },
          {
            komponen: "Tujuan",
            kesenjangan: "",
            dampak: "",
          },
        ],
        bagian3: [
          {
            komponen: "Visi",
            rumusanSaatIni: "",
            perbaikan: "",
            rumusanBaru: "",
          },
          {
            komponen: "Misi",
            rumusanSaatIni: "",
            perbaikan: "",
            rumusanBaru: "",
          },
          {
            komponen: "Tujuan",
            rumusanSaatIni: "",
            perbaikan: "",
            rumusanBaru: "",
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
        rppSummaries,
        principlesSummaries,
        experienceSummaries,
        totalRppCount: rppSummaries.length,
        totalObsCount: obsList.length,
      },
    });
  } catch (err: any) {
    console.error("Gagal memuat LK 06 Perumusan Visi Misi:", err);
    return NextResponse.json(
      { success: false, message: err.message || "Gagal memuat data LK 06." },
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
        { success: false, message: "Struktur data LK 06 tidak lengkap." },
        { status: 400 }
      );
    }

    const storagePath = `vision_mission/lk06_${schoolId}.json`;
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
      message: "Data LK 06 Perumusan Visi, Misi, dan Tujuan berhasil disimpan!",
    });
  } catch (err: any) {
    console.error("Gagal menyimpan LK 06:", err);
    return NextResponse.json(
      { success: false, message: err.message || "Gagal menyimpan data." },
      { status: 500 }
    );
  }
}
