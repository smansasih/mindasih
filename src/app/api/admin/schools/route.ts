import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);

    if (!auth.ok) {
      return auth.response;
    }

    const isSuperAdmin = auth.roleCodes.includes("SUPER_ADMIN");

    // 1. Fetch schools (All for Super Admin, or own school only for School Admin)
    let schoolsQuery = supabaseAdmin
      .from("schools")
      .select("id, name, code, npsn, address, district, regency, province, logo_url, is_active, created_at, updated_at")
      .order("name", { ascending: true });

    if (!isSuperAdmin) {
      if (auth.profile.school_id) {
        schoolsQuery = schoolsQuery.eq("id", auth.profile.school_id);
      } else {
        return NextResponse.json({ success: true, data: [] });
      }
    }

    const { data: schools, error: schoolErr } = await schoolsQuery;

    if (schoolErr) {
      return NextResponse.json(
        { success: false, message: schoolErr.message },
        { status: 500 }
      );
    }

    // 2. Fetch profiles with roles to calculate per-school user counts
    let profilesQuery = supabaseAdmin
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

    if (!isSuperAdmin && auth.profile.school_id) {
      profilesQuery = profilesQuery.eq("school_id", auth.profile.school_id);
    }

    const { data: profiles, error: profErr } = await profilesQuery;

    if (profErr) {
      return NextResponse.json(
        { success: false, message: profErr.message },
        { status: 500 }
      );
    }

    // 3. Build statistics per school
    const statsMap: Record<
      string,
      {
        totalUsers: number;
        headmasters: number;
        teachers: number;
        staff: number;
        students: number;
      }
    > = {};

    (profiles ?? []).forEach((prof: any) => {
      const schoolId = prof.school_id;
      if (!schoolId) return;

      if (!statsMap[schoolId]) {
        statsMap[schoolId] = {
          totalUsers: 0,
          headmasters: 0,
          teachers: 0,
          staff: 0,
          students: 0,
        };
      }

      statsMap[schoolId].totalUsers += 1;

      const roles = prof.profile_roles ?? [];
      roles.forEach((r: any) => {
        const code = r.roles?.code;
        if (code === "HEADMASTER") statsMap[schoolId].headmasters += 1;
        if (code === "TEACHER") statsMap[schoolId].teachers += 1;
        if (code === "STAFF") statsMap[schoolId].staff += 1;
        if (code === "STUDENT") statsMap[schoolId].students += 1;
      });
    });

    const schoolsWithStats = (schools ?? []).map((s) => ({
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
      data: schoolsWithStats,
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
  const auth = await requireAdminOrHeadmaster(request);
  if (!auth.ok) {
    return auth.response;
  }

  return NextResponse.json(
    {
      success: false,
      message: "Mode single-school aktif. Penambahan sekolah baru dinonaktifkan.",
    },
    { status: 403 }
  );
}
