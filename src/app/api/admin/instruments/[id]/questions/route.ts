import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) {
      return auth.response;
    }

    const body = await request.json();
    const { stage_id, question_text, order_number } = body;

    if (!stage_id || !question_text) {
      return NextResponse.json(
        { success: false, message: "stage_id dan question_text wajib diisi" },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("questions")
      .insert({
        stage_id,
        question_text: question_text.trim(),
        order_number: Number(order_number) || 1,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data });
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

    const body = await request.json();
    const { question_id, question_text, order_number } = body;

    if (!question_id) {
      return NextResponse.json(
        { success: false, message: "question_id wajib diisi" },
        { status: 400 }
      );
    }

    const updates: Record<string, any> = {};
    if (typeof question_text === "string") {
      updates.question_text = question_text.trim();
    }
    if (typeof order_number === "number") {
      updates.order_number = order_number;
    }

    const { data, error } = await supabaseAdmin
      .from("questions")
      .update(updates)
      .eq("id", question_id)
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data });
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
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) {
      return auth.response;
    }

    const { searchParams } = new URL(request.url);
    const questionId = searchParams.get("question_id");

    if (!questionId) {
      return NextResponse.json(
        { success: false, message: "Parameter question_id wajib disertakan" },
        { status: 400 }
      );
    }

    const { error } = await supabaseAdmin
      .from("questions")
      .delete()
      .eq("id", questionId);

    if (error) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, message: "Butir berhasil dihapus" });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message || "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}
