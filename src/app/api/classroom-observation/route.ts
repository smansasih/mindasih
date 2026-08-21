import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getAuthenticatedProfile } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await getAuthenticatedProfile(request);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const lpaId = searchParams.get("lesson_plan_analysis_id");

    let query = supabaseAdmin
      .from("classroom_observations")
      .select(`
        *,
        teacher_profile:user_id(full_name, employee_number, email),
        headmaster_profile:headmaster_id(full_name, employee_number, email)
      `)
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false });

    if (lpaId) {
      query = query.eq("lesson_plan_analysis_id", lpaId);
    }

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json({ success: true, data: data || [] });
  } catch (err: any) {
    console.error("GET classroom-observation error:", err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
