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
  rpp_deadline: string;
  observation_date: string;
  time_slot: string;
  focus_area: string;
  supervisor_name: string;
  supervisor_nip: string;
  status: "scheduled" | "rpp_reviewed" | "observed" | "completed";
  notes?: string;
}

const DEFAULT_SCHEDULES: SupervisionScheduleItem[] = [
  {
    id: "sched-1",
    teacher_id: "38bafded-ce50-4fc5-bc53-e236730bff69",
    teacher_name: "Fathur Rakhman, S.Pd",
    teacher_nip: "198402102011011007",
    subject: "Geografi",
    class_name: "X - B",
    rpp_deadline: "2026-08-26",
    observation_date: "2026-08-29",
    time_slot: "08.00 - 09.30 WIB (Jam Ke 2-3)",
    focus_area: "Asesmen Diagnostik & Pembelajaran Mendalam Keruangan",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "completed",
    notes: "Supervisi klinis telaah RPP dan observasi kelas telah selesai."
  },
  {
    id: "sched-2",
    teacher_id: "54ed4d26-7a11-4347-b5ed-42f1bcb383fd",
    teacher_name: "Ujik Rachmatul Hijriyah, S.Pd",
    teacher_nip: "198205122009022003",
    subject: "Bahasa Indonesia",
    class_name: "XI",
    rpp_deadline: "2026-08-24",
    observation_date: "2026-08-29",
    time_slot: "09.45 - 11.15 WIB (Jam Ke 4-5)",
    focus_area: "Literasi Kritis & Metode Gallery Walk pada Teks Eksplanasi",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "completed",
    notes: "Supervisi klinis telaah RPP dan observasi kelas telah selesai."
  },
  {
    id: "sched-3",
    teacher_id: "8765598b-86af-4db5-949b-6c3012133664",
    teacher_name: "Made Malvinas Primadona, S.Pd",
    teacher_nip: "198703142015031002",
    subject: "Seni Budaya",
    class_name: "XII MIPA",
    rpp_deadline: "2026-08-25",
    observation_date: "2026-08-29",
    time_slot: "11.15 - 12.45 WIB (Jam Ke 6-7)",
    focus_area: "Apresiasi Seni Rupa & Eksplorasi Media Budaya Lokal",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "completed",
    notes: "Supervisi klinis telaah RPP dan observasi kelas telah selesai."
  },
  {
    id: "sched-4",
    teacher_id: "84197e9f-fab1-4b01-b88a-b0fae0b13c23",
    teacher_name: "Muhammad Usamah Rasyidi, S.Sos",
    teacher_nip: "199008212019031008",
    subject: "Sosiologi",
    class_name: "X",
    rpp_deadline: "2026-08-25",
    observation_date: "2026-08-29",
    time_slot: "07.00 - 08.30 WIB (Jam Ke 1-2)",
    focus_area: "Analisis Realitas Sosial & Pemecahan Kasus Remaja",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "completed",
    notes: "Supervisi klinis telaah RPP dan observasi kelas telah selesai."
  },
  {
    id: "sched-5",
    teacher_id: "59fd96fe-6454-4a95-9bd7-09c9a53137fa",
    teacher_name: "Nurwati, S.E",
    teacher_nip: "197509182008012009",
    subject: "Ekonomi",
    class_name: "X",
    rpp_deadline: "2026-08-25",
    observation_date: "2026-08-29",
    time_slot: "08.30 - 10.00 WIB (Jam Ke 3-4)",
    focus_area: "Literasi Finansial & Skala Prioritas Konsumsi Generasi Z",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "completed",
    notes: "Supervisi klinis telaah RPP dan observasi kelas telah selesai."
  },
  {
    id: "sched-6",
    teacher_id: "e6626473-5970-4615-95cd-4a2056fff91d",
    teacher_name: "Abdur Rahman Rizqi, S.Pd.",
    teacher_nip: "199204112020121005",
    subject: "Kimia",
    class_name: "X",
    rpp_deadline: "2026-08-23",
    observation_date: "2026-08-29",
    time_slot: "10.15 - 11.45 WIB (Jam Ke 5-6)",
    focus_area: "Struktur Atom & Model Visualisasi Digital Tabel Periodik",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "completed",
    notes: "Supervisi klinis telaah RPP dan observasi kelas telah selesai."
  },
  {
    id: "sched-7",
    teacher_id: "809ae99c-5fd2-433f-9e73-c20f15bc091d",
    teacher_name: "Ayu Ilmiah, S.Pd.I",
    teacher_nip: "198811052014022001",
    subject: "Pendidikan Agama Islam dan Budi Pekerti",
    class_name: "XI-A",
    rpp_deadline: "2026-08-25",
    observation_date: "2026-08-29",
    time_slot: "07.00 - 08.30 WIB (Jam Ke 1-2)",
    focus_area: "Kajian Ulil Albab & Integrasi Sains dengan Nilai Spiritual",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "completed",
    notes: "Supervisi klinis telaah RPP dan observasi kelas telah selesai."
  },
  {
    id: "sched-8",
    teacher_id: "ac30ee59-087d-4dbc-a661-882fcb4b7687",
    teacher_name: "Moch. Fariet Catur Anggun Basony, S.Pd",
    teacher_nip: "198506192010011012",
    subject: "PJOK",
    class_name: "XI",
    rpp_deadline: "2026-08-24",
    observation_date: "2026-08-29",
    time_slot: "08.00 - 09.30 WIB (Jam Ke 2-3)",
    focus_area: "Kebugaran Kardiovaskular & Sportivitas Permainan Beregu",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "completed",
    notes: "Supervisi klinis telaah RPP dan observasi kelas telah selesai."
  },
  {
    id: "sched-9",
    teacher_id: "cc7448fe-7be0-457b-892d-405ddea15fce",
    teacher_name: "Sucik Ambarwati, S.Pd., M.Pd",
    teacher_nip: "197304152011012001",
    subject: "Sejarah",
    class_name: "X A, X B",
    rpp_deadline: "2026-08-28",
    observation_date: "2026-08-29",
    time_slot: "09.45 - 11.15 WIB (Jam Ke 4-5)",
    focus_area: "Penalaran Kritis Sinkronik-Diakronik Sejarah Maritim Lokal",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "completed",
    notes: "Supervisi klinis telaah RPP dan observasi kelas telah selesai."
  },
  {
    id: "sched-10",
    teacher_id: "ca6287e1-eb78-4e45-aeb4-3166f5d9d75b",
    teacher_name: "Fatimah, S.Pd.I",
    teacher_nip: "198101032008012015",
    subject: "PABP",
    class_name: "X",
    rpp_deadline: "2026-08-25",
    observation_date: "2026-08-29",
    time_slot: "11.15 - 12.45 WIB (Jam Ke 6-7)",
    focus_area: "Internalisasi Akhlak Mulia & Regulasi Diri Ibadah",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "completed",
    notes: "Supervisi klinis telaah RPP dan observasi kelas telah selesai."
  },
  {
    id: "sched-11",
    teacher_id: "1932bdac-ed24-4a81-aa3e-b4dc973130d5",
    teacher_name: "Lina Rachmawati, S.Si",
    teacher_nip: "198307222011012008",
    subject: "Biologi",
    class_name: "XI",
    rpp_deadline: "2026-08-25",
    observation_date: "2026-08-29",
    time_slot: "07.00 - 08.30 WIB (Jam Ke 1-2)",
    focus_area: "Biomekanika Sistem Gerak & Kampanye Postur Ergonomis",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "completed",
    notes: "Supervisi klinis telaah RPP dan observasi kelas telah selesai."
  },
  {
    id: "sched-12",
    teacher_id: "862e3308-d72d-4be7-83f5-2153fa659d84",
    teacher_name: "Dewi Suprobo Rini, S.Pd",
    teacher_nip: "197902142006042011",
    subject: "Ekonomi",
    class_name: "XI-A",
    rpp_deadline: "2026-08-25",
    observation_date: "2026-08-29",
    time_slot: "08.30 - 10.00 WIB (Jam Ke 3-4)",
    focus_area: "Simulasi Kebijakan Moneter & Perhitungan Pendapatan Nasional",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "completed",
    notes: "Supervisi klinis telaah RPP dan observasi kelas telah selesai."
  },
  {
    id: "sched-13",
    teacher_id: "555a38dd-5f7c-47ba-83a7-d4978226a44f",
    teacher_name: "Hesti Lestia Wulandari, S.Pd",
    teacher_nip: "198609302014032002",
    subject: "Pendidikan Pancasila",
    class_name: "XII",
    rpp_deadline: "2026-08-24",
    observation_date: "2026-08-29",
    time_slot: "10.15 - 11.45 WIB (Jam Ke 5-6)",
    focus_area: "Model Problem Based Learning (PBL) Penegakan HAM",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "completed",
    notes: "Supervisi klinis telaah RPP dan observasi kelas telah selesai."
  },
  {
    id: "sched-14",
    teacher_id: "111eeb2a-6739-4524-9240-a84e222d83be",
    teacher_name: "guru smansasih",
    teacher_nip: "198001012005011001",
    subject: "Bahasa Indonesia",
    class_name: "X",
    rpp_deadline: "2026-08-20",
    observation_date: "2026-08-29",
    time_slot: "11.45 - 13.15 WIB (Jam Ke 7-8)",
    focus_area: "Kaidah Kebahasaan Konjungsi & Analisis Teks Berita Lokal",
    supervisor_name: "Muhlas Fauzi, S.Pd., M.Pd",
    supervisor_nip: "19770214 201001 1 013",
    status: "completed",
    notes: "Supervisi klinis telaah RPP dan observasi kelas telah selesai."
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
      // Return default schedules if not yet stored in db
      return NextResponse.json({
        success: true,
        schedules: DEFAULT_SCHEDULES,
        academic_year: "2026/2027",
        semester: "Ganjil"
      });
    }

    return NextResponse.json({
      success: true,
      schedules: data.value.schedules || DEFAULT_SCHEDULES,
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

