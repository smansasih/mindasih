import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";
import {
  MASTER_DEEP_LEARNING_PRINCIPLES,
  MASTER_DEEP_LEARNING_EXPERIENCE,
} from "@/types/classroom-observation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const lpaId = searchParams.get("lesson_plan_analysis_id");
    const userId = searchParams.get("user_id");

    let query = supabaseAdmin
      .from("classroom_observations")
      .select(`
        *,
        teacher_profile:user_id(full_name, employee_number, email),
        headmaster_profile:headmaster_id(full_name, employee_number, email)
      `)
      .order("created_at", { ascending: false });

    if (lpaId) {
      query = query.eq("lesson_plan_analysis_id", lpaId);
    }
    if (userId) {
      query = query.eq("user_id", userId);
    }

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json({ success: true, data: data || [] });
  } catch (err: any) {
    console.error("GET headmaster/classroom-observation error:", err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const {
      id,
      lesson_plan_analysis_id,
      user_id,
      teacher_name,
      subject,
      class_name,
      observation_date,
      principles_data,
      experience_data,
      general_notes,
      status = "completed",
    } = body;

    if (!user_id || !subject || !class_name) {
      return NextResponse.json(
        { success: false, message: "Data guru, mata pelajaran, dan kelas wajib diisi." },
        { status: 400 }
      );
    }

    const payload = {
      lesson_plan_analysis_id: lesson_plan_analysis_id || null,
      user_id,
      headmaster_id: auth.user.id,
      teacher_name: teacher_name || "Guru",
      subject,
      class_name,
      observation_date: observation_date || new Date().toISOString().split("T")[0],
      principles_data: principles_data || MASTER_DEEP_LEARNING_PRINCIPLES,
      experience_data: experience_data || MASTER_DEEP_LEARNING_EXPERIENCE,
      principles_notes: body.principles_notes || "",
      experience_notes: body.experience_notes || "",
      general_notes: general_notes || "",
      status: status === "draft" ? "draft" : "completed",
      updated_at: new Date().toISOString(),
    };

    let resultData;

    if (id) {
      const { data, error } = await supabaseAdmin
        .from("classroom_observations")
        .update(payload)
        .eq("id", id)
        .select(`
          *,
          teacher_profile:user_id(full_name, employee_number, email),
          headmaster_profile:headmaster_id(full_name, employee_number, email)
        `)
        .single();

      if (error) throw error;
      resultData = data;
    } else {
      // Check if observation already exists for this lesson plan analysis
      if (lesson_plan_analysis_id) {
        const { data: existing } = await supabaseAdmin
          .from("classroom_observations")
          .select("id")
          .eq("lesson_plan_analysis_id", lesson_plan_analysis_id)
          .maybeSingle();

        if (existing) {
          const { data, error } = await supabaseAdmin
            .from("classroom_observations")
            .update(payload)
            .eq("id", existing.id)
            .select(`
              *,
              teacher_profile:user_id(full_name, employee_number, email),
              headmaster_profile:headmaster_id(full_name, employee_number, email)
            `)
            .single();

          if (error) throw error;
          resultData = data;
        } else {
          const { data, error } = await supabaseAdmin
            .from("classroom_observations")
            .insert(payload)
            .select(`
              *,
              teacher_profile:user_id(full_name, employee_number, email),
              headmaster_profile:headmaster_id(full_name, employee_number, email)
            `)
            .single();

          if (error) throw error;
          resultData = data;
        }
      } else {
        const { data, error } = await supabaseAdmin
          .from("classroom_observations")
          .insert(payload)
          .select(`
            *,
            teacher_profile:user_id(full_name, employee_number, email),
            headmaster_profile:headmaster_id(full_name, employee_number, email)
          `)
          .single();

        if (error) throw error;
        resultData = data;
      }
    }

    // Send notification to teacher
    try {
      await supabaseAdmin.from("notifications").insert({
        user_id,
        title: "Supervisi Lanjutan Observasi Kelas Tersimpan",
        message: `Kepala Sekolah telah mengisi instrumen observasi kelas Pembelajaran Mendalam untuk ${subject} (${class_name}).`,
        link: "/dashboard/lesson-plan-analysis",
      });
    } catch (notifErr) {
      console.warn("Notification warning:", notifErr);
    }

    return NextResponse.json({
      success: true,
      message: "Data supervisi lanjutan observasi kelas berhasil disimpan.",
      data: resultData,
    });
  } catch (err: any) {
    console.error("POST headmaster/classroom-observation error:", err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
