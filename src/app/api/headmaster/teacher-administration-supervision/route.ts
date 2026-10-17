import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  TeacherAdminSupervisionRecord,
  calculateSupervisionScore,
  OFFICIAL_TEACHERS_REFERENCE,
} from "@/types/teacher-administration-supervision";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false },
});

const SETTINGS_KEY = "teacher_administration_supervisions";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    const teacherId = searchParams.get("teacher_id");

    const { data, error } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", SETTINGS_KEY)
      .maybeSingle();

    if (error) {
      console.error("GET teacher_administration_supervisions error:", error);
      return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }

    let records: TeacherAdminSupervisionRecord[] = data?.value?.records || [];

    if (type) {
      records = records.filter((r) => r.instrument_type === type);
    }
    if (teacherId) {
      records = records.filter((r) => r.teacher_id === teacherId);
    }

    // Sort by updated_at / created_at descending
    records.sort((a, b) => new Date(b.updated_at || b.created_at || 0).getTime() - new Date(a.updated_at || a.created_at || 0).getTime());

    // Fetch registered teachers from profiles via supabaseAdmin
    let dbTeachers: any[] = [];
    try {
      const { data: profilesData } = await supabaseAdmin
        .from("profiles")
        .select("id, user_id, full_name, employee_number, class_name, positions:positions!profiles_position_id_fkey(id, name), profile_roles!inner(roles!inner(code))")
        .eq("profile_roles.roles.code", "TEACHER")
        .order("full_name", { ascending: true });
      if (profilesData) dbTeachers = profilesData;
    } catch (e) {
      console.warn("Could not fetch profiles via inner join, fallback:", e);
    }

    // Merge database profiles with OFFICIAL_TEACHERS_REFERENCE
    const teacherMap = new Map<string, any>();

    // 1. Seed with OFFICIAL_TEACHERS_REFERENCE from DATA GURU MATA PELAJARAN
    for (const ref of OFFICIAL_TEACHERS_REFERENCE) {
      teacherMap.set(ref.full_name.trim().toLowerCase(), { ...ref });
    }

    // 2. Overlay with database records (attaching real IDs and updated positions)
    for (const p of dbTeachers) {
      const key = p.full_name?.trim().toLowerCase();
      const existing = teacherMap.get(key);
      const posName = p.positions?.name ? p.positions.name.replace(/^Guru\s+/i, "").trim() : "";
      if (existing) {
        existing.id = p.id;
        existing.user_id = p.user_id;
        if (p.employee_number && p.employee_number !== "-") existing.employee_number = p.employee_number;
        if (posName) existing.subject = posName;
        if (p.class_name) existing.class_name = p.class_name;
      } else if (p.full_name) {
        teacherMap.set(key, {
          id: p.id,
          user_id: p.user_id,
          full_name: p.full_name.trim(),
          employee_number: p.employee_number || "",
          subject: posName || "Umum",
          teaching_hours: "24 Jam Tatap Muka",
          class_name: p.class_name || "X",
        });
      }
    }

    const mergedTeachers = Array.from(teacherMap.values()).sort((a, b) =>
      a.full_name.localeCompare(b.full_name)
    );

    return NextResponse.json({
      success: true,
      data: records,
      teachers: mergedTeachers,
      academic_year: data?.value?.academic_year || "2026/2027",
      semester: data?.value?.semester || "Ganjil",
    });
  } catch (err: any) {
    console.error("GET teacher_administration_supervisions exception:", err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Support Bulk Upsert for Auto-Generation
    if (body.action === "bulk_upsert" && Array.isArray(body.bulk_records)) {
      const now = new Date().toISOString();
      const { data: currentData } = await supabaseAdmin
        .from("app_settings")
        .select("value")
        .eq("key", SETTINGS_KEY)
        .maybeSingle();

      let existingRecords: TeacherAdminSupervisionRecord[] = currentData?.value?.records || [];

      for (const rec of body.bulk_records) {
        const { totalScore, maxScore, percentage, predicate } = calculateSupervisionScore(
          rec.instrument_type,
          rec.scores || {}
        );

        const recordId =
          rec.id || `tas-${rec.instrument_type}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

        const preparedRecord: TeacherAdminSupervisionRecord = {
          ...rec,
          id: recordId,
          total_score: totalScore,
          max_score: maxScore,
          percentage,
          predicate,
          created_at: rec.created_at || now,
          updated_at: now,
        };

        const existingIdx = existingRecords.findIndex(
          (r) =>
            r.id === preparedRecord.id ||
            (r.instrument_type === preparedRecord.instrument_type &&
              (r.teacher_name.toLowerCase().trim() === preparedRecord.teacher_name.toLowerCase().trim() ||
                (r.teacher_id && preparedRecord.teacher_id && r.teacher_id === preparedRecord.teacher_id)))
        );

        if (existingIdx >= 0) {
          existingRecords[existingIdx] = {
            ...existingRecords[existingIdx],
            ...preparedRecord,
            id: existingRecords[existingIdx].id,
            created_at: existingRecords[existingIdx].created_at,
            updated_at: now,
          };
        } else {
          existingRecords.unshift(preparedRecord);
        }
      }

      const payloadValue = {
        academic_year: body.academic_year || currentData?.value?.academic_year || "2026/2027",
        semester: body.semester || currentData?.value?.semester || "Ganjil",
        records: existingRecords,
        updated_at: now,
      };

      const { error: upsertError } = await supabaseAdmin
        .from("app_settings")
        .upsert(
          {
            key: SETTINGS_KEY,
            value: payloadValue,
            updated_at: now,
          },
          { onConflict: "key" }
        );

      if (upsertError) throw upsertError;

      return NextResponse.json({
        success: true,
        message: `Berhasil menyimpan otomatis ${body.bulk_records.length} data supervisi guru.`,
        count: body.bulk_records.length,
        data: existingRecords,
      });
    }

    const {
      id,
      instrument_type,
      teacher_id,
      teacher_name,
      teacher_nip,
      subject,
      class_name,
      teaching_hours,
      topic,
      supervision_date,
      academic_year = "2026/2027",
      semester = "Ganjil",
      scores = {},
      notes_per_item = {},
      general_notes = "",
      follow_up = "",
      supervisor_name = "Muhlas Fauzi, S.Pd., M.Pd",
      supervisor_nip = "19770214 201001 1 013",
    } = body;

    if (!instrument_type || !teacher_name || !subject) {
      return NextResponse.json(
        { success: false, message: "Jenis instrumen, nama guru, dan mata pelajaran wajib diisi." },
        { status: 400 }
      );
    }

    // Calculate score
    const { totalScore, maxScore, percentage, predicate } = calculateSupervisionScore(
      instrument_type,
      scores
    );

    const now = new Date().toISOString();
    const recordId = id || `tas-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const newRecord: TeacherAdminSupervisionRecord = {
      id: recordId,
      instrument_type,
      teacher_id: teacher_id || "",
      teacher_name: teacher_name.trim(),
      teacher_nip: (teacher_nip || "").trim(),
      subject: subject.trim(),
      class_name: (class_name || "").trim(),
      teaching_hours: teaching_hours ? String(teaching_hours).trim() : undefined,
      topic: topic ? String(topic).trim() : undefined,
      supervision_date: supervision_date || now.split("T")[0],
      academic_year,
      semester,
      scores,
      notes_per_item,
      general_notes: general_notes.trim(),
      follow_up: follow_up.trim(),
      total_score: totalScore,
      max_score: maxScore,
      percentage,
      predicate,
      supervisor_name,
      supervisor_nip,
      created_at: now,
      updated_at: now,
    };

    // Load existing
    const { data: currentData } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", SETTINGS_KEY)
      .maybeSingle();

    let existingRecords: TeacherAdminSupervisionRecord[] = currentData?.value?.records || [];

    const existingIndex = existingRecords.findIndex((r) => r.id === recordId);
    if (existingIndex >= 0) {
      // Update
      newRecord.created_at = existingRecords[existingIndex].created_at;
      existingRecords[existingIndex] = newRecord;
    } else {
      // Insert
      existingRecords.unshift(newRecord);
    }

    const payloadValue = {
      academic_year,
      semester,
      records: existingRecords,
      updated_at: now,
    };

    const { error: upsertError } = await supabaseAdmin
      .from("app_settings")
      .upsert(
        {
          key: SETTINGS_KEY,
          value: payloadValue,
          updated_at: now,
        },
        { onConflict: "key" }
      );

    if (upsertError) {
      throw upsertError;
    }

    return NextResponse.json({
      success: true,
      message: "Data supervisi administrasi guru berhasil disimpan.",
      data: newRecord,
    });
  } catch (err: any) {
    console.error("POST teacher_administration_supervisions exception:", err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, message: "ID wajib dicantumkan." }, { status: 400 });
    }

    const { data: currentData } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", SETTINGS_KEY)
      .maybeSingle();

    let existingRecords: TeacherAdminSupervisionRecord[] = currentData?.value?.records || [];
    const filtered = existingRecords.filter((r) => r.id !== id);

    const now = new Date().toISOString();
    const payloadValue = {
      academic_year: currentData?.value?.academic_year || "2026/2027",
      semester: currentData?.value?.semester || "Ganjil",
      records: filtered,
      updated_at: now,
    };

    const { error: upsertError } = await supabaseAdmin
      .from("app_settings")
      .upsert(
        {
          key: SETTINGS_KEY,
          value: payloadValue,
          updated_at: now,
        },
        { onConflict: "key" }
      );

    if (upsertError) {
      throw upsertError;
    }

    return NextResponse.json({
      success: true,
      message: "Data supervisi berhasil dihapus.",
    });
  } catch (err: any) {
    console.error("DELETE teacher_administration_supervisions exception:", err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
