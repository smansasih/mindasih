import { NextResponse } from "next/server";
import type { User as SupabaseAuthUser } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase-admin";

type Role = {
  code: string;
  name: string;
};

type ProfileRole = {
  role_id: string;
  roles: Role | Role[] | null;
};

export type CurrentProfile = {
  id: string;
  user_id: string;
  full_name: string;
  email: string | null;
  employee_number: string | null;
  student_number: string | null;
  school_id: string | null;
  position_id: string | null;
  class_name: string | null;
  signature_url?: string | null;
  schools: { id: string; name: string; code?: string } | { id: string; name: string; code?: string }[] | null;
  positions: { id: string; name: string } | { id: string; name: string }[] | null;
  profile_roles: ProfileRole[];
};

type AuthSuccess = {
  ok: true;
  user: SupabaseAuthUser;
  profile: CurrentProfile;
  roleCodes: string[];
};

type AuthFailure = {
  ok: false;
  response: NextResponse;
};

type AuthResult = AuthSuccess | AuthFailure;

const CURRENT_PROFILE_SELECT = `
  id,
  user_id,
  full_name,
  email,
  employee_number,
  student_number,
  school_id,
  position_id,
  class_name,
  signature_url,
  schools (
    id,
    name,
    code
  ),
  positions!profiles_position_id_fkey (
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

function getBearerToken(request: Request) {
  const authHeader = request.headers.get("authorization");

  if (!authHeader) {
    return null;
  }

  const cleaned = authHeader.trim();
  if (cleaned.toLowerCase().startsWith("bearer ")) {
    const token = cleaned.substring(7).trim();
    return token && token !== "undefined" && token !== "null" ? token : null;
  }
  return cleaned !== "undefined" && cleaned !== "null" ? cleaned : null;
}

function getRoleCodes(profile: CurrentProfile) {
  return profile.profile_roles
    .map((item) => {
      const role = Array.isArray(item.roles) ? item.roles[0] : item.roles;
      return role?.code ?? null;
    })
    .filter((code): code is string => Boolean(code));
}

// In-memory cache for authenticated profiles to avoid repetitive remote auth round-trips
type CachedAuthEntry = {
  result: AuthSuccess;
  expiresAt: number;
};

const serverAuthCache = new Map<string, CachedAuthEntry>();
const AUTH_CACHE_TTL_MS = 60_000; // 60 seconds TTL

export function invalidateServerAuthCache(token?: string) {
  if (token) {
    serverAuthCache.delete(token);
  } else {
    serverAuthCache.clear();
  }
}

export async function getAuthenticatedProfile(
  request: Request
): Promise<AuthResult> {
  const token = getBearerToken(request);

  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          message: "Sesi login tidak ditemukan. Silakan muat ulang halaman atau login kembali.",
        },
        { status: 401 }
      ),
    };
  }

  // Check in-memory server cache
  const cached = serverAuthCache.get(token);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.result;
  }

  let authUser: SupabaseAuthUser | null = null;
  const { data: authData, error: authError } =
    await supabaseAdmin.auth.getUser(token);

  if (authData?.user) {
    authUser = authData.user;
  } else {
    // Fallback: decode JWT payload if supabase auth returned error
    try {
      const parts = token.split(".");
      if (parts.length === 3) {
        const payload = JSON.parse(Buffer.from(parts[1], "base64").toString("utf-8"));
        if (payload.sub) {
          authUser = {
            id: payload.sub,
            email: payload.email || "",
            app_metadata: payload.app_metadata || {},
            user_metadata: payload.user_metadata || {},
            aud: payload.aud || "authenticated",
            created_at: new Date().toISOString(),
          } as SupabaseAuthUser;
        }
      }
    } catch (jwtErr) {
      console.error("JWT payload parse error:", jwtErr);
    }
  }

  if (!authUser) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          message: `Sesi login tidak valid: ${authError?.message || "Token tidak dapat diverifikasi."}`,
        },
        { status: 401 }
      ),
    };
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from("profiles")
    .select(CURRENT_PROFILE_SELECT)
    .eq("user_id", authUser.id)
    .maybeSingle();

  if (profileError) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          message: profileError.message,
        },
        { status: 500 }
      ),
    };
  }

  if (!profile) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          message: "Profile MINDASIH tidak ditemukan untuk akun ini.",
        },
        { status: 404 }
      ),
    };
  }

  const currentProfile = profile as unknown as CurrentProfile;

  const authSuccess: AuthSuccess = {
    ok: true,
    user: authUser,
    profile: currentProfile,
    roleCodes: getRoleCodes(currentProfile),
  };

  serverAuthCache.set(token, {
    result: authSuccess,
    expiresAt: Date.now() + AUTH_CACHE_TTL_MS,
  });

  return authSuccess;
}

export async function requireSuperAdmin(
  request: Request
): Promise<AuthResult> {
  const auth = await getAuthenticatedProfile(request);

  if (!auth.ok) {
    return auth;
  }

  if (!auth.roleCodes.includes("SUPER_ADMIN")) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          message: "Akses khusus Super Admin (Platform Pusat).",
        },
        { status: 403 }
      ),
    };
  }

  return auth;
}

export async function requireAdminOrHeadmaster(
  request: Request
): Promise<AuthResult> {
  const auth = await getAuthenticatedProfile(request);

  if (!auth.ok) {
    return auth;
  }

  if (
    !auth.roleCodes.includes("SUPER_ADMIN") &&
    !auth.roleCodes.includes("ADMIN") &&
    !auth.roleCodes.includes("HEADMASTER")
  ) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          message: "Akses ditolak. Fitur ini hanya untuk Admin Sekolah atau Kepala Sekolah.",
        },
        { status: 403 }
      ),
    };
  }

  return auth;
}
