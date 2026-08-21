import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getAuthenticatedProfile } from "@/lib/server-auth";
import { LESSON_PLAN_PPB_ASPECTS, LessonPlanItem } from "@/types/lesson-plan-analysis";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await getAuthenticatedProfile(request);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (id) {
      const { data, error } = await supabaseAdmin
        .from("lesson_plan_analyses")
        .select(`*, profiles:user_id(full_name, employee_number, email)`)
        .eq("id", id)
        .single();

      if (error) {
        return NextResponse.json({ success: false, message: error.message }, { status: 404 });
      }

      return NextResponse.json({ success: true, data });
    }

    // Get all records for current user
    const { data, error } = await supabaseAdmin
      .from("lesson_plan_analyses")
      .select("*, profiles:user_id(full_name, employee_number, email, class_name)")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      // If table does not exist or another error, gracefully return empty list
      return NextResponse.json({ success: true, data: [] });
    }

    return NextResponse.json({ success: true, data: data || [] });
  } catch (err: any) {
    console.error("GET lesson-plan-analysis error:", err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getAuthenticatedProfile(request);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const {
      id,
      teacher_name,
      subject,
      class_name,
      analysis_date,
      pdf_file_url,
      pdf_file_name,
      items,
      status = "submitted",
    } = body;

    if (!subject || !class_name) {
      return NextResponse.json(
        { success: false, message: "Mata Pelajaran dan Kelas wajib diisi." },
        { status: 400 }
      );
    }

    // Format and sanitize items
    const formattedItems: LessonPlanItem[] = LESSON_PLAN_PPB_ASPECTS.map((aspect) => {
      const existing = (items || []).find((it: any) => it.item_no === aspect.number);
      return {
        item_no: aspect.number,
        aspect: aspect.aspect,
        choice: existing?.choice === "Ya" || existing?.choice === "Tidak" ? existing.choice : "",
        evidence: existing?.evidence || "",
        critical_notes: existing?.critical_notes || "",
        improvement_suggestion: existing?.improvement_suggestion || "",
      };
    });

    const payload = {
      user_id: auth.user.id,
      teacher_name: teacher_name || auth.profile.full_name,
      subject,
      class_name,
      analysis_date: analysis_date || new Date().toISOString().split("T")[0],
      pdf_file_url: pdf_file_url || null,
      pdf_file_name: pdf_file_name || null,
      items: formattedItems,
      status: status === "draft" ? "draft" : "submitted",
      updated_at: new Date().toISOString(),
    };

    let resultData;

    if (id) {
      // Check ownership
      const { data: existing } = await supabaseAdmin
        .from("lesson_plan_analyses")
        .select("id, user_id, status")
        .eq("id", id)
        .single();

      if (existing && existing.user_id !== auth.user.id) {
        return NextResponse.json(
          { success: false, message: "Anda tidak memiliki izin mengedit data ini." },
          { status: 403 }
        );
      }

      const { data, error } = await supabaseAdmin
        .from("lesson_plan_analyses")
        .update(payload)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      resultData = data;
    } else {
      const { data, error } = await supabaseAdmin
        .from("lesson_plan_analyses")
        .insert(payload)
        .select()
        .single();

      if (error) throw error;
      resultData = data;
    }

    return NextResponse.json({
      success: true,
      message: status === "draft" ? "Draft berhasil disimpan." : "Analisis berhasil dikirim ke Kepala Sekolah.",
      data: resultData,
    });
  } catch (err: any) {
    console.error("POST lesson-plan-analysis error:", err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
