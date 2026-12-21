import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getAuthenticatedProfile } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const auth = await getAuthenticatedProfile(request);
    if (!auth.ok) return auth.response;

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const oldFileUrl = (formData.get("old_file_url") as string | null) || null;

    if (!file) {
      return NextResponse.json(
        { success: false, message: "File PDF tidak ditemukan." },
        { status: 400 }
      );
    }

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { success: false, message: "Hanya file PDF yang diperbolehkan." },
        { status: 400 }
      );
    }

    // Ensure bucket exists in Supabase
    try {
      const { data: buckets } = await supabaseAdmin.storage.listBuckets();
      const hasBucket = buckets?.some((b) => b.name === "public_assets");
      if (!hasBucket) {
        await supabaseAdmin.storage.createBucket("public_assets", {
          public: true,
        });
      }
    } catch (bErr) {
      console.warn("Check bucket warning:", bErr);
    }

    // 1. Delete old PDF file if present to prevent storage buildup
    if (oldFileUrl && typeof oldFileUrl === "string") {
      try {
        let oldPath = "";
        if (oldFileUrl.includes("/public_assets/")) {
          oldPath = oldFileUrl.split("/public_assets/")[1];
        } else if (oldFileUrl.includes("rpp/")) {
          oldPath = "rpp/" + oldFileUrl.split("rpp/")[1];
        }
        if (oldPath) {
          const cleanPath = decodeURIComponent(oldPath.split("?")[0]);
          await supabaseAdmin.storage.from("public_assets").remove([cleanPath]);
        }
      } catch (removeErr) {
        console.warn("Failed to remove old PDF from storage:", removeErr);
      }
    }

    // 2. Upload new PDF file
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = `rpp/${auth.user.id}_${Date.now()}_${sanitizedName}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
      .from("public_assets")
      .upload(filePath, buffer, {
        cacheControl: "31536000",
        contentType: "application/pdf",
        upsert: true,
      });

    if (uploadError) {
      console.error("Storage upload error:", uploadError);
      return NextResponse.json(
        { success: false, message: `Gagal mengunggah ke penyimpanan: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: publicData } = supabaseAdmin.storage
      .from("public_assets")
      .getPublicUrl(filePath);

    return NextResponse.json({
      success: true,
      data: {
        file_url: publicData.publicUrl,
        file_name: file.name,
        file_path: filePath,
      },
    });
  } catch (err: any) {
    console.error("Upload API error:", err);
    return NextResponse.json(
      { success: false, message: err.message || "Terjadi kesalahan server saat unggah." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await getAuthenticatedProfile(request);
    if (!auth.ok) return auth.response;

    const { file_url } = await request.json();
    if (!file_url || typeof file_url !== "string") {
      return NextResponse.json({ success: false, message: "URL file tidak valid." }, { status: 400 });
    }

    let oldPath = "";
    if (file_url.includes("/public_assets/")) {
      oldPath = file_url.split("/public_assets/")[1];
    } else if (file_url.includes("rpp/")) {
      oldPath = "rpp/" + file_url.split("rpp/")[1];
    }

    if (oldPath) {
      const cleanPath = decodeURIComponent(oldPath.split("?")[0]);
      await supabaseAdmin.storage.from("public_assets").remove([cleanPath]);
    }

    return NextResponse.json({ success: true, message: "File PDF berhasil dihapus dari penyimpanan." });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
