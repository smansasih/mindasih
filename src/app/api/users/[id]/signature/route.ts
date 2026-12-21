import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

// Helper untuk mencari user_id dari id profile atau user_id langsung
async function resolveUserId(id: string) {
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("id, user_id, school_id, full_name, employee_number")
    .or(`id.eq.${id},user_id.eq.${id}`)
    .maybeSingle();

  return profile;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const profile = await resolveUserId(id);

    if (!profile) {
      return NextResponse.json(
        { success: false, message: "Pengguna tidak ditemukan." },
        { status: 404 }
      );
    }

    // Cek hak akses multi-sekolah: jika bukan super admin, harus sekolah yang sama
    if (
      !auth.roleCodes.includes("SUPER_ADMIN") &&
      auth.profile.school_id &&
      profile.school_id !== auth.profile.school_id
    ) {
      return NextResponse.json(
        { success: false, message: "Anda tidak memiliki akses ke data pengguna ini." },
        { status: 403 }
      );
    }

    // Ambil tanda tangan dari app_settings
    const { data: setting } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", `user_signature_${profile.user_id}`)
      .maybeSingle();

    return NextResponse.json({
      success: true,
      data: {
        user_id: profile.user_id,
        profile_id: profile.id,
        signature_url: setting?.value?.url || setting?.value?.base64 || null,
        updated_at: setting?.value?.updated_at || null,
      },
    });
  } catch (error: any) {
    console.error("Gagal mengambil tanda tangan digital:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Gagal mengambil tanda tangan digital." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const profile = await resolveUserId(id);

    if (!profile) {
      return NextResponse.json(
        { success: false, message: "Pengguna tidak ditemukan." },
        { status: 404 }
      );
    }

    // Cek multi-sekolah
    if (
      !auth.roleCodes.includes("SUPER_ADMIN") &&
      auth.profile.school_id &&
      profile.school_id !== auth.profile.school_id
    ) {
      return NextResponse.json(
        { success: false, message: "Anda tidak memiliki akses ke data pengguna ini." },
        { status: 403 }
      );
    }

    const contentType = request.headers.get("content-type") || "";
    let finalUrl = "";
    let finalBase64: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file") as File | null;
      const base64Data = formData.get("base64") as string | null;

      if (file && file.size > 0) {
        const fileExt = file.name.split(".").pop() || "png";
        const fileName = `signatures/user_${profile.user_id}_${Date.now()}.${fileExt}`;
        const buffer = Buffer.from(await file.arrayBuffer());

        const { error: uploadError } = await supabaseAdmin.storage
          .from("public_assets")
          .upload(fileName, buffer, {
            cacheControl: "31536000",
            contentType: file.type || "image/png",
            upsert: true,
          });

        if (uploadError) {
          throw new Error(`Gagal mengunggah file ke storage: ${uploadError.message}`);
        }

        const { data: urlData } = supabaseAdmin.storage
          .from("public_assets")
          .getPublicUrl(fileName);

        finalUrl = urlData.publicUrl;
      } else if (base64Data) {
        finalBase64 = base64Data;
        finalUrl = base64Data;
      } else {
        return NextResponse.json(
          { success: false, message: "File atau data barcode tanda tangan tidak disertakan." },
          { status: 400 }
        );
      }
    } else {
      // JSON body
      const body = await request.json();
      if (body.url) {
        finalUrl = body.url;
      } else if (body.base64) {
        finalBase64 = body.base64;
        finalUrl = body.base64;
      } else {
        return NextResponse.json(
          { success: false, message: "Data barcode/tanda tangan (url atau base64) wajib disertakan." },
          { status: 400 }
        );
      }
    }

    // Simpan ke app_settings dengan key user_signature_{user_id}
    const payload = {
      url: finalUrl,
      base64: finalBase64,
      updated_at: new Date().toISOString(),
      updated_by: auth.profile.user_id,
      user_id: profile.user_id,
      profile_id: profile.id,
      full_name: profile.full_name,
      employee_number: profile.employee_number,
    };

    const { error: upsertError } = await supabaseAdmin.from("app_settings").upsert(
      {
        key: `user_signature_${profile.user_id}`,
        value: payload,
      },
      { onConflict: "key" }
    );

    if (upsertError) {
      throw new Error(`Gagal menyimpan tanda tangan ke database: ${upsertError.message}`);
    }

    // Simpan juga salinan referensi dengan id profile jika berbeda dari user_id
    if (profile.id !== profile.user_id) {
      await supabaseAdmin.from("app_settings").upsert(
        {
          key: `user_signature_${profile.id}`,
          value: payload,
        },
        { onConflict: "key" }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Tanda tangan digital / barcode pengesahan berhasil disimpan.",
      data: {
        signature_url: finalUrl,
        user_id: profile.user_id,
      },
    });
  } catch (error: any) {
    console.error("Gagal mengunggah tanda tangan digital:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Gagal memproses tanda tangan digital." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const profile = await resolveUserId(id);

    if (!profile) {
      return NextResponse.json(
        { success: false, message: "Pengguna tidak ditemukan." },
        { status: 404 }
      );
    }

    // Hapus dari app_settings
    await supabaseAdmin
      .from("app_settings")
      .delete()
      .in("key", [`user_signature_${profile.user_id}`, `user_signature_${profile.id}`]);

    return NextResponse.json({
      success: true,
      message: "Tanda tangan digital / barcode berhasil dihapus.",
    });
  } catch (error: any) {
    console.error("Gagal menghapus tanda tangan digital:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Gagal menghapus tanda tangan digital." },
      { status: 500 }
    );
  }
}
