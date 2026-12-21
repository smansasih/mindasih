import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) {
      return auth.response;
    }

    const { data: instruments, error } = await supabaseAdmin
      .from("instruments")
      .select("id, title, description, target_role, is_active, created_at")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: instruments || [] });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || "Terjadi kesalahan server" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) {
      return auth.response;
    }

    const body = await request.json();
    const { title, description, target_role, is_active, school_ids, stages } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ success: false, message: "Judul instrumen wajib diisi" }, { status: 400 });
    }

    // 1. Buat record instrument utama
    const { data: newInst, error: instError } = await supabaseAdmin
      .from("instruments")
      .insert({
        title: title.trim(),
        description: description ? description.trim() : "",
        target_role: target_role || "Warga Sekolah",
        is_active: Boolean(is_active),
      })
      .select()
      .single();

    if (instError || !newInst) {
      return NextResponse.json({ success: false, message: instError?.message || "Gagal membuat instrumen" }, { status: 500 });
    }

    // 2. Simpan cakupan sekolah jika disediakan
    if (Array.isArray(school_ids) && school_ids.length > 0) {
      try {
        const { data: settingsData } = await supabaseAdmin
          .from("app_settings")
          .select("value")
          .eq("key", "instrument_schools_mapping")
          .maybeSingle();

        const currentMapping = (settingsData?.value as Record<string, string[]>) || {};
        const updatedMapping = {
          ...currentMapping,
          [newInst.id]: school_ids,
        };

        await supabaseAdmin.from("app_settings").upsert({
          key: "instrument_schools_mapping",
          value: updatedMapping,
        });
      } catch (scopeErr) {
        console.warn("Peringatan pembaruan cakupan sekolah instrumen:", scopeErr);
      }
    }

    // 3. Masukkan stages dan questions jika ada
    if (Array.isArray(stages) && stages.length > 0) {
      const stagesToInsert = stages.map((s: any) => ({
        instrument_id: newInst.id,
        stage_number: s.stage_number || 1,
        title: s.title || `Tahap ${s.stage_number || 1}`,
        description: s.description || "",
        required_questions_count: s.required_questions_count || (s.questions?.length || 0),
      }));

      const { data: createdStages, error: errStages } = await supabaseAdmin
        .from("instrument_stages")
        .insert(stagesToInsert)
        .select();

      if (errStages) {
        console.error("Error inserting stages:", errStages);
      } else if (createdStages && createdStages.length > 0) {
        const questionsToInsert: any[] = [];
        stages.forEach((stg: any) => {
          const matched = createdStages.find((cs: any) => cs.stage_number === stg.stage_number);
          if (matched && Array.isArray(stg.questions)) {
            stg.questions.forEach((q: any) => {
              questionsToInsert.push({
                stage_id: matched.id,
                question_text: q.question_text,
                order_number: q.order_number,
              });
            });
          }
        });

        if (questionsToInsert.length > 0) {
          const { error: errQuestions } = await supabaseAdmin
            .from("questions")
            .insert(questionsToInsert);
          if (errQuestions) {
            console.error("Error inserting questions:", errQuestions);
          }
        }
      }
    }

    return NextResponse.json({ success: true, data: newInst });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || "Terjadi kesalahan server" }, { status: 500 });
  }
}

