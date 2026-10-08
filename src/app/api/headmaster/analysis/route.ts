import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";
import { calculateStage1, calculateStage2, calculateStage3, calculateCumulative, CumulativeResult, Stage1Result, Stage2Result, Stage3Result } from "@/lib/scoring";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const { data: instDataArr } = await supabaseAdmin
      .from("instruments")
      .select("id, title")
      .eq("is_active", true);

    if (!instDataArr || instDataArr.length === 0) {
      return NextResponse.json({ success: true, data: [] });
    }

    // Filter khusus instrumen Pola Pikir (Guru, Tendik, Siswa)
    const polaPikirInsts = instDataArr.filter(inst =>
      inst.title.toLowerCase().includes("pola pikir") || inst.title.toLowerCase().includes("mindset")
    );
    const activeInstIds = (polaPikirInsts.length > 0 ? polaPikirInsts : instDataArr).map(inst => inst.id);

    // Ambil Profil Pengguna untuk mendapatkan roleName & roleCode (dibutuhkan kalkulasi cumulative yang spesifik peran)
    const { data: profilesData } = await supabaseAdmin
      .from("profiles")
      .select("user_id, profile_roles(roles(code, name))");

    const profileMap = new Map();
    if (profilesData) {
      profilesData.forEach(p => profileMap.set(p.user_id, p));
    }

    // Ambil tahap 1, 2, 3 ID untuk semua instrumen aktif
    const { data: stagesData } = await supabaseAdmin.from("instrument_stages").select("id, stage_number").in("instrument_id", activeInstIds);
    const stage1Ids = stagesData?.filter(s => s.stage_number === 1).map(s => s.id) || [];
    const stage2Ids = stagesData?.filter(s => s.stage_number === 2).map(s => s.id) || [];
    const stage3Ids = stagesData?.filter(s => s.stage_number === 3).map(s => s.id) || [];

    // 2. Ambil semua progress yang is_completed = true dari instrumen-instrumen tersebut
    const { data: progressData, error: progressError } = await supabaseAdmin
      .from("user_instrument_progress")
      .select("id, user_id")
      .in("instrument_id", activeInstIds)
      .eq("is_completed", true);

    if (progressError) throw progressError;
    if (!progressData || progressData.length === 0) return NextResponse.json({ success: true, data: [] });

    const progressIds = progressData.map(p => p.id);

    // 3. Ambil semua respon dari progress tersebut
    const { data: responses, error: respError } = await supabaseAdmin
      .from("user_responses")
      .select("progress_id, score_value, questions(order_number, stage_id)")
      .in("progress_id", progressIds);

    if (respError) throw respError;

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

    // 4. Proses setiap progress_id
    const userResultMap = new Map<string, {
      user_id: string;
      cumulative: CumulativeResult | null;
      stage1: Stage1Result | null;
      stage2: Stage2Result | null;
      stage3: Stage3Result | null;
    }>();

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
      const firstRole = Array.isArray(userProfile?.profile_roles)
        ? userProfile?.profile_roles[0]?.roles
        : userProfile?.profile_roles?.roles;
      const roleObj = Array.isArray(firstRole) ? firstRole[0] : firstRole;
      const roleCode = (roleObj?.code || "").toUpperCase();
      const roleName = roleObj?.name || "";

      // Pola Pikir hanya untuk Guru, Tendik, dan Siswa (Komite, Wali Siswa, Masyarakat tidak termasuk)
      if (roleCode !== "TEACHER" && roleCode !== "STAFF" && roleCode !== "STUDENT") {
        return;
      }

      const cumulative = calculateCumulative(s1Res, s2Res, s3Res, roleName, s1A, s2A);

      const existing = userResultMap.get(prog.user_id);
      if (!existing || (!existing.cumulative && cumulative)) {
        userResultMap.set(prog.user_id, {
          user_id: prog.user_id,
          cumulative,
          stage1: s1Res,
          stage2: s2Res,
          stage3: s3Res
        });
      }
    });

    return NextResponse.json({
      success: true,
      data: Array.from(userResultMap.values())
    });

  } catch (err) {
    console.error("Analysis API Error:", err);
    return NextResponse.json({ success: false, message: "Gagal memproses analisa." }, { status: 500 });
  }
}
