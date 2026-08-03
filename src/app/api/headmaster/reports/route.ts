import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";
import { calculateStage1, calculateStage2, calculateStage3, calculateCumulative } from "@/lib/scoring";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    // 1. Ambil Profil Pengguna
    const { data: profilesData } = await supabaseAdmin
      .from("profiles")
      .select("user_id, full_name, employee_number, student_number, class_name, positions(name), profile_roles(roles(code, name))");

    const profileMap = new Map();
    if (profilesData) {
      profilesData.forEach(p => profileMap.set(p.user_id, p));
    }

    // 2. Ambil Progress (Siapa saja yang sudah mengisi instrumen)
    const { data: progressData } = await supabaseAdmin
      .from("user_instrument_progress")
      .select("id, user_id");

    // 3. Ambil Responses untuk menghitung Mindset
    const { data: responses } = await supabaseAdmin
      .from("user_responses")
      .select("progress_id, score_value, questions(stage_id, order_number)");

    const { data: stages } = await supabaseAdmin.from("instrument_stages").select("id, stage_number");
    const stage1Ids = stages?.filter(s => s.stage_number === 1).map(s => s.id) || [];
    const stage2Ids = stages?.filter(s => s.stage_number === 2).map(s => s.id) || [];
    const stage3Ids = stages?.filter(s => s.stage_number === 3).map(s => s.id) || [];

    const userScores = new Map();

    if (progressData && responses) {
      progressData.forEach(prog => {
        const progResponses = responses.filter(r => r.progress_id === prog.id);
        
        let s1Res = null, s2Res = null, s3Res = null;

        if (stage1Ids.length > 0) {
          const s1A = progResponses.filter((r: any) => {
            const stId = Array.isArray(r.questions) ? r.questions[0]?.stage_id : r.questions?.stage_id;
            return stage1Ids.includes(stId);
          }).map((r: any) => {
            const ord = Array.isArray(r.questions) ? r.questions[0]?.order_number : r.questions?.order_number;
            return { order_number: ord, score_value: r.score_value };
          });
          s1Res = calculateStage1(s1A);
        }
        if (stage2Ids.length > 0) {
          const s2A = progResponses.filter((r: any) => {
            const stId = Array.isArray(r.questions) ? r.questions[0]?.stage_id : r.questions?.stage_id;
            return stage2Ids.includes(stId);
          }).map((r: any) => {
            const ord = Array.isArray(r.questions) ? r.questions[0]?.order_number : r.questions?.order_number;
            return { order_number: ord, score_value: r.score_value };
          });
          s2Res = calculateStage2(s2A);
        }
        if (stage3Ids.length > 0) {
          const s3A = progResponses.filter((r: any) => {
            const stId = Array.isArray(r.questions) ? r.questions[0]?.stage_id : r.questions?.stage_id;
            return stage3Ids.includes(stId);
          }).map((r: any) => {
            const ord = Array.isArray(r.questions) ? r.questions[0]?.order_number : r.questions?.order_number;
            return { order_number: ord, score_value: r.score_value };
          });
          s3Res = calculateStage3(s3A);
        }

        const userProfile = profileMap.get(prog.user_id);
        const roleName = userProfile?.profile_roles?.[0]?.roles?.name || "";
        const cumulative = calculateCumulative(s1Res, s2Res, s3Res, roleName);
        if (cumulative && s2Res) {
          userScores.set(prog.user_id, {
            cumulative,
            stage2: s2Res
          });
        }
      });
    }

    // 4. Ambil Refleksi
    const { data: reflections } = await supabaseAdmin
      .from("user_reflections")
      .select("user_id, id");

    const reflectionSet = new Set(reflections?.map(r => r.user_id) || []);

    // 5. Ambil Aksi Nyata
    const { data: actionPlans } = await supabaseAdmin
      .from("user_action_plans")
      .select("user_id, status");
      
    const planMap = new Map();
    if (actionPlans) {
      actionPlans.forEach(p => planMap.set(p.user_id, p.status)); // Takes the latest if multiple
    }

    // 6. Rangkum Semua Data
    const reportData = [];
    let totalScore = 0;
    let validCount = 0;

    for (const [userId, profile] of profileMap.entries()) {
      const scoreData = userScores.get(userId);
      const has_reflection = reflectionSet.has(userId);
      const action_plan_status = planMap.get(userId) || "Belum Mengajukan";
      
      const roleName = profile.profile_roles?.[0]?.roles?.name || "Belum Diatur";
      
      // Filter out Super Admin & Headmaster from reports
      const roleCode = profile.profile_roles?.[0]?.roles?.code;
      if (roleCode === "SUPER_ADMIN" || roleCode === "HEADMASTER") {
        continue;
      }

      if (scoreData) {
        // Konversi persentase skor dari stage 2: (totalScore / 60) * 100
        const percentageScore = (scoreData.stage2.totalScore / 60) * 100;
        totalScore += percentageScore;
        validCount++;
        
        reportData.push({
          user_id: userId,
          name: profile.full_name || "Tanpa Nama",
          nip: profile.employee_number || "-",
          nis: profile.student_number || "-",
          jabatan: profile.positions?.name || "-",
          kelas: profile.class_name || "-",
          role: roleName,
          mindset: scoreData.cumulative.finalMindset.split(" (")[0], // e.g. "Growth Mindset"
          score: percentageScore,
          has_reflection,
          action_plan_status
        });
      } else {
        reportData.push({
          user_id: userId,
          name: profile.full_name || "Tanpa Nama",
          nip: profile.employee_number || "-",
          nis: profile.student_number || "-",
          jabatan: profile.positions?.name || "-",
          kelas: profile.class_name || "-",
          role: roleName,
          mindset: "Belum Tes",
          score: 0,
          has_reflection,
          action_plan_status
        });
      }
    }

    // Urutkan berdasarkan Abjad A-Z (sesuai request)
    reportData.sort((a, b) => a.name.localeCompare(b.name));

    const totalUsers = reportData.length;
    const schoolIndex = totalUsers > 0 ? (totalScore / totalUsers) : 0;

    return NextResponse.json({ 
      success: true, 
      data: {
        users: reportData,
        schoolIndex
      }
    });

  } catch (err) {
    console.error("Reports API Error:", err);
    return NextResponse.json({ success: false, message: "Gagal mengambil data laporan." }, { status: 500 });
  }
}
