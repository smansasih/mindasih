import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";
import { revalidatePath } from "next/cache";

export async function PUT(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const body = await request.json();

    const { data: updatedConfig, error } = await supabaseAdmin
      .from("app_config")
      .update(body)
      .eq("id", 1)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }

    revalidatePath("/");
    revalidatePath("/login");
    return NextResponse.json({ success: true, data: updatedConfig });
  } catch (err) {
    return NextResponse.json({ success: false, message: (err as Error).message }, { status: 500 });
  }
}
