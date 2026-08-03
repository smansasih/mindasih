import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";
import { calculateStage1, calculateStage2, calculateStage3, calculateCumulative, CumulativeResult, Stage1Result, Stage2Result, Stage3Result } from "@/lib/scoring";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const { data: instDataArr } = await supabaseAdmin.from("instruments").select("id").eq("is_active", true);
    if (!instDataArr || instDataArr.length === 0) {
      return NextResponse.json({ success: true, data: [] });
    }
    const activeInstIds = instDataArr.map(inst => inst.id);

    // Ambil Profil Pengguna untuk mendapatkan roleName (dibutuhkan kalkulasi cumulative yang spesifik peran)
    const { data: profilesData } = await supabaseAdmin
      .from("profiles")
      .select("user_id, profile_roles(roles(name))");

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

    // 4. Proses setiap progress_id
    const userResults: Array<{
      user_id: string;
      cumulative: CumulativeResult | null;
      stage1: Stage1Result | null;
      stage2: Stage2Result | null;
      stage3: Stage3Result | null;
    }> = [];

    progressData.forEach(prog => {
      const progResponses = responses?.filter(r => r.progress_id === prog.id) || [];
      
      let s1Res = null;
      let s2Res = null;
      let s3Res = null;

      if (stage1Ids.length > 0) {
        const stage1Answers = progResponses
          .filter((r: any) => {
            const stId = Array.isArray(r.questions) ? r.questions[0]?.stage_id : r.questions?.stage_id;
            return stage1Ids.includes(stId);
          })
          .map((r: any) => {
            const ord = Array.isArray(r.questions) ? r.questions[0]?.order_number : r.questions?.order_number;
            return { order_number: ord, score_value: r.score_value };
          });
        s1Res = calculateStage1(stage1Answers);
      }

      if (stage2Ids.length > 0) {
        const stage2Answers = progResponses
          .filter((r: any) => {
            const stId = Array.isArray(r.questions) ? r.questions[0]?.stage_id : r.questions?.stage_id;
            return stage2Ids.includes(stId);
          })
          .map((r: any) => {
            const ord = Array.isArray(r.questions) ? r.questions[0]?.order_number : r.questions?.order_number;
            return { order_number: ord, score_value: r.score_value };
          });
        s2Res = calculateStage2(stage2Answers);
      }

      if (stage3Ids.length > 0) {
        const stage3Answers = progResponses
          .filter((r: any) => {
            const stId = Array.isArray(r.questions) ? r.questions[0]?.stage_id : r.questions?.stage_id;
            return stage3Ids.includes(stId);
          })
          .map((r: any) => {
            const ord = Array.isArray(r.questions) ? r.questions[0]?.order_number : r.questions?.order_number;
            return { order_number: ord, score_value: r.score_value };
          });
        s3Res = calculateStage3(stage3Answers);
      }

      const userProfile = profileMap.get(prog.user_id);
      const roleName = userProfile?.profile_roles?.[0]?.roles?.name || "";

      userResults.push({
        user_id: prog.user_id,
        cumulative: calculateCumulative(s1Res, s2Res, s3Res, roleName),
        stage1: s1Res,
        stage2: s2Res,
        stage3: s3Res
      });
    });

    return NextResponse.json({
      success: true,
      data: userResults
    });

  } catch (err) {
    console.error("Analysis API Error:", err);
    return NextResponse.json({ success: false, message: "Gagal memproses analisa." }, { status: 500 });
  }
}
