import { NextResponse } from "next/server";
import { getAuthenticatedProfile } from "@/lib/server-auth";

export async function GET(request: Request) {
  const auth = await getAuthenticatedProfile(request);

  if (!auth.ok) {
    return auth.response;
  }

  return NextResponse.json({
    success: true,
    data: {
      user: {
        id: auth.user.id,
        email: auth.user.email,
      },
      profile: auth.profile,
      roleCodes: auth.roleCodes,
    },
  });
}
