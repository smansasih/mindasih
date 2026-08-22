import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster, requireSuperAdmin } from "@/lib/server-auth";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) {
      return auth.response;
    }

    const { id } = await params;

    const { data: instrument, error: instErr } = await supabaseAdmin
      .from("instruments")
      .select("*")
      .eq("id", id)
      .single();

    if (instErr || !instrument) {
      return NextResponse.json(
        { success: false, message: "Instrumen tidak ditemukan" },
        { status: 404 }
      );
    }

    const { data: stages } = await supabaseAdmin
      .from("instrument_stages")
      .select("*")
      .eq("instrument_id", id)
      .order("stage_number", { ascending: true });

    let questions: any[] = [];
    if (stages && stages.length > 0) {
      const stageIds = stages.map((s) => s.id);
      const { data: qData } = await supabaseAdmin
        .from("questions")
        .select("*")
        .in("stage_id", stageIds)
        .order("order_number", { ascending: true });
      questions = qData || [];
    }

    return NextResponse.json({
      success: true,
      data: {
        instrument,
        stages: stages || [],
        questions,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) {
      return auth.response;
    }

    const { id } = await params;
    const body = await request.json();

    const updates: Record<string, any> = {};

    if (typeof body.title === "string") {
      if (!body.title.trim()) {
        return NextResponse.json(
          { success: false, message: "Judul instrumen tidak boleh kosong" },
          { status: 400 }
        );
      }
      updates.title = body.title.trim();
    }

    if (typeof body.description === "string") {
      updates.description = body.description.trim();
    }

    if (typeof body.target_role === "string") {
      updates.target_role = body.target_role;
    }

    if (typeof body.is_active === "boolean") {
      updates.is_active = body.is_active;

      // Jika instrumen diaktifkan dan memiliki target_role spesifik (bukan Warga Sekolah), nonaktifkan instrumen lain dengan peran tersebut
      if (body.is_active) {
        const targetRole = body.target_role || updates.target_role;
        if (targetRole && targetRole !== "Warga Sekolah") {
          await supabaseAdmin
            .from("instruments")
            .update({ is_active: false })
            .eq("target_role", targetRole)
            .neq("id", id);
        }
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { success: false, message: "Tidak ada data yang diubah" },
        { status: 400 }
      );
    }

    const { data: updatedInst, error: updateErr } = await supabaseAdmin
      .from("instruments")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (updateErr) {
      return NextResponse.json(
        { success: false, message: updateErr.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: updatedInst,
      message: "Instrumen berhasil diperbarui",
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireSuperAdmin(request);
    if (!auth.ok) {
      return auth.response;
    }

    const { id } = await params;

    // 1. Ambil stage IDs untuk membersihkan questions
    const { data: stages } = await supabaseAdmin
      .from("instrument_stages")
      .select("id")
      .eq("instrument_id", id);

    if (stages && stages.length > 0) {
      const stageIds = stages.map((s) => s.id);
      await supabaseAdmin.from("questions").delete().in("stage_id", stageIds);
      await supabaseAdmin.from("instrument_stages").delete().eq("instrument_id", id);
    }

    const { error: delErr } = await supabaseAdmin
      .from("instruments")
      .delete()
      .eq("id", id);

    if (delErr) {
      return NextResponse.json(
        { success: false, message: delErr.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Instrumen berhasil dihapus",
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}
