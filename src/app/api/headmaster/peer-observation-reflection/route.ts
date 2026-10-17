import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  DEFAULT_PEER_OBSERVATION_ASSIGNMENTS,
  PeerObservationAssignment,
  PeerObservationRecord,
  TeacherSelfReflectionRecord,
} from "@/types/peer-observation-and-reflection";
import {
  generatePeerObservationRecord,
  generateTeacherSelfReflectionRecord,
} from "@/lib/peer-reflection-generator";
import { OFFICIAL_TEACHERS_REFERENCE } from "@/types/teacher-administration-supervision";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false },
});

const SETTINGS_KEY_ASSIGNMENTS = "peer_observation_assignments";
const SETTINGS_KEY_PEER_OBS = "peer_observation_records";
const SETTINGS_KEY_REFLECTIONS = "teacher_self_reflection_records";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action") || "all";
    const observerName = searchParams.get("observer_name")?.toLowerCase().trim();
    const targetName = searchParams.get("target_name")?.toLowerCase().trim();
    const teacherName = searchParams.get("teacher_name")?.toLowerCase().trim();

    // 1. Fetch Assignments
    const { data: assignData } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", SETTINGS_KEY_ASSIGNMENTS)
      .maybeSingle();

    let assignments: PeerObservationAssignment[] =
      assignData?.value?.assignments || DEFAULT_PEER_OBSERVATION_ASSIGNMENTS;

    // 2. Fetch Peer Observations
    const { data: peerObsData } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", SETTINGS_KEY_PEER_OBS)
      .maybeSingle();

    let peerObservations: PeerObservationRecord[] = peerObsData?.value?.records || [];

    // 3. Fetch Reflections
    const { data: refData } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", SETTINGS_KEY_REFLECTIONS)
      .maybeSingle();

    let reflections: TeacherSelfReflectionRecord[] = refData?.value?.records || [];

    // Sync status on assignments based on completed observations
    const completedPairs = new Set(
      peerObservations.map(
        (o) => `${o.observer_name.toLowerCase().trim()}:::${o.target_teacher_name.toLowerCase().trim()}`
      )
    );
    assignments = assignments.map((a) => {
      const key = `${a.observer_name.toLowerCase().trim()}:::${a.target_teacher_name.toLowerCase().trim()}`;
      return {
        ...a,
        status: completedPairs.has(key) ? ("completed" as const) : a.status || "pending",
      };
    });

    // 4. Fetch registered teachers from profiles
    let dbTeachers: any[] = [];
    try {
      const { data: profilesData } = await supabaseAdmin
        .from("profiles")
        .select(
          "id, user_id, full_name, employee_number, class_name, positions:positions!profiles_position_id_fkey(id, name), profile_roles!inner(roles!inner(code))"
        )
        .eq("profile_roles.roles.code", "TEACHER")
        .order("full_name", { ascending: true });
      if (profilesData) dbTeachers = profilesData;
    } catch (e) {
      console.warn("Could not fetch profiles via inner join, fallback:", e);
    }

    const teacherMap = new Map<string, any>();
    for (const ref of OFFICIAL_TEACHERS_REFERENCE) {
      teacherMap.set(ref.full_name.trim().toLowerCase(), { ...ref });
    }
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
    const teachers = Array.from(teacherMap.values()).sort((a, b) =>
      a.full_name.localeCompare(b.full_name)
    );

    // Apply filters if teacher is querying their specific view
    if (observerName) {
      assignments = assignments.filter((a) =>
        a.observer_name.toLowerCase().includes(observerName)
      );
      peerObservations = peerObservations.filter((p) =>
        p.observer_name.toLowerCase().includes(observerName)
      );
    }
    if (targetName) {
      peerObservations = peerObservations.filter((p) =>
        p.target_teacher_name.toLowerCase().includes(targetName)
      );
    }
    if (teacherName) {
      reflections = reflections.filter((r) =>
        r.teacher_name.toLowerCase().includes(teacherName)
      );
    }

    if (action === "assignments") {
      return NextResponse.json({ success: true, data: assignments, teachers });
    }
    if (action === "peer_observations") {
      return NextResponse.json({ success: true, data: peerObservations, assignments, teachers });
    }
    if (action === "reflections") {
      return NextResponse.json({ success: true, data: reflections, teachers });
    }

    return NextResponse.json({
      success: true,
      assignments,
      peerObservations,
      reflections,
      teachers,
    });
  } catch (err: any) {
    console.error("GET peer-observation-reflection error:", err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;

    // A. Simpan / Perbarui Penugasan Pasangan Observasi Sejawat (Oleh Kepala Sekolah)
    if (action === "save_assignments") {
      const { assignments } = body;
      if (!Array.isArray(assignments)) {
        return NextResponse.json(
          { success: false, message: "assignments harus berupa array data penugasan" },
          { status: 400 }
        );
      }

      const { error } = await supabaseAdmin.from("app_settings").upsert(
        {
          key: SETTINGS_KEY_ASSIGNMENTS,
          value: { assignments, updated_at: new Date().toISOString() },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );

      if (error) throw error;
      return NextResponse.json({ success: true, message: "Pengaturan penugasan berhasil disimpan" });
    }

    // B. Simpan / Kirim Lembar Observasi Teman Sejawat
    if (action === "save_peer_observation") {
      const { record } = body;
      if (!record || !record.target_teacher_name || !record.observer_name) {
        return NextResponse.json(
          { success: false, message: "Data observasi tidak lengkap" },
          { status: 400 }
        );
      }

      const { data: currentData } = await supabaseAdmin
        .from("app_settings")
        .select("value")
        .eq("key", SETTINGS_KEY_PEER_OBS)
        .maybeSingle();

      let records: PeerObservationRecord[] = currentData?.value?.records || [];

      // Check if updating existing by id or matching observer & target
      const existingIdx = records.findIndex(
        (r) =>
          r.id === record.id ||
          (r.observer_name.toLowerCase().trim() === record.observer_name.toLowerCase().trim() &&
            r.target_teacher_name.toLowerCase().trim() === record.target_teacher_name.toLowerCase().trim())
      );

      const recordToSave: PeerObservationRecord = {
        ...record,
        id: record.id || `peer-obs-${Date.now()}`,
        status: record.status || "submitted",
        updated_at: new Date().toISOString(),
        created_at: record.created_at || new Date().toISOString(),
      };

      if (existingIdx >= 0) {
        records[existingIdx] = recordToSave;
      } else {
        records.unshift(recordToSave);
      }

      const { error: saveObsError } = await supabaseAdmin.from("app_settings").upsert(
        {
          key: SETTINGS_KEY_PEER_OBS,
          value: { records, updated_at: new Date().toISOString() },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
      if (saveObsError) throw saveObsError;

      // Update status on assignments too
      const { data: assignData } = await supabaseAdmin
        .from("app_settings")
        .select("value")
        .eq("key", SETTINGS_KEY_ASSIGNMENTS)
        .maybeSingle();

      if (assignData?.value?.assignments) {
        const updatedAssignments = assignData.value.assignments.map((a: PeerObservationAssignment) => {
          if (
            a.observer_name.toLowerCase().trim() === record.observer_name.toLowerCase().trim() &&
            a.target_teacher_name.toLowerCase().trim() === record.target_teacher_name.toLowerCase().trim()
          ) {
            return { ...a, status: "completed" as const, updated_at: new Date().toISOString() };
          }
          return a;
        });

        await supabaseAdmin.from("app_settings").upsert(
          {
            key: SETTINGS_KEY_ASSIGNMENTS,
            value: { assignments: updatedAssignments, updated_at: new Date().toISOString() },
            updated_at: new Date().toISOString(),
          },
          { onConflict: "key" }
        );
      }

      return NextResponse.json({
        success: true,
        message: "Laporan observasi teman sejawat berhasil disimpan dan diserahkan ke Kepala Sekolah",
        record: recordToSave,
      });
    }

    // C. Simpan / Kirim Lembar Refleksi Diri Guru
    if (action === "save_reflection") {
      const { record } = body;
      if (!record || !record.teacher_name) {
        return NextResponse.json(
          { success: false, message: "Data refleksi tidak lengkap" },
          { status: 400 }
        );
      }

      const { data: currentData } = await supabaseAdmin
        .from("app_settings")
        .select("value")
        .eq("key", SETTINGS_KEY_REFLECTIONS)
        .maybeSingle();

      let records: TeacherSelfReflectionRecord[] = currentData?.value?.records || [];

      const existingIdx = records.findIndex(
        (r) =>
          r.id === record.id ||
          r.teacher_name.toLowerCase().trim() === record.teacher_name.toLowerCase().trim()
      );

      const recordToSave: TeacherSelfReflectionRecord = {
        ...record,
        id: record.id || `self-ref-${Date.now()}`,
        status: record.status || "submitted",
        updated_at: new Date().toISOString(),
        created_at: record.created_at || new Date().toISOString(),
      };

      if (existingIdx >= 0) {
        records[existingIdx] = recordToSave;
      } else {
        records.unshift(recordToSave);
      }

      const { error: saveRefError } = await supabaseAdmin.from("app_settings").upsert(
        {
          key: SETTINGS_KEY_REFLECTIONS,
          value: { records, updated_at: new Date().toISOString() },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
      if (saveRefError) throw saveRefError;

      return NextResponse.json({
        success: true,
        message: "Laporan refleksi diri guru berhasil disimpan dan terkirim ke Kepala Sekolah",
        record: recordToSave,
      });
    }

    // D. Pengisian Otomatis Batch Observasi Sejawat (Bantuan Kepala Sekolah)
    if (action === "bulk_generate_peer_observations") {
      const { data: assignData } = await supabaseAdmin
        .from("app_settings")
        .select("value")
        .eq("key", SETTINGS_KEY_ASSIGNMENTS)
        .maybeSingle();

      const assignments: PeerObservationAssignment[] =
        assignData?.value?.assignments || DEFAULT_PEER_OBSERVATION_ASSIGNMENTS;

      const { data: currentData } = await supabaseAdmin
        .from("app_settings")
        .select("value")
        .eq("key", SETTINGS_KEY_PEER_OBS)
        .maybeSingle();

      const existingRecords: PeerObservationRecord[] = currentData?.value?.records || [];
      const recordMap = new Map<string, PeerObservationRecord>();
      for (const rec of existingRecords) {
        const key = `${rec.observer_name.toLowerCase().trim()}:::${rec.target_teacher_name.toLowerCase().trim()}`;
        recordMap.set(key, rec);
      }

      // Generate for each assignment if not already completed or if force_all requested
      const forceAll = body.force_all === true;
      for (const assign of assignments) {
        const key = `${assign.observer_name.toLowerCase().trim()}:::${assign.target_teacher_name.toLowerCase().trim()}`;
        if (forceAll || !recordMap.has(key)) {
          const generated = generatePeerObservationRecord(
            {
              teacher_name: assign.target_teacher_name,
              teacher_nip: assign.target_teacher_nip,
              subject: assign.target_subject,
              class_name: assign.target_class,
            },
            {
              teacher_name: assign.observer_name,
              teacher_nip: assign.observer_nip,
            },
            body.school_name || "SMA NEGERI 1 SUMBERASIH",
            assign.observation_date || "2026-07-22"
          );
          generated.assignment_id = assign.id;
          recordMap.set(key, generated);
        }
      }

      const updatedRecords = Array.from(recordMap.values());
      const { error: saveBulkObsError } = await supabaseAdmin.from("app_settings").upsert(
        {
          key: SETTINGS_KEY_PEER_OBS,
          value: { records: updatedRecords, updated_at: new Date().toISOString() },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
      if (saveBulkObsError) throw saveBulkObsError;

      // Mark assignments as completed
      const updatedAssignments = assignments.map((a) => ({
        ...a,
        status: "completed" as const,
      }));
      await supabaseAdmin.from("app_settings").upsert(
        {
          key: SETTINGS_KEY_ASSIGNMENTS,
          value: { assignments: updatedAssignments, updated_at: new Date().toISOString() },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );

      return NextResponse.json({
        success: true,
        message: `Berhasil mengisi otomatis ${updatedRecords.length} laporan observasi teman sejawat`,
        count: updatedRecords.length,
      });
    }

    // E. Pengisian Otomatis Batch Refleksi Diri 17 Guru (Bantuan Kepala Sekolah)
    if (action === "bulk_generate_reflections") {
      const { data: currentData } = await supabaseAdmin
        .from("app_settings")
        .select("value")
        .eq("key", SETTINGS_KEY_REFLECTIONS)
        .maybeSingle();

      const existingRecords: TeacherSelfReflectionRecord[] = currentData?.value?.records || [];
      const recordMap = new Map<string, TeacherSelfReflectionRecord>();
      for (const rec of existingRecords) {
        recordMap.set(rec.teacher_name.toLowerCase().trim(), rec);
      }

      const forceAll = body.force_all === true;
      for (const teacher of OFFICIAL_TEACHERS_REFERENCE) {
        const key = teacher.full_name.toLowerCase().trim();
        if (forceAll || !recordMap.has(key)) {
          const generated = generateTeacherSelfReflectionRecord(
            teacher,
            body.school_name || "SMA NEGERI 1 SUMBERASIH",
            body.execution_date || "2026-07-28"
          );
          recordMap.set(key, generated);
        }
      }

      const updatedRecords = Array.from(recordMap.values());
      const { error: saveBulkRefError } = await supabaseAdmin.from("app_settings").upsert(
        {
          key: SETTINGS_KEY_REFLECTIONS,
          value: { records: updatedRecords, updated_at: new Date().toISOString() },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
      if (saveBulkRefError) throw saveBulkRefError;

      return NextResponse.json({
        success: true,
        message: `Berhasil mengisi otomatis ${updatedRecords.length} laporan refleksi diri guru`,
        count: updatedRecords.length,
      });
    }

    // F. Hapus Record Observasi atau Refleksi
    if (action === "delete_peer_observation") {
      const { id } = body;
      const { data: currentData } = await supabaseAdmin
        .from("app_settings")
        .select("value")
        .eq("key", SETTINGS_KEY_PEER_OBS)
        .maybeSingle();

      const records: PeerObservationRecord[] = (currentData?.value?.records || []).filter(
        (r: any) => r.id !== id
      );

      await supabaseAdmin.from("app_settings").upsert(
        {
          key: SETTINGS_KEY_PEER_OBS,
          value: { records, updated_at: new Date().toISOString() },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );

      return NextResponse.json({ success: true, message: "Data observasi berhasil dihapus" });
    }

    if (action === "delete_reflection") {
      const { id } = body;
      const { data: currentData } = await supabaseAdmin
        .from("app_settings")
        .select("value")
        .eq("key", SETTINGS_KEY_REFLECTIONS)
        .maybeSingle();

      const records: TeacherSelfReflectionRecord[] = (currentData?.value?.records || []).filter(
        (r: any) => r.id !== id
      );

      await supabaseAdmin.from("app_settings").upsert(
        {
          key: SETTINGS_KEY_REFLECTIONS,
          value: { records, updated_at: new Date().toISOString() },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );

      return NextResponse.json({ success: true, message: "Data refleksi berhasil dihapus" });
    }

    return NextResponse.json({ success: false, message: "Action tidak dikenali" }, { status: 400 });
  } catch (err: any) {
    console.error("POST peer-observation-reflection error:", err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
