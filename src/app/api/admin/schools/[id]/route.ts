import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireSuperAdmin } from "@/lib/server-auth";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireSuperAdmin(request);
    if (!auth.ok) return auth.response;

    const { id } = await params;

    const { data: school, error } = await supabaseAdmin
      .from("schools")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !school) {
      return NextResponse.json(
        { success: false, message: "Sekolah tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: school,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Internal Server Error",
      },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireSuperAdmin(request);
    if (!auth.ok) return auth.response;

    const { id } = await params;
    const body = await request.json();

    const updatePayload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (body.name !== undefined) updatePayload.name = body.name.trim();
    if (body.code !== undefined) updatePayload.code = body.code?.trim() || null;
    if (body.npsn !== undefined) updatePayload.npsn = body.npsn?.trim() || null;
    if (body.address !== undefined) updatePayload.address = body.address?.trim() || null;
    if (body.district !== undefined) updatePayload.district = body.district?.trim() || null;
    if (body.regency !== undefined) updatePayload.regency = body.regency?.trim() || null;
    if (body.province !== undefined) updatePayload.province = body.province?.trim() || null;
    if (body.logo_url !== undefined) updatePayload.logo_url = body.logo_url?.trim() || null;
    if (body.is_active !== undefined) updatePayload.is_active = Boolean(body.is_active);

    const { data: updatedSchool, error } = await supabaseAdmin
      .from("schools")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: updatedSchool,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Internal Server Error",
      },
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
    if (!auth.ok) return auth.response;

    const { id } = await params;

    // Check if there are users registered in this school
    const { count } = await supabaseAdmin
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("school_id", id);

    if (count && count > 0) {
      // Soft-delete / deactivate school rather than breaking foreign keys
      const { error: deactErr } = await supabaseAdmin
        .from("schools")
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq("id", id);

      if (deactErr) {
        return NextResponse.json(
          { success: false, message: deactErr.message },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        message: `Sekolah dinonaktifkan karena masih terdapat ${count} akun pengguna terdaftar.`,
      });
    }

    const { error: delErr } = await supabaseAdmin
      .from("schools")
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
      message: "Sekolah berhasil dihapus.",
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Internal Server Error",
      },
      { status: 500 }
    );
  }
}
