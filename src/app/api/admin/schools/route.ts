import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireSuperAdmin } from "@/lib/server-auth";

export async function GET(request: Request) {
  try {
    const auth = await requireSuperAdmin(request);

    if (!auth.ok) {
      return auth.response;
    }

    // 1. Fetch all schools
    const { data: schools, error: schoolErr } = await supabaseAdmin
      .from("schools")
      .select("*")
      .order("name", { ascending: true });

    if (schoolErr) {
      return NextResponse.json(
        { success: false, message: schoolErr.message },
        { status: 500 }
      );
    }

    // 2. Fetch profiles with roles to calculate per-school user counts
    const { data: profiles, error: profErr } = await supabaseAdmin
      .from("profiles")
      .select(`
        id,
        school_id,
        profile_roles (
          roles (
            code
          )
        )
      `);

    if (profErr) {
      return NextResponse.json(
        { success: false, message: profErr.message },
        { status: 500 }
      );
    }

    // Aggregate statistics per school
    const statsMap: Record<string, {
      totalUsers: number;
      headmasters: number;
      teachers: number;
      staff: number;
      students: number;
    }> = {};

    (schools || []).forEach((s) => {
      statsMap[s.id] = {
        totalUsers: 0,
        headmasters: 0,
        teachers: 0,
        staff: 0,
        students: 0,
      };
    });

    (profiles || []).forEach((p) => {
      if (p.school_id && statsMap[p.school_id]) {
        statsMap[p.school_id].totalUsers += 1;
        const roles = p.profile_roles || [];
        roles.forEach((pr: any) => {
          const code = pr.roles?.code;
          if (code === "HEADMASTER") statsMap[p.school_id].headmasters += 1;
          if (code === "TEACHER") statsMap[p.school_id].teachers += 1;
          if (code === "STAFF") statsMap[p.school_id].staff += 1;
          if (code === "STUDENT") statsMap[p.school_id].students += 1;
        });
      }
    });

    const result = (schools || []).map((s) => ({
      ...s,
      stats: statsMap[s.id] || {
        totalUsers: 0,
        headmasters: 0,
        teachers: 0,
        staff: 0,
        students: 0,
      },
    }));

    return NextResponse.json({
      success: true,
      data: result,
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
    const auth = await requireSuperAdmin(request);

    if (!auth.ok) {
      return auth.response;
    }

    const body = await request.json();
    const name = body.name?.trim();

    if (!name) {
      return NextResponse.json(
        { success: false, message: "Nama sekolah wajib diisi." },
        { status: 400 }
      );
    }

    const { data: newSchool, error } = await supabaseAdmin
      .from("schools")
      .insert({
        name,
        code: body.code?.trim() || null,
        npsn: body.npsn?.trim() || null,
        address: body.address?.trim() || null,
        district: body.district?.trim() || null,
        regency: body.regency?.trim() || null,
        province: body.province?.trim() || "Jawa Timur",
        logo_url: body.logo_url?.trim() || null,
        is_active: body.is_active ?? true,
      })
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
      data: newSchool,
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
