import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getAuthenticatedProfile } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedProfile(request);
    if (!auth.ok) return auth.response;

    const { id } = await params;

    const { data, error } = await supabaseAdmin
      .from("lesson_plan_analyses")
      .select(`*, profiles:user_id(full_name, employee_number, email)`)
      .eq("id", id)
      .single();

    if (error || !data) {
      return NextResponse.json(
        { success: false, message: "Data analisis tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthenticatedProfile(request);
    if (!auth.ok) return auth.response;

    const { id } = await params;

    const { data: existing, error: findError } = await supabaseAdmin
      .from("lesson_plan_analyses")
      .select("id, user_id, status")
      .eq("id", id)
      .single();

    if (findError || !existing) {
      return NextResponse.json({ success: false, message: "Data tidak ditemukan." }, { status: 404 });
    }

    const isOwner = existing.user_id === auth.user.id;
    const isSuperOrHead =
      auth.roleCodes.includes("SUPER_ADMIN") || auth.roleCodes.includes("HEADMASTER");

    if (!isOwner && !isSuperOrHead) {
      return NextResponse.json({ success: false, message: "Akses ditolak." }, { status: 403 });
    }

    const { error: deleteError } = await supabaseAdmin
      .from("lesson_plan_analyses")
      .delete()
      .eq("id", id);

    if (deleteError) throw deleteError;

    return NextResponse.json({ success: true, message: "Data analisis berhasil dihapus." });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
