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
    let profilesQuery = supabaseAdmin
      .from("profiles")
      .select("user_id, school_id, full_name, employee_number, student_number, class_name, positions!profiles_position_id_fkey(name), profile_roles(roles(code, name))");

    if (!auth.roleCodes.includes("SUPER_ADMIN")) {
      if (auth.profile.school_id) {
        profilesQuery = profilesQuery.eq("school_id", auth.profile.school_id);
      } else {
        return NextResponse.json({
          success: true,
          data: {
            academicYear: "2026/2027",
            semester: "GANJIL",
            schoolName: "Sekolah Belum Terdaftar",
            schoolLogoUrl: null,
            headmasterName: auth.profile.full_name,
            headmasterNip: auth.profile.employee_number || "-",
            headmasterSignatureUrl: null,
            users: [],
          },
        });
      }
    }

    const { data: profilesData, error: profilesError } = await profilesQuery;

    if (profilesError) throw profilesError;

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

    // Group responses by progress_id for O(1) lookups
    const responsesByProgressId = new Map<string, any[]>();
    if (responses) {
      responses.forEach((r: any) => {
        let list = responsesByProgressId.get(r.progress_id);
        if (!list) {
          list = [];
          responsesByProgressId.set(r.progress_id, list);
        }
        list.push(r);
      });
    }

    const stage1Set = new Set(stage1Ids);
    const stage2Set = new Set(stage2Ids);
    const stage3Set = new Set(stage3Ids);

    if (progressData) {
      progressData.forEach(prog => {
        const progResponses = responsesByProgressId.get(prog.id) || [];
        
        const s1A: any[] = [];
        const s2A: any[] = [];
        const s3A: any[] = [];

        progResponses.forEach((r: any) => {
          const stId = Array.isArray(r.questions) ? r.questions[0]?.stage_id : r.questions?.stage_id;
          const ord = Array.isArray(r.questions) ? r.questions[0]?.order_number : r.questions?.order_number;
          const item = { order_number: ord, score_value: r.score_value };

          if (stage1Set.has(stId)) s1A.push(item);
          else if (stage2Set.has(stId)) s2A.push(item);
          else if (stage3Set.has(stId)) s3A.push(item);
        });

        const s1Res = s1A.length > 0 ? calculateStage1(s1A) : null;
        const s2Res = s2A.length > 0 ? calculateStage2(s2A) : null;
        const s3Res = s3A.length > 0 ? calculateStage3(s3A) : null;

        const userProfile = profileMap.get(prog.user_id);
        const roleName = userProfile?.profile_roles?.[0]?.roles?.name || "";
        const cumulative = calculateCumulative(s1Res, s2Res, s3Res, roleName, s1A, s2A);
        if (cumulative && s2Res) {
          userScores.set(prog.user_id, {
            cumulative,
            stage1: s1Res,
            stage2: s2Res,
            stage3: s3Res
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
      
      const firstRole = Array.isArray(profile.profile_roles) ? profile.profile_roles[0]?.roles : profile.profile_roles?.roles;
      const roleObj = Array.isArray(firstRole) ? firstRole[0] : firstRole;
      const roleCode = (roleObj?.code || "").toUpperCase();
      const roleName = roleObj?.name || "Belum Diatur";

      // Laporan Pola Pikir hanya untuk Guru, Tendik, dan Siswa (Komite, Wali Siswa, Masyarakat tidak termasuk)
      if (roleCode !== "TEACHER" && roleCode !== "STAFF" && roleCode !== "STUDENT") {
        continue;
      }


      const posName = (Array.isArray(profile.positions) ? profile.positions[0]?.name : profile.positions?.name) || "-";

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
          jabatan: posName,
          kelas: profile.class_name || "-",
          role: roleName,
          mindset: scoreData.cumulative.finalMindset,
          score: percentageScore,
          has_reflection,
          action_plan_status,
          stage1: scoreData.stage1,
          stage2: scoreData.stage2,
          stage3: scoreData.stage3,
          cumulative: scoreData.cumulative
        });
      } else {
        reportData.push({
          user_id: userId,
          name: profile.full_name || "Tanpa Nama",
          nip: profile.employee_number || "-",
          nis: profile.student_number || "-",
          jabatan: posName,
          kelas: profile.class_name || "-",
          role: roleName,
          mindset: "Belum Selesai",
          score: 0,
          has_reflection,
          action_plan_status
        });
      }
    }

    // Urutkan berdasarkan Abjad A-Z (sesuai request)
    reportData.sort((a, b) => a.name.localeCompare(b.name));

    const totalUsers = reportData.length;
    const schoolIndex = validCount > 0 ? (totalScore / validCount) : 0;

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
