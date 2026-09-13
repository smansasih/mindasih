import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    // Fetch all shared reflections
    const { data: reflections, error } = await supabaseAdmin
      .from("user_reflections")
      .select(`
        id, 
        user_id, 
        weakest_dimension, 
        challenge_story, 
        fixed_voice, 
        growth_voice, 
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

    const enrichedReflections = reflections
      ?.filter(r => {
        const p = profileMap.get(r.user_id);
        const firstRole = Array.isArray(p?.profile_roles) ? p?.profile_roles[0]?.roles : p?.profile_roles?.roles;
        const roleObj = Array.isArray(firstRole) ? firstRole[0] : firstRole;
        const code = (roleObj?.code || "").toUpperCase();
        return code === "TEACHER" || code === "STAFF" || code === "STUDENT";
      })
      .map(r => {
        const p = profileMap.get(r.user_id);
        const firstRole = Array.isArray(p?.profile_roles) ? p?.profile_roles[0]?.roles : p?.profile_roles?.roles;
        const roleObj = Array.isArray(firstRole) ? firstRole[0] : firstRole;
        return {
          ...r,
          full_name: p?.full_name || "Pengguna Tidak Dikenal",
          roleName: roleObj?.name || "Belum Diatur"
        };
      }) || [];

    return NextResponse.json({ success: true, data: enrichedReflections });

  } catch (err) {
    console.error("Supervision API Error:", err);
    return NextResponse.json({ success: false, message: "Gagal mengambil data." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const { reflectionId, feedback } = await request.json();

    if (!reflectionId || typeof feedback !== "string") {
      return NextResponse.json({ success: false, message: "Data tidak valid." }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("user_reflections")
      .update({
        headmaster_feedback: feedback,
        feedback_at: new Date().toISOString()
      })
      .eq("id", reflectionId)
      .select()
      .single();

    if (error) throw error;
    
    // Send notification to the user
    try {
      await supabaseAdmin.from("notifications").insert({
        user_id: data.user_id,
        title: "Umpan Balik Baru",
        message: "Kepala Sekolah telah memberikan umpan balik pada Jurnal Refleksi Anda.",
        link: "/dashboard/reflection"
      });
    } catch (notifErr) {
      console.error("Failed to send feedback notification:", notifErr);
    }

    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error("Supervision Update Error:", err);
    return NextResponse.json({ success: false, message: "Gagal menyimpan umpan balik." }, { status: 500 });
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
      .from("user_reflections")
      .delete()
      .eq("id", id);

    if (error) throw error;

    return NextResponse.json({ success: true, message: "Data refleksi berhasil dihapus." });
  } catch (err) {
    console.error("Supervision Delete Error:", err);
    return NextResponse.json({ success: false, message: "Gagal menghapus data refleksi." }, { status: 500 });
  }
}
