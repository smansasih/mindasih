import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

function loadEnvFile(fileName) {
  try {
    const content = readFileSync(fileName, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const match = line.match(/^\s*([^#][^=]+)=(.*)$/);
      if (!match) continue;
      const name = match[1].trim();
      const value = match[2].trim().replace(/^['"]|['"]$/g, "");
      process.env[name] = value;
    }
  } catch (err) {}
}

loadEnvFile(".env.local");

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function simulateAspirations() {
  console.log("🚀 Memulai simulasi pengisian aspirasi warga satuan pendidikan...");

  // 1. Ambil Data Sekolah & Role
  const { data: schools } = await supabase.from("schools").select("*").eq("code", "SMANSASIH").single();
  const schoolId = schools?.id || "fa36b070-0991-47bc-83a3-f383a6d8df3e";
  console.log("Sekolah:", schools?.name, "| ID:", schoolId);

  // 2. Ambil Instrumen Aspirasi & Butir Pertanyaan
  const { data: inst } = await supabase
    .from("instruments")
    .select("id, title")
    .eq("title", "Pemetaan Aspirasi Warga Satuan Pendidikan")
    .single();

  if (!inst) {
    throw new Error("Instrumen Pemetaan Aspirasi tidak ditemukan!");
  }
  console.log("Instrumen ID:", inst.id);

  const { data: stages } = await supabase
    .from("instrument_stages")
    .select("id, stage_number, title")
    .eq("instrument_id", inst.id)
    .single();

  const { data: questions } = await supabase
    .from("questions")
    .select("id, order_number, question_text")
    .eq("stage_id", stages.id)
    .order("order_number", { ascending: true });

  const q1 = questions.find(q => q.order_number === 1);
  const q2 = questions.find(q => q.order_number === 2);
  console.log("Pertanyaan 1 ID:", q1?.id);
  console.log("Pertanyaan 2 ID:", q2?.id);

  // 3. Ambil Seluruh Profil Sekolah SMAN 1 Sumberasih
  const { data: allProfiles, error: profErr } = await supabase
    .from("profiles")
    .select("id, user_id, full_name, school_id, profile_roles(roles(code, name))")
    .eq("school_id", schoolId);

  if (profErr) {
    console.error("Error fetching profiles:", profErr);
  }

  console.log(`Total profil yang akan diproses: ${allProfiles?.length}`);

  // Aspirasi & Masukan Spesifik Kontekstual SMAN 1 Sumberasih
  const specificResponses = {
    // GURU
    "Fatimah, S.Pd.I": {
      aspirasi: "Penguatan program pembiasaan tahsin Al-Qur'an, sholat dhuha terintegrasi, dan integrasi nilai-nilai moderasi beragama serta akhlak mulia dalam setiap modul ajar mata pelajaran.",
      kendala: "Waktu pembiasaan pagi sering terpotong keterlambatan beberapa siswa dan keterbatasan ruang ibadah saat sholat berjamaah bersama."
    },
    "Ayu Ilmiah, S.Pd.I": {
      aspirasi: "Penyusunan kurikulum muatan lokal dan proyek profil pelajar yang menumbuhkan karakter peduli lingkungan dan kebiasaan santun 5S di seluruh warga sekolah.",
      kendala: "Karakter siswa pasca-pandemi masih memerlukan pendampingan intensif terutama dalam hal adab berbicara kepada pendidik dan sesama teman."
    },
    "Sri Yunati, S.Pd": {
      aspirasi: "Pemberdayaan guru melalui pelatihan implementasi Pembelajaran Mendalam (Deep Learning), model PBL/PJBL kontekstual, dan pengadaan media ajar sains interaktif.",
      kendala: "Alat peraga dan bahan praktikum di laboratorium IPA masih terbatas dan sebagian sudah perlu peremajaan agar relevan dengan IPTEK mutakhir."
    },
    "Sucik Ambarwati, S.Pd., M.Pd": {
      aspirasi: "Penguatan budaya kolaborasi antar guru serumpun (MGMP internal sekolah) dalam merancang asesmen diagnostik dan formatif berbasis digital yang adaptif.",
      kendala: "Keterbatasan waktu bersama antar guru untuk saling sharing praktik baik (komunitas belajar) karena padatnya jam mengajar tatap muka."
    },
    "Novi Mudhofiroh, S.Pd": {
      aspirasi: "Pengembangan literasi membaca kritis siswa melalui pojok baca kelas digital dan integrasi literasi sains-numerasi pada setiap kegiatan apersepsi pembelajaran.",
      kendala: "Minat baca peserta didik terhadap teks panjang masih rendah; siswa lebih menyukai konten visual singkat tanpa memverifikasi kebenaran informasi."
    },
    "Fathur Rakhman, S.Pd": {
      aspirasi: "Digitalisasi penuh sarana penilaian, ujian daring sekolah, serta optimalisasi LMS / aplikasi cerdas terpadu untuk monitoring capaian belajar siswa secara real-time.",
      kendala: "Stabilitas jaringan internet di area laboratorium komputer dan kelas sayap barat masih sering mengalami drop koneksi saat ujian serentak."
    },
    "Lina Rachmawati, S.Si": {
      aspirasi: "Pengembangan program sekolah adiwiyata berkelanjutan dengan melibatkan siswa dalam riset lingkungan sederhana, komposting, dan taman hemat air berbasis IPTEK.",
      kendala: "Pemeliharaan tanaman dan sarana biopori di sekolah sering terabaikan saat musim libur panjang sekolah."
    },
    "Ujik Rachmatul Hijriyah, S.Pd": {
      aspirasi: "Peningkatan bimbingan intensif olimpiade sains dan lomba akademik tingkat kabupaten/provinsi dengan bimbingan intensif dan reward prestasi yang memotivasi.",
      kendala: "Siswa berbakat sering kesulitan membagi waktu antara tugas akademik reguler dan persiapan pembinaan intensif kompetisi."
    },
    "Dewi Suprobo Rini, S.Pd": {
      aspirasi: "Penerapan model pembelajaran berdiferensiasi yang mampu memfasilitasi keragaman gaya belajar siswa (visual, auditori, kinestetik) secara optimal.",
      kendala: "Beban penyusunan modul ajar berdiferensiasi dan instrumen asesmen yang beragam cukup menyita waktu persiapan mengajar guru."
    },
    "Hesti Lestia Wulandari, S.Pd": {
      aspirasi: "Peningkatan program bimbingan konseling karir dan psikososial untuk mendukung ketahanan mental (well-being) dan karakter tangguh peserta didik.",
      kendala: "Rasio guru BK terhadap jumlah siswa masih belum ideal sehingga layanan konseling individual belum menjangkau seluruh siswa yang membutuhkan."
    },
    "Muhammad Usamah Rasyidi, S.Sos": {
      aspirasi: "Penguatan jiwa nasionalisme, toleransi keberagaman, dan kepedulian sosial melalui bakti sosial, proyek kemasyarakatan, serta peringatan hari besar nasional yang bermakna.",
      kendala: "Pemahaman nilai-nilai kebangsaan sebagian siswa masih teoritis dan belum terinternalisasi kuat dalam perilaku sosial harian."
    },
    "Made Malvinas Primadona, S.Pd": {
      aspirasi: "Optimalisasi sarana olahraga, pembinaan bakat seni dan kebugaran jasmani siswa melalui agenda rutin Jumat Sehat serta turnamen antar kelas (class meeting).",
      kendala: "Fasilitas lapangan olahraga luar ruangan sering tergenang air saat musim hujan lebat dan perlengkapan olahraga perlu peremajaan berkala."
    },
    "Devi Damaianti, S.Pd": {
      aspirasi: "Integrasi kemampuan berpikir kritis (HOTS), komunikasi efektif, dan keterampilan berbahasa siswa melalui forum debat, pentas bahasa, dan publikasi mading digital.",
      kendala: "Keberanian dan rasa percaya diri siswa untuk menyampaikan pendapat argumentatif di depan publik masih perlu distimulasi lebih sering."
    },
    "Moch. Fariet Catur Anggun Basony, S.Pd": {
      aspirasi: "Peningkatan kualitas kegiatan kepramukaan dan kepemimpinan siswa sebagai wahana penempaan karakter disiplin, tangguh, mandiri, dan cinta tanah air.",
      kendala: "Sebagian siswa menganggap kegiatan kepramukaan melelahkan sehingga perlu inovasi kegiatan kepramukaan yang lebih kekinian dan aplikatif."
    },
    "Abdur Rahman Rizqi, S.Pd": {
      aspirasi: "Pengembangan media pembelajaran interaktif berbasis multimedia interaktif dan pemanfaatan perpustakaan digital untuk menunjang KBM yang mendalam.",
      kendala: "Ketersediaan proyektor LCD di beberapa ruang kelas perlu perbaikan dan kalibrasi rutin."
    },
    "Herni Lindawati, S.Pd": {
      aspirasi: "Program pendampingan belajar dan pengayaan kontekstual dengan tutor sebaya agar setiap siswa mencapai ketuntasan belajar secara optimal.",
      kendala: "Alokasi waktu tatap muka terbatas sehingga pendampingan siswa berkebutuhan belajar khusus memerlukan bimbingan daring tambahan."
    },
    "Nurwati, S.E": {
      aspirasi: "Pengembangan jiwa kewirausahaan siswa melalui unit produksi sekolah, literasi finansial, bazar karya siswa, dan digital marketing produk lokal.",
      kendala: "Permodalan dan bimbingan manajemen operasional bazar kewirausahaan siswa masih berskala kecil dan belum berkelanjutan."
    },

    // TENDIK
    "Ilmi Firmansyah, A.Md": {
      aspirasi: "Digitalisasi penuh tata persuratan sekolah, arsip kepegawaian berbasis cloud, dan integrasi absensi digital dengan sistem notifikasi kehadiran terpadu.",
      kendala: "Konektivitas jaringan antar gedung staf TU dan server lokal sesekali lambat saat penarikan data massal Dapodik."
    },
    "Totok Puji Darmanto, S.Sos": {
      aspirasi: "Peningkatan fasilitas sistem inventarisasi sarana dan prasarana berbasis QR-Code untuk memudahkan pemantauan dan pemeliharaan aset sekolah.",
      kendala: "Pencatatan barang masuk dan keluar masih sebagian memakai buku register manual sehingga pelaporan rekapitulasi butuh waktu lebih lama."
    },
    "Septian Eko Cahyono": {
      aspirasi: "Pengadaan perangkat komputer generasi terbaru di ruang pelayanan administrasi dan pelatihan pemanfaatan aplikasi pengolah data mutakhir bagi staf kependidikan.",
      kendala: "Beberapa komputer operasional pelayanan sering hang saat membuka aplikasi database berskala besar."
    },
    "Monalik": {
      aspirasi: "Peningkatan sarana kebersihan sekolah (mesin potong rumput modern, tempat sampah pilah per kelas, dan peralatan sterilisasi area sekolah).",
      kendala: "Kesadaran membuang sampah pada tempatnya di kalangan siswa masih fluktuatif sehingga beban pembersihan area publik sekolah meningkat."
    },
    "Mujib": {
      aspirasi: "Penataan taman hijau sekolah yang asri, rindang, dan ramah lingkungan dengan sistem penyiraman otomatis untuk mendukung sekolah berbudaya lingkungan.",
      kendala: "Ketersediaan pasokan air bersih pada musim kemarau memerlukan penampungan tandon tambahan di bagian timur sekolah."
    },
    "Zainul Arifin": {
      aspirasi: "Peningkatan sarana pos keamanan gerbang, CCTV pemantau sudut sekolah yang aktif 24 jam, dan penertiban area parkir kendaraan warga sekolah.",
      kendala: "Beberapa titik blank spot CCTV di area belakang sekolah perlu penambahan unit kamera pemantau baru."
    },

    // SISWA
    "siswa smansasih": {
      aspirasi: "Kami ingin suasana belajar yang seru, ada kuis interaktif berhadiah nilai tambah, akses wifi kencang untuk riset materi, dan toilet yang selalu bersih dan ada sabun cuci tangan.",
      kendala: "Masih sering bosan kalau guru hanya membaca buku cetak, dan wifi sekolah sering terputus kalau dipakai bersamaan di jam istirahat."
    },
    "Ahmad Fauzan (Ketua OSIS SMANSASIH)": {
      aspirasi: "Kami menginginkan proses pembelajaran yang lebih bervariasi, berbasis proyek kelompok yang seru, memanfaatkan platform teknologi interaktif, serta sarana WiFi sekolah yang cepat dan stabil di seluruh area belajar.",
      kendala: "Sebagian guru masih memberikan banyak tugas ceramah materi dan mencatat konvensional, serta sarana proyektor di beberapa ruang kelas sering mengalami kendala teknis."
    },
    "Siti Nurhaliza (Sekretaris MPK)": {
      aspirasi: "Dukungan penuh untuk kegiatan ekstrakurikuler minat bakat (seni, olahraga, robotik/coding, karya tulis ilmiah), ruang diskusi terbuka yang asri (gazebo literasi), dan toilet yang selalu bersih dan wangi.",
      kendala: "Fasilitas penunjang ekskul dan perlengkapan latihan masih terbatas, serta jadwal kegiatan ekskul kadang bentrok dengan bimbingan tugas tambahan."
    },

    // ORANG TUA / WALI
    "Dra. Hj. Sri Wahyuni (Wali Siswa Kelas X)": {
      aspirasi: "Kami sangat berharap sekolah memfasilitasi pembiasaan nilai religius dan adab santun secara nyata di sekolah dan ada buku penghubung/aplikasi komunikasi pemantauan harian karakter siswa antara orang tua dan wali kelas.",
      kendala: "Orang tua kesulitan memantau kedisiplinan dan penggunaan gawai anak di luar sekolah, serta informasi kegiatan sekolah kadang terlambat sampai ke paguyuban wali murid."
    },
    "Bambang Hermanto (Wali Siswa Kelas XI)": {
      aspirasi: "Perlu bimbingan karir, pelatihan keterampilan abad 21, dan pengenalan jalur masuk perguruan tinggi negeri (SNBP/SNBT/Kedinasan) sejak kelas X dan XI secara terprogram dan berkala.",
      kendala: "Masih minimnya sesi konsultasi karir dan psikotes bakat minat untuk siswa sebelum penentuan fokus pilihan kelanjutan studi atau dunia kerja."
    },
    "Nur Hasanah, S.E (Wali Siswa Kelas XII)": {
      aspirasi: "Sekolah semakin memperkuat pembiasaan hidup bersih, sarana sanitasi yang nyaman, lingkungan belajar yang ramah anak, dan bebas dari perundungan (anti-bullying).",
      kendala: "Kebiasaan menjaga kebersihan lingkungan dan pemilahan sampah siswa saat berada di area kantin dan luar kelas masih perlu pengawasan ekstra."
    },

    // KOMITE / MASYARAKAT
    "Toyib, S.Pd.I": {
      aspirasi: "Komite siap bersinergi menggalang dukungan orang tua dan tokoh masyarakat guna mewujudkan generasi yang religius, berakhlak mulia, cerdas menguasai IPTEK, dan peduli lingkungan sekitar.",
      kendala: "Tingkat kehadiran wali murid saat rapat sosialisasi program sekolah masih belum mencapai 100% karena faktor kesibukan pekerjaan."
    },
    "H. Moch. Subhan (Tokoh Masyarakat / Pengurus Komite)": {
      aspirasi: "Membangun kemitraan nyata sekolah dengan dunia industri, UMKM lokal Sumberasih, dan kampus di Probolinggo/Jatim untuk program kewirausahaan dan magang pengenalan profesi.",
      kendala: "Kerja sama dengan pihak luar selama ini masih bersifat insidental dan belum memiliki MoU jangka panjang yang terstruktur dalam perencanaan sekolah."
    }
  };

  // 4. Masukkan Respon ke user_instrument_progress dan user_responses
  let insertedCount = 0;
  for (const prof of allProfiles) {
    const userIdToUse = prof.user_id || prof.id;
    if (!userIdToUse) continue;

    // Lewatkan admin murni / kepala sekolah jika tidak perlu mengisi sebagai responden aspirasi
    if (prof.full_name === "Muhlas Fauzi, S.Pd., M.Pd" || prof.full_name === "Admin Smansasih") {
      continue;
    }

    const specific = specificResponses[prof.full_name];
    const roleName = prof.profile_roles?.[0]?.roles?.name || "";
    const roleCode = prof.profile_roles?.[0]?.roles?.code || "";

    let aspText = specific?.aspirasi;
    let probText = specific?.kendala;

    if (!aspText || !probText) {
      if (roleCode === "TEACHER") {
        aspText = "Mewujudkan iklim pembelajaran mendalam (Deep Learning) berbasis IPTEK yang membekali siswa daya kritis, kreativitas, dan ketangguhan karakter.";
        probText = "Ketersediaan fasilitas proyektor interaktif dan kelancaran akses internet kelas masih perlu peningkatan kualitas.";
      } else if (roleCode === "STAFF") {
        aspText = "Modernisasi layanan ketatausahaan berbasis komputasi cerdas dan lingkungan kantor yang bersih, nyaman, dan sehat.";
        probText = "Sebagian rekap data administratif masih semi-manual sehingga membutuhkan waktu rekapitulasi.";
      } else if (roleCode === "STUDENT") {
        aspText = "Metode belajar yang asyik tidak menjemukan, banyak tugas kelompok kolaboratif, serta sarana olahraga dan wifi yang lancar.";
        probText = "Terkadang tugas dari berbagai mapel menumpuk bersamaan dalam satu minggu.";
      } else {
        aspText = "Sinergi kuat antara sekolah dan masyarakat dalam memajukan prestasi serta menanamkan budi pekerti luhur bagi generasi muda.";
        probText = "Perlunya penjadwalan rutin dialog antara pihak sekolah, komite, dan orang tua siswa.";
      }
    }

    // Upsert user_instrument_progress
    let { data: existingProg } = await supabase
      .from("user_instrument_progress")
      .select("id")
      .eq("user_id", userIdToUse)
      .eq("instrument_id", inst.id)
      .maybeSingle();

    let progId = existingProg?.id;

    if (!progId) {
      const { data: newProg, error: pErr } = await supabase
        .from("user_instrument_progress")
        .insert({
          user_id: userIdToUse,
          instrument_id: inst.id,
          current_stage_number: 1,
          is_completed: true,
          started_at: new Date().toISOString(),
          completed_at: new Date().toISOString()
        })
        .select("id")
        .single();

      if (pErr) {
        console.error(`Error progress for ${prof.full_name}:`, pErr.message);
        continue;
      }
      progId = newProg.id;
    } else {
      await supabase
        .from("user_instrument_progress")
        .update({
          current_stage_number: 1,
          is_completed: true,
          completed_at: new Date().toISOString()
        })
        .eq("id", progId);
    }

    // Hapus respon lama jika ada lalu insert respon baru
    await supabase.from("user_responses").delete().eq("progress_id", progId);

    const { error: respErr } = await supabase.from("user_responses").insert([
      {
        progress_id: progId,
        question_id: q1.id,
        text_response: aspText,
        score_value: 4,
        answered_at: new Date().toISOString()
      },
      {
        progress_id: progId,
        question_id: q2.id,
        text_response: probText,
        score_value: 4,
        answered_at: new Date().toISOString()
      }
    ]);

    if (respErr) {
      console.error(`Error user_responses for ${prof.full_name}:`, respErr.message);
    } else {
      insertedCount++;
      console.log(`✓ [${roleName}] ${prof.full_name} -> Respon berhasil disimpan.`);
    }
  }

  console.log(`\n🎉 Total ${insertedCount} responden warga sekolah berhasil memasukkan aspirasi & permasalahan ke sistem!`);

  // 5. Update Dokumen Sintesis LK 05 di Supabase Storage
  console.log("\n📦 Menyimpan Dokumen Final LK 05 ke Storage...");

  const lk05FinalData = {
    metadata: {
      nomorLK: "LK 05. Pemetaan Aspirasi Warga Satuan Pendidikan",
      namaPeserta: "Muhlas Fauzi, S.Pd., M.Pd",
      namaSekolah: "SMA Negeri 1 Sumberasih",
      kabupaten: "Probolinggo",
      fase: "Implementasi",
      tanggalDokumen: new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric"
      })
    },
    bagian1: [
      {
        kelompok: "Guru",
        aspirasi: "Terwujudnya iklim pembelajaran yang inovatif, kolaboratif, dan berbasis IPTEK (Deep Learning) dengan dukungan sarana digital yang mutakhir, penguatan literasi-numerasi, serta pembiasaan keagamaan dan karakter tangguh siswa yang terintegrasi dalam KBM.",
        permasalahan: "Sebagian proses pembelajaran masih konvensional dan berpusat pada guru; sarana laboratorium IPA dan stabilitas jaringan TIK di ruang kelas belum merata; motivasi belajar mandiri dan daya tahan berpikir kritis siswa masih perlu ditingkatkan.",
        kaitanVisiMisi: "Sangat selaras dengan Visi 'Unggul dalam IPTEK, Kolaboratif, dan Berkarakter Tangguh', Misi ke-1 (keimanan/akhlak), Misi ke-3 (pembelajaran efektif, inovatif, berbasis IPTEK), Misi ke-5 (budaya literasi), serta Tujuan Jangka Panjang ke-3 & 4.",
        catatan: "Diperlukan workshop/IHT intensif Pembelajaran Mendalam (Deep Learning), penyediaan media ajar interaktif, dan peningkatan bandwidth jaringan sekolah."
      },
      {
        kelompok: "Peserta Didik",
        aspirasi: "Suasana belajar yang menyenangkan, interaktif, banyak praktik dan proyek kelompok; akses internet cepat untuk eksplorasi materi; ruang terbuka hijau/gazebo literasi; sarana ekstrakurikuler minat bakat yang memadai; serta lingkungan toilet dan sekolah yang bersih dan nyaman.",
        permasalahan: "Penyampaian materi oleh guru terkadang monoton ceramah teoritis; sarana proyektor di beberapa kelas sering bermasalah; bimbingan ekskul belum maksimal; kebersihan toilet dan pemilahan sampah di kantin belum konsisten.",
        kaitanVisiMisi: "Mendukung Visi 'Berkarakter Tangguh, Unggul dalam IPTEK, Kolaboratif, dan Berbudaya Lingkungan', Misi ke-2, 3, 4, dan 6, serta Tujuan Jangka Pendek ke-4, 6, 7, dan 10.",
        catatan: "Perlu variasi metode mengajar berbasis aktivitas siswa, perbaikan sarana TIK kelas, optimalisasi pembinaan ekskul, dan penegakan budaya peduli lingkungan."
      },
      {
        kelompok: "Orang Tua / Wali Siswa",
        aspirasi: "Penguatan pendidikan akhlak mulia, adab sopan santun 5S, dan kedisiplinan harian; pendampingan intensif kesiapan studi lanjut ke PTN/kedinasan dan dunia kerja; serta komunikasi berkala yang transparan antara sekolah dan orang tua melalui wadah paguyuban kelas.",
        permasalahan: "Tantangan pengaruh negatif pergaulan dan gawai di luar sekolah; kecemasan terkait masa depan kelanjutan studi anak; informasi perkembangan belajar dan kepribadian siswa belum terkomunikasikan secara real-time ke orang tua.",
        kaitanVisiMisi: "Selaras dengan Visi 'Berimtaq, Berkarakter Tangguh, dan Kolaboratif', Misi ke-1 (akhlak mulia), Misi ke-2 (karakter mandiri & santun), Misi ke-4 (kemitraan orang tua), serta Tujuan Jangka Menengah ke-1, 2, dan 9.",
        catatan: "Perlu optimalisasi buku pemantauan/aplikasi komunikasi digital sekolah-orang tua, program parenting berkala, dan bimbingan karir intensif sejak kelas X."
      },
      {
        kelompok: "Komite / Masyarakat",
        aspirasi: "Terjalinnya sinergi kemitraan strategis yang nyata antara sekolah dengan komite, tokoh masyarakat, dunia usaha/dunia industri (DUDI), dan perguruan tinggi untuk mendukung program kewirausahaan, pembinaan karakter sosial, dan pelestarian lingkungan lokal.",
        permasalahan: "Keterlibatan komite dan masyarakat selama ini masih terbatas pada forum rapat formal tahunan; kemitraan dengan instansi luar/DUDI belum terlembaga dalam MoU yang berkelanjutan.",
        kaitanVisiMisi: "Sangat relevan dengan Visi 'Kolaboratif dan Berbudaya Lingkungan', Misi ke-4 (kerja sama multipihak), Misi ke-6 (pelestarian lingkungan), serta Tujuan Jangka Menengah ke-9 dan Tujuan Jangka Panjang ke-5.",
        catatan: "Perlu penyusunan program kemitraan terstruktur bersama komite, pelibatan alumni dan DUDI, serta aksi bakti sosial peduli lingkungan Sumberasih."
      },
      {
        kelompok: "Tenaga Kependidikan",
        aspirasi: "Digitalisasi penuh tata kelola administrasi sekolah, persuratan, inventarisasi sarana prasarana berbasis QR/Cloud, dan kepegawaian; peningkatan kompetensi TIK staf; serta lingkungan kerja yang kondusif, bersih, tertib, dan aman.",
        permasalahan: "Pengelolaan arsip dan sarpras di beberapa bagian masih dilakukan manual sehingga rentan duplikasi data; perangkat komputer operasional sebagian lambat; pengelolaan sampah dan tandon air pada musim kemarau perlu perhatian.",
        kaitanVisiMisi: "Mendukung Visi 'Unggul dalam IPTEK dan Berbudaya Lingkungan', Misi ke-3 dan Misi ke-6, serta Tujuan Jangka Menengah ke-4 (ekosistem digital sekolah), Tujuan Jangka Menengah ke-8 (lingkungan sehat), dan Tujuan Menengah ke-10 (kompetensi tendik).",
        catatan: "Perlu peremajaan perangkat komputer staf TU, implementasi sistem manajemen persuratan/sarpras digital, serta pemeliharaan infrastruktur air dan sanitasi."
      }
    ],
    bagian2: [
      {
        tema: "Pembelajaran",
        uraian: "Transformasi proses pembelajaran menuju Pembelajaran Mendalam (Deep Learning) yang berpusat pada peserta didik, mengasah kemampuan berpikir kritis, kreativitas, kolaborasi, komunikasi, literasi, numerasi, dan pemanfaatan media digital secara inovatif.",
        sumber: "Guru, Peserta Didik"
      },
      {
        tema: "Lingkungan Belajar",
        uraian: "Penciptaan iklim sekolah yang aman, nyaman, inklusif, ramah anak, hijau, asri, berbudaya lingkungan bersih dan sehat, didukung oleh fasilitas sanitasi, laboratorium, dan sarana TIK yang representatif.",
        sumber: "Peserta Didik, Tenaga Kependidikan, Orang Tua"
      },
      {
        tema: "Karakter Murid",
        uraian: "Penguatan keimanan, ketakwaan, akhlak mulia, adab santun 5S, kemandirian, kedisiplinan, integritas, dan semangat nasionalisme melalui pembiasaan keagamaan, kepramukaan, dan budaya positif sekolah.",
        sumber: "Guru, Orang Tua / Wali Siswa, Komite"
      },
      {
        tema: "Kemitraan",
        uraian: "Penguatan kolaborasi tripusat pendidikan yang harmonis antara sekolah, orang tua (paguyuban kelas), komite sekolah, masyarakat sekitar, perguruan tinggi, serta dunia usaha dan dunia industri (DUDI).",
        sumber: "Komite / Masyarakat, Orang Tua, Guru"
      },
      {
        tema: "Lainnya",
        uraian: "Pengembangan ekosistem digital sekolah yang terintegrasi (administrasi, persuratan, sarpras, perpustakaan digital) serta peningkatan kompetensi profesional pendidik dan tenaga kependidikan secara berkelanjutan.",
        sumber: "Tenaga Kependidikan, Guru"
      }
    ],
    bagian3: [
      {
        temuanUtama: "1. Seluruh warga sekolah (guru, tendik, siswa, orang tua, komite) memiliki kesepakatan kuat bahwa sekolah perlu bertransformasi dari pendekatan pembelajaran konvensional menuju pembelajaran berbasis IPTEK, inovatif, dan berpusat pada siswa (Deep Learning).\n2. Diperlukan penegasan karakter yang tidak hanya santun dan religius, melainkan juga 'tangguh, mandiri, dan berjiwa kolaboratif' untuk menghadapi tantangan zaman.\n3. Dibutuhkan kemitraan nyata yang lebih erat antara sekolah, orang tua siswa, dan komite/masyarakat, bukan sekadar pelibatan administratif formal.\n4. Perlunya budaya kepedulian lingkungan yang terkelola secara sistematis dan berkelanjutan (Green & Healthy School) yang didukung ekosistem digital terpadu.",
        implikasi: "1. Visi sekolah diperbarui dari 'Mewujudkan Insan Berimtaq, Beriptek dan Berbudaya Lingkungan' menjadi 'Terwujudnya Generasi Berimtaq, Berkarakter Tangguh, Unggul dalam IPTEK, Kolaboratif, dan Berbudaya Lingkungan' agar menampung aspirasi karakter tangguh dan kolaborasi multipihak.\n2. Misi sekolah diselaraskan menjadi 6 misi komprehensif yang memuat pembiasaan keagamaan/akhlak, pembentukan karakter tangguh, pembelajaran berbasis IPTEK & berpikir kritis, budaya kolaboratif tripusat pendidikan, literasi-kemandirian, serta budaya peduli lingkungan berkelanjutan.\n3. Tujuan sekolah dirumuskan secara terukur dalam jangka panjang, jangka menengah, dan jangka pendek yang memadukan capaian akademis, karakter, kompetensi digital, dan kemitraan strategis."
      }
    ],
    bagian4: {
      pertanyaan1: "Aspirasi yang paling dominan muncul dari seluruh kelompok warga sekolah adalah kebutuhan akan pembelajaran yang menarik, bermakna, dan berbasis teknologi digital (IPTEK/Deep Learning), penguatan karakter santun dan tangguh di tengah pengaruh gawai, serta peningkatan sarana prasarana sekolah (kebersihan lingkungan, sanitasi toilet, dan stabilitas akses internet).",
      pertanyaan2: "Aspirasi kelompok Guru dan Peserta Didik mengenai 'pembelajaran yang bervariasi, interaktif, berbasis proyek nyata (PjBL/PBL), melatih daya pikir kritis, kolaborasi antar siswa, dan integrasi literasi-numerasi digital' adalah poin yang paling relevan dan menjadi fondasi utama dalam mengimplementasikan Pembelajaran Mendalam (Deep Learning).",
      pertanyaan3: "Tantangan utama meliputi: (1) Menyelaraskan beragam perspektif dan kepentingan dari berbagai kelompok warga sekolah yang heterogen; (2) Keterbatasan waktu pertemuan tatap muka langsung dengan seluruh orang tua dan komite akibat kesibukan kerja; (3) Mendorong warga sekolah agar berani menyampaikan kritik dan kendala riil secara terbuka dan konstruktif tanpa rasa sungkan."
    },
    updatedAt: new Date().toISOString(),
    updatedBy: "Muhlas Fauzi, S.Pd., M.Pd"
  };

  const storagePath = `aspiration_mapping/lk05_${schoolId}.json`;
  const { error: uploadErr } = await supabase.storage
    .from("public_assets")
    .upload(storagePath, Buffer.from(JSON.stringify(lk05FinalData, null, 2)), {
      upsert: true,
      contentType: "application/json"
    });

  if (uploadErr) {
    console.error("Gagal mengunggah LK 05 ke storage:", uploadErr);
  } else {
    console.log(`✅ Dokumen LK 05 Berhasil disimpan ke Supabase Storage: [${storagePath}]!`);
  }
}

simulateAspirations().catch(console.error);
