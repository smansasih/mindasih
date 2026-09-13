import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireAdminOrHeadmaster } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const schoolId = auth.profile.school_id || "global";

    // 1. Ambil Identitas Sekolah & Kepala Sekolah
    const { data: config } = await supabaseAdmin
      .from("app_config")
      .select("school_name, academic_year, active_semester, school_logo_url")
      .eq("id", 1)
      .maybeSingle();

    const profileSchoolName = Array.isArray(auth.profile.schools)
      ? auth.profile.schools[0]?.name
      : (auth.profile.schools as any)?.name;

    const schoolName = config?.school_name || profileSchoolName || "SMA Negeri 1 Sumberasih";
    const headmasterName = auth.profile.full_name || "Muhlas Fauzi, S.Pd., M.Pd";
    const headmasterNip = auth.profile.employee_number || "-";

    // Ambil tanda tangan kepala sekolah dari app_settings
    const { data: signSetting } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .or(`key.eq.user_signature_${auth.profile.user_id},key.eq.user_signature_${auth.profile.id}`)
      .maybeSingle();

    const headmasterSignatureUrl = signSetting?.value?.url || signSetting?.value?.base64 || null;

    // 2. Ambil Semua Respon Warga Sekolah yang Masuk
    let profilesQuery = supabaseAdmin
      .from("profiles")
      .select("id, user_id, school_id, full_name, employee_number, student_number, profile_roles(roles(code, name))");

    if (!auth.roleCodes.includes("SUPER_ADMIN") && auth.profile.school_id) {
      profilesQuery = profilesQuery.eq("school_id", auth.profile.school_id);
    }

    const { data: profilesData } = await profilesQuery;
    const profileMap = new Map<string, any>();
    if (profilesData) {
      profilesData.forEach((p) => {
        const role = Array.isArray(p.profile_roles?.[0]?.roles)
          ? p.profile_roles[0].roles[0]
          : p.profile_roles?.[0]?.roles;
        profileMap.set(p.user_id, {
          ...p,
          roleCode: role?.code || "TEACHER",
          roleName: role?.name || "Guru",
        });
        profileMap.set(p.id, {
          ...p,
          roleCode: role?.code || "TEACHER",
          roleName: role?.name || "Guru",
        });
      });
    }

    // Ambil semua progress instrumen
    const { data: progressList } = await supabaseAdmin
      .from("user_instrument_progress")
      .select("id, user_id, instrument_id, is_completed, instruments(title, target_role)");

    const progressIds = progressList?.map((p) => p.id) || [];

    // Ambil respon user (baik uraian maupun pilihan skor)
    let responses: any[] = [];
    if (progressIds.length > 0) {
      const { data: respData } = await supabaseAdmin
        .from("user_responses")
        .select("id, progress_id, score_value, text_response, answered_at, questions(order_number, question_text)")
        .in("progress_id", progressIds);
      responses = respData || [];
    }

    // Kelompokkan respon yang masuk berdasarkan grup warga sekolah
    const rawResponsesByGroup = {
      guru: [] as any[],
      siswa: [] as any[],
      orangTua: [] as any[],
      komite: [] as any[],
      tendik: [] as any[],
    };

    if (progressList && responses.length > 0) {
      const progMap = new Map<string, any>();
      progressList.forEach((p) => progMap.set(p.id, p));

      responses.forEach((r) => {
        const prog = progMap.get(r.progress_id);
        if (!prog) return;

        const prof = profileMap.get(prog.user_id);
        const roleCode = prof?.roleCode || "TEACHER";
        const targetRole = prog.instruments?.target_role || "";

        const item = {
          respondentName: prof?.full_name || "Responden",
          roleName: prof?.roleName || targetRole || "Warga Sekolah",
          questionText: r.questions?.question_text || "",
          textResponse: r.text_response || "",
          scoreValue: r.score_value,
          instrumentTitle: prog.instruments?.title || "Instrumen Kuesioner",
          answeredAt: r.answered_at,
        };

        if (roleCode === "TEACHER" || targetRole === "Guru") {
          rawResponsesByGroup.guru.push(item);
        } else if (roleCode === "STUDENT" || targetRole === "Siswa") {
          rawResponsesByGroup.siswa.push(item);
        } else if (targetRole === "Wali Siswa") {
          rawResponsesByGroup.orangTua.push(item);
        } else if (roleCode === "COMMITTEE" || targetRole === "Komite" || targetRole === "Masyarakat") {
          rawResponsesByGroup.komite.push(item);
        } else if (roleCode === "STAFF" || targetRole === "Tendik") {
          rawResponsesByGroup.tendik.push(item);
        } else {
          rawResponsesByGroup.guru.push(item);
        }
      });
    }

    // 3. Ambil Saved LK 05 Data dari Storage
    const storagePath = `aspiration_mapping/lk05_${schoolId}.json`;
    let savedLkData = null;

    try {
      const { data: fileData, error: fileError } = await supabaseAdmin.storage
        .from("public_assets")
        .download(storagePath);

      if (!fileError && fileData) {
        const text = await fileData.text();
        savedLkData = JSON.parse(text);
      }
    } catch (e) {
      console.warn("Belum ada file LK 05 tersimpan, menggunakan template awal.");
    }

    // Default template jika belum tersimpan
    if (!savedLkData) {
      savedLkData = {
        metadata: {
          nomorLK: "LK 05. Pemetaan Aspirasi Warga Satuan Pendidikan",
          namaPeserta: headmasterName,
          namaSekolah: schoolName,
          kabupaten: "Probolinggo",
          fase: "Implementasi",
          tanggalDokumen: new Date().toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
          }),
        },
        bagian1: [
          {
            kelompok: "Guru",
            aspirasi: "Penguatan pelatihan implementasi Pembelajaran Mendalam (Deep Learning) serta ketersediaan media ajar interaktif dan kolaboratif.",
            permasalahan: "Waktu persiapan perangkat ajar dan diferensiasi pembelajaran yang masih terbatas.",
            kaitanVisiMisi: "Mendukung Visi: Mewujudkan lulusan berkarakter, unggul dalam mutu pembelajaran, dan adaptif terhadap inovasi.",
            catatan: "Dijadwalkan workshop berkala dan pendampingan coaching antar guru serumpun.",
          },
          {
            kelompok: "Peserta Didik",
            aspirasi: "Suasana kelas yang lebih menyenangkan, tugas proyek kontekstual yang aplikatif, dan fasilitas penunjang bakat minat yang memadai.",
            permasalahan: "Beban tugas tertulis yang terkadang menumpuk dan sarana praktik yang perlu peremajaan.",
            kaitanVisiMisi: "Mendukung Misi: Menciptakan lingkungan belajar yang berpusat pada murid dan membangkitkan motivasi intrinsik.",
            catatan: "Penyelarasan jadwal asesmen proyek dan perbaikan sarana kelas.",
          },
          {
            kelompok: "Orang Tua / Wali Siswa",
            aspirasi: "Komunikasi berkala mengenai perkembangan akhlak dan akademik anak, serta transparansi program sekolah.",
            permasalahan: "Kesibukan kerja membatasi komunikasi intensif dengan pihak sekolah.",
            kaitanVisiMisi: "Mendukung Tujuan: Membangun kemitraan strategis trisentra pendidikan (sekolah, keluarga, masyarakat).",
            catatan: "Pemanfaatan pelaporan digital dan pertemuan paguyuban orang tua berkala.",
          },
          {
            kelompok: "Komite / Masyarakat",
            aspirasi: "Sekolah semakin terbuka terhadap kolaborasi dunia usaha, tokoh masyarakat, dan program kebudayaan lokal.",
            permasalahan: "Keterlibatan mitra eksternal belum terprogram secara menyeluruh dan terjadwal.",
            kaitanVisiMisi: "Mendukung Visi: Menghasilkan lulusan berdaya saing global yang berakar pada kearifan lokal.",
            catatan: "Penyusunan MoU kemitraan dengan instansi dan tokoh mitra sekolah.",
          },
          {
            kelompok: "Tenaga Kependidikan",
            aspirasi: "Peningkatan integrasi sistem informasi administrasi sekolah berbasis digital dan pelatihan layanan prima.",
            permasalahan: "Pengelolaan data manual yang memakan waktu pada masa awal dan akhir tahun ajaran.",
            kaitanVisiMisi: "Mendukung Misi: Tata kelola satuan pendidikan yang akuntabel, efektif, dan berbasis teknologi.",
            catatan: "Optimalisasi aplikasi MINDASIH untuk seluruh layanan data sekolah.",
          },
        ],
        bagian2: [
          {
            tema: "Pembelajaran",
            uraian: "Penerapan model pembelajaran aktif yang kontekstual, diferensiasi asesmen, dan penguatan literasi-numerasi.",
            sumber: "Guru, Peserta Didik",
          },
          {
            tema: "Lingkungan Belajar",
            uraian: "Penyediaan ruang kelas yang nyaman, aman, ramah anak, dan bebas dari perundungan (bullying).",
            sumber: "Peserta Didik, Orang Tua",
          },
          {
            tema: "Karakter Murid",
            uraian: "Pembiasaan budaya positif, profil pelajar Pancasila, kejujuran, dan kedisiplinan beribadah.",
            sumber: "Guru, Orang Tua, Komite",
          },
          {
            tema: "Kemitraan",
            uraian: "Kolaborasi aktif dengan wali murid, dunia usaha/industri, dan tokoh masyarakat sekitar sekolah.",
            sumber: "Komite, Masyarakat, Orang Tua",
          },
          {
            tema: "Lainnya",
            uraian: "Digitalisasi administrasi dan peningkatan sarana pendukung teknologi informasi sekolah.",
            sumber: "Tenaga Kependidikan, Guru",
          },
        ],
        bagian3: [
          {
            temuanUtama: "Mayoritas warga sekolah menghendaki transformasi pembelajaran yang lebih bermakna dan berorientasi pada pemahaman mendalam bukan sekadar hafalan.",
            implikasi: "Perlu revitalisasi KOSP dengan fokus pada penguatan kompetensi esensial dan pembelajaran berbasis projek nyata.",
          },
          {
            temuanUtama: "Harapan tinggi terhadap penguatan karakter dan lingkungan belajar yang aman serta suportif.",
            implikasi: "Penyusunan program budaya positif sekolah yang terukur dan pelibatan konseling serta pembiasaan nilai kebajikan.",
          },
          {
            temuanUtama: "Kebutuhan sinergi yang lebih erat antara sekolah dan orang tua dalam mendampingi tumbuh kembang murid.",
            implikasi: "Penguatan peran paguyuban kelas dan komunikasi rutin dua arah melalui forum kemitraan.",
          },
        ],
        bagian4: {
          pertanyaan1: "Aspirasi yang paling banyak muncul adalah keinginan untuk mewujudkan pembelajaran yang variatif, berpusat pada murid, lingkungan sekolah yang inklusif dan menyenangkan, serta kemitraan yang transparan dengan orang tua.",
          pertanyaan2: "Aspirasi penguatan pembelajaran aktif berbasis projek dan pemikiran kritis murid sangat relevan karena menjadi pilar utama implementasi Pembelajaran Mendalam (Deep Learning).",
          pertanyaan3: "Tantangan utama adalah menyelaraskan ekspektasi yang beragam dari berbagai latar belakang warga sekolah serta memastikan keterlibatan seluruh unsur secara inklusif dan berkelanjutan.",
        },
      };
    }

    return NextResponse.json({
      success: true,
      data: {
        schoolName,
        headmasterName,
        headmasterNip,
        headmasterSignatureUrl,
        savedLkData,
        rawResponsesByGroup,
        totalResponsesCount: responses.length,
      },
    });
  } catch (err: any) {
    console.error("Gagal memuat LK 05 Pemetaan Aspirasi:", err);
    return NextResponse.json(
      { success: false, message: err.message || "Gagal memuat data pemetaan aspirasi." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminOrHeadmaster(request);
    if (!auth.ok) return auth.response;

    const schoolId = auth.profile.school_id || "global";
    const body = await request.json();

    if (!body || !body.bagian1 || !body.bagian2 || !body.bagian3 || !body.bagian4) {
      return NextResponse.json(
        { success: false, message: "Struktur data LK 05 tidak lengkap." },
        { status: 400 }
      );
    }

    const storagePath = `aspiration_mapping/lk05_${schoolId}.json`;
    const payload = {
      ...body,
      updatedAt: new Date().toISOString(),
      updatedBy: auth.profile.full_name || auth.profile.id,
    };

    const { error: uploadError } = await supabaseAdmin.storage
      .from("public_assets")
      .upload(storagePath, Buffer.from(JSON.stringify(payload, null, 2)), {
        upsert: true,
        contentType: "application/json",
      });

    if (uploadError) {
      throw uploadError;
    }

    return NextResponse.json({
      success: true,
      message: "Data LK 05 Pemetaan Aspirasi berhasil disimpan!",
    });
  } catch (err: any) {
    console.error("Gagal menyimpan LK 05:", err);
    return NextResponse.json(
      { success: false, message: err.message || "Gagal menyimpan data." },
      { status: 500 }
    );
  }
}
