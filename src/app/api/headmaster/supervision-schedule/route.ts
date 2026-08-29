import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false },
});

export interface SupervisionScheduleItem {
  id: string;
  teacher_id: string;
  teacher_name: string;
  teacher_nip: string;
  subject: string;
  class_name: string;

  // 1. TAHAP 1: PRA-OBSERVASI (TELAAH PERENCANAAN / RPP - INSTRUMEN 1 & 2)
  pre_observation_date: string;
  pre_observation_status: "completed" | "pending" | "revision" | "scheduled";

  // 2. TAHAP 2: OBSERVASI PEMBELAJARAN DI KELAS (INSTRUMEN 3 & 4)
  observation_date: string;
  observation_time_slot: string;
  observation_status: "completed" | "scheduled" | "waiting";

  focus_area: string;
  supervisor_name: string;
  supervisor_nip: string;
  notes?: string;
}

export const DEFAULT_SCHEDULES: SupervisionScheduleItem[] = [
  // --- SENIN, 24 AGUSTUS 2026 (PRA-OBSERVASI) & SENIN, 31 AGUSTUS 2026 (OBSERVASI KELAS) ---
  {
    id: "sched-1",
    teacher_id: "111eeb2a-6739-4524-9240-a84e222d83be",
    teacher_name: "guru smansasih",
    teacher_nip: "198001012005011001",
    subject: "Bahasa Indonesia",
    class_name: "X",
    pre_observation_date: "2026-08-24",
    pre_observation_status: "completed",
    observation_date: "2026-08-31",
    observation_time_slot: "07.00 - 08.30 WIB (Jam Ke 1-2)",
    observation_status: "scheduled",
    focus_area: "Kaidah Kebahasaan Konjungsi & Analisis Teks Berita Lokal",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    notes: "Pra-observasi telaah RPP telah selesai tgl 24 Agustus 2026. Observasi kelas terjadwal Senin, 31 Agustus 2026."
  },
  {
    id: "sched-2",
    teacher_id: "e6626473-5970-4615-95cd-4a2056fff91d",
    teacher_name: "Abdur Rahman Rizqi, S.Pd.",
    teacher_nip: "199204112020121005",
    subject: "Kimia",
    class_name: "X",
    pre_observation_date: "2026-08-24",
    pre_observation_status: "completed",
    observation_date: "2026-08-31",
    observation_time_slot: "08.45 - 10.15 WIB (Jam Ke 3-4)",
    observation_status: "scheduled",
    focus_area: "Struktur Atom & Model Visualisasi Digital Tabel Periodik",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    notes: "Pra-observasi telaah RPP telah selesai tgl 24 Agustus 2026. Observasi kelas terjadwal Senin, 31 Agustus 2026."
  },
  {
    id: "sched-3",
    teacher_id: "ac30ee59-087d-4dbc-a661-882fcb4b7687",
    teacher_name: "Moch. Fariet Catur Anggun Basony, S.Pd",
    teacher_nip: "198405232022211011",
    subject: "PJOK",
    class_name: "XI",
    pre_observation_date: "2026-08-24",
    pre_observation_status: "completed",
    observation_date: "2026-08-31",
    observation_time_slot: "10.30 - 12.00 WIB (Jam Ke 5-6)",
    observation_status: "scheduled",
    focus_area: "Kebugaran Kardiovaskular & Sportivitas Permainan Beregu",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    notes: "Pra-observasi telaah RPP telah selesai tgl 24 Agustus 2026. Observasi kelas terjadwal Senin, 31 Agustus 2026."
  },

  // --- RABU, 26 AGUSTUS 2026 (PRA-OBSERVASI) & SELASA, 1 SEPTEMBER 2026 (OBSERVASI KELAS) ---
  {
    id: "sched-4",
    teacher_id: "54ed4d26-7a11-4347-b5ed-42f1bcb383fd",
    teacher_name: "Ujik Rachmatul Hijriyah, S.Pd",
    teacher_nip: "199101012019032018",
    subject: "Bahasa Indonesia",
    class_name: "XI",
    pre_observation_date: "2026-08-26",
    pre_observation_status: "completed",
    observation_date: "2026-09-01",
    observation_time_slot: "07.00 - 08.30 WIB (Jam Ke 1-2)",
    observation_status: "scheduled",
    focus_area: "Literasi Kritis & Metode Gallery Walk pada Teks Eksplanasi",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    notes: "Pra-observasi telaah RPP telah selesai tgl 26 Agustus 2026. Observasi kelas terjadwal Selasa, 1 September 2026."
  },
  {
    id: "sched-5",
    teacher_id: "555a38dd-5f7c-47ba-83a7-d4978226a44f",
    teacher_name: "Hesti Lestia Wulandari, S.Pd",
    teacher_nip: "198806052022212020",
    subject: "Pendidikan Pancasila",
    class_name: "XII",
    pre_observation_date: "2026-08-26",
    pre_observation_status: "completed",
    observation_date: "2026-09-01",
    observation_time_slot: "08.45 - 10.15 WIB (Jam Ke 3-4)",
    observation_status: "scheduled",
    focus_area: "Model Problem Based Learning (PBL) Penegakan HAM",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    notes: "Pra-observasi telaah RPP telah selesai tgl 26 Agustus 2026. Observasi kelas terjadwal Selasa, 1 September 2026."
  },
  {
    id: "sched-6",
    teacher_id: "8765598b-86af-4db5-949b-6c3012133664",
    teacher_name: "Made Malvinas Primadona, S.Pd",
    teacher_nip: "198206032022211014",
    subject: "Seni Budaya",
    class_name: "XII MIPA",
    pre_observation_date: "2026-08-26",
    pre_observation_status: "completed",
    observation_date: "2026-09-01",
    observation_time_slot: "10.30 - 12.00 WIB (Jam Ke 5-6)",
    observation_status: "scheduled",
    focus_area: "Apresiasi Seni Rupa & Eksplorasi Media Budaya Lokal",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    notes: "Pra-observasi telaah RPP telah selesai tgl 26 Agustus 2026. Observasi kelas terjadwal Selasa, 1 September 2026."
  },

  // --- KAMIS, 27 AGUSTUS 2026 (PRA-OBSERVASI) & RABU, 2 SEPTEMBER 2026 (OBSERVASI KELAS) ---
  {
    id: "sched-7",
    teacher_id: "59fd96fe-6454-4a95-9bd7-09c9a53137fa",
    teacher_name: "Nurwati, S.E",
    teacher_nip: "198401282024212014",
    subject: "Ekonomi",
    class_name: "X",
    pre_observation_date: "2026-08-27",
    pre_observation_status: "completed",
    observation_date: "2026-09-02",
    observation_time_slot: "07.00 - 08.30 WIB (Jam Ke 1-2)",
    observation_status: "scheduled",
    focus_area: "Literasi Finansial & Skala Prioritas Konsumsi Generasi Z",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    notes: "Pra-observasi telaah RPP telah selesai tgl 27 Agustus 2026. Observasi kelas terjadwal Rabu, 2 September 2026."
  },
  {
    id: "sched-8",
    teacher_id: "862e3308-d72d-4be7-83f5-2153fa659d84",
    teacher_name: "Dewi Suprobo Rini, S.Pd",
    teacher_nip: "198610162022212021",
    subject: "Ekonomi",
    class_name: "XI-A",
    pre_observation_date: "2026-08-27",
    pre_observation_status: "completed",
    observation_date: "2026-09-02",
    observation_time_slot: "08.45 - 10.15 WIB (Jam Ke 3-4)",
    observation_status: "scheduled",
    focus_area: "Simulasi Kebijakan Moneter & Perhitungan Pendapatan Nasional",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    notes: "Pra-observasi telaah RPP telah selesai tgl 27 Agustus 2026. Observasi kelas terjadwal Rabu, 2 September 2026."
  },
  {
    id: "sched-9",
    teacher_id: "1932bdac-ed24-4a81-aa3e-b4dc973130d5",
    teacher_name: "Lina Rachmawati, S.Si",
    teacher_nip: "198505072011012010",
    subject: "Biologi",
    class_name: "XI",
    pre_observation_date: "2026-08-27",
    pre_observation_status: "completed",
    observation_date: "2026-09-02",
    observation_time_slot: "10.30 - 12.00 WIB (Jam Ke 5-6)",
    observation_status: "scheduled",
    focus_area: "Biomekanika Sistem Gerak & Kampanye Postur Ergonomis",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    notes: "Pra-observasi telaah RPP telah selesai tgl 27 Agustus 2026. Observasi kelas terjadwal Rabu, 2 September 2026."
  },

  // --- KAMIS/JUMAT, 27-28 AGUSTUS 2026 (PRA-OBSERVASI) & KAMIS, 3 SEPTEMBER 2026 (OBSERVASI KELAS) ---
  {
    id: "sched-10",
    teacher_id: "84197e9f-fab1-4b01-b88a-b0fae0b13c23",
    teacher_name: "Muhammad Usamah Rasyidi, S.Sos",
    teacher_nip: "198604302022211016",
    subject: "Sosiologi",
    class_name: "X",
    pre_observation_date: "2026-08-27",
    pre_observation_status: "completed",
    observation_date: "2026-09-03",
    observation_time_slot: "07.00 - 08.30 WIB (Jam Ke 1-2)",
    observation_status: "scheduled",
    focus_area: "Analisis Realitas Sosial & Pemecahan Kasus Remaja",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    notes: "Pra-observasi telaah RPP telah selesai tgl 27 Agustus 2026. Observasi kelas terjadwal Kamis, 3 September 2026."
  },
  {
    id: "sched-11",
    teacher_id: "809ae99c-5fd2-433f-9e73-c20f15bc091d",
    teacher_name: "Ayu Ilmiah, S.Pd.I",
    teacher_nip: "199501092025212024",
    subject: "Pendidikan Agama Islam dan Budi Pekerti",
    class_name: "XI-A",
    pre_observation_date: "2026-08-28",
    pre_observation_status: "completed",
    observation_date: "2026-09-03",
    observation_time_slot: "08.45 - 10.15 WIB (Jam Ke 3-4)",
    observation_status: "scheduled",
    focus_area: "Kajian Ulil Albab & Integrasi Sains dengan Nilai Spiritual",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    notes: "Pra-observasi telaah RPP telah selesai tgl 28 Agustus 2026. Observasi kelas terjadwal Kamis, 3 September 2026."
  },
  {
    id: "sched-12",
    teacher_id: "ca6287e1-eb78-4e45-aeb4-3166f5d9d75b",
    teacher_name: "Fatimah, S.Pd.I",
    teacher_nip: "198812292025212038",
    subject: "PABP",
    class_name: "X",
    pre_observation_date: "2026-08-28",
    pre_observation_status: "completed",
    observation_date: "2026-09-03",
    observation_time_slot: "10.30 - 12.00 WIB (Jam Ke 5-6)",
    observation_status: "scheduled",
    focus_area: "Internalisasi Akhlak Mulia & Regulasi Diri Ibadah",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    notes: "Pra-observasi telaah RPP telah selesai tgl 28 Agustus 2026. Observasi kelas terjadwal Kamis, 3 September 2026."
  },

  // --- JUMAT, 28 AGUSTUS 2026 (PRA-OBSERVASI) & JUMAT, 4 SEPTEMBER 2026 (OBSERVASI KELAS) ---
  {
    id: "sched-13",
    teacher_id: "cc7448fe-7be0-457b-892d-405ddea15fce",
    teacher_name: "Sucik Ambarwati, S.Pd., M.Pd",
    teacher_nip: "197304152011012001",
    subject: "Sejarah",
    class_name: "X A, X B",
    pre_observation_date: "2026-08-28",
    pre_observation_status: "completed",
    observation_date: "2026-09-04",
    observation_time_slot: "07.00 - 08.30 WIB (Jam Ke 1-2)",
    observation_status: "scheduled",
    focus_area: "Penalaran Kritis Sinkronik-Diakronik Sejarah Maritim Lokal",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    notes: "Pra-observasi telaah RPP telah selesai tgl 28 Agustus 2026. Observasi kelas terjadwal Jumat, 4 September 2026."
  },
  {
    id: "sched-14",
    teacher_id: "38bafded-ce50-4fc5-bc53-e236730bff69",
    teacher_name: "Fathur Rakhman, S.Pd",
    teacher_nip: "198402102011011007",
    subject: "Geografi",
    class_name: "X - B",
    pre_observation_date: "2026-08-28",
    pre_observation_status: "completed",
    observation_date: "2026-09-04",
    observation_time_slot: "08.45 - 10.15 WIB (Jam Ke 3-4)",
    observation_status: "scheduled",
    focus_area: "Asesmen Diagnostik & Pembelajaran Mendalam Keruangan",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    notes: "Pra-observasi telaah RPP telah selesai tgl 28 Agustus 2026. Observasi kelas terjadwal Jumat, 4 September 2026."
  }
];

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", "supervision_schedules")
      .single();

    if (error || !data?.value) {
      return NextResponse.json({
        success: true,
        schedules: DEFAULT_SCHEDULES,
        academic_year: "2026/2027",
        semester: "Ganjil"
      });
    }

    const rawSchedules = data.value.schedules || DEFAULT_SCHEDULES;
    const normalizedSchedules: SupervisionScheduleItem[] = rawSchedules.map((s: any, idx: number) => ({
      id: s.id || `sched-${idx + 1}`,
      teacher_id: s.teacher_id || "",
      teacher_name: s.teacher_name || "",
      teacher_nip: s.teacher_nip || "",
      subject: s.subject || "",
      class_name: s.class_name || "",
      pre_observation_date: s.pre_observation_date || s.rpp_deadline || "2026-08-24",
      pre_observation_status: s.pre_observation_status || (s.status === "completed" || s.status === "rpp_reviewed" ? "completed" : "pending"),
      observation_date: s.observation_date || "2026-08-31",
      observation_time_slot: s.observation_time_slot || s.time_slot || "07.00 - 08.30 WIB (Jam Ke 1-2)",
      observation_status: s.observation_status || (s.status === "completed" || s.status === "observed" ? "completed" : "scheduled"),
      focus_area: s.focus_area || "Implementasi Pembelajaran Mendalam",
      supervisor_name: s.supervisor_name || "Muhlas Fauzi, S.Pd., M.Pd",
      supervisor_nip: s.supervisor_nip || "19770214 201001 1 013",
      notes: s.notes || ""
    }));

    return NextResponse.json({
      success: true,
      schedules: normalizedSchedules,
      academic_year: data.value.academic_year || "2026/2027",
      semester: data.value.semester || "Ganjil"
    });
  } catch (err: any) {
    return NextResponse.json({
      success: true,
      schedules: DEFAULT_SCHEDULES,
      academic_year: "2026/2027",
      semester: "Ganjil"
    });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { schedules, academic_year = "2026/2027", semester = "Ganjil" } = body;

    if (!Array.isArray(schedules)) {
      return NextResponse.json({ success: false, message: "Invalid schedules payload" }, { status: 400 });
    }

    const payloadValue = {
      academic_year,
      semester,
      schedules,
      updated_at: new Date().toISOString()
    };

    const { error } = await supabaseAdmin
      .from("app_settings")
      .upsert({
        key: "supervision_schedules",
        value: payloadValue,
        updated_at: new Date().toISOString()
      }, { onConflict: "key" });

    if (error) {
      return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "Jadwal supervisi berhasil disimpan." });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
