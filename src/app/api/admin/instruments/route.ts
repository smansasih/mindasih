import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) {
      return auth.response;
    }

    const { data: instruments, error } = await supabaseAdmin
      .from("instruments")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: instruments || [] });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || "Terjadi kesalahan server" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) {
      return auth.response;
    }

    const body = await request.json();
    const { title, description, target_role, is_active } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ success: false, message: "Judul instrumen wajib diisi" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("instruments")
      .insert({
        title: title.trim(),
        description: description ? description.trim() : "",
        target_role: target_role || "Warga Sekolah",
        is_active: Boolean(is_active),
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || "Terjadi kesalahan server" }, { status: 500 });
  }
}
