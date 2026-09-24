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

async function simulateIntegrationLK07() {
  console.log("🚀 Menyusun dan Menyimpan Otomatisasi Dokumen LK 07 (Review, Finalisasi, dan Integrasi Visi Misi ke RKS/RKAS)...");

  // 1. Ambil Data Sekolah
  const { data: schools } = await supabase.from("schools").select("*").eq("code", "SMANSASIH").single();
  const schoolId = schools?.id || "fa36b070-0991-47bc-83a3-f383a6d8df3e";
  console.log("Sekolah:", schools?.name, "| ID:", schoolId);

  // 2. Baca Data Sumber Terpadu LK 05 dan LK 06
  const { data: f05 } = await supabase.storage
    .from("public_assets")
    .download(`aspiration_mapping/lk05_${schoolId}.json`);
  let lk05Data = null;
  if (f05) {
    lk05Data = JSON.parse(await f05.text());
    console.log("✓ Rujukan LK 05 (Pemetaan Aspirasi Warga Sekolah) berhasil dibaca.");
  }

  const { data: f06 } = await supabase.storage
    .from("public_assets")
    .download(`vision_mission/lk06_${schoolId}.json`);
  let lk06Data = null;
  if (f06) {
    lk06Data = JSON.parse(await f06.text());
    console.log("✓ Rujukan LK 06 (Perumusan Berbasis Supervisi RPP) berhasil dibaca.");
  }

  // 3. Susun Struktur Lengkap Dokumen LK 07 Berkesinambungan
  const lk07FinalData = {
    metadata: {
      nomorLK: "LK 07. Review, Finalisasi, Dan Integrasi Visi, Misi, dan Tujuan Satuan Pendidikan Dalam Perencanaan Satuan Pendidikan",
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
        rumusanSebelumnya: "“MEWUJUDKAN INSAN BERIMTAQ, BERIPTEK DAN BERBUDAYA LINGKUNGAN”",
        masukanWarga: "Warga sekolah (guru, siswa, orang tua, komite, tendik) mengusulkan agar visi memuat ketahanan karakter siswa (daya juang/tangguh), kemampuan kolaborasi abad 21, pembelajaran berbasis teknologi modern, dan lingkungan sekolah yang asri dan sehat.",
        perbaikan: "Memasukkan nilai 'BERKARAKTER TANGGUH' dan 'KOLABORATIF' serta menyempurnakan redaksional 'UNGGUL DALAM IPTEK' guna menyelaraskan dengan implementasi Pembelajaran Mendalam (Deep Learning).",
        rumusanFinal: "“TERWUJUDNYA GENERASI BERIMTAQ, BERKARAKTER TANGGUH, UNGGUL DALAM IPTEK, KOLABORATIF, DAN BERBUDAYA LINGKUNGAN.”"
      },
      {
        komponen: "Misi",
        rumusanSebelumnya: "1. Mewujudkan insan yang beriman dan bertaqwa dengan melaksanakan pembelajaran yang mengedepankan keimanan dan ketaqwaan melalui kegiatan Pembiasaan Pagi (Mengaji, Sholat dhuha berjamaah, Kegiatan Rohani Islam).\n2. Mewujudkan insan yang berkarakter sesuai dengan 8 Profil Lulusan melalui Kegiatan Pramuka\n3. Mewujudkan insan yang cerdas, terampil, santun dan cinta lingkungan hidup melalui kegiatan 5S (Senyum, Sapa, Salam, Santun, Sopan), dan Laskar Berseri\n4. Mengedepankan pendidikan budi pekerti dan meningkatkan jiwa nasionalisme yang kuat melalui kegiatan Pembiasaan Pagi yaitu menyanyikan lagu Indonesia Raya sebelum memulai Pembelajaran dan Kegiatan Upacara Bendera Setiap Hari Senin.\n5. Mewujudkan insan yang berbudaya membaca melalui kegiatan Pembiasaan Literasi Pagi sebelum Pembelajaran dimulai.\n6. Melaksanakan kegiatan belajar mengajar yang efektif dan efisien serta berbasis informasi dan teknologi dengan memanfaatkan Aplikasi Peduli Smansasih untuk Kegiatan Pembelajaran.",
        masukanWarga: "Guru memerlukan penguatan KBM mendalam dan media digital; siswa menginginkan pembelajaran interaktif dan sarana minat bakat; orang tua menginginkan pendidikan akhlak nyata dan bimbingan karir; komite mengusulkan kemitraan DUDI/masyarakat; tendik mengusulkan digitalisasi administrasi.",
        perbaikan: "Merekonstruksi butir-butir misi menjadi 6 pilar strategis yang mengintegrasikan pembiasaan moral/keagamaan, karakter tangguh-disiplin-nasionalis, pembelajaran efektif berbasis IPTEK & berpikir kritis, budaya kolaboratif tripusat pendidikan, literasi-kemandirian belajar, dan pelestarian lingkungan berkelanjutan.",
        rumusanFinal: "1. Menumbuhkan keimanan dan ketakwaan kepada Tuhan Yang Maha Esa serta akhlak mulia melalui pembiasaan keagamaan dan penguatan nilai moral dalam kehidupan sehari-hari;\n2. Membentuk karakter peserta didik yang tangguh, mandiri, disiplin, santun, bertanggung jawab, dan berjiwa nasionalis melalui budaya sekolah serta kegiatan intrakurikuler, kokurikuler, dan ekstrakurikuler;\n3. Menyelenggarakan pembelajaran yang efektif, kreatif, inovatif, dan berbasis ilmu pengetahuan dan teknologi untuk mengembangkan kemampuan berpikir kritis, kreativitas, literasi, keterampilan, serta prestasi peserta didik;\n4. Mengembangkan budaya kolaboratif dan komunikatif melalui pembelajaran, kegiatan sekolah, pengembangan minat dan bakat, serta kerja sama dengan orang tua, masyarakat, dan berbagai pemangku kepentingan;\n5. Menumbuhkan budaya literasi dan kecakapan hidup melalui pembiasaan membaca, pengembangan potensi peserta didik, serta penguatan kemampuan untuk belajar dan berkembang secara mandiri;\n6. Membangun budaya peduli dan berbudaya lingkungan melalui pembiasaan hidup bersih dan sehat, kegiatan pelestarian lingkungan, serta pengelolaan lingkungan sekolah secara berkelanjutan."
      },
      {
        komponen: "Tujuan",
        rumusanSebelumnya: "Tujuan lama terdiri atas 3 butir tujuan jangka panjang, 18 butir tujuan jangka menengah yang belum terstruktur secara sistematis, dan 8 butir tujuan jangka pendek yang bersifat rutinitas seremonial.",
        masukanWarga: "Seluruh warga sekolah mengharapkan rumusan tujuan yang terukur, berorientasi prestasi akademik/non-akademik, peningkatan lulusan ke PTN, ekosistem digital sekolah terpadu, dan sekolah hijau berbudaya lingkungan.",
        perbaikan: "Menata tujuan ke dalam 3 horizon terukur: Tujuan Jangka Panjang (8 butir), Tujuan Jangka Menengah (10 butir), dan Tujuan Jangka Pendek (10 butir) yang mengikat perencanaan operasional sekolah.",
        rumusanFinal: "A. Tujuan Jangka Panjang (4 Tahun):\n1. Menghasilkan lulusan yang beriman dan bertakwa kepada Tuhan Yang Maha Esa serta berakhlak mulia;\n2. Menghasilkan lulusan yang berkarakter tangguh, mandiri, disiplin, bertanggung jawab, santun, dan memiliki jiwa nasionalisme;\n3. Menghasilkan lulusan yang mampu berpikir kritis, kreatif, komunikatif, dan mampu memecahkan masalah secara efektif;\n4. Menghasilkan lulusan yang memiliki penguasaan ilmu pengetahuan, teknologi, literasi, dan keterampilan yang relevan dengan perkembangan zaman;\n5. Menghasilkan lulusan yang mampu berkolaborasi, menghargai keberagaman, dan berkontribusi positif dalam kehidupan bermasyarakat;\n6. Menghasilkan lulusan yang memiliki kebiasaan hidup sehat serta peduli terhadap kelestarian dan keberlanjutan lingkungan;\n7. Meningkatkan prestasi akademik dan nonakademik peserta didik sesuai dengan potensi, minat, dan bakatnya serta meningkatkan keberlanjutan pendidikan ke jenjang yang lebih tinggi;\n8. Mewujudkan ekosistem sekolah yang efektif, inovatif, adaptif, berbasis teknologi, berbudaya literasi, dan berorientasi pada peningkatan mutu secara berkelanjutan.\n\nB. Tujuan Jangka Menengah (2-3 Tahun):\n(10 butir sasaran mutu strategis mencakup pembiasaan keagamaan, karakter tangguh, KBM berpusat pada murid, ekosistem digital sekolah, penguatan 6 literasi dasar, kepemimpinan & kolaborasi, pembinaan minat bakat & prestasi, lingkungan sehat, kemitraan tripusat/DUDI, dan kompetensi PTK).\n\nC. Tujuan Jangka Pendek (1 Tahun):\n(10 butir target operasional tahunan mencakup pembiasaan rutin keagamaan, pembiasaan karakter terintegrasi, literasi rutin KBM, pembelajaran 4C & Deep Learning, pemanfaatan sistem digital, Jumat Sehat & Bersih, kepramukaan/ekskul, PHBN/PHBI, partisipasi prestasi lomba, dan aksi nyata pelestarian lingkungan)."
      }
    ],
    bagian2: [
      {
        komponen: "Visi",
        program: "Program Penguatan Profil Pelajar Pancasila & Pembelajaran Mendalam (Deep Learning)",
        kegiatan: "In-House Training (IHT) dan Workshop Desain Pembelajaran Mendalam Berbasis IPTEK dan Berkarakter Tangguh bagi Seluruh Guru",
        tujuanKegiatan: "Meningkatkan kompetensi pedagogik guru dalam menyusun modul ajar kontekstual yang mengasah daya nalar kritis, ketangguhan mental, dan pemanfaatan media digital.",
        kaitanPPB: "Menerapkan 3 prinsip Pembelajaran Mendalam (Berkesadaran, Bermakna, Menggembirakan) serta 3 pengalaman belajar (Memahami, Mengaplikasi, Merefleksi)."
      },
      {
        komponen: "Visi",
        program: "Program Ekosistem Digital & Smart School SMANSASIH",
        kegiatan: "Digitalisasi manajemen penilaian, integrasi LMS sekolah terpadu, dan peningkatan bandwidth jaringan internet antar ruang kelas",
        tujuanKegiatan: "Menyediakan infrastruktur teknologi yang andal untuk mendukung KBM berbasis digital dan kolaborasi daring siswa.",
        kaitanPPB: "Memfasilitasi siswa melakukan eksplorasi informasi mandiri dan kolaborasi kelompok berbasis IPTEK secara interaktif."
      },
      {
        komponen: "Misi",
        program: "Program Pembudayaan Karakter Tangguh, Religius, dan Budi Pekerti Luhur",
        kegiatan: "Gerakan Pembiasaan Sholat Dhuha/Dhuhur Berjamaah, Gerakan 5S Santun Berkarakter, dan Latihan Dasar Kepemimpinan Siswa (LDKS)",
        tujuanKegiatan: "Menumbuhkan keimanan, adab kesopanan, ketangguhan pribadi, disiplin, dan jiwa nasionalisme peserta didik secara konsisten.",
        kaitanPPB: "Membangun iklim sekolah yang aman, nyaman, dan berkesadaran moral tinggi sebagai fondasi pembelajaran efektif."
      },
      {
        komponen: "Misi",
        program: "Program Kemitraan Kolaboratif Tripusat Pendidikan & DUDI",
        kegiatan: "Pembentukan Paguyuban Orang Tua Kelas, Program Praktisi Mengajar/Guru Tamu dari DUDI dan Perguruan Tinggi, serta Kelas Inspirasi Karir",
        tujuanKegiatan: "Memperkuat sinergi sekolah dengan orang tua dan dunia industri guna memperkaya wawasan karir serta keterampilan hidup siswa.",
        kaitanPPB: "Menghadirkan pembelajaran bermakna (meaningful learning) yang terhubung langsung dengan konteks dunia kerja nyata."
      },
      {
        komponen: "Misi",
        program: "Program Sekolah Hijau, Sehat, dan Berbudaya Lingkungan Berkelanjutan (Adiwiyata)",
        kegiatan: "Gerakan Jumat Bersih dan Jumat Sehat, Pengelolaan Bank Sampah Sekolah, Pembuatan Biopori, dan Taman Literasi Ramah Lingkungan",
        tujuanKegiatan: "Mewujudkan lingkungan sekolah yang bersih, asri, sehat, dan menumbuhkan kepedulian ekologis seluruh warga sekolah.",
        kaitanPPB: "Memberikan pengalaman nyata mengaplikasikan dan merefleksikan nilai-nilai kepedulian lingkungan dalam kehidupan sehari-hari."
      },
      {
        komponen: "Tujuan",
        program: "Program Peningkatan Mutu Lulusan dan Bimbingan Sukses PTN / Karir",
        kegiatan: "Bimbingan Intensif SNBP/SNBT/Kedinasan, Tes Bakat Minat Psikologi Kelas X, serta Pembinaan Intensif Olimpiade Sains & Kejuaraan Olahraga/Seni",
        tujuanKegiatan: "Meningkatkan daya saing dan jumlah lulusan yang diterima di PTN favorit serta mencetak prestasi kejuaraan di tingkat kabupaten/provinsi.",
        kaitanPPB: "Mengasah kemampuan berpikir tingkat tinggi (HOTS), daya juang, dan ketangguhan bersaing (growth mindset)."
      },
      {
        komponen: "Tujuan",
        program: "Program Pengembangan Keprofesian Berkelanjutan (PKB) Pendidik dan Tenaga Kependidikan",
        kegiatan: "Pengaktifan Komunitas Belajar (Kombel) Guru mingguan, Supervisi Akademik Klinis Kepala Sekolah, dan Pelatihan Administrasi Digital Tendik",
        tujuanKegiatan: "Meningkatkan profesionalisme guru dan kualitas tata kelola administrasi layanan sekolah yang akuntabel dan modern.",
        kaitanPPB: "Memastikan proses KBM di setiap ruang kelas terlaksana sesuai standar mutu Pembelajaran Mendalam secara berkelanjutan."
      }
    ],
    bagian3: [
      {
        program: "1. Standar Proses & Pengembangan Kurikulum",
        kegiatan: "IHT & Workshop Perancangan Modul Ajar Pembelajaran Mendalam (Deep Learning) dan Asesmen Berdiferensiasi",
        indikatorKeberhasilan: "100% Guru menyusun Modul Ajar berbasis Pembelajaran Mendalam dan menerapkan asesmen diagnostik/formatif secara adaptif.",
        masukRKS: "Ya",
        masukRKAS: "Ya",
        keterangan: "Didanai melalui Dana BOS / RKAS (Honor narasumber, konsumsi workshop, penggandaan modul)."
      },
      {
        program: "2. Standar Sarana dan Prasarana",
        kegiatan: "Peningkatan Bandwidth Internet Sekolah, Pengadaan Proyektor Interaktif Kelas, dan Peremajaan Komputer Administrasi TU",
        indikatorKeberhasilan: "Seluruh ruang kelas terlayani akses WiFi stabil (>100 Mbps) dan peralatan TIK KBM/administrasi berfungsi prima.",
        masukRKS: "Ya",
        masukRKAS: "Ya",
        keterangan: "Dialokasikan pada belanja modal dan belanja pemeliharaan sarana TIK di RKAS."
      },
      {
        program: "3. Standar Kelulusan & Kesiswaan",
        kegiatan: "Program Bimbingan Intensif Sukses Masuk PTN/Kedinasan dan Pembinaan Ekstrakurikuler Minat Bakat Unggulan",
        indikatorKeberhasilan: "Peningkatan persentase siswa diterima di PTN minimal 25% dan diraihnya minimal 10 kejuaraan lomba tingkat kabupaten/provinsi.",
        masukRKS: "Ya",
        masukRKAS: "Ya",
        keterangan: "Didanai melalui pos kesiswaan RKAS (Peralatan ekskul, honor pelatih, akomodasi lomba)."
      },
      {
        program: "4. Standar Pengelolaan & Kemitraan",
        kegiatan: "Penguatan Forum Paguyuban Orang Tua Kelas, Kemitraan DUDI/Kampus, dan Sistem Informasi Manajemen Sekolah Terpadu",
        indikatorKeberhasilan: "Terbentuknya 100% paguyuban kelas aktif dan terlaksananya minimal 3 kesepakatan kerjasama (MoU) dengan mitra DUDI/Perguruan Tinggi.",
        masukRKS: "Ya",
        masukRKAS: "Ya",
        keterangan: "Masuk dalam RKS 4 tahunan dan pos operasional rapat/MoU di RKAS."
      },
      {
        program: "5. Standar Pendidik dan Tenaga Kependidikan",
        kegiatan: "Penguatan Komunitas Belajar (Kombel) Guru Mingguan dan Pelatihan Layanan Administrasi Digital bagi Tenaga Kependidikan",
        indikatorKeberhasilan: "Terlaksananya sharing praktik baik Kombel minimal 2 kali sebulan dan 100% arsip/persuratan dikelola secara digital.",
        masukRKS: "Ya",
        masukRKAS: "Ya",
        keterangan: "Didanai melalui pos pengembangan profesi PTK pada RKAS."
      },
      {
        program: "6. Standar Lingkungan & Budaya Sekolah",
        kegiatan: "Program Sekolah Adiwiyata Berkelanjutan, Pengadaan Sarana Sanitasi/Tempat Sampah Pilah, dan Agenda Rutin Jumat Bersih-Sehat",
        indikatorKeberhasilan: "Terwujudnya lingkungan sekolah yang hijau, asri, sanitasi bersih, dan diraihnya predikat Sekolah Adiwiyata.",
        masukRKS: "Ya",
        masukRKAS: "Ya",
        keterangan: "Masuk program kerja RKS dan pos belanja pemeliharaan lingkungan/kebersihan di RKAS."
      }
    ],
    bagian4: [
      {
        programPrioritas: "Peningkatan Kompetensi Pendidik dalam Implementasi Pembelajaran Mendalam (Deep Learning) dan Asesmen Digital",
        alasanPrioritas: "Pendidik adalah motor utama perubahan kualitas KBM. Tanpa pemahaman mendalam tentang prinsip pembelajaran aktif dan diferensiasi, transformasi visi misi baru tidak akan terwujud di ruang kelas.",
        dampakVisiMisi: "Secara langsung mewujudkan Visi 'Unggul dalam IPTEK & Karakter Tangguh', Misi ke-3 (pembelajaran efektif inovatif), serta Tujuan Jangka Panjang ke-3 & ke-4 (kemampuan berpikir kritis, literasi digital, dan kemandirian siswa)."
      },
      {
        programPrioritas: "Pengembangan Ekosistem Digital dan Pemenuhan Sarana TIK Ruang Kelas",
        alasanPrioritas: "Ketersediaan infrastruktur digital dan kestabilan akses internet merupakan prasyarat mutlak untuk menghadirkan media ajar interaktif, pembelajaran kolaboratif, serta asesmen formatif modern yang efisien.",
        dampakVisiMisi: "Mewujudkan Visi 'Unggul dalam IPTEK', Misi ke-3, serta Tujuan Jangka Menengah ke-4 (pengembangan ekosistem digital sekolah yang adaptif dan komprehensif)."
      },
      {
        programPrioritas: "Penguatan Karakter Tangguh, Religiusitas, dan Kemitraan Kolaboratif Tripusat Pendidikan (Sekolah, Orang Tua, dan Masyarakat)",
        alasanPrioritas: "Pembentukan karakter luhur dan daya juang siswa menghadapi era disrupsi memerlukan keselarasan pembiasaan antara lingkungan sekolah, bimbingan keluarga, dan dukungan tokoh masyarakat sekitar.",
        dampakVisiMisi: "Secara nyata mewujudkan Visi 'Generasi Berimtaq, Berkarakter Tangguh, dan Kolaboratif', Misi ke-1, 2, dan 4, serta Tujuan Jangka Menengah ke-1, 2, dan 9."
      }
    ],
    updatedAt: new Date().toISOString(),
    updatedBy: "Muhlas Fauzi, S.Pd., M.Pd"
  };

  // 4. Simpan ke Supabase Storage
  const storagePath = `vision_mission/lk07_${schoolId}.json`;
  const { error: uploadErr } = await supabase.storage
    .from("public_assets")
    .upload(storagePath, Buffer.from(JSON.stringify(lk07FinalData, null, 2)), {
      upsert: true,
      contentType: "application/json",
    });

  if (uploadErr) {
    console.error("❌ Gagal mengunggah LK 07 ke storage:", uploadErr);
  } else {
    console.log(`✅ Dokumen LK 07 Berhasil disimpan ke Supabase Storage: [${storagePath}]!`);
  }
}

simulateIntegrationLK07().catch(console.error);
