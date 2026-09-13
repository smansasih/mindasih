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

type UserUpdatePayload = {
  full_name?: string;
  username?: string | null;
  email?: string | null;
  password?: string | null;
  employee_number?: string | null;
  student_number?: string | null;
  employee_type?: string | null;
  class_name?: string | null;
  school_id?: string | null;
  position_id?: string | null;
  additional_position_id?: string | null;
  role_code?: string | null;
  is_active?: boolean;
  signature_url?: string | null;
  signature_base64?: string | null;
};

type ExistingProfile = {
  id: string;
  user_id: string | null;
  full_name: string;
  username: string | null;
  email: string | null;
  employee_number: string | null;
  student_number: string | null;
  profile_roles:
    | {
        roles:
          | {
              code: string;
              name: string;
            }
          | {
              code: string;
              name: string;
            }[]
          | null;
      }[]
    | null;
};

const ROLE_CODES = [
  "SUPER_ADMIN",
  "ADMIN",
  "HEADMASTER",
  "TEACHER",
  "STAFF",
  "STUDENT",
  "COMMITTEE",
];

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

function getEmployeeType(roleCode: string) {
  if (roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") return "ADMIN";
  if (roleCode === "HEADMASTER") return "KEPALA_SEKOLAH";
  if (roleCode === "STAFF") return "TENAGA_PENDIDIKAN";
  if (roleCode === "STUDENT") return "SISWA";
  if (roleCode === "COMMITTEE") return "KOMITE";
  return "GURU";
}

function getPrimaryRoleCode(profile: ExistingProfile) {
  const role = profile.profile_roles?.[0]?.roles;

  if (Array.isArray(role)) {
    return role[0]?.code ?? null;
  }

  return role?.code ?? null;
}

function toUpdatePayload(body: UserUpdatePayload) {
  const payload: UserUpdatePayload = {};

  if (body.full_name !== undefined) {
    payload.full_name = body.full_name.trim();
  }

  if (body.username !== undefined) {
    payload.username = nullableText(body.username);
  }

  if (body.email !== undefined) {
    payload.email = nullableText(body.email);
  }

  if (body.employee_number !== undefined) {
    payload.employee_number = nullableText(body.employee_number);
  }

  if (body.student_number !== undefined) {
    payload.student_number = nullableText(body.student_number);
  }

  if (body.employee_type !== undefined) {
    payload.employee_type = nullableText(body.employee_type);
  }

  if (body.class_name !== undefined) {
    payload.class_name = nullableText(body.class_name);
  }

  if (body.school_id !== undefined) {
    payload.school_id = nullableText(body.school_id);
  }

  if (body.position_id !== undefined) {
    payload.position_id = nullableText(body.position_id);
  }

  if (body.additional_position_id !== undefined) {
    payload.additional_position_id = nullableText(body.additional_position_id);
  }

  if (body.is_active !== undefined) {
    payload.is_active = body.is_active;
  }

  return payload;
}

async function hasExistingProfile(
  field: "username" | "email" | "employee_number" | "student_number",
  value: string | null | undefined,
  excludeProfileId: string
) {
  if (!value) {
    return false;
  }

  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .eq(field, value)
    .neq("id", excludeProfileId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return Boolean(data);
}

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const auth = await requireAdminOrHeadmaster(_request);

    if (!auth.ok) {
      return auth.response;
    }

    const { id } = await params;

    const { data, error } = await supabaseAdmin
      .from("profiles")
      .select(USER_SELECT)
      .eq("id", id)
      .single();

    if (error) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 404 }
      );
    }

    const { data: sigRow } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .in("key", [`user_signature_${data.user_id}`, `user_signature_${data.id}`])
      .limit(1)
      .maybeSingle();

    return NextResponse.json({
      success: true,
      data: {
        ...data,
        signature_url: sigRow?.value?.url || sigRow?.value?.base64 || null,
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

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const auth = await requireAdminOrHeadmaster(request);

    if (!auth.ok) {
      return auth.response;
    }

    const { id } = await params;
    const body = (await request.json()) as UserUpdatePayload;
    const payload = toUpdatePayload(body);
    const requestedRoleCode = nullableText(body.role_code);

    if (payload.full_name !== undefined && !payload.full_name) {
      return NextResponse.json(
        {
          success: false,
          message: "Nama lengkap wajib diisi.",
        },
        { status: 400 }
      );
    }

    if (payload.username !== undefined && !payload.username) {
      return NextResponse.json(
        {
          success: false,
          message: "Username wajib diisi.",
        },
        { status: 400 }
      );
    }

    if (
      requestedRoleCode !== null &&
      !ROLE_CODES.includes(requestedRoleCode)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: `Role ${requestedRoleCode} tidak tersedia.`,
        },
        { status: 400 }
      );
    }

    const { data: existingProfile, error: existingProfileError } =
      await supabaseAdmin
        .from("profiles")
        .select(
          `
          id,
          user_id,
          full_name,
          username,
          email,
          employee_number,
          student_number,
          profile_roles (
            roles (
              code,
              name
            )
          )
        `
        )
        .eq("id", id)
        .maybeSingle();

    if (existingProfileError) {
      return NextResponse.json(
        {
          success: false,
          message: existingProfileError.message,
        },
        { status: 500 }
      );
    }

    if (!existingProfile) {
      return NextResponse.json(
        {
          success: false,
          message: "Pengguna tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    const currentProfile = existingProfile as ExistingProfile;
    const nextRoleCode = requestedRoleCode ?? getPrimaryRoleCode(currentProfile);
    const nextUsername = payload.username ?? currentProfile.username;

    if (!nextUsername) {
      return NextResponse.json(
        {
          success: false,
          message: "Username wajib diisi.",
        },
        { status: 400 }
      );
    }

    if (requestedRoleCode) {
      payload.employee_type = getEmployeeType(requestedRoleCode);

      if (requestedRoleCode === "STUDENT") {
        payload.employee_number = null;
        payload.position_id = null;
      } else if (requestedRoleCode === "SUPER_ADMIN" || requestedRoleCode === "ADMIN") {
        payload.employee_number = null;
        payload.student_number = null;
        payload.position_id = null;
      } else {
        payload.student_number = null;
        // class_name dipertahankan karena Wali Kelas (Teacher) juga butuh class_name
      }
    }

    if (body.email !== undefined) {
      payload.email = nullableText(body.email) ?? buildInternalEmail(nextUsername);
    } else if (
      payload.username !== undefined &&
      currentProfile.email?.endsWith("@users.mindasih.sch.id")
    ) {
      payload.email = buildInternalEmail(nextUsername);
    }

    const nextEmployeeNumber =
      payload.employee_number !== undefined
        ? payload.employee_number
        : currentProfile.employee_number;
    const nextStudentNumber =
      payload.student_number !== undefined
        ? payload.student_number
        : currentProfile.student_number;

    if (nextRoleCode === "STUDENT" && !nextStudentNumber) {
      return NextResponse.json(
        {
          success: false,
          message: "NIS wajib diisi untuk role Siswa.",
        },
        { status: 400 }
      );
    }

    if (
      nextRoleCode !== "STUDENT" &&
      nextRoleCode !== "SUPER_ADMIN" &&
      nextRoleCode !== "ADMIN" &&
      nextRoleCode !== "COMMITTEE" &&
      !nextEmployeeNumber
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "NIP wajib diisi untuk role ini.",
        },
        { status: 400 }
      );
    }

    const nextEmail =
      payload.email !== undefined ? payload.email : currentProfile.email;

    if (await hasExistingProfile("username", payload.username, id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Username sudah digunakan.",
        },
        { status: 409 }
      );
    }

    if (await hasExistingProfile("email", payload.email, id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Email autentikasi sudah digunakan.",
        },
        { status: 409 }
      );
    }

    if (
      payload.employee_number &&
      (await hasExistingProfile("employee_number", payload.employee_number, id))
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "NIP sudah digunakan.",
        },
        { status: 409 }
      );
    }

    if (
      payload.student_number &&
      (await hasExistingProfile("student_number", payload.student_number, id))
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "NIS sudah digunakan.",
        },
        { status: 409 }
      );
    }

    const newPassword = body.password?.trim();
    if (newPassword && newPassword.length < 6) {
      return NextResponse.json(
        {
          success: false,
          message: "Password baru minimal 6 karakter.",
        },
        { status: 400 }
      );
    }

    if (
      Object.keys(payload).length === 0 &&
      !requestedRoleCode &&
      !newPassword
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Tidak ada data yang diperbarui.",
        },
        { status: 400 }
      );
    }

    let roleId: string | null = null;

    if (requestedRoleCode) {
      const { data: role, error: roleError } = await supabaseAdmin
        .from("roles")
        .select("id")
        .eq("code", requestedRoleCode)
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
            message: `Role ${requestedRoleCode} belum tersedia.`,
          },
          { status: 400 }
        );
      }

      roleId = role.id;
    }

    if (currentProfile.user_id) {
      const authPayload: {
        email?: string;
        password?: string;
        email_confirm?: boolean;
        user_metadata: {
          full_name: string;
          username: string;
          role: string | null;
        };
      } = {
        user_metadata: {
          full_name: payload.full_name ?? currentProfile.full_name,
          username: nextUsername,
          role: nextRoleCode,
        },
      };

      if (newPassword) {
        authPayload.password = newPassword;
      }

      if (nextEmail && nextEmail !== currentProfile.email) {
        authPayload.email = nextEmail;
        authPayload.email_confirm = true;
      }

      const { error: authUpdateError } =
        await supabaseAdmin.auth.admin.updateUserById(
          currentProfile.user_id,
          authPayload
        );

      if (authUpdateError) {
        return NextResponse.json(
          {
            success: false,
            message: authUpdateError.message,
          },
          { status: 400 }
        );
      }
    }

    const { error } = await supabaseAdmin
      .from("profiles")
      .update(payload)
      .eq("id", id)
      .select(USER_SELECT)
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

    if (roleId) {
      const { error: deleteRoleError } = await supabaseAdmin
        .from("profile_roles")
        .delete()
        .eq("profile_id", id);

      if (deleteRoleError) {
        return NextResponse.json(
          {
            success: false,
            message: deleteRoleError.message,
          },
          { status: 400 }
        );
      }

      const { error: insertRoleError } = await supabaseAdmin
        .from("profile_roles")
        .insert({
          profile_id: id,
          role_id: roleId,
        });

      if (insertRoleError) {
        return NextResponse.json(
          {
            success: false,
            message: insertRoleError.message,
          },
          { status: 400 }
        );
      }
    }

    // Simpan atau perbarui tanda tangan / barcode jika dikirimkan di payload
    if (body.signature_url !== undefined || body.signature_base64 !== undefined) {
      const sigVal = body.signature_url || body.signature_base64;
      const targetUserId = existingProfile.user_id || existingProfile.id;

      if (sigVal) {
        await supabaseAdmin.from("app_settings").upsert({
          key: `user_signature_${targetUserId}`,
          value: {
            url: sigVal,
            updated_at: new Date().toISOString(),
            updated_by: auth.profile.user_id,
            user_id: targetUserId,
            profile_id: existingProfile.id,
            full_name: existingProfile.full_name,
          },
        });
      } else {
        await supabaseAdmin
          .from("app_settings")
          .delete()
          .in("key", [`user_signature_${targetUserId}`, `user_signature_${existingProfile.id}`]);
      }
    }

    const { data: updatedUser, error: updatedUserError } = await supabaseAdmin
      .from("profiles")
      .select(USER_SELECT)
      .eq("id", id)
      .single();

    if (updatedUserError) {
      return NextResponse.json(
        {
          success: false,
          message: updatedUserError.message,
        },
        { status: 500 }
      );
    }

    const targetUserId = updatedUser.user_id || updatedUser.id;
    const { data: sigRow } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .in("key", [`user_signature_${targetUserId}`, `user_signature_${updatedUser.id}`])
      .limit(1)
      .maybeSingle();

    return NextResponse.json({
      success: true,
      message: "Pengguna berhasil diperbarui.",
      data: {
        ...updatedUser,
        signature_url: sigRow?.value?.url || sigRow?.value?.base64 || null,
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

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const auth = await requireAdminOrHeadmaster(_request);

    if (!auth.ok) {
      return auth.response;
    }

    const { id } = await params;

    if (auth.profile.id === id) {
      return NextResponse.json(
        {
          success: false,
          message: "Akun yang sedang digunakan tidak boleh dihapus.",
        },
        { status: 400 }
      );
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("id, user_id, full_name")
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

    const { error: roleError } = await supabaseAdmin
      .from("profile_roles")
      .delete()
      .eq("profile_id", id);

    if (roleError) {
      return NextResponse.json(
        {
          success: false,
          message: roleError.message,
        },
        { status: 400 }
      );
    }

    const { error: profileDeleteError } = await supabaseAdmin
      .from("profiles")
      .delete()
      .eq("id", id);

    if (profileDeleteError) {
      return NextResponse.json(
        {
          success: false,
          message: profileDeleteError.message,
        },
        { status: 400 }
      );
    }

    if (profile.user_id) {
      const { error: authDeleteError } =
        await supabaseAdmin.auth.admin.deleteUser(profile.user_id);

      if (authDeleteError) {
        return NextResponse.json(
          {
            success: false,
            message: `Profile terhapus, tetapi akun auth gagal dihapus: ${authDeleteError.message}`,
          },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: "Pengguna berhasil dihapus.",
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
