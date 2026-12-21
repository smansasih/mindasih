import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getAuthenticatedProfile } from "@/lib/server-auth";

export async function GET(request: Request) {
  try {
    const auth = await getAuthenticatedProfile(request);

    if (!auth.ok) {
      return auth.response;
    }

    const { profile, roleCodes } = auth;
    const isSuperAdmin = roleCodes.includes("SUPER_ADMIN");
    const isAdmin = roleCodes.includes("ADMIN");
    const isHeadmaster = roleCodes.includes("HEADMASTER");
    const isTeacher = roleCodes.includes("TEACHER");
    const isStaff = roleCodes.includes("STAFF");
    const isStudent = roleCodes.includes("STUDENT");
    const isCommittee = roleCodes.includes("COMMITTEE");

    // 1. For Admin / Headmaster: Fast count statistics
    if (isHeadmaster || isAdmin) {
      let profilesQuery = supabaseAdmin
        .from("profiles")
        .select("id, profile_roles(roles(code))");

      if (auth.profile.school_id) {
        profilesQuery = profilesQuery.eq("school_id", auth.profile.school_id);
      }

      const { data: allProfiles } = await profilesQuery;

      let guru = 0;
      let tendik = 0;
      let siswa = 0;
      let komite = 0;

      (allProfiles || []).forEach((p: any) => {
        const roles = p.profile_roles?.map((pr: any) => pr.roles?.code) || [];
        if (roles.includes("TEACHER")) guru++;
        else if (roles.includes("STAFF")) tendik++;
        else if (roles.includes("STUDENT")) siswa++;
        else if (roles.includes("COMMITTEE")) komite++;
      });

      return NextResponse.json({
        success: true,
        data: {
          hmStats: { guru, tendik, siswa, komite },
        },
      });
    }

    // 2. For Teacher / Staff / Student / Committee / Parents: Parallel aggregated fetch
    const allowedTargetRoles = ["Warga Sekolah"];
    if (isTeacher) allowedTargetRoles.push("Guru");
    if (isStudent) allowedTargetRoles.push("Siswa");
    if (isStaff) allowedTargetRoles.push("Tendik");
    if (isCommittee) allowedTargetRoles.push("Komite", "Wali Siswa", "Masyarakat");
    // Also check if profile position or role contains parent/wali
    const posName = Array.isArray(profile.positions) ? profile.positions[0]?.name : (profile.positions as any)?.name;
    if (posName?.toLowerCase().includes("wali") || posName?.toLowerCase().includes("orang tua") || posName?.toLowerCase().includes("masyarakat")) {
      allowedTargetRoles.push("Wali Siswa", "Komite", "Masyarakat");
    }

    // Prepare parallel promises
    const instQuery = supabaseAdmin
      .from("instruments")
      .select("id, title, description, target_role, is_active, instrument_stages(id, stage_number, title, required_questions_count)")
      .in("target_role", Array.from(new Set(allowedTargetRoles)))
      .order("created_at", { ascending: true });

    const progressQuery = supabaseAdmin
      .from("user_instrument_progress")
      .select("id, user_id, instrument_id, current_stage_number, is_completed, started_at, completed_at")
      .eq("user_id", profile.user_id);

    const reflQuery = supabaseAdmin
      .from("user_reflections")
      .select("id, headmaster_feedback, feedback_at, updated_at")
      .eq("user_id", profile.user_id)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const actPlanQuery = supabaseAdmin
      .from("user_action_plans")
      .select("id, status, headmaster_feedback, feedback_at, updated_at")
      .eq("user_id", profile.user_id)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const rppQuery = isTeacher
      ? supabaseAdmin
          .from("lesson_plan_analyses")
          .select("id, user_id, subject, class_name, status, headmaster_notes, headmaster_reviewed_at, updated_at")
          .eq("user_id", profile.user_id)
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null });

    const schedQuery = isTeacher
      ? supabaseAdmin
          .from("app_settings")
          .select("value")
          .eq("key", "supervision_schedules")
          .maybeSingle()
      : Promise.resolve({ data: null, error: null });

    const [
      instResult,
      progressResult,
      reflResult,
      actPlanResult,
      rppResult,
      schedResult,
    ] = await Promise.all([
      instQuery,
      progressQuery,
      reflQuery,
      actPlanQuery,
      rppQuery,
      schedQuery,
    ]);

    let supervisionSchedule = null;
    if (isTeacher && schedResult?.data?.value && Array.isArray(schedResult.data.value)) {
      supervisionSchedule =
        schedResult.data.value.find(
          (s: any) =>
            s.teacher_id === profile.user_id ||
            s.teacher_nip === profile.employee_number ||
            s.teacher_name?.toLowerCase() === profile.full_name?.toLowerCase()
        ) || null;
    }

    return NextResponse.json({
      success: true,
      data: {
        instruments: instResult?.data || [],
        userProgress: progressResult?.data || [],
        reflectionFeedback: reflResult?.data || null,
        actionPlanFeedback: actPlanResult?.data || null,
        rppData: rppResult?.data || null,
        supervisionSchedule,
      },
    });
  } catch (err) {
    console.error("Dashboard summary API error:", err);
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Gagal memuat ringkasan dashboard.",
      },
      { status: 500 }
    );
  }
}
