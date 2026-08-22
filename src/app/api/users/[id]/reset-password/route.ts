import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";

const USER_SELECT = `
  id,
  user_id,
  full_name,
  username,
  email,
  employee_number,
  student_number,
  class_name,
  is_active,
  school_id,
  position_id,
  additional_position_id,
  schools (
    id,
    name
  ),
  positions!profiles_position_id_fkey (
    id,
    name
  ),
  additional_positions:positions!profiles_additional_position_id_fkey (
    id,
    name
  ),
  profile_roles (
    role_id,
    roles (
      code,
      name
    )
  )
`;

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

type ProfileForReset = {
  id: string;
  user_id: string | null;
  employee_number: string | null;
  student_number: string | null;
  profile_roles:
    | {
        roles:
          | {
              code: string;
            }
          | {
              code: string;
            }[]
          | null;
      }[]
    | null;
};

function getPrimaryRoleCode(profile: ProfileForReset) {
  const role = profile.profile_roles?.[0]?.roles;

  if (Array.isArray(role)) {
    return role[0]?.code ?? null;
  }

  return role?.code ?? null;
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const auth = await requireAdminOrHeadmaster(request);

    if (!auth.ok) {
      return auth.response;
    }

    const { id } = await params;

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select(
        `
        id,
        user_id,
        employee_number,
        student_number,
        profile_roles (
          roles (
            code
          )
        )
      `
      )
      .eq("id", id)
      .maybeSingle();

    if (profileError) {
      return NextResponse.json(
        {
          success: false,
          message: profileError.message,
        },
        { status: 500 }
      );
    }

    if (!profile) {
      return NextResponse.json(
        {
          success: false,
          message: "Pengguna tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    const currentProfile = profile as ProfileForReset;

    if (!currentProfile.user_id) {
      return NextResponse.json(
        {
          success: false,
          message: "Akun autentikasi pengguna belum tersedia.",
        },
        { status: 400 }
      );
    }

    let body: { password?: string; custom_password?: string } = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const customPassword = body.password?.trim() || body.custom_password?.trim();

    const roleCode = getPrimaryRoleCode(currentProfile);
    const defaultPassword =
      roleCode === "STUDENT"
        ? currentProfile.student_number
        : currentProfile.employee_number;

    const targetPassword = customPassword || defaultPassword;

    if (!targetPassword) {
      return NextResponse.json(
        {
          success: false,
          message:
            roleCode === "STUDENT"
              ? "NIS belum tersedia untuk reset password."
              : "NIP belum tersedia untuk reset password.",
        },
        { status: 400 }
      );
    }

    if (targetPassword.length < 6) {
      return NextResponse.json(
        {
          success: false,
          message: "Password hasil reset minimal harus 6 karakter.",
        },
        { status: 400 }
      );
    }

    const { error: authError } =
      await supabaseAdmin.auth.admin.updateUserById(
        currentProfile.user_id,
        {
          password: targetPassword,
        }
      );

    if (authError) {
      return NextResponse.json(
        {
          success: false,
          message: authError.message,
        },
        { status: 400 }
      );
    }

    const { error: profileUpdateError } = await supabaseAdmin
      .from("profiles")
      .update({
        must_change_password: true,
        first_login: true,
      })
      .eq("id", id);

    if (profileUpdateError) {
      return NextResponse.json(
        {
          success: false,
          message: profileUpdateError.message,
        },
        { status: 400 }
      );
    }

    const { data: user, error: userError } = await supabaseAdmin
      .from("profiles")
      .select(USER_SELECT)
      .eq("id", id)
      .single();

    if (userError) {
      return NextResponse.json(
        {
          success: false,
          message: userError.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Password pengguna berhasil direset.",
      data: {
        user,
        initial_password: targetPassword,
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
