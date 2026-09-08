import { NextResponse } from "next/server";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { generateUserBarcode } from "@/lib/userBarcode";

export async function POST(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) {
      return auth.response;
    }

    const { searchParams } = new URL(request.url);
    let force = searchParams.get("force") === "true";
    try {
      const body = await request.json();
      if (body?.force !== undefined) force = Boolean(body.force);
    } catch {}

    let query = supabaseAdmin
      .from("profiles")
      .select(`
        id,
        user_id,
        full_name,
        employee_number,
        student_number,
        schools (
          id,
          name
        ),
        positions:position_id (
          id,
          name
        ),
        profile_roles (
          roles (
            id,
            code,
            name
          )
        )
      `);

    // Multi-tenant scoping: Jika bukan Super Admin, filter sekolah sendiri
    if (!auth.roleCodes.includes("SUPER_ADMIN")) {
      if (auth.profile.school_id) {
        query = query.eq("school_id", auth.profile.school_id);
      } else {
        return NextResponse.json(
          {
            success: false,
            message: "Akun Anda tidak terikat dengan sekolah manapun.",
          },
          { status: 400 }
        );
      }
    }

    const { data: profiles, error: profileError } = await query;
    if (profileError) {
      return NextResponse.json(
        { success: false, message: profileError.message },
        { status: 500 }
      );
    }

    // Filter hanya Guru dan Tendik
    const teacherAndStaff = (profiles || []).filter((p: any) => {
      const roles = p.profile_roles?.map((pr: any) => pr.roles?.code) || [];
      return roles.includes("TEACHER") || roles.includes("STAFF") || roles.includes("HEADMASTER");
    });

    // Ambil tanda tangan yang sudah ada di app_settings
    const { data: existingSigs } = await supabaseAdmin
      .from("app_settings")
      .select("key, value")
      .like("key", "user_signature_%");

    const existingKeys = new Set(
      (existingSigs || [])
        .filter((r: { key: string; value?: any }) => Boolean(r.value?.base64 || r.value?.url))
        .map((r: { key: string }) => r.key)
    );

    let generatedCount = 0;
    const upsertRows: Array<{ key: string; value: any }> = [];

    for (const p of teacherAndStaff) {
      const sigKeyProfile = `user_signature_${p.id}`;
      const sigKeyUser = p.user_id ? `user_signature_${p.user_id}` : null;

      // Cek apakah sudah punya barcode (kecuali jika force: true)
      if (!force) {
        const hasSig =
          existingKeys.has(sigKeyProfile) ||
          (sigKeyUser ? existingKeys.has(sigKeyUser) : false);

        if (hasSig) {
          continue; // Lewati yang sudah memiliki barcode
        }
      }

      const rawRole = (p as any).profile_roles?.[0]?.roles;
      const roleCode = Array.isArray(rawRole) ? rawRole[0]?.code : rawRole?.code || "TEACHER";

      const rawSchool = (p as any).schools;
      const schoolName = (Array.isArray(rawSchool) ? rawSchool[0]?.name : rawSchool?.name) || "SMA NEGERI 1 SUMBERASIH";

      const rawPosition = (p as any).positions;
      const positionName = (Array.isArray(rawPosition) ? rawPosition[0]?.name : rawPosition?.name) || null;

      const base64DataUrl = await generateUserBarcode(
        {
          id: p.id,
          full_name: p.full_name,
          nip: p.employee_number,
          employee_number: p.employee_number,
          role_code: roleCode,
          position_name: positionName,
        },
        {
          schoolName,
          documentType: "Sertifikat Tanda Tangan Digital Pendidik & Tendik",
          issuedDate: new Date(),
        }
      );

      const recordValue = {
        base64: base64DataUrl,
        updated_at: new Date().toISOString(),
        generated_by: auth.profile.id,
      };

      upsertRows.push({ key: sigKeyProfile, value: recordValue });
      if (sigKeyUser) {
        upsertRows.push({ key: sigKeyUser, value: recordValue });
      }
      generatedCount++;
    }

    if (upsertRows.length > 0) {
      const { error: upsertError } = await supabaseAdmin
        .from("app_settings")
        .upsert(upsertRows, { onConflict: "key" });

      if (upsertError) {
        return NextResponse.json(
          { success: false, message: upsertError.message },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        generated_count: generatedCount,
        total_eligible: teacherAndStaff.length,
      },
      message:
        generatedCount > 0
          ? `Berhasil membuat ${generatedCount} barcode tanda tangan digital untuk Guru & Tendik.`
          : "Seluruh Guru & Tendik sudah memiliki barcode tanda tangan digital.",
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message: error.message || "Gagal memproses pembuatan barcode massal.",
      },
      { status: 500 }
    );
  }
}
