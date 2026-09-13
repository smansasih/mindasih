import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireSuperAdmin, requireAdminOrHeadmaster } from "@/lib/server-auth";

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

type UserPayload = {
  full_name?: string;
  username?: string | null;
  password?: string | null;
  email?: string | null;
  employee_number?: string | null;
  student_number?: string | null;
  employee_type?: string | null;
  class_name?: string | null;
  school_id?: string | null;
  position_id?: string | null;
  additional_position_id?: string | null;
  role_code?: string | null;
};

function nullableText(value: string | null | undefined) {
  const trimmed = value?.trim();
  if (!trimmed || trimmed === "-") return null;
  return trimmed;
}

function buildInternalEmail(username: string) {
  const slug = username
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, ".")
    .replace(/\.+/g, ".")
    .replace(/^\.+|\.+$/g, "");

  return `${slug || "user"}@users.mindasih.sch.id`;
}

function getRoleDefaults(roleCode: string) {
  if (roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") {
    return {
      employeeType: "ADMIN",
      passwordField: "Password",
      positionName: null,
    };
  }

  if (roleCode === "STUDENT") {
    return {
      employeeType: "SISWA",
      passwordField: "NIS",
      positionName: null,
    };
  }

  if (roleCode === "STAFF") {
    return {
      employeeType: "TENAGA_PENDIDIKAN",
      passwordField: "NIP",
      positionName: "Tenaga Kependidikan",
    };
  }

  if (roleCode === "HEADMASTER") {
    return {
      employeeType: "KEPALA_SEKOLAH",
      passwordField: "NIP",
      positionName: "Kepala Sekolah",
    };
  }

  if (roleCode === "COMMITTEE") {
    return {
      employeeType: "KOMITE",
      passwordField: "Password / No. Kontak",
      positionName: "Pengurus Komite Sekolah",
    };
  }

  return {
    employeeType: "GURU",
    passwordField: "NIP",
    positionName: "Guru",
  };
}

function getInitialPassword(body: UserPayload, roleCode: string) {
  if (roleCode === "SUPER_ADMIN" || roleCode === "ADMIN" || roleCode === "COMMITTEE") {
    return nullableText(body.password) || nullableText(body.employee_number) || nullableText(body.username) || "Komite123#";
  }
  return roleCode === "STUDENT"
    ? nullableText(body.student_number)
    : nullableText(body.employee_number);
}

function toInsertPayload({
  body,
  authUserId,
  username,
  email,
  employeeType,
  schoolId,
  positionId,
}: {
  body: UserPayload;
  authUserId: string;
  username: string;
  email: string;
  employeeType: string;
  schoolId: string;
  positionId: string | null;
}) {
  return {
    user_id: authUserId,
    full_name: body.full_name?.trim(),
    username: nullableText(username),
    email,
    employee_number: nullableText(body.employee_number),
    student_number: nullableText(body.student_number),
    employee_type: employeeType,
    class_name: nullableText(body.class_name),
    school_id: schoolId,
    position_id: positionId,
    additional_position_id: nullableText(body.additional_position_id),
    is_active: true,
    must_change_password: true,
    first_login: true,
  };
}

async function getDefaultSchoolId() {
  const { data, error } = await supabaseAdmin
    .from("schools")
    .select("id")
    .eq("is_active", true)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data?.id ?? null;
}

async function getDefaultPositionId(positionName: string | null) {
  if (!positionName) {
    return null;
  }

  const { data, error } = await supabaseAdmin
    .from("positions")
    .select("id")
    .eq("name", positionName)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data?.id ?? null;
}

async function hasExistingProfile(column: string, value: string | null) {
  if (!value) {
    return false;
  }

  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .eq(column, value)
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return Boolean(data);
}

