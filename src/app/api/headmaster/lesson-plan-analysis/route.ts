import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";
import { LessonPlanItem } from "@/types/lesson-plan-analysis";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const id = searchParams.get("id");

    let query = supabaseAdmin
      .from("lesson_plan_analyses")
      .select(`id, user_id, subject, class_name, topic, academic_year, semester, file_url, file_name, status, items, headmaster_notes, headmaster_id, headmaster_reviewed_at, created_at, updated_at, profiles:user_id(full_name, employee_number, email, class_name)`)
      .order("created_at", { ascending: false });

    if (id) {
      query = query.eq("id", id);
      const { data, error } = await query.single();
      if (error) {
        return NextResponse.json({ success: false, message: error.message }, { status: 404 });
      }
      return NextResponse.json({ success: true, data });
    }

    if (userId) {
      query = query.eq("user_id", userId);
    }

    const { data, error } = await query.limit(100);

    if (error) {
      // If table empty or error, return empty gracefully
      return NextResponse.json({ success: true, data: [] });
    }

    return NextResponse.json({ success: true, data: data || [] });
  } catch (err: any) {
    console.error("GET headmaster/lesson-plan-analysis error:", err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const { id, items, headmaster_notes, status = "reviewed" } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, message: "ID analisis diperlukan." },
        { status: 400 }
      );
    }

    // Fetch existing record
    const { data: existing, error: findError } = await supabaseAdmin
      .from("lesson_plan_analyses")
      .select("id, items, headmaster_notes")
      .eq("id", id)
      .single();

    if (findError || !existing) {
      return NextResponse.json(
        { success: false, message: "Data analisis tidak ditemukan." },
        { status: 404 }
      );
    }

    // Merge items: retain teacher choice & evidence, update critical_notes and improvement_suggestion
    const existingItems: LessonPlanItem[] = existing.items || [];
    const updatedItems = existingItems.map((item) => {
      const incoming = (items || []).find((it: any) => it.item_no === item.item_no);
      return {
        ...item,
        critical_notes: incoming?.critical_notes ?? item.critical_notes ?? "",
        improvement_suggestion: incoming?.improvement_suggestion ?? item.improvement_suggestion ?? "",
      };
    });

    const updatePayload = {
      items: updatedItems,
      headmaster_notes: headmaster_notes ?? existing.headmaster_notes,
      headmaster_id: auth.user.id,
      headmaster_reviewed_at: new Date().toISOString(),
      status,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabaseAdmin
      .from("lesson_plan_analyses")
      .update(updatePayload)
      .eq("id", id)
      .select(`*, profiles:user_id(full_name, employee_number, email)`)
      .single();

    if (error) throw error;

    // Send notification to the teacher
    try {
      const isRevision = status === "revision";
      await supabaseAdmin.from("notifications").insert({
        user_id: data.user_id,
        title: isRevision ? "Supervisi RPP: Perlu Revisi" : "Supervisi RPP: Diterima & Selesai",
        message: isRevision
          ? "Kepala Sekolah telah menelaah RPP Anda dan meminta revisi perbaikan."
          : "Kepala Sekolah telah menyetujui dan menyelesaikan supervisi RPP Anda.",
        link: "/dashboard/lesson-plan-analysis",
      });
    } catch (notifErr) {
      console.warn("Notification send warning:", notifErr);
    }

    const message =
      status === "revision"
        ? "Status diubah menjadi 'Perlu Revisi'. Catatan kritis dan saran perbaikan berhasil dikirim ke guru."
        : "Supervisi berhasil disetujui (Diterima & Selesai).";

    return NextResponse.json({
      success: true,
      message,
      data,
    });
  } catch (err: any) {
    console.error("PATCH headmaster/lesson-plan-analysis error:", err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
