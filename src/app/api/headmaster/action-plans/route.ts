import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    // Fetch all action plans
    const { data: plans, error } = await supabaseAdmin
      .from("user_action_plans")
      .select(`
        id, 
        user_id, 
        target_dimension, 
        specific_goal, 
        success_indicator, 
        timeframe, 
        status, 
        headmaster_feedback, 
        feedback_at, 
        created_at
      `)
      .order("created_at", { ascending: false });

    if (error) throw error;

    // Fetch user profiles to attach names
    const { data: profilesData } = await supabaseAdmin
      .from("profiles")
      .select("user_id, full_name, profile_roles(roles(code, name))");

    const profileMap = new Map();
    if (profilesData) {
      profilesData.forEach(p => profileMap.set(p.user_id, p));
    }

    const enrichedPlans = plans
      ?.filter(p => {
        const prof = profileMap.get(p.user_id);
        const firstRole = Array.isArray(prof?.profile_roles) ? prof?.profile_roles[0]?.roles : prof?.profile_roles?.roles;
        const roleObj = Array.isArray(firstRole) ? firstRole[0] : firstRole;
        const code = (roleObj?.code || "").toUpperCase();
        return code === "TEACHER" || code === "STAFF" || code === "STUDENT";
      })
      .map(p => {
        const prof = profileMap.get(p.user_id);
        const firstRole = Array.isArray(prof?.profile_roles) ? prof?.profile_roles[0]?.roles : prof?.profile_roles?.roles;
        const roleObj = Array.isArray(firstRole) ? firstRole[0] : firstRole;
        return {
          ...p,
          full_name: prof?.full_name || "Pengguna Tidak Dikenal",
          roleName: roleObj?.name || "Belum Diatur"
        };
      }) || [];

    return NextResponse.json({ success: true, data: enrichedPlans });

  } catch (err) {
    console.error("Action Plans API Error:", err);
    return NextResponse.json({ success: false, message: "Gagal mengambil data aksi nyata." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const { planId, feedback, status } = await request.json();

    if (!planId) {
      return NextResponse.json({ success: false, message: "ID tidak valid." }, { status: 400 });
    }

    const updates: any = {};
    if (feedback !== undefined) {
      updates.headmaster_feedback = feedback;
      updates.feedback_at = new Date().toISOString();
    }
    if (status !== undefined) {
      updates.status = status;
    }

    const { data, error } = await supabaseAdmin
      .from("user_action_plans")
      .update(updates)
      .eq("id", planId)
      .select()
      .single();

    if (error) throw error;
    
    // Send notification to the user if feedback was provided
    if (feedback !== undefined) {
      try {
        await supabaseAdmin.from("notifications").insert({
          user_id: data.user_id,
          title: "Umpan Balik Rencana Aksi",
          message: "Kepala Sekolah memberikan catatan pada Jurnal Rencana Aksi Anda.",
          link: "/dashboard/action-plan"
        });
      } catch (notifErr) {
        console.error("Failed to send action plan notification:", notifErr);
      }
    }

    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error("Action Plans Update Error:", err);
    return NextResponse.json({ success: false, message: "Gagal memperbarui aksi nyata." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, message: "ID tidak valid." }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from("user_action_plans")
      .delete()
      .eq("id", id);

    if (error) throw error;

    return NextResponse.json({ success: true, message: "Data aksi nyata berhasil dihapus." });
  } catch (err) {
    console.error("Action Plans Delete Error:", err);
    return NextResponse.json({ success: false, message: "Gagal menghapus data aksi nyata." }, { status: 500 });
  }
}
