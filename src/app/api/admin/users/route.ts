import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);

    if (!auth.ok) {
      return auth.response;
    }

    let query = supabaseAdmin
      .from("profiles")
      .select(`
        id,
        full_name,
        username,
        email,
        employee_number,
        student_number,
        employee_type,
        class_name,
        is_active,
        school_id,
        schools(name),
        positions!profiles_position_id_fkey(name)
      `)
      .order("full_name");

    if (!auth.roleCodes.includes("SUPER_ADMIN") && auth.profile.school_id) {
      query = query.eq("school_id", auth.profile.school_id);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data,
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

export async function POST(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);

    if (!auth.ok) {
      return auth.response;
    }

    const body = await request.json();

    const {
      full_name,
      username,
      email,
      employee_number,
      student_number,
      employee_type,
      class_name,
      school_id,
      position_id,
    } = body;

    const { data, error } = await supabaseAdmin
      .from("profiles")
      .insert({
        full_name,
        username,
        email,
        employee_number,
        student_number,
        employee_type,
        class_name,
        school_id,
        position_id,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Pengguna berhasil ditambahkan.",
      data,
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
