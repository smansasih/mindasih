import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireSuperAdmin } from "@/lib/server-auth";

const ROLE_ORDER = [
  "SUPER_ADMIN",
  "HEADMASTER",
  "TEACHER",
  "STAFF",
  "STUDENT",
];

export async function GET(request: Request) {
  try {
    const auth = await requireSuperAdmin(request);

    if (!auth.ok) {
      return auth.response;
    }

    const [rolesResult, schoolsResult, positionsResult] = await Promise.all([
      supabaseAdmin
        .from("roles")
        .select("id, code, name")
        .in("code", ROLE_ORDER),
      supabaseAdmin
        .from("schools")
        .select("id, name")
        .eq("is_active", true)
        .order("name", { ascending: true }),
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
        ROLE_ORDER.indexOf(first.code) - ROLE_ORDER.indexOf(second.code)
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
