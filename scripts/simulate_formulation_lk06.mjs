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

async function simulateFormulationLK06() {
  console.log("🚀 Menyusun dan Menyimpan Otomatisasi Dokumen LK 06 (Perumusan Visi, Misi, dan Tujuan)...");

  // 1. Ambil Identitas Sekolah
  const { data: schools } = await supabase.from("schools").select("*").eq("code", "SMANSASIH").single();
  const schoolId = schools?.id || "fa36b070-0991-47bc-83a3-f383a6d8df3e";
  console.log("Sekolah:", schools?.name, "| ID:", schoolId);

  // 2. Baca Data LK 05 Sebelumnya dari Storage untuk Memastikan Kesinambungan Data
  const { data: lk05File } = await supabase.storage
    .from("public_assets")
    .download(`aspiration_mapping/lk05_${schoolId}.json`);

  let lk05Data = null;
  if (lk05File) {
    lk05Data = JSON.parse(await lk05File.text());
    console.log("✓ Data LK 05 Pemetaan Aspirasi berhasil terbaca sebagai rujukan kesinambungan.");
  }

  // 3. Baca Data Hasil Supervisi Telaah RPP dan Observasi Kelas
  const { data: rppList } = await supabase
    .from("lesson_plan_analyses")
    .select("id, teacher_name, subject, final_score, conclusion, status");
  console.log(`✓ Data Hasil Supervisi Telaah RPP terbaca: ${rppList?.length || 0} guru.`);

  // 4. Susun Struktur Lengkap Dokumen LK 06 Berkesinambungan
  const lk06FinalData = {
    metadata: {
      nomorLK: "LK 06. Perumusan Visi, Misi, dan Tujuan Satuan Pendidikan",
      namaPeserta: "Muhlas Fauzi, S.Pd., M.Pd",
      namaSekolah: "SMA Negeri 1 Sumberasih",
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
        komponen: "Visi",
        temuanRpp: "Berdasarkan hasil telaah 17 modul ajar/RPP guru dan observasi kelas, aspek pembiasaan keimanan dan kepedulian lingkungan telah muncul secara umum. Namun, muatan penumbuhan 'karakter tangguh' (resilience), kemampuan bernalar kritis, literasi digital berbasis IPTEK mutakhir, dan budaya kolaboratif antar siswa masih minim tercantum dalam skenario inti pembelajaran.",
        kesesuaianPPB: "Sebagian",
        catatan: "Rumusan visi lama belum mencantumkan pilar 'Karakter Tangguh' dan 'Kolaboratif', sehingga orientasi guru dalam merancang modul ajar belum sepenuhnya selaras dengan prinsip Pembelajaran Mendalam (Deep Learning) dan aspirasi warga sekolah (LK 05)."
      },
      {
        komponen: "Misi",
        temuanRpp: "Praktik pembelajaran sebagian besar masih berfokus pada ketuntasan materi kurikuler secara parsial. Skenario pembelajaran belum sepenuhnya mengintegrasikan 3 prinsip Pembelajaran Mendalam (Berkesadaran, Bermakna, Menggembirakan) dan 3 pengalaman belajar (Memahami, Mengaplikasi, Merefleksi). Kolaborasi dengan orang tua, masyarakat, dan DUDI belum termuat dalam rancangan pembelajaran.",
        kesesuaianPPB: "Sebagian",
        catatan: "Misi lama masih berorientasi pada kegiatan seremonial administratif (sholat dhuha, pramuka, 5S, lagu kebangsaan). Diperlukan rumusan misi baru yang menggerakkan inovasi pembelajaran mendalam berbasis IPTEK, kemitraan tripusat, literasi mandiri, dan pelestarian lingkungan berkelanjutan."
      },
      {
        komponen: "Tujuan",
        temuanRpp: "Tujuan pembelajaran pada sebagian RPP masih berorientasi pada capaian kognitif tingkat rendah (C1-C3) dan hafalan. Asesmen diagnostik, formatif adaptif berbasis digital, serta indikator pencapaian 6 literasi dasar dan keterampilan abad 21 (berpikir kritis, kreatif, komunikatif, kolaboratif) belum terukur secara eksplisit dan terstruktur.",
        kesesuaianPPB: "Sebagian",
        catatan: "Perlu penataan ulang tujuan sekolah ke dalam 3 horizon terukur (Jangka Panjang, Jangka Menengah, dan Jangka Pendek) yang secara konkret mengarahkan lulusan memiliki daya saing tinggi, literasi digital, kepedulian lingkungan, dan kesiapan studi lanjut/dunia kerja."
      }
    ],
    bagian2: [
      {
        komponen: "Visi",
        kesenjangan: "Visi lama ('Mewujudkan Insan Berimtaq, Beriptek dan Berbudaya Lingkungan') belum memuat nilai 'Karakter Tangguh' dan 'Kolaboratif', sehingga guru kurang terdorong merancang pembelajaran kolaboratif yang melatih daya juang dan ketahanan mental siswa menghadapi tantangan era digital.",
        dampak: "Siswa cenderung pasif dan mudah putus asa ketika menghadapi tugas pemecahan masalah (problem solving) tingkat tinggi; proses belajar berlangsung individualistik dan minim kolaborasi lintas disiplin."
      },
      {
        komponen: "Misi",
        kesenjangan: "Misi lama masih membatasi pembentukan karakter sebatas pada kegiatan Pramuka dan pembiasaan pagi seremonial, serta belum memayungi implementasi model pembelajaran inovatif berbasis IPTEK (PBL/PjBL), ekosistem digital sekolah, dan kemitraan kolaboratif tripusat pendidikan.",
        dampak: "Metode mengajar guru masih dominan ceramah satu arah; sarana TIK belum dioptimalkan sebagai media belajar mendalam; serta peran orang tua dan komite sekolah belum terintegrasi dalam mendukung capaian belajar siswa."
      },
      {
        komponen: "Tujuan",
        kesenjangan: "Tujuan lama belum merinci indikator ketercapaian ekosistem digital sekolah, pembelajaran berdiferensiasi, kecakapan 6 literasi dasar, serta pengelolaan lingkungan sekolah berkelanjutan secara terukur.",
        dampak: "Evaluasi ketercapaian mutu lulusan menjadi bias dan sulit diukur; program kerja sekolah dalam RKS/RKAS belum terkoneksi utuh dengan kebutuhan riil perbaikan mutu pembelajaran di kelas."
      }
    ],
    bagian3: [
      {
        komponen: "Visi",
        rumusanSaatIni: "“MEWUJUDKAN INSAN BERIMTAQ, BERIPTEK DAN BERBUDAYA LINGKUNGAN”",
        perbaikan: "Menambahkan klausul 'BERKARAKTER TANGGUH' dan 'KOLABORATIF' serta menyempurnakan redaksional 'UNGGUL DALAM IPTEK' guna mengakomodasi seluruh aspirasi warga sekolah (LK 05), tuntutan era digital, serta implementasi Pembelajaran Mendalam (Deep Learning).",
        rumusanBaru: "“TERWUJUDNYA GENERASI BERIMTAQ, BERKARAKTER TANGGUH, UNGGUL DALAM IPTEK, KOLABORATIF, DAN BERBUDAYA LINGKUNGAN.”"
      },
      {
        komponen: "Misi",
        rumusanSaatIni: "1. Mewujudkan insan yang beriman dan bertaqwa dengan melaksanakan pembelajaran yang mengedepankan keimanan dan ketaqwaan melalui kegiatan Pembiasaan Pagi (Mengaji, Sholat dhuha berjamaah, Kegiatan Rohani Islam).\n2. Mewujudkan insan yang berkarakter sesuai dengan 8 Profil Lulusan melalui Kegiatan Pramuka\n3. Mewujudkan insan yang cerdas, terampil, santun dan cinta lingkungan hidup melalui kegiatan 5S (Senyum, Sapa, Salam, Santun, Sopan), dan Laskar Berseri\n4. Mengedepankan pendidikan budi pekerti dan meningkatkan jiwa nasionalisme yang kuat melalui kegiatan Pembiasaan Pagi yaitu menyanyikan lagu Indonesia Raya sebelum memulai Pembelajaran dan Kegiatan Upacara Bendera Setiap Hari Senin.\n5. Mewujudkan insan yang berbudaya membaca melalui kegiatan Pembiasaan Literasi Pagi sebelum Pembelajaran dimulai.\n6. Melaksanakan kegiatan belajar mengajar yang efektif dan efisien serta berbasis informasi dan teknologi dengan memanfaatkan Aplikasi Peduli Smansasih untuk Kegiatan Pembelajaran.",
        perbaikan: "Merekonstruksi 6 butir misi dari yang sebelumnya bersifat seremonial dan parsial menjadi 6 pilar misi strategis, komprehensif, dan transformatif yang mengintegrasikan pembiasaan nilai moral, karakter tangguh-mandiri-disiplin-nasionalis, pembelajaran efektif berbasis IPTEK & berpikir kritis, budaya kolaboratif tripusat pendidikan, literasi-kemandirian belajar, dan budaya pelestarian lingkungan berkelanjutan.",
        rumusanBaru: "1. Menumbuhkan keimanan dan ketakwaan kepada Tuhan Yang Maha Esa serta akhlak mulia melalui pembiasaan keagamaan dan penguatan nilai moral dalam kehidupan sehari-hari;\n2. Membentuk karakter peserta didik yang tangguh, mandiri, disiplin, santun, bertanggung jawab, dan berjiwa nasionalis melalui budaya sekolah serta kegiatan intrakurikuler, kokurikuler, dan ekstrakurikuler;\n3. Menyelenggarakan pembelajaran yang efektif, kreatif, inovatif, dan berbasis ilmu pengetahuan dan teknologi untuk mengembangkan kemampuan berpikir kritis, kreativitas, literasi, keterampilan, serta prestasi peserta didik;\n4. Mengembangkan budaya kolaboratif dan komunikatif melalui pembelajaran, kegiatan sekolah, pengembangan minat dan bakat, serta kerja sama dengan orang tua, masyarakat, dan berbagai pemangku kepentingan;\n5. Menumbuhkan budaya literasi dan kecakapan hidup melalui pembiasaan membaca, pengembangan potensi peserta didik, serta penguatan kemampuan untuk belajar dan berkembang secara mandiri;\n6. Membangun budaya peduli dan berbudaya lingkungan melalui pembiasaan hidup bersih dan sehat, kegiatan pelestarian lingkungan, serta pengelolaan lingkungan sekolah secara berkelanjutan."
      },
      {
        komponen: "Tujuan",
        rumusanSaatIni: "A. Jangka Panjang: 3 butir (kualitas lulusan, profil pelajar pancasila, 6 literasi dasar).\nB. Jangka Menengah: 18 butir (campuran aspek operasional dan umum yang berulang).\nC. Jangka Pendek: 8 butir (fokus kegiatan rutin PPDB, yasinan, jumat bersih, persami).",
        perbaikan: "Menata dan merestrukturisasi tujuan ke dalam 3 horizon waktu yang selaras, terukur, dan hierarkis (Jangka Panjang 8 butir, Jangka Menengah 10 butir, dan Jangka Pendek 10 butir) yang menjamin ketercapaian lulusan berkarakter tangguh, berpikir kritis 4C, ekosistem digital sekolah terpadu, kemitraan DUDI/kampus, dan budaya pelestarian lingkungan hidup.",
        rumusanBaru: "A. Tujuan Jangka Panjang (4 Tahun):\n1. Menghasilkan lulusan yang beriman dan bertakwa kepada Tuhan Yang Maha Esa serta berakhlak mulia;\n2. Menghasilkan lulusan yang berkarakter tangguh, mandiri, disiplin, bertanggung jawab, santun, dan memiliki jiwa nasionalisme;\n3. Menghasilkan lulusan yang mampu berpikir kritis, kreatif, komunikatif, dan mampu memecahkan masalah secara efektif;\n4. Menghasilkan lulusan yang memiliki penguasaan ilmu pengetahuan, teknologi, literasi, dan keterampilan yang relevan dengan perkembangan zaman;\n5. Menghasilkan lulusan yang mampu berkolaborasi, menghargai keberagaman, dan berkontribusi positif dalam kehidupan bermasyarakat;\n6. Menghasilkan lulusan yang memiliki kebiasaan hidup sehat serta peduli terhadap kelestarian dan keberlanjutan lingkungan;\n7. Meningkatkan prestasi akademik dan nonakademik peserta didik sesuai dengan potensi, minat, dan bakatnya serta meningkatkan keberlanjutan pendidikan ke jenjang yang lebih tinggi;\n8. Mewujudkan ekosistem sekolah yang efektif, inovatif, adaptif, berbasis teknologi, berbudaya literasi, dan berorientasi pada peningkatan mutu secara berkelanjutan.\n\nB. Tujuan Jangka Menengah (2-3 Tahun):\n1. Meningkatkan kualitas pembiasaan keagamaan dan pembentukan akhlak mulia dalam kehidupan sekolah;\n2. Meningkatkan budaya sekolah yang membangun karakter tangguh, mandiri, disiplin, santun, bertanggung jawab, dan nasionalis;\n3. Meningkatkan kualitas pembelajaran yang berpusat pada peserta didik melalui pendekatan yang kreatif, inovatif, dan mendorong kemampuan berpikir kritis;\n4. Meningkatkan pemanfaatan teknologi digital dalam pembelajaran, asesmen, administrasi, dan layanan pendidikan melalui pengembangan ekosistem digital sekolah;\n5. Meningkatkan budaya literasi, numerasi, sains, digital, budaya dan kewargaan, serta literasi finansial peserta didik;\n6. Meningkatkan kemampuan peserta didik dalam berkomunikasi, bekerja sama, berorganisasi, dan mengembangkan kepemimpinan;\n7. Meningkatkan kegiatan pengembangan minat dan bakat melalui kegiatan ekstrakurikuler serta pembinaan prestasi akademik dan nonakademik;\n8. Meningkatkan budaya hidup bersih, sehat, aman, dan peduli lingkungan melalui kegiatan pembiasaan dan pengelolaan lingkungan sekolah secara berkelanjutan;\n9. Meningkatkan keterlibatan orang tua, komite, masyarakat, dunia kerja, perguruan tinggi, dan komunitas pendidikan dalam mendukung perkembangan peserta didik;\n10. Meningkatkan kompetensi dan kinerja kepala sekolah, guru, tenaga kependidikan, serta seluruh warga sekolah dalam mewujudkan layanan pendidikan yang bermutu.\n\nC. Tujuan Jangka Pendek (1 Tahun):\n1. Terlaksananya pembiasaan keagamaan secara konsisten sebelum kegiatan pembelajaran;\n2. Terlaksananya pembiasaan karakter dan budaya positif secara terintegrasi dalam pembelajaran dan kegiatan sekolah;\n3. Terlaksananya kegiatan literasi secara rutin sebelum pembelajaran;\n4. Terlaksananya kegiatan pembelajaran yang mengembangkan kemampuan berpikir kritis, kreativitas, komunikasi, kolaborasi, dan kemandirian peserta didik;\n5. Meningkatnya pemanfaatan teknologi digital dalam pembelajaran dan layanan pendidikan melalui aplikasi serta sistem digital sekolah;\n6. Terlaksananya kegiatan Jumat Sehat dan Jumat Bersih secara konsisten;\n7. Terlaksananya kegiatan kepramukaan, ekstrakurikuler, dan pengembangan minat serta bakat peserta didik;\n8. Terlaksananya kegiatan peringatan hari besar nasional dan keagamaan sebagai bagian dari penguatan karakter dan nasionalisme;\n9. Meningkatnya partisipasi peserta didik dalam kegiatan akademik dan nonakademik serta pencapaian prestasi sesuai potensi masing-masing;\n10. Terlaksananya kegiatan kepedulian dan pelestarian lingkungan sekolah secara berkelanjutan."
      }
    ],
    bagian4: {
      pertanyaan1: "Perubahan utama terletak pada pergeseran fokus dari pemenuhan administratif dan pembiasaan seremonial parsial menjadi penegasan eksplisit pada penumbuhan 'Karakter Tangguh', keunggulan berbasis 'IPTEK digital', serta budaya 'Kolaboratif' tripusat pendidikan (sekolah, orang tua, dan masyarakat) yang secara langsung menjiwai rancangan modul ajar dan proses Pembelajaran Mendalam (Deep Learning) di setiap kelas.",
      pertanyaan2: "Secara bertahap proses pembelajaran di kelas mulai terarah dan mendukung visi misi baru (fase transisi menuju adaptasi penuh). Para guru telah mulai menerapkan model pembelajaran aktif (PBL/PjBL) dan pembiasaan positif, namun masih memerlukan penguatan intensif pada aspek asesmen formatif berdiferensiasi, pemanfaatan ekosistem digital secara konsisten, serta penciptaan pengalaman belajar yang benar-benar berkesadaran, bermakna, dan menggembirakan.",
      pertanyaan3: "Langkah konkret selanjutnya yang akan dilakukan di sekolah meliputi:\n1. Melaksanakan diseminasi dan sosialisasi Visi, Misi, dan Tujuan Baru kepada seluruh stakeholder (Guru, Tendik, Siswa, Orang Tua, Komite, DUDI, dan Pengawas Sekolah);\n2. Mengadakan In-House Training (IHT) dan optimalisasi Komunitas Belajar (Kombel) Guru mengenai integrasi Pembelajaran Mendalam (Deep Learning) dan asesmen digital ke dalam Modul Ajar;\n3. Mengintegrasikan program prioritas visi, misi, dan tujuan baru ke dalam Kurikulum Operasional Satuan Pendidikan (KSP), Rencana Kerja Sekolah (RKS), serta Rencana Kegiatan dan Anggaran Sekolah (RKAS) (LK 07);\n4. Melakukan supervisi akademik klinis dan coaching berkala oleh Kepala Sekolah untuk mendampingi guru dalam merealisasikan visi misi baru di ruang kelas."
    },
    updatedAt: new Date().toISOString(),
    updatedBy: "Muhlas Fauzi, S.Pd., M.Pd"
  };

  // 5. Simpan ke Supabase Storage
  const storagePath = `vision_mission/lk06_${schoolId}.json`;
  const { error: uploadErr } = await supabase.storage
    .from("public_assets")
    .upload(storagePath, Buffer.from(JSON.stringify(lk06FinalData, null, 2)), {
      upsert: true,
      contentType: "application/json",
    });

  if (uploadErr) {
    console.error("❌ Gagal mengunggah LK 06 ke storage:", uploadErr);
  } else {
    console.log(`✅ Dokumen LK 06 Berhasil disimpan ke Supabase Storage: [${storagePath}]!`);
  }
}

simulateFormulationLK06().catch(console.error);
