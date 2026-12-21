import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getAuthenticatedProfile } from "@/lib/server-auth";
import { calculateStage1, calculateStage2, calculateStage3, calculateCumulative } from "@/lib/scoring";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const auth = await getAuthenticatedProfile(request);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const paramUserId = searchParams.get("userId");

    const isHeadmasterOrAdmin = auth.roleCodes.some(code => code === "HEADMASTER" || code === "ADMIN" || code === "SUPER_ADMIN");

    // Only Headmasters & SuperAdmins can view someone else's print data
    const targetUserId = (paramUserId && (isHeadmasterOrAdmin || paramUserId === auth.profile.user_id))
      ? paramUserId
      : auth.profile.user_id;

    // 1. Fetch Config, Signature & Target User Profile
    const [resConfig, resSig, resUserSig, resProfile] = await Promise.all([
      supabaseAdmin
        .from("app_config")
        .select("id, school_name, school_logo_url, app_logo_url, address, district, regency, province, headmaster_name, headmaster_nip, academic_year, active_semester, theme_color")
        .eq("id", 1)
        .single(),
      supabaseAdmin.from("app_settings").select("value").eq("key", "headmaster_signature").maybeSingle(),
      supabaseAdmin.from("app_settings").select("value").in("key", [`user_signature_${targetUserId}`]).maybeSingle(),
      supabaseAdmin.from("profiles").select(`
        id,
        user_id,
        full_name,
        employee_number,
        student_number,
        class_name,
        positions!profiles_position_id_fkey (
          id,
          name
        ),
        profile_roles (
          role_id,
          roles (
            code,
            name
          )
        )
      `).eq("user_id", targetUserId).maybeSingle()
    ]);

    const appConfig = resConfig?.data || null;
    const headmasterSignature = resSig?.data?.value?.base64 || null;
    const respondentSignature = resUserSig?.data?.value?.url || resUserSig?.data?.value?.base64 || null;
    const targetProfile = resProfile?.data || null;

    if (!targetProfile) {
      return NextResponse.json({
        success: false,
        message: "Profil pengguna tidak ditemukan."
      }, { status: 404 });
    }

    // 2. Determine target role
    let targetRole = "Guru";
    const firstRole = targetProfile.profile_roles?.[0]?.roles as any;
    const roleCode = (Array.isArray(firstRole) ? firstRole[0]?.code : firstRole?.code) || "";
    const roleName = (Array.isArray(firstRole) ? firstRole[0]?.name : firstRole?.name) || "";

    if (roleCode === "STUDENT" || roleName === "Siswa") targetRole = "Siswa";
    else if (roleCode === "STAFF" || roleName === "Tenaga Kependidikan" || roleName === "Tendik") targetRole = "Tendik";

    // 3. Find user progress for targetUserId
    const { data: userProgressArr } = await supabaseAdmin
      .from("user_instrument_progress")
      .select("id, user_id, instrument_id, current_stage_number, is_completed, started_at, completed_at")
      .eq("user_id", targetUserId)
      .order("is_completed", { ascending: false })
      .order("started_at", { ascending: false })
      .limit(1);

    const userProgress = userProgressArr?.[0] || null;

    let targetInstrumentId = userProgress?.instrument_id;

    if (!targetInstrumentId) {
      const { data: instDataArr } = await supabaseAdmin
        .from("instruments")
        .select("id, target_role")
        .eq("is_active", true)
        .in("target_role", [targetRole, "Warga Sekolah"])
        .order("created_at", { ascending: true });

      const instData =
        instDataArr?.find((i: any) => i.target_role === targetRole) ||
        instDataArr?.find((i: any) => i.target_role === "Warga Sekolah") ||
        instDataArr?.[0];

      targetInstrumentId = instData?.id;
    }

    if (!targetInstrumentId || !userProgress) {
      return NextResponse.json({
        success: true,
        hasData: false,
        fullProfile: targetProfile,
        appConfig,
        headmasterSignature
      });
    }

    // 4. Fetch instrument details & stages
    const [{ data: instData }, { data: stagesData }] = await Promise.all([
      supabaseAdmin
        .from("instruments")
        .select("id, title, description, target_role")
        .eq("id", targetInstrumentId)
        .single(),
      supabaseAdmin
        .from("instrument_stages")
        .select("id, instrument_id, stage_number, title, description, required_questions_count")
        .eq("instrument_id", targetInstrumentId),
    ]);

    const stage1 = stagesData?.find(s => s.stage_number === 1);
    const stage2 = stagesData?.find(s => s.stage_number === 2);
    const stage3 = stagesData?.find(s => s.stage_number === 3);

    const isUniversal = Boolean(
      instData?.target_role === "Warga Sekolah" ||
      instData?.title?.toLowerCase().includes("warga sekolah") ||
      (stage1 && !stage2 && !stage3)
    );

    // 5. Fetch questions for all stages
    const stageIds = stagesData?.map(s => s.id) || [];
    const { data: questionsData } = await supabaseAdmin
      .from("questions")
      .select("id, stage_id, order_number, question_text")
      .in("stage_id", stageIds)
      .order("order_number", { ascending: true });

    const questionMap = new Map();
    if (questionsData) {
      questionsData.forEach(q => questionMap.set(q.id, q));
    }

    const stage1Questions = stage1 && questionsData ? questionsData.filter(q => q.stage_id === stage1.id) : [];
    const stage2Questions = stage2 && questionsData ? questionsData.filter(q => q.stage_id === stage2.id) : [];
    const stage3Questions = stage3 && questionsData ? questionsData.filter(q => q.stage_id === stage3.id) : [];

    // 6. Fetch user responses
    const { data: responses } = await supabaseAdmin
      .from("user_responses")
      .select("score_value, question_id")
      .eq("progress_id", userProgress.id);

    const stage1Answers: Record<number, number> = {};
    let stage1OddCount = 0;
    let stage1EvenCount = 0;
    let stage1Result = null;

    const stage2Answers: Record<number, number> = {};
    let stage2Result = null;

    const stage3Answers: Record<number, number> = {};
    let stage3Result = null;

    let cumulativeResult = null;
    let universalAnswersList: { order_number: number; score_value: number }[] = [];

    if (responses) {
      const getQInfo = (r: any) => {
        const q = questionMap.get(r.question_id);
        return {
          stageId: q?.stage_id,
          orderNumber: q?.order_number
        };
      };

      let s1AnswersArray: any[] = [];
      let s2AnswersArray: any[] = [];

      if (stage1) {
        const s1Resp = responses.filter((r: any) => getQInfo(r).stageId === stage1.id);
        s1AnswersArray = s1Resp.map((r: any) => {
          const ord = getQInfo(r).orderNumber;
          stage1Answers[ord] = r.score_value;
          if (r.score_value === 1) {
            if (ord % 2 !== 0) stage1OddCount++;
            else stage1EvenCount++;
          }
          return { order_number: ord, score_value: r.score_value };
        });
        stage1Result = calculateStage1(s1AnswersArray);
        universalAnswersList = s1AnswersArray;
      }

      if (stage2) {
        const s2Resp = responses.filter((r: any) => getQInfo(r).stageId === stage2.id);
        s2AnswersArray = s2Resp.map((r: any) => {
          const ord = getQInfo(r).orderNumber;
          stage2Answers[ord] = r.score_value;
          return { order_number: ord, score_value: r.score_value };
        });
        stage2Result = calculateStage2(s2AnswersArray);
      }

      if (stage3) {
        const s3Resp = responses.filter((r: any) => getQInfo(r).stageId === stage3.id);
        const s3AnswersArray = s3Resp.map((r: any) => {
          const ord = getQInfo(r).orderNumber;
          stage3Answers[ord] = r.score_value;
          return { order_number: ord, score_value: r.score_value };
        });
        stage3Result = calculateStage3(s3AnswersArray);
      }

      if (userProgress.is_completed || stage2Result) {
        cumulativeResult = calculateCumulative(stage1Result, stage2Result, stage3Result, roleName, s1AnswersArray, s2AnswersArray);
      }
    }

    const hasData = Boolean(responses && responses.length > 0);

    return NextResponse.json({
      success: true,
      hasData,
      isUniversal,
      instrumentTitle: instData?.title || "Instrumen Pemetaan Pola Pikir",
      universalAnswers: universalAnswersList,
      fullProfile: targetProfile,
      appConfig,
      headmasterSignature,
      respondentSignature,
      teacherSignature: respondentSignature,
      stage1Questions,
      stage1Answers,
      stage1OddCount,
      stage1EvenCount,
      stage1Result,
      stage2Questions,
      stage2Answers,
      stage2Result,
      stage3Questions,
      stage3Answers,
      stage3Result,
      cumulativeResult
    });

  } catch (err: any) {
    console.error("Gagal mengambil data cetak hasil:", err);
    return NextResponse.json({
      success: false,
      message: err.message || "Gagal memproses data cetak."
    }, { status: 500 });
  }
}