export async function GET(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);

    if (!auth.ok) {
      return auth.response;
    }

    let query = supabaseAdmin
      .from("profiles")
      .select(USER_SELECT)
      .order("full_name", { ascending: true });

    // Multi-tenant scoping: Jika bukan Super Admin, filter ketat hanya pengguna sekolah sendiri
    if (!auth.roleCodes.includes("SUPER_ADMIN")) {
      if (auth.profile.school_id) {
        query = query.eq("school_id", auth.profile.school_id);
      } else {
        return NextResponse.json({
          success: true,
          data: [],
        });
      }
    }

    const [usersResult, sigResult] = await Promise.all([
      query,
      supabaseAdmin
        .from("app_settings")
        .select("key, value")
        .like("key", "user_signature_%"),
    ]);

    if (usersResult.error) {
      return NextResponse.json(
        {
          success: false,
          message: usersResult.error.message,
        },
        { status: 500 }
      );
    }

    const data = usersResult.data;
    const sigRows = sigResult.data;

    const signatureMap = new Map<string, string>();
    sigRows?.forEach((row: any) => {
      const targetId = row.key.replace("user_signature_", "");
      const val = row.value?.url || row.value?.base64;
      if (val) {
        signatureMap.set(targetId, val);
      }
    });

    const enrichedUsers = (data ?? []).map((u: any) => ({
      ...u,
      signature_url: signatureMap.get(u.user_id) || signatureMap.get(u.id) || null,
    }));

    return NextResponse.json({
      success: true,
      data: enrichedUsers,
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
  let authUserId: string | null = null;
  let profileId: string | null = null;

  try {
    const auth = await requireAdminOrHeadmaster(request);

    if (!auth.ok) {
      return auth.response;
    }

    const body = (await request.json()) as UserPayload;
    const fullName = body.full_name?.trim();
    const roleCode = nullableText(body.role_code) ?? "TEACHER";
    const roleDefaults = getRoleDefaults(roleCode);
    const initialPassword = getInitialPassword(body, roleCode);

    const isSuperAdminUser = auth.roleCodes.includes("SUPER_ADMIN");
    if (!isSuperAdminUser && roleCode === "SUPER_ADMIN") {
      return NextResponse.json(
        {
          success: false,
          message: "Hanya Super Admin yang dapat membuat akun Super Admin.",
        },
        { status: 403 }
      );
    }

    let username = nullableText(body.username);
    if (!username) {
      username = roleCode === "STUDENT"
        ? nullableText(body.student_number)
        : nullableText(body.employee_number);
    }

    if (!fullName) {
      return NextResponse.json(
        {
          success: false,
          message: "Nama lengkap wajib diisi.",
        },
        { status: 400 }
      );
    }

    if (!username) {
      return NextResponse.json(
        {
          success: false,
          message: roleCode === "STUDENT" 
        ? "NIS atau Username wajib diisi." 
        : (roleCode === "SUPER_ADMIN" || roleCode === "COMMITTEE" ? "Username wajib diisi." : "NIP atau Username wajib diisi."),
        },
        { status: 400 }
      );
    }

    if (!initialPassword) {
      return NextResponse.json(
        {
          success: false,
          message: `${roleDefaults.passwordField} wajib diisi sebagai password awal.`,
        },
        { status: 400 }
      );
    }

    if (initialPassword.length < 6) {
      return NextResponse.json(
        {
          success: false,
          message: "Password awal minimal 6 karakter.",
        },
        { status: 400 }
      );
    }

    const { data: role, error: roleError } = await supabaseAdmin
      .from("roles")
      .select("id, code")
      .eq("code", roleCode)
      .maybeSingle();

    if (roleError) {
      return NextResponse.json(
        {
          success: false,
          message: roleError.message,
        },
        { status: 500 }
      );
    }

    if (!role) {
      return NextResponse.json(
        {
          success: false,
          message: `Role ${roleCode} belum tersedia.`,
        },
        { status: 400 }
      );
    }

    const email = nullableText(body.email) ?? buildInternalEmail(username);
    const schoolId = isSuperAdminUser
      ? (roleCode === "SUPER_ADMIN" ? nullableText(body.school_id) : (nullableText(body.school_id) ?? (await getDefaultSchoolId())))
      : (auth.profile.school_id || (await getDefaultSchoolId()));

    const positionId = roleCode === "SUPER_ADMIN"
      ? nullableText(body.position_id)
      : (nullableText(body.position_id) ?? (await getDefaultPositionId(roleDefaults.positionName)));

    if (!schoolId && roleCode !== "SUPER_ADMIN") {
      return NextResponse.json(
        {
          success: false,
          message: "Sekolah aktif belum tersedia.",
        },
        { status: 400 }
      );
    }

    if (await hasExistingProfile("username", username)) {
      return NextResponse.json(
        {
          success: false,
          message: "Username sudah digunakan.",
        },
        { status: 409 }
      );
    }

    if (await hasExistingProfile("email", email)) {
      return NextResponse.json(
        {
          success: false,
          message: "Email autentikasi sudah digunakan.",
        },
        { status: 409 }
      );
    }

    const empNum = nullableText(body.employee_number);
    if (empNum && (await hasExistingProfile("employee_number", empNum))) {
      return NextResponse.json(
        {
          success: false,
          message: "NIP sudah digunakan.",
        },
        { status: 409 }
      );
    }

    const stdNum = nullableText(body.student_number);
    if (stdNum && (await hasExistingProfile("student_number", stdNum))) {
      return NextResponse.json(
        {
          success: false,
          message: "NIS sudah digunakan.",
        },
        { status: 409 }
      );
    }

    const { data: authUser, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password: initialPassword,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          username,
          role: roleCode,
        },
      });

    if (authError || !authUser.user) {
      return NextResponse.json(
        {
          success: false,
          message: authError?.message ?? "Gagal membuat akun autentikasi.",
        },
        { status: 400 }
      );
    }

    authUserId = authUser.user.id;

    const { data, error } = await supabaseAdmin
      .from("profiles")
      .insert(
        toInsertPayload({
          body,
          authUserId,
          username,
          email,
          employeeType: roleDefaults.employeeType,
          schoolId,
          positionId,
        })
      )
      .select(USER_SELECT)
      .single();

    if (error) {
      await supabaseAdmin.auth.admin.deleteUser(authUserId);

      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 400 }
      );
    }

    profileId = data.id;

    const { error: profileRoleError } = await supabaseAdmin
      .from("profile_roles")
      .insert({
        profile_id: profileId,
        role_id: role.id,
      });

    if (profileRoleError) {
      await supabaseAdmin.from("profiles").delete().eq("id", profileId);
      await supabaseAdmin.auth.admin.deleteUser(authUserId);

      return NextResponse.json(
        {
          success: false,
          message: profileRoleError.message,
        },
        { status: 400 }
      );
    }

    const { data: createdUser, error: createdUserError } = await supabaseAdmin
      .from("profiles")
      .select(USER_SELECT)
      .eq("id", profileId)
      .single();

    if (createdUserError) {
      return NextResponse.json(
        {
          success: false,
          message: createdUserError.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Pengguna berhasil ditambahkan.",
      data: {
        user: createdUser,
        initial_password: initialPassword,
      },
    });
  } catch (err) {
    if (profileId) {
      await supabaseAdmin.from("profiles").delete().eq("id", profileId);
    }

    if (authUserId) {
      await supabaseAdmin.auth.admin.deleteUser(authUserId);
    }

    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Internal Server Error",
      },
      { status: 500 }
    );
  }
}
