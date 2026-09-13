import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";

const ROLE_ORDER = [
  "SUPER_ADMIN",
  "ADMIN",
  "HEADMASTER",
  "TEACHER",
  "STAFF",
  "STUDENT",
  "COMMITTEE",
];

export async function GET(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);

    if (!auth.ok) {
      return auth.response;
    }

    const isSuperAdmin = auth.roleCodes.includes("SUPER_ADMIN");
    const allowedRoleCodes = isSuperAdmin
      ? ROLE_ORDER
      : ["ADMIN", "HEADMASTER", "TEACHER", "STAFF", "STUDENT", "COMMITTEE"];

    let schoolsQuery = supabaseAdmin
      .from("schools")
      .select("id, name")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (!isSuperAdmin && auth.profile.school_id) {
      schoolsQuery = schoolsQuery.eq("id", auth.profile.school_id);
    }

    const [rolesResult, schoolsResult, positionsResult] = await Promise.all([
      supabaseAdmin
        .from("roles")
        .select("id, code, name")
        .in("code", allowedRoleCodes),
      schoolsQuery,
      supabaseAdmin
        .from("positions")
        .select("id, name, category")
        .eq("is_active", true)
        .order("name", { ascending: true }),
    ]);

    const error =
      rolesResult.error ?? schoolsResult.error ?? positionsResult.error;

    if (error) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 500 }
      );
    }

    const roles = (rolesResult.data ?? []).sort(
      (first, second) =>
        allowedRoleCodes.indexOf(first.code) - allowedRoleCodes.indexOf(second.code)
    );

    return NextResponse.json({
      success: true,
      data: {
        roles,
        schools: schoolsResult.data ?? [],
        positions: positionsResult.data ?? [],
      },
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
