import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

type LoginPayload = {
  username?: string;
  password?: string;
};

type LoginProfile = {
  email: string | null;
  is_active: boolean | null;
};

const supabaseAuth = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

function invalidLoginResponse() {
  return NextResponse.json(
    {
      success: false,
      message: "Username atau password salah.",
    },
    { status: 401 }
  );
}

async function findLoginProfile(identifier: string) {
  if (identifier.includes("@")) {
    return supabaseAdmin
      .from("profiles")
      .select("email, is_active")
      .ilike("email", identifier)
      .maybeSingle();
  }

  const byUsername = await supabaseAdmin
    .from("profiles")
    .select("email, is_active")
    .ilike("username", identifier)
    .maybeSingle();

  if (byUsername.error || byUsername.data) {
    return byUsername;
  }

  const byEmployeeNumber = await supabaseAdmin
    .from("profiles")
    .select("email, is_active")
    .eq("employee_number", identifier)
    .maybeSingle();

  if (byEmployeeNumber.error || byEmployeeNumber.data) {
    return byEmployeeNumber;
  }

  return supabaseAdmin
    .from("profiles")
    .select("email, is_active")
    .eq("student_number", identifier)
    .maybeSingle();
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as LoginPayload;
    const username = body.username?.trim();
    const password = body.password?.trim() ?? "";

    if (!username || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Username dan password wajib diisi.",
        },
        { status: 400 }
      );
    }

    const { data: profile, error: profileError } =
      await findLoginProfile(username);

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
      return invalidLoginResponse();
    }

    const loginProfile = profile as LoginProfile;

    if (loginProfile.is_active === false) {
      return NextResponse.json(
        {
          success: false,
          message: "Akun tidak aktif. Hubungi Admin.",
        },
        { status: 403 }
      );
    }

    if (!loginProfile.email) {
      return NextResponse.json(
        {
          success: false,
          message: "Akun belum memiliki email autentikasi.",
        },
        { status: 400 }
      );
    }

    const { data: authData, error: authError } =
      await supabaseAuth.auth.signInWithPassword({
        email: loginProfile.email,
        password,
      });

    if (authError || !authData.session) {
      return invalidLoginResponse();
    }

    return NextResponse.json({
      success: true,
      data: {
        access_token: authData.session.access_token,
        refresh_token: authData.session.refresh_token,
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
