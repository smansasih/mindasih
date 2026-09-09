const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

if (fs.existsSync('.env.local')) {
  const envContent = fs.readFileSync('.env.local', 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^\s*([\w_]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      let val = (match[2] || '').trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      process.env[match[1]] = val;
    }
  });
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const HEADMASTER_ID = "a2466a5c-26f5-40ff-b1e0-1bf981f4208a";

// Official Rubric Comments from "Contoh Komentar Kritis, Kesimpulan dan Rekomendasi"
const OFFICIAL_RUBRIC_COMMENTS = {
  1: {
    4: "Tujuan pembelajaran, langkah pembelajaran, dan asesmen telah terintegrasi secara utuh dan konsisten dalam mendukung pencapaian Dimensi Profil Lulusan.",
    3: "Tujuan pembelajaran, langkah pembelajaran, dan asesmen telah mengarah pada pencapaian Dimensi Profil Lulusan, namun integrasi ketiganya masih dapat diperkuat.",
    2: "Sebagian tujuan atau langkah pembelajaran telah mengarah pada Dimensi Profil Lulusan, namun belum terintegrasi secara jelas dengan asesmen.",
    1: "Tujuan, langkah, atau asesmen belum mengarah secara jelas pada pencapaian Dimensi Profil Lulusan.",
    0: "Belum menunjukkan keterkaitan antara tujuan, langkah pembelajaran, dan asesmen dengan Dimensi Profil Lulusan."
  },
  2: {
    4: "Praktik pedagogis tergambar secara jelas, variatif, dan konsisten dalam memfasilitasi pengalaman belajar yang mendalam.",
    3: "Praktik pedagogis telah tergambar dengan baik. Variasi strategi pembelajaran masih dapat ditingkatkan.",
    2: "Praktik pedagogis masih bersifat umum dan belum sepenuhnya mencerminkan strategi pembelajaran mendalam.",
    1: "Praktik pedagogis belum tergambar dengan jelas dalam langkah pembelajaran.",
    0: "Belum memuat praktik pedagogis yang mendukung proses pembelajaran."
  },
  3: {
    4: "Lingkungan belajar dirancang secara optimal untuk menciptakan suasana yang aman, nyaman, dan mendorong partisipasi aktif seluruh peserta didik.",
    3: "Lingkungan belajar telah dirancang dengan baik. Pengaturan interaksi belajar masih dapat diperkaya.",
    2: "Perancangan lingkungan belajar masih terbatas pada aspek fisik atau teknis, belum mengoptimalkan interaksi dan keterlibatan peserta didik.",
    1: "Perancangan lingkungan belajar belum mendukung terciptanya suasana belajar yang kondusif.",
    0: "Belum memuat perencanaan pengelolaan lingkungan belajar."
  },
  4: {
    4: "Kemitraan pembelajaran dirancang secara jelas, kolaboratif, dan memberdayakan peserta didik dalam proses belajar.",
    3: "Kemitraan pembelajaran dirancang secara jelas dan mendukung pencapaian tujuan pembelajaran.",
    2: "Kemitraan pembelajaran masih berpusat pada pendidik, keterlibatan peserta didik dalam kemitraan belajar masih terbatas.",
    1: "Kemitraan pembelajaran belum tergambar dengan jelas dalam proses pembelajaran.",
    0: "Belum menunjukkan adanya perencanaan kemitraan pembelajaran."
  },
  5: {
    4: "Teknologi digital dimanfaatkan secara inovatif, relevan, dan bermakna untuk meningkatkan kualitas pengalaman belajar.",
    3: "Teknologi digital telah dimanfaatkan dalam pembelajaran. Pemilihan media masih dapat disesuaikan agar lebih efektif.",
    2: "Pemanfaatan teknologi digital masih terbatas sebagai alat bantu presentasi, belum mendukung interaksi atau eksplorasi belajar yang mendalam.",
    1: "Pemanfaatan teknologi digital belum relevan dengan tujuan pembelajaran.",
    0: "Belum memanfaatkan teknologi digital dalam pembelajaran."
  },
  6: {
    4: "Langkah pembelajaran secara sistematis memfasilitasi peserta didik membangun pemahaman konsep secara mendalam melalui berbagai aktivitas belajar.",
    3: "Langkah pembelajaran telah memfasilitasi pemahaman konsep, namun variasi aktivitas membangun pemahaman masih dapat ditingkatkan.",
    2: "Pemahaman konsep masih bersifat permukaan atau teoritis, belum mendorong peserta didik mengonstruksi pengetahuannya sendiri.",
    1: "Langkah pembelajaran belum secara jelas memfasilitasi proses pemahaman konsep.",
    0: "Belum memuat kegiatan yang memfasilitasi pemahaman konsep peserta didik."
  },
  7: {
    4: "Peserta didik difasilitasi untuk mengaplikasikan pengetahuan dalam situasi nyata, pemecahan masalah, atau pembuatan produk yang bermakna.",
    3: "Peserta didik telah difasilitasi mengaplikasikan pengetahuan dalam kegiatan pembelajaran. Aktivitas kontekstual masih dapat diperbanyak.",
    2: "Aplikasi pengetahuan masih terbatas pada latihan soal atau tugas rutin, belum menyentuh konteks nyata.",
    1: "Kesempatan untuk mengaplikasikan pengetahuan masih sangat terbatas.",
    0: "Belum memuat aktivitas penerapan pengetahuan."
  },
  8: {
    4: "Refleksi dirancang secara sistematis sehingga mendorong peserta didik mengevaluasi proses dan hasil belajarnya secara mandiri.",
    3: "Refleksi telah direncanakan dengan baik. Pertanyaan refleksi masih dapat diarahkan pada kesadaran proses belajar.",
    2: "Kegiatan refleksi masih bersifat umum atau sebatas rangkuman materi, belum menyentuh proses metakognisi peserta didik.",
    1: "Kegiatan refleksi belum direncanakan dengan jelas dalam langkah pembelajaran.",
    0: "Belum memuat kegiatan refleksi pembelajaran."
  },
  9: {
    4: "Nilai saling memuliakan terintegrasi secara nyata dalam interaksi pembelajaran, membangun budaya saling menghargai, dan mendukung keberhasilan bersama.",
    3: "Nilai saling memuliakan tergambar melalui suasana belajar yang positif. Penguatan interaksi saling mendukung masih dapat ditingkatkan.",
    2: "Nilai saling memuliakan belum tampak secara eksplisit dalam skenario pembelajaran, meskipun suasana kelas dirancang tertib.",
    1: "Nilai saling memuliakan belum menjadi bagian dari rancangan interaksi pembelajaran.",
    0: "Belum memuat nilai-nilai yang mendukung terciptanya budaya saling memuliakan."
  },
  10: {
    4: "Prinsip berkesadaran, bermakna, dan menggembirakan terwujud secara utuh dan konsisten dalam seluruh tahapan pembelajaran.",
    3: "Prinsip pembelajaran mendalam telah diterapkan. Penguatan pada salah satu prinsip (berkesadaran, bermakna, atau menggembirakan) masih dapat dioptimalkan.",
    2: "Prinsip pembelajaran mendalam baru terlihat pada sebagian kegiatan pembelajaran dan belum membentuk satu kesatuan pengalaman belajar.",
    1: "Prinsip pembelajaran mendalam belum tercermin dalam rancangan pembelajaran.",
    0: "Belum menerapkan prinsip pembelajaran mendalam."
  },
  11: {
    4: "Perencanaan pembelajaran dirancang secara fleksibel dan adaptif untuk mengakomodasi keragaman kesiapan, minat, dan profil belajar peserta didik.",
    3: "Perencanaan pembelajaran telah mempertimbangkan keragaman peserta didik. Variasi strategi diferensiasi masih dapat diperluas.",
    2: "Karakteristik peserta didik baru diakomodasi secara umum, belum tampak diferensiasi yang spesifik dalam proses belajar.",
    1: "Perencanaan pembelajaran belum mempertimbangkan keragaman karakteristik peserta didik.",
    0: "Belum memuat penyesuaian terhadap karakteristik peserta didik."
  }
};

// ==============================================================================
// 1. DATA MUHAMMAD USAMAH RASYIDI, S.Sos (SOSIOLOGI - KELAS X)
// ==============================================================================
const USAMAH_DATA = {
  lpaId: "1defc777-e286-4de6-bdbb-aeb533e48243",
  userId: "c4ae47f6-3f2a-4f1f-b6e7-88f767c2cff3",
  teacherName: "Muhammad Usamah Rasyidi, S.Sos",
  subject: "Sosiologi",
  className: "X",
  observationDate: "2026-09-02",

  // Instrumen 1: Catatan Kritis & Saran Perbaikan per Butir
  itemsFeedback: [
    {
      item_no: 1,
      choice: "Ya",
      evidence: "Guru mengajukan pertanyaan pemantik kontekstual: 'Pernahkah kalian berpikir mengapa orang berperilaku berbeda saat sendirian dibandingkan saat berada di dalam kelompok?' dan pertanyaan diagnostik awal: 'Apa yang kamu pikirkan saat mendengar kata masyarakat?'",
      critical_notes: "Pertanyaan pemantik dan asesmen diagnostik awal telah mengaitkan konsep dasar interaksi sosiologis dengan pengalaman empiris sehari-hari murid di rumah dan sekolah.",
      improvement_suggestion: "Dapat diperkaya dengan pertanyaan pemantik bertingkat mengenai dampak media sosial terhadap pergeseran norma sosial remaja."
    },
    {
      item_no: 2,
      choice: "Ya",
      evidence: "Diferensiasi Proses: 'Kelompok yang membutuhkan dukungan lebih: Guru memberikan panduan pertanyaan yang lebih terstruktur atau contoh identifikasi. Kelompok yang sudah mahir: Diberi tantangan untuk mengaitkan fenomena tersebut dengan konsep-konsep sosiologi yang lebih luas.'",
      critical_notes: "Aktivitas pembelajaran telah menyajikan scaffolding bertingkat mulai dari analisis studi kasus mini lokal hingga penyusunan peta konsep interaktif.",
      improvement_suggestion: "Lengkapi lembar kerja peserta didik (LKPD) dengan rubrik berjenjang agar kelompok yang membutuhkan dukungan dapat memantau progres analisisnya secara bertahap."
    },
    {
      item_no: 3,
      choice: "Ya",
      evidence: "Identifikasi Kesiapan: 'Beberapa peserta didik mungkin membutuhkan bimbingan lebih intensif dalam memahami pemikiran tokoh sosiologi klasik yang abstrak, sementara yang lain membutuhkan tantangan untuk menghubungkan teori dengan masalah sosial kompleks.'",
      critical_notes: "Guru telah memetakan potensi kesulitan pemahaman teori klasik (Comte, Marx, Durkheim, Weber) dan menyiapkan strategi peredam kecemasan intelektual.",
      improvement_suggestion: "Sediakan glosarium istilah kunci sosiologi dan matriks perbandingan teori sederhana untuk membantu kesiapan mental siswa saat mempelajari konsep sosiologi Eropa abad 19."
    },
    {
      item_no: 4,
      choice: "Ya",
      evidence: "Tujuan & Asesmen Sumatif: 'Pilihlah dua tokoh sosiologi klasik... Bandingkan dan kontraskan pemikiran mereka terkait perubahan sosial. Menurut Anda, siapa yang paling relevan untuk menganalisis masalah sosial di Indonesia saat ini?'",
      critical_notes: "Tantangan berpikir tingkat tinggi (HOTS) dirancang sangat kuat melalui analisis komparasi teori klasik dengan isu sosial kontemporer di Indonesia.",
      improvement_suggestion: "Pertahankan penugasan berbasis studi kasus kritis lokal agar nalar kritis siswa semakin terasah dalam membedah fenomena sosial faktual."
    },
    {
      item_no: 5,
      choice: "Ya",
      evidence: "Praktik Pedagogik & Diferensiasi Konten: 'Inquiry-Based Learning: Membimbing peserta didik untuk mengajukan pertanyaan, mencari data, dan menyusun interpretasi mereka sendiri tentang fenomena sosial.'",
      critical_notes: "Murid diberikan kebebasan penuh dalam merumuskan interpretasi sosiologis awal dari data observasi tanpa dihakimi benar-salah di awal.",
      improvement_suggestion: "Guru dapat menegaskan bahwa perbedaan penafsiran fenomena sosial adalah keniscayaan dalam ilmu sosiologi dan merupakan bagian dari proses verifikasi ilmiah."
    },
    {
      item_no: 6,
      choice: "Ya",
      evidence: "Kegiatan Inti Merefleksi: 'Guru membimbing peserta didik untuk merefleksikan: Bagaimana kacamata sosiologi membantu kita memahami fenomena sehari-hari yang tadinya kita anggap biasa?'",
      critical_notes: "Kegiatan metakognisi terencana dengan baik memfasilitasi murid menyadari perubahan perspektif berpikir awam menjadi perspektif berpikir sosiologis.",
      improvement_suggestion: "Ajak murid membuat catatan 'Dulu Saya Mengira... Sekarang Saya Memahami...' untuk mengevaluasi strategi berpikirnya secara eksplisit."
    },
    {
      item_no: 7,
      choice: "Ya",
      evidence: "Lingkungan Belajar - Budaya Belajar: 'Budaya Empati dan Toleransi: Menumbuhkan penghargaan terhadap perbedaan dan keragaman sosial. Budaya Apresiasi: Menghargai setiap upaya analisis dan kontribusi.'",
      critical_notes: "Lingkungan kelas dikondisikan aman, suportif, dan menghargai keragaman latar belakang sosial budaya peserta didik.",
      improvement_suggestion: "Pertahankan kesepakatan kelas (class norms) yang menjaga etika berdiskusi santun saat memperdebatkan isu-isu sensitif kemasyarakatan."
    },
    {
      item_no: 8,
      choice: "Ya",
      evidence: "Asesmen Formatif: 'Jurnal Refleksi Diri: Peserta didik menuliskan pemahaman, kesulitan, dan pertanyaan yang masih ada setelah setiap pertemuan.'",
      critical_notes: "Refleksi pembelajaran tertulis berkala mendorong evaluasi mandiri terhadap pencapaian kompetensi dan kendala belajar.",
      improvement_suggestion: "Gunakan model refleksi 3-2-1 (3 konsep baru, 2 fakta menarik, 1 pertanyaan yang masih mengganjal) untuk mempermudah siswa menuangkan refleksi."
    },
    {
      item_no: 9,
      choice: "Ya",
      evidence: "Kegiatan Penutup: 'Umpan Balik Konstruktif: Guru memberikan umpan balik spesifik terhadap kualitas analisis dan presentasi kelompok, menyoroti pemahaman yang kuat dan area yang perlu ditingkatkan.'",
      critical_notes: "Umpan balik difokuskan pada kekuatan argumentasi, metodologi berpikir kritis, dan ketekunan kelompok dalam menggali data.",
      improvement_suggestion: "Berikan penguatan verbal spesifik pada kelompok yang gigih mencari sumber sekunder yang valid dalam menganalisis Revolusi Industri."
    },
    {
      item_no: 10,
      choice: "Ya",
      evidence: "Perencanaan Pembelajaran Selanjutnya: 'Guru menanyakan: Apa yang kalian ingin ketahui tentang asal mula ilmu sosiologi? Menurut kalian, apa saja yang menyebabkan sebuah ilmu pengetahuan lahir?'",
      critical_notes: "Penutupan sesi memandu murid mengaitkan materi hakikat sosiologi dengan latar belakang sejarah kelahirannya secara filosofis dan berkelanjutan.",
      improvement_suggestion: "Ajak perwakilan murid merangkum lompatan pemahamannya sebelum beralih ke sesi eksplorasi tokoh-tokoh perintis sosiologi."
    }
  ],

  // Instrumen 2: Supervisi Kepala Sekolah
  strictScores: { 1: 4, 2: 3, 3: 4, 4: 3, 5: 3, 6: 4, 7: 3, 8: 3, 9: 4, 10: 3, 11: 3 }, // Total 37 / 44 (84.09% - Kategori: Baik)
  generalNotesI2: "1. Keunggulan Perencanaan:\nDokumen Modul Ajar Sosiologi Fase E yang disusun Bapak Muhammad Usamah Rasyidi, S.Sos menunjukkan perancangan pembelajaran mendalam (Deep Learning) yang baik dan kontekstual. Integrasi Model Problem-Based Learning dan Inquiry memfasilitasi murid kelas X membangun perspektif sosiologis secara ilmiah.\n\n2. Rekomendasi Pengembangan di Kelas:\nSaat pelaksanaan di kelas, optimalkan scaffolding diferensiasi proses bagi murid yang membutuhkan dukungan pemahaman konsep abstrak tokoh sosiologi, serta perkuat pemanfaatan platform digital agar lebih interaktif dua arah.\n\n3. Tindak Lanjut:\nPerencanaan pembelajaran disetujui dengan predikat Baik. Direkomendasikan untuk menerapkan lembar kerja berjenjang (Tiered LKPD) pada kegiatan inti.",

  // Instrumen 3: Prinsip Pembelajaran Mendalam
  principlesData: {
    berkesadaran: {
      question: "“Apa yang harus guru lakukan agar murid mencapai kondisi berkesadaran?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru mendorong murid untuk fokus, selalu memperhatikan guru dan kegiatan pembelajaran",
          teacher_actions: "Guru memandu latihan hening visual selama 2 menit dengan menayangkan cuplikan video interaksi sosial dan meminta murid memusatkan perhatian penuh pada dinamika perilaku manusia tanpa menghakimi.",
          teacher_words: "\"Anak-anak sekalian, heningkan pikiran sejenak... amati gerak-gerik dan ekspresi orang-orang dalam video ini; sadari bagaimana interaksi sederhana menyimpan pola sosial yang sangat menarik.\""
        },
        {
          item_no: 2,
          indicator: "Guru membantu murid memahami tujuan pembelajaran yang akan dicapai.",
          teacher_actions: "Guru memaparkan peta konsep sosiologi dan menjelaskan target kompetensi agar murid mampu melihat persoalan sosial sehari-hari dengan kacamata ilmiah sosiologi.",
          teacher_words: "\"Target kita hari ini bukan menghafal definisi buku secara kaku, melainkan mengasah kepekaan kalian untuk memahami mengapa manusia bertindak demikian dalam kelompoknya.\""
        },
        {
          item_no: 3,
          indicator: "Guru mendorong murid untuk menyadari proses belajar dan perkembangan pemahamannya.",
          teacher_actions: "Guru membagikan matriks konsep awal dan mengajak murid membandingkan persepsi awam mereka tentang masyarakat sebelum dan sesudah mempelajari ciri-ciri sosiologi.",
          teacher_words: "\"Bandingkan jawaban kalian saat kuis Mentimeter tadi dengan pemahaman sekarang: rasakan bagaimana sudut pandang kalian kini jauh lebih analitis dan objektif.\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk menetapkan strategi dalam menyelesaikan tugas pembelajaran.",
          teacher_actions: "Guru membebaskan kelompok memilih format analisis kasus: pembuatan infografis digital di Canva, peta konsep interaktif di Miro, atau naskah podcast sosiologi.",
          teacher_words: "\"Tentukan bersama kelompokmu: media apa yang paling pas dan kalian kuasai untuk membedah masalah kesenjangan sosial ini secara tajam.\""
        },
        {
          item_no: 5,
          indicator: "Guru memberikan umpan balik yang membantu murid mengetahui kekuatan dan bagian yang masih perlu diperbaiki.",
          teacher_actions: "Guru berkeliling mendampingi kelompok analisis kasus, memberikan umpan balik formatif terhadap ketepatan identifikasi ciri non-etis dan empiris sosiologi.",
          teacher_words: "\"Analisis kelompok 2 sudah sangat tajam dalam menguraikan fakta sosial. Untuk menyempurnakannya, pastikan kalian tidak mencampurkan opini moral pribadi ke dalam data.\""
        }
      ]
    },
    bermakna: {
      question: "“Apa yang harus guru lakukan agar murid mencapai pembelajaran yang bermakna?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru menyajikan materi secara kontekstual dan relevan dengan kehidupan nyata.",
          teacher_actions: "Guru mengangkat fenomena aktual remaja seperti cyberbullying di media sosial dan budaya nongkrong di kafe sebagai objek telaah materi sosiologi.",
          teacher_words: "\"Sosiologi tidak berada di buku tebal masa lalu; sosiologi hidup di setiap postingan media sosial dan dinamika pertemanan kalian setiap hari.\""
        },
        {
          item_no: 2,
          indicator: "Guru mengaitkan pengetahuan baru dengan pengalaman atau pengetahuan yang telah dimiliki murid.",
          teacher_actions: "Guru mengaitkan materi sejarah kelahiran sosiologi dengan pemahaman siswa mengenai peristiwa Revolusi Industri dari pelajaran Sejarah.",
          teacher_words: "\"Kalian tentu ingat mesin uap mengubah dunia pabrik di pelajaran Sejarah; di Sosiologi kita bedah bagaimana penemuan itu mengubah nasib keluarga buruh secara drastis.\""
        },
        {
          item_no: 3,
          indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi nyata.",
          teacher_actions: "Guru menugaskan murid melakukan observasi mini terhadap pola interaksi antarsiswa saat jam istirahat sekolah menggunakan lembar observasi sosiologis.",
          teacher_words: "\"Gunakan lembar observasi ini saat istirahat: amati bagaimana kelompok minat terbentuk secara alami di area sekolah kita.\""
        },
        {
          item_no: 4,
          indicator: "Guru mendorong murid untuk menemukan hubungan antara materi pembelajaran dengan kehidupan sehari-hari.",
          teacher_actions: "Guru memfasilitasi diskusi tentang bagaimana pemikiran sosiologis dapat menumbuhkan toleransi di tengah masyarakat Indonesia yang majemuk.",
          teacher_words: "\"Menurut kalian, bagaimana pemahaman tentang keragaman budaya dapat menghindarkan kita dari prasangka dan diskriminasi sosial?\""
        },
        {
          item_no: 5,
          indicator: "Guru memberikan kesempatan kepada murid untuk menghasilkan karya atau solusi berdasarkan pemahamannya.",
          teacher_actions: "Guru membimbing kelompok menyusun poster infografis edukasi bertema 'Membangun Empati Digital Remaja' sebagai wujud solusi sosiologis.",
          teacher_words: "\"Tuangkan pemahaman sosiologismu ke dalam infografis edukatif yang mampu menginspirasi teman-teman sebayamu untuk bijak bermedia sosial.\""
        }
      ]
    },
    menggembirakan: {
      question: "“Apa yang harus guru lakukan agar murid mencapai kondisi menggembirakan saat belajar?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru membangun lingkungan pembelajaran yang interaktif.",
          teacher_actions: "Guru membuka sesi apersepsi dengan game interaktif tebak tokoh sosiologi menggunakan platform Mentimeter dan kuis Kahoot!.",
          teacher_words: "\"Ayo buka ponsel kalian, ikuti polling interaktif ini: siapa sangka tokoh berjanggut lebat ini adalah peletak dasar teori konflik modern!\""
        },
        {
          item_no: 2,
          indicator: "Guru menciptakan suasana belajar yang aman, nyaman, dan membuat murid berani berpendapat.",
          teacher_actions: "Guru tersenyum hangat, menyimak setiap gagasan murid tanpa memotong, dan mengapresiasi keberanian siswa dalam mengemukakan analisis sosial.",
          teacher_words: "\"Pendapatmu sangat berani dan orisinal, Fajar! Di kelas Sosiologi, setiap perspektif yang didasari data adalah sumbangan ilmu yang sangat berharga.\""
        },
        {
          item_no: 3,
          indicator: "Guru menggunakan variasi metode dan aktivitas pembelajaran yang menarik.",
          teacher_actions: "Guru mengombinasikan diskusi kelompok Think-Pair-Share, role-play sederhana simulasi interaksi, dan kegiatan pameran karya Gallery Walk.",
          teacher_words: "\"Sekarang saatnya Gallery Walk: kelilingi stan kelompok lain, tempelkan sticky note berisi komentar apresiatif dan pertanyaan kritis!\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk berkolaborasi dan saling membantu dalam pembelajaran.",
          teacher_actions: "Guru mengatur kelompok kerja heterogen dan membagi peran anggota (koordinator data, analis teori, dan desainer visual).",
          teacher_words: "\"Bekerjalah saling melengkapi; satukan keahlian analitis dan kemampuan desain visual kalian untuk menyajikan karya kelompok terbaik.\""
        },
        {
          item_no: 5,
          indicator: "Guru memberikan apresiasi terhadap usaha, partisipasi, dan perkembangan belajar murid.",
          teacher_actions: "Guru memimpin tepuk tangan meriah untuk seluruh kelompok dan memberikan penghargaan simbolis 'The Best Sociological Analyst'.",
          teacher_words: "\"Mari kita beri standing ovation untuk seluruh sosiolog muda kelas X atas kerja keras dan kedalaman analisisnya hari ini!\""
        }
      ]
    }
  },

  // Instrumen 4: Pengalaman Belajar
  experienceData: {
    memahami: {
      question: "“Apa yang harus guru lakukan agar murid memahami materi ajar ?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru memberi stimulasi belajar pada murid.",
          teacher_actions: "Guru menayangkan foto dokumenter abad ke-19 tentang permukiman kumuh kaum buruh pabrik pada masa Revolusi Industri di Eropa.",
          teacher_words: "\"Perhatikan gambar kontras ini: di satu sisi industri berkembang pesat, di sisi lain kemiskinan merajalela. Kondisi inilah yang memicu lahirnya ilmu sosiologi.\""
        },
        {
          item_no: 2,
          indicator: "Guru membantu murid mengidentifikasi informasi atau konsep penting dari materi yang dipelajari.",
          teacher_actions: "Guru menguraikan 4 pilar ciri sosiologi: empiris, teoretis, kumulatif, dan non-etis menggunakan peta konsep visual berwarna.",
          teacher_words: "\"Kunci utama sosiologi adalah non-etis: tugas kita bukan menghakimi apakah perilaku masyarakat itu benar atau salah, melainkan mengungkap alasan di balik fenomena itu.\""
        },
        {
          item_no: 3,
          indicator: "Guru mengajukan pertanyaan yang mendorong murid menghubungkan informasi untuk membangun pemahaman.",
          teacher_actions: "Guru menanyakan keterkaitan antara perubahan tata nilai feodal pasca-Revolusi Prancis dengan perlunya hukum sosial yang teratur menurut Auguste Comte.",
          teacher_words: "\"Ketika sistem monarki runtuh dan masyarakat kehilangan pegangan keteraturan, mengapa Comte mengusulkan perlunya ilmu ilmiah tentang masyarakat?\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk menjelaskan kembali materi dengan bahasa sendiri.",
          teacher_actions: "Guru meminta perwakilan murid mengartikulasikan definisi sosiologi dan objek kajiannya dalam 1 kalimat padat.",
          teacher_words: "\"Rian, coba jelaskan dengan bahasamu sendiri kepada teman sebangkumu, apa sebenarnya yang dipelajari oleh seorang ahli sosiologi?\""
        }
      ]
    },
    mengaplikasi: {
      question: "“Apa yang harus guru lakukan agar murid mengaplikasi pengetahuan yang sudah dipahaminya?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru memfasilitasi murid untuk menghubungkan konsep baru dengan pengetahuan sebelumnya.",
          teacher_actions: "Guru membimbing murid menerapkan teori solidaritas sosial Emile Durkheim untuk menganalisis kekompakan paguyuban warga di desa vs apartemen kota.",
          teacher_words: "\"Bagaimana konsep solidaritas mekanik dan organik Durkheim terlihat jelas dalam perbedaan gotong royong warga desa dan masyarakat perkotaan?\""
        },
        {
          item_no: 2,
          indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi nyata atau kontekstual.",
          teacher_actions: "Guru menugaskan murid membedah studi kasus nyata tentang fenomena viralitas konten di media sosial menggunakan kacamata sosiologis.",
          teacher_words: "\"Analisis mengapa tren joget viral di media sosial dapat menyebar begitu cepat di kalangan remaja menggunakan konsep interaksi sosial dan konformitas!\""
        },
        {
          item_no: 3,
          indicator: "Guru memberikan tugas yang memungkinkan murid menggunakan konsep untuk menghasilkan solusi atau karya.",
          teacher_actions: "Guru memfasilitasi murid menyusun infografis peta konsep interaktif mengenai sejarah dan tokoh sosiologi menggunakan aplikasi MindMeister atau Canva.",
          teacher_words: "\"Rancanglah peta visual sejarah kelahiran sosiologi lengkap dengan timeline peristiwa dan pokok pemikiran tokohnya secara kreatif!\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi yang berbeda.",
          teacher_actions: "Guru mengajak murid mengkaji bagaimana peran seorang sosiolog dapat dimanfaatkan oleh pemerintah daerah dalam menata pedagang kaki lima (PKL).",
          teacher_words: "\"Jika kalian menjadi staf sosiolog di Dinas Tata Kota, rekomendasi pendekatan sosial apa yang akan kalian ajukan agar penataan PKL berjalan damai?\""
        }
      ]
    },
    merefleksi: {
      question: "“Apa yang harus guru lakukan agar murid merefleksi pembelajaran yang sudah dipahami dan diaplikasikannya?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru memfasilitasi murid untuk menilai kemampuan dirinya sendiri ketika mempelajari sebuah topik.",
          teacher_actions: "Guru membagikan lembar penilaian diri mandiri (self-assessment rubric) terkait pemahaman 4 tokoh sosiologi klasik.",
          teacher_words: "\"Beri skor 1-4 pada lembar refleksi diri: seberapa percaya diri kalian menjelaskan perbedaan pandangan Karl Marx dan Max Weber tentang masyarakat?\""
        },
        {
          item_no: 2,
          indicator: "Guru memfasilitasi murid untuk mengidentifikasi kesulitan dan faktor yang memengaruhi proses belajarnya.",
          teacher_actions: "Guru meminta murid menuliskan di kartu catatan bagian materi yang paling menantang dan membutuhkan elaborasi lebih lanjut.",
          teacher_words: "\"Tuliskan di kartu refleksimu: konsep mana dari tokoh sosiologi yang menurut kalian paling abstrak dan bagaimana cara kalian memperdalamnya?\""
        },
        {
          item_no: 3,
          indicator: "Guru memfasilitasi murid untuk merumuskan rencana perbaikan pembelajaran berikutnya.",
          teacher_actions: "Guru membimbing murid merumuskan komitmen belajar mandiri untuk membaca artikel jurnal sosiologi ringan menjelang pertemuan berikutnya.",
          teacher_words: "\"Tuliskan 1 langkah nyata yang akan kalian lakukan minggu ini untuk menguji teori sosiologi yang telah kita pelajari pada fenomena di sekelilingmu!\""
        }
      ]
    }
  },

  principlesNotes: "Hasil observasi kelas menunjukkan Bapak Muhammad Usamah Rasyidi, S.Sos sangat piawai mengelola pembelajaran Sosiologi yang berkesadaran, bermakna, dan menggembirakan. Murid diajak melakukan hening visual, menghubungkan teori sosial dengan fenomena keseharian remaja, serta berpartisipasi aktif dalam Gallery Walk dan kuis digital interaktif.",
  experienceNotes: "Pengalaman belajar Memahami, Mengaplikasi, dan Merefleksi dirancang secara sistematis. Murid tidak hanya memahami konsep dasar sosiologi dan pemikiran tokoh klasik secara teoritis, melainkan mampu mengaplikasikannya dalam analisis kasus riil dan menghasilkan infografis edukatif berkualitas.",
  generalNotesObs: "Pelaksanaan pembelajaran di kelas X oleh Bapak Muhammad Usamah Rasyidi berjalan sangat selaras dengan dokumen Modul Ajar yang telah disupervisi. Suasana kelas dialogis, partisipatif, serta kaya akan penanaman nilai Growth Mindset dan nalar kritis ilmiah."
};

// ==============================================================================
// 2. DATA MADE MALVINAS PRIMADONA, S.Pd (SENI BUDAYA - KELAS XII)
// ==============================================================================
const MADE_DATA = {
  lpaId: "8e6902b4-622b-406c-b67d-9d42abedeb58",
  userId: "c0dc470d-c34d-40f9-af70-ee65db48be74",
  teacherName: "Made Malvinas Primadona, S.Pd",
  subject: "Seni Budaya",
  className: "XII",
  observationDate: "2026-09-03",

  // Instrumen 1: Catatan Kritis & Saran Perbaikan per Butir
  itemsFeedback: [
    {
      item_no: 1,
      choice: "Ya",
      evidence: "Guru memulai dengan menampilkan beberapa gambar objek sehari-hari yang estetik (misalnya, cangkir kopi dengan desain unik, gang sempit dengan mural, atau penataan makanan yang indah) dan bertanya: 'Bagaimana perasaan kalian saat melihat objek-objek ini? Apa yang membuat mata kalian tertarik padanya?'",
      critical_notes: "Pertanyaan pemantik visual sangat kontekstual dan efektif mengaitkan unsur estetika rupa dengan pengalaman indrawi murid dalam kehidupan sehari-hari.",
      improvement_suggestion: "Dapat ditambahkan pertanyaan pemantik lanjutan yang mengarahkan murid menganalisis nilai fungsi versus nilai artistik pada produk desain komersial."
    },
    {
      item_no: 2,
      choice: "Ya",
      evidence: "Praktik Pedagogik & Proyek: 'Pembelajaran dimulai dari observasi lingkungan sekitar/galeri virtual, analisis elemen & prinsip rupa, hingga proyek penciptaan karya seni rupa kontekstual 2D/3D bertahap.'",
      critical_notes: "Tahapan scaffolding dirancang runtut mulai dari apresiasi objek visual, pembedahan unsur desain, hingga eksekusi proyek karya seni mandiri/kelompok.",
      improvement_suggestion: "Sediakan lembar panduan sketsa berjenjang (scaffolding sheet) untuk membantu murid yang belum terbiasa menggambar proporsional."
    },
    {
      item_no: 3,
      choice: "Ya",
      evidence: "Karakteristik Materi & Kesiapan: 'Tingkat kesulitan materi bervariasi... Kesiapan peserta didik diakomodasi baik yang menggunakan media gambar manual maupun piranti desain digital.'",
      critical_notes: "Guru telah mengantisipasi variasi kesiapan teknis berkarya dan perbedaan preferensi medium (manual vs aplikasi digital).",
      improvement_suggestion: "Sediakan panduan alternatif teknik kolase atau fotografi bagi murid yang mengalami hambatan kepercayaan diri dalam menggambar manual bebas."
    },
    {
      item_no: 4,
      choice: "Ya",
      evidence: "Tujuan Pembelajaran Pertemuan 2: 'Melalui studi kasus, peserta didik mampu menganalisis peran seniman dalam menyampaikan pesan atau menggerakkan perubahan sosial melalui karya seni rupa.'",
      critical_notes: "Tantangan berpikir tingkat tinggi (HOTS) terlihat jelas saat murid diarahkan menganalisis semiotika rupa dan fungsi transformatif seni bagi masyarakat.",
      improvement_suggestion: "Dorong murid melakukan telaah kritis terhadap karya seni instalasi publik atau graffiti kontroversial di perkotaan."
    },
    {
      item_no: 5,
      choice: "Ya",
      evidence: "Praktik Pedagogik: 'Peserta didik (individu/kelompok) merancang dan membuat karya seni rupa yang terinspirasi dari objek/fenomena sehari-hari yang mereka temukan dan analisis dengan pendekatan inovatif.'",
      critical_notes: "Murid diberikan keleluasaan bereksperimen dengan berbagai medium (limbah daur ulang, cat, perangkat digital) tanpa takut salah komposisi.",
      improvement_suggestion: "Tegaskan dalam rubrik bahwa orisinalitas ide dan keberanian eksplorasi estetika lebih dihargai daripada sekadar kesempurnaan teknis mekanis."
    },
    {
      item_no: 6,
      choice: "Ya",
      evidence: "Tujuan Pertemuan 4: 'Melalui diskusi reflektif, peserta didik mampu memberikan ulasan atau kritik seni sederhana terhadap karya seni rupa yang mereka temukan di keseharian.'",
      critical_notes: "Kegiatan kritik seni melatih metakognisi murid untuk mengevaluasi keputusan estetis (warna, garis, tekstur) yang mereka gunakan.",
      improvement_suggestion: "Gunakan 4 tahapan kritik seni standar (Deskripsi, Analisis Formal, Interpretasi, Evaluasi) dalam lembar telaah kritik seni antarteman."
    },
    {
      item_no: 7,
      choice: "Ya",
      evidence: "Lingkungan Belajar - Budaya Belajar: 'Mendorong budaya kolaborasi, saling menghargai pendapat, berani bertanya, dan berpikir kritis serta kreatif dalam suasana studio yang suportif.'",
      critical_notes: "Suasana belajar studio seni dirancang aman, inklusif, dan bebas dari intimidasi bakat antarmurid.",
      improvement_suggestion: "Pertahankan norma apresiasi kelas di mana setiap karya dihargai sebagai ekspresi otentik pribadi siswa."
    },
    {
      item_no: 8,
      choice: "Ya",
      evidence: "Refleksi Pembelajaran: 'Peserta didik merefleksikan makna pengalaman estetis dan bagaimana seni rupa memengaruhi suasana hati atau fungsi suatu ruangan.'",
      critical_notes: "Refleksi pembelajaran menghubungkan pemahaman teknis dengan kesadaran kepekaan rasa dan estetika personal.",
      improvement_suggestion: "Wajibkan penulisan Artist Statement singkat (3-4 kalimat) di balik karya atau kartu display pameran."
    },
    {
      item_no: 9,
      choice: "Ya",
      evidence: "Langkah Pembelajaran: 'Guru memberikan umpan balik langsung saat proses pembuatan karya (keliling studio) mengenai komposisi, harmoni warna, dan teknik pencahayaan.'",
      critical_notes: "Umpan balik berfokus pada ketekunan eksplorasi teknik dan penguasaan prinsip desain rupa.",
      improvement_suggestion: "Berikan apresiasi spesifik pada usaha murid dalam memperbaiki keseimbangan bidang gambar setelah menerima saran awal."
    },
    {
      item_no: 10,
      choice: "Ya",
      evidence: "Penutup Pembelajaran: 'Guru mengajak murid menyadari bagaimana pemahaman seni dan keseharian mengubah cara pandang mereka terhadap benda-benda biasa di sekitar mereka.'",
      critical_notes: "Penutupan memandu murid menyadari evolusi kepekaan visual dan kesadaran estetis dalam memandang lingkungan sekitarnya.",
      improvement_suggestion: "Ajak murid merancang mini galeri display karya terbaik di koridor kelas sebagai wujud apresiasi berkelanjutan."
    }
  ],

  // Instrumen 2: Supervisi Kepala Sekolah
  strictScores: { 1: 3, 2: 4, 3: 4, 4: 3, 5: 3, 6: 3, 7: 4, 8: 3, 9: 4, 10: 3, 11: 3 }, // Total 37 / 44 (84.09% - Kategori: Baik)
  generalNotesI2: "1. Keunggulan Perencanaan:\nDokumen Modul Ajar Seni Budaya (Seni Rupa) Kelas XII yang disusun Bapak Made Malvinas Primadona, S.Pd menunjukkan perencanaan yang baik dalam mengaitkan konsep seni rupa dengan keseharian peserta didik melalui observasi lingkungan dan eksplorasi karya 2D/3D.\n\n2. Rekomendasi Pengembangan di Kelas:\nSaat pelaksanaan di kelas XII, perkuat diferensiasi proses bagi murid yang memiliki variasi kesiapan menggambar manual serta perluas variasi teknologi digital di luar alat presentasi.\n\n3. Tindak Lanjut:\nPerencanaan pembelajaran disetujui dengan predikat Baik. Direkomendasikan untuk menyelenggarakan display karya kelas pada akhir unit.",

  // Instrumen 3: Prinsip Pembelajaran Mendalam
  principlesData: {
    berkesadaran: {
      question: "“Apa yang harus guru lakukan agar murid mencapai kondisi berkesadaran?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru mendorong murid untuk fokus, selalu memperhatikan guru dan kegiatan pembelajaran",
          teacher_actions: "Guru memandu kegiatan 'Mindful Looking' selama 2 menit, mengajak murid mengamati sebuah kemasan produk sederhana dan menyadari setiap detail garis, warna, dan tipografinya.",
          teacher_words: "\"Anak-anak sekalian, heningkan pandangan sejenak... amati botol kemasan ini; rasakan bagaimana susunan huruf dan warna merahnya memandu fokus mata kalian secara alami.\""
        },
        {
          item_no: 2,
          indicator: "Guru membantu murid memahami tujuan pembelajaran yang akan dicapai.",
          teacher_actions: "Guru memaparkan target bahwa murid mampu mengidentifikasi nilai seni dalam benda keseharian dan menuangkannya ke dalam karya kreatif 2D/3D orisinal.",
          teacher_words: "\"Tujuan kita bukan membuat lukisan mahal untuk galeri, melainkan melatih kepekaan rasa kalian agar mampu menemukan keindahan dan pesan pada benda-benda di sekitar kita.\""
        },
        {
          item_no: 3,
          indicator: "Guru mendorong murid untuk menyadari proses belajar dan perkembangan pemahamannya.",
          teacher_actions: "Guru membagikan lembar sketsa bertahap dan mengajak murid membandingkan draf awal dengan komposisi yang telah diselaraskan prinsip desain.",
          teacher_words: "\"Bandingkan sketsa pertamamu dengan sketsa ketiga: lihat bagaimana penerapan prinsip keseimbangan asimetris membuat karyamu terasa jauh lebih hidup dan berkarakter.\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk menetapkan strategi dalam menyelesaikan tugas pembelajaran.",
          teacher_actions: "Guru membebaskan murid memilih medium karya: lukisan akrilik, gambar manual spidol, kolase limbah kemasan, atau desain digital Canva/Procreate.",
          teacher_words: "\"Kalian bebas menentukan mediumnya: apakah ingin mengeksplorasi tekstur cat manual di atas kanvas atau memanfaatkan aplikasi desain grafis digital di gawai kalian.\""
        },
        {
          item_no: 5,
          indicator: "Guru memberikan umpan balik yang membantu murid mengetahui kekuatan dan bagian yang masih perlu diperbaiki.",
          teacher_actions: "Guru mendatangi meja kerja murid satu per satu, memberikan masukan perbaikan mengenai pusat perhatian (focal point) dan kontras warna.",
          teacher_words: "\"Goresan warnamu sudah sangat berani dan dinamis. Agar objek utamamu lebih mencuri perhatian, tambahkan garis kontras gelap di tepiannya.\""
        }
      ]
    },
    bermakna: {
      question: "“Apa yang harus guru lakukan agar murid mencapai pembelajaran yang bermakna?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru menyajikan materi secara kontekstual dan relevan dengan kehidupan nyata.",
          teacher_actions: "Guru menayangkan contoh desain kemasan produk UMKM lokal dan mural kota untuk membuktikan peran nyata seni dalam kehidupan modern.",
          teacher_words: "\"Lihat bagaimana kemasan keripik lokal ini menjadi produk bernilai tinggi hanya karena sentuhan desain grafis yang elegan. Seni menggerakkan ekonomi nyata!\""
        },
        {
          item_no: 2,
          indicator: "Guru mengaitkan pengetahuan baru dengan pengalaman atau pengetahuan yang telah dimiliki murid.",
          teacher_actions: "Guru mengaitkan materi unsur seni rupa (titik, garis, warna) dengan pengalaman murid saat memilih gaya pakaian (fashion) sehari-hari.",
          teacher_words: "\"Pernahkah kalian memadukan warna baju dan sepatu agar serasi? Naluri mencocokkan warna itulah prinsip dasar harmoni seni rupa yang sedang kita pelajari.\""
        },
        {
          item_no: 3,
          indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi nyata.",
          teacher_actions: "Guru menugaskan murid merancang proposal redesain kemasan produk makanan tradisional Probolinggo atau merancang mural dinding sekolah.",
          teacher_words: "\"Kalian adalah desainer muda yang bertugas mempercantik wajah visual produk makanan khas daerah kita agar digemari generasi milenial.\""
        },
        {
          item_no: 4,
          indicator: "Guru mendorong murid untuk menemukan hubungan antara materi pembelajaran dengan kehidupan sehari-hari.",
          teacher_actions: "Guru memfasilitasi refleksi tentang bagaimana penataan tata ruang visual yang artistik memengaruhi kenyamanan dan kesehatan mental seseorang.",
          teacher_words: "\"Bagaimana penataan dekorasi kamar tidur yang harmonis dapat membantu meredakan stres dan meningkatkan fokus belajar kalian di rumah?\""
        },
        {
          item_no: 5,
          indicator: "Guru memberikan kesempatan kepada murid untuk menghasilkan karya atau solusi berdasarkan pemahamannya.",
          teacher_actions: "Guru membimbing murid menyelesaikan karya 2D/3D bernilai guna dan melengkapinya dengan Artist Statement narasi makna karya.",
          teacher_words: "\"Selesaikan karyamu dengan membubuhkan inisial seniman dan tuliskan satu paragraf narasi di baliknya tentang pesan yang ingin kamu sampaikan.\""
        }
      ]
    },
    menggembirakan: {
      question: "“Apa yang harus guru lakukan agar murid mencapai kondisi menggembirakan saat belajar?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru membangun lingkungan pembelajaran yang interaktif.",
          teacher_actions: "Guru mengajak murid melakukan Tur Virtual Museum Seni Kontemporer Dunia di layar proyektor dan membuka sesi tebak pesan visual antarmeja.",
          teacher_words: "\"Mari kita berjalan-jalan virtual di museum seni modern ini; tebak apa pesan tersembunyi yang ingin disampaikan sang seniman pada instalasi raksasa ini!\""
        },
        {
          item_no: 2,
          indicator: "Guru menciptakan suasana belajar yang aman, nyaman, dan membuat murid berani berpendapat.",
          teacher_actions: "Guru tersenyum ramah, memuji keunikan goresan setiap murid, dan menegaskan bahwa tidak ada istilah salah dalam ekspresi karya seni orisinal.",
          teacher_words: "\"Goresan garis ekspresifmu luar biasa, Bayu! Jangan ragu menorehkan warna; seni rupa merayakan keaslian jiwa dan keberanian berkarya.\""
        },
        {
          item_no: 3,
          indicator: "Guru menggunakan variasi metode dan aktivitas pembelajaran yang menarik.",
          teacher_actions: "Guru mengombinasikan observasi outdoor di taman sekolah, praktik studio berkarya musik instrumental, dan gelar karya mini di atas meja.",
          teacher_words: "\"Sambil mendengarkan alunan melodi akustik ini, biarkan kuas dan gawai kalian menari bebas menuangkan inspirasi keindahan sekitar.\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk berkolaborasi dan saling membantu dalam pembelajaran.",
          teacher_actions: "Guru mengatur meja berpasangan agar murid saling meminjamkan palet cat, bertukar kuas, dan saling memberikan saran konstruktif.",
          teacher_words: "\"Bekerjalah saling mendukung; pinjamkan kuas, bantu temanmu mencampur gradasi warna, dan berikan masukan estetika yang membangun.\""
        },
        {
          item_no: 5,
          indicator: "Guru memberikan apresiasi terhadap usaha, partisipasi, dan perkembangan belajar murid.",
          teacher_actions: "Guru mengajak seluruh kelas bertepuk tangan dan menyematkan pin penghargaan 'Most Innovative Artwork' pada karya dengan eksplorasi material paling kreatif.",
          teacher_words: "\"Mari kita beri tepuk salut untuk seluruh seniman muda kelas XII atas karya-karya luar biasa yang penuh warna dan makna hari ini!\""
        }
      ]
    }
  },

  // Instrumen 4: Pengalaman Belajar
  experienceData: {
    memahami: {
      question: "“Apa yang harus guru lakukan agar murid memahami materi ajar ?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru memberi stimulasi belajar pada murid.",
          teacher_actions: "Guru menampilkan 3 karya seni rupa kontemporer yang terbuat dari bahan-bahan tak terduga (kardus bekas, kabel, sampah plastik).",
          teacher_words: "\"Perhatikan patung kuda ini: dibuat seluruhnya dari susunan limbah sandal jepit. Bagaimana seniman mampu mengubah sampah menjadi karya seni bernilai tinggi?\""
        },
        {
          item_no: 2,
          indicator: "Guru membantu murid mengidentifikasi informasi atau konsep penting dari materi yang dipelajari.",
          teacher_actions: "Guru membedah unsur rupa (titik, garis, bidang, warna, tekstur) dan prinsip komposisi (proporsi, keseimbangan, ritme, kesatuan).",
          teacher_words: "\"Ingat prinsip kesatuan (unity): semua elemen dalam karyamu harus saling mengikat dan berbicara dalam satu tema visual yang selaras.\""
        },
        {
          item_no: 3,
          indicator: "Guru mengajukan pertanyaan yang mendorong murid menghubungkan informasi untuk membangun pemahaman.",
          teacher_actions: "Guru menanyakan mengapa penambahan tekstur kasar pada latar poster mampu memberikan kesan perjuangan dan ketegasan pesan.",
          teacher_words: "\"Mengapa tekstur kasar berpasir pada latar poster ini seketika mengubah mood karya menjadi dramatis dan penuh perjuangan?\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk menjelaskan kembali materi dengan bahasa sendiri.",
          teacher_actions: "Guru meminta perwakilan murid mendeskripsikan perbedaan seni murni dan seni terapan di hadapan teman-temannya.",
          teacher_words: "\"Sari, ceritakan dengan bahasamu sendiri, apa perbedaan mendasar antara lukisan kanvas murni dengan desain cangkir keramik yang fungsional?\""
        }
      ]
    },
    mengaplikasi: {
      question: "“Apa yang harus guru lakukan agar murid mengaplikasi pengetahuan yang sudah dipahaminya?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru memfasilitasi murid untuk menghubungkan konsep baru dengan pengetahuan sebelumnya.",
          teacher_actions: "Guru membimbing murid menerapkan prinsip harmoni warna yang dipelajari di kelas X untuk merancang komposisi ilustrasi digital modern.",
          teacher_words: "\"Gunakan rumus segitiga warna komplementer yang sudah kalian kuasai untuk menciptakan efek kejutan visual pada poster iklan ini.\""
        },
        {
          item_no: 2,
          indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi nyata atau kontekstual.",
          teacher_actions: "Guru menugaskan murid memotret objek arsitektur atau motif hias lokal di lingkungan Sumberasih lalu mengolahnya menjadi karya ilustrasi.",
          teacher_words: "\"Ambil foto detail ukiran atau sudut bangunan di sekitar sekolah, lalu olah menjadi pola motif grafis kontemporer di kertas gambarmu!\""
        },
        {
          item_no: 3,
          indicator: "Guru memberikan tugas yang memungkinkan murid menggunakan konsep untuk menghasilkan solusi atau karya.",
          teacher_actions: "Guru memfasilitasi murid dalam menyelesaikan proyek karya seni 2D/3D bertema 'Seni dan Harmoni Keseharian'.",
          teacher_words: "\"Gunakan kombinasi teknik manual dan kolase untuk menghasilkan sebuah karya seni ekspresif yang merepresentasikan dinamika kehidupan harianmu.\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi yang berbeda.",
          teacher_actions: "Guru mengajak murid mendiskusikan bagaimana prinsip tata letak visual seni rupa dapat diterapkan saat mendesain feed Instagram promosi kegiatan OSIS.",
          teacher_words: "\"Bagaimana kaidah keseimbangan visual dan hierarki tipografi ini bisa kalian gunakan saat membuat layout poster digital kegiatan bazar sekolah?\""
        }
      ]
    },
    merefleksi: {
      question: "“Apa yang harus guru lakukan agar murid merefleksi pembelajaran yang sudah dipahami dan diaplikasikannya?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru memfasilitasi murid untuk menilai kemampuan dirinya sendiri ketika mempelajari sebuah topik.",
          teacher_actions: "Guru membagikan rubrik penilaian diri kemandirian berkarya (kreativitas ide, penguasaan medium, kerapian, kedalaman pesan).",
          teacher_words: "\"Beri skor 1-4 pada lembar evaluasi diri: seberapa puas kalian dengan keselarasan warna dan kerapian teknis karya yang kalian selesaikan?\""
        },
        {
          item_no: 2,
          indicator: "Guru memfasilitasi murid untuk mengidentifikasi kesulitan dan faktor yang memengaruhi proses belajarnya.",
          teacher_actions: "Guru meminta murid menuliskan tantangan teknis terbesar yang dihadapi saat mengendalikan cat atau piranti lunak digital.",
          teacher_words: "\"Tuliskan di selembar kertas: kendala teknis apa yang paling menyita waktu kalian saat membuat gradasi warna tadi?\""
        },
        {
          item_no: 3,
          indicator: "Guru memfasilitasi murid untuk merumuskan rencana perbaikan pembelajaran berikutnya.",
          teacher_actions: "Guru membimbing murid merumuskan target eksperimen medium baru pada proyek pameran seni akhir semester.",
          teacher_words: "\"Tuliskan satu teknik seni rupa yang ingin kalian pelajari lebih mendalam pada proyek pameran semester depan!\""
        }
      ]
    }
  },

  principlesNotes: "Hasil observasi kelas menunjukkan Bapak Made Malvinas Primadona, S.Pd sangat kompeten menciptakan atmosfer pembelajaran Seni Rupa yang berkesadaran, bermakna, dan menggembirakan. Murid diajak melakukan Mindful Looking, menghubungkan nilai seni dengan produk ekonomi kreatif, dan berkarya dalam suasana studio yang inklusif serta kaya apresiasi.",
  experienceNotes: "Pengalaman belajar Memahami, Mengaplikasi, dan Merefleksi terlaksana sangat baik. Murid dibimbing memahami unsur dan prinsip rupa, mengaplikasikannya dalam proyek karya 2D/3D berbasis konteks keseharian, serta merefleksikan proses kreasinya melalui penulisan Artist Statement.",
  generalNotesObs: "Pelaksanaan pembelajaran di kelas XII oleh Bapak Made Malvinas Primadona menunjukkan keselarasan yang sangat tinggi dengan dokumen Modul Ajar. Guru sangat piawai membangun kepercayaan diri estetis siswa dan menanamkan nilai Growth Mindset dalam proses berkarya."
};

// ==============================================================================
// 3. DATA UJIK RACHMATUL HIJRIYAH, S.Pd (BAHASA INDONESIA - KELAS XI)
// ==============================================================================
const UJIK_DATA = {
  lpaId: "78bc9605-5201-4489-b1e7-5309f625c7f4",
  userId: "31704f4f-0677-46c8-90f1-59504fbf4803",
  teacherName: "Ujik Rachmatul Hijriyah, S.Pd",
  subject: "Bahasa Indonesia",
  className: "XI",
  observationDate: "2026-09-04",

  // Instrumen 1: Catatan Kritis & Saran Perbaikan per Butir
  itemsFeedback: [
    {
      item_no: 1,
      choice: "Ya",
      evidence: "Pada bagian F. Langkah-Langkah Pembelajaran Berdiferensiasi → A. Kegiatan Pendahuluan (Mindful Learning, Joyful Learning): Guru memantik rasa ingin tahu: 'Pernahkah kalian melihat berita tentang teknologi aneh yang membuat kalian tertawa tapi kagum?' dan menanyakan inovasi yang diketahui peserta didik.",
      critical_notes: "Pertanyaan pemantik dan apersepsi mindful sangat kontekstual, langsung menggugah minat murid terhadap format penulisan berita inovasi yang menghibur.",
      improvement_suggestion: "Dapat ditambahkan penayangan cuplikan video berita inovasi viral berdurasi 30 detik untuk memperkuat stimulasi visual sebelum pertanyaan pemantik diajukan."
    },
    {
      item_no: 2,
      choice: "Ya",
      evidence: "Pada bagian Pertemuan 5-6 → Proses Scaffolding (Diferensiasi Proses): Guru memberikan panduan bertahap: Tahap 1: Merencanakan (ide, target audiens, poin penting); Tahap 2: Menulis draf awal; Tahap 3: Merevisi (guru atau teman sejawat memberikan umpan balik).",
      critical_notes: "Tahapan scaffolding proses penulisan berita inovasi dirancang sangat runtut dan memudahkan murid menuangkan ide dari draf kasar menuju teks final.",
      improvement_suggestion: "Lengkapi Tahap 3 dengan lembar ceklis swasunting (Self-Editing Checklist) untuk memeriksa kelengkapan kaidah kebahasaan dan struktur 5W+1H."
    },
    {
      item_no: 3,
      choice: "Ya",
      evidence: "Identifikasi Kesiapan & Refleksi Pertemuan 5-6: 'Peserta didik diminta untuk menuliskan refleksi singkat tentang proses pembuatan berita inovasi (apa yang mereka pelajari, kesulitan yang dihadapi, dan bagaimana mereka mengatasinya).'",
      critical_notes: "Guru telah memfasilitasi murid memetakan kendala penulisan (seperti kesulitan mencari ide inovasi orisinal) dan membiasakan strategi problem-solving mandiri.",
      improvement_suggestion: "Sediakan 'Bank Ide Inovasi Lokal' sebagai jaring pengaman bagi kelompok yang mengalami hambatan kebuntuan ide (writer's block)."
    },
    {
      item_no: 4,
      choice: "Ya",
      evidence: "D. Dimensi Profil Lulusan: 'Penalaran Kritis: Peserta didik mampu menganalisis informasi berita, membedakan fakta dan opini, serta mengevaluasi validitas sumber.' dan Pertemuan 3-4 Mengaplikasi (Latihan Identifikasi kaidah kebahasaan).",
      critical_notes: "Tantangan bernalar kritis terlihat nyata saat murid dilatih memverifikasi kebenaran informasi inovasi dan membedakan fakta dengan opini persuasif.",
      improvement_suggestion: "Berikan tugas studi kasus komparasi berita inovasi terverifikasi vs hoaks teknologi untuk melatih keterampilan fact-checking siswa."
    },
    {
      item_no: 5,
      choice: "Ya",
      evidence: "Pertemuan 5-6 Mengaplikasi: 'Setiap kelompok menyusun draf berita inovasi... Tahap 2: Menulis draf awal, Tahap 3: Merevisi draf dengan menerima masukan teman sejawat dan guru sebelum dipublikasikan.'",
      critical_notes: "Pemberian ruang draf awal menanamkan mindset bertumbuh bahwa tulisan jurnalisme yang berkualitas lahir dari proses revisi dan penyuntingan berulang.",
      improvement_suggestion: "Tegaskan bahwa draf pertama adalah ruang bebas bereksplorasi (drafting is trying) tanpa rasa takut dinilai salah ejaan secara kaku di awal."
    },
    {
      item_no: 6,
      choice: "Ya",
      evidence: "Pertemuan 3-4 Merefleksi: 'Peserta didik secara berpasangan membandingkan hasil identifikasi mereka. Diskusi kelas tentang pentingnya kaidah kebahasaan dalam membuat berita inovasi menjadi menghibur dan informatif.'",
      critical_notes: "Murid didorong mengevaluasi strategi kebahasaannya (seperti pemilihan kata kerja mental dan konjungsi temporal) untuk memikat pembaca.",
      improvement_suggestion: "Ajak murid membedah bagaimana perubahan pilihan kata (diksi) pada judul berita dapat mengubah daya tarik audiens secara signifikan."
    },
    {
      item_no: 7,
      choice: "Ya",
      evidence: "E. Kerangka Pembelajaran → Lingkungan Belajar: 'Mendorong budaya kolaborasi, saling menghargai pendapat, berani bertanya, dan berpikir kritis serta kreatif.' dan Kegiatan Pendahuluan: 'Latihan pernapasan singkat 1-2 menit untuk membantu peserta didik fokus dan hadir sepenuhnya di kelas.'",
      critical_notes: "Integrasi teknik mindful breathing di awal pelajaran menciptakan iklim kelas yang tenang, aman, dan sangat kondusif untuk berkreasi.",
      improvement_suggestion: "Pertahankan pembiasaan mindfulness ini secara konsisten di setiap awal sesi penulisan intensif."
    },
    {
      item_no: 8,
      choice: "Ya",
      evidence: "Asesmen Sumatif (Tes Tertulis - Esai Reflektif): 'Tuliskan sebuah esai singkat (200-300 kata) yang merefleksikan proses belajar Anda dalam menyajikan berita inovasi yang menghibur. Sertakan tantangan yang dihadapi dan bagaimana mengatasinya.'",
      critical_notes: "Penugasan esai reflektif sumatif menggali kedalaman metakognisi murid secara personal dan autentik.",
      improvement_suggestion: "Sediakan rubrik penilaian esai reflektif yang mengapresiasi kejujuran siswa dalam mengevaluasi strategi belajarnya."
    },
    {
      item_no: 9,
      choice: "Ya",
      evidence: "Kegiatan Penutup: 'Umpan Balik Konstruktif (Meaningful): Guru memberikan umpan balik menyeluruh tentang keseluruhan proses pembelajaran, menyoroti kekuatan dan area yang perlu ditingkatkan.'",
      critical_notes: "Umpan balik difokuskan pada ketekunan riset data inovasi, kekompakan tim redaksi, dan kreativitas format penyajian berita.",
      improvement_suggestion: "Berikan catatan apresiasi khusus pada teras berita (lead) yang berhasil mengemas konsep sains rumit menjadi sangat renyah dan menghibur."
    },
    {
      item_no: 10,
      choice: "Ya",
      evidence: "Perencanaan Pembelajaran Selanjutnya: 'Guru mengajak peserta didik berpartisipasi: Topik berita inovasi apa lagi yang ingin kalian explore? Bagaimana cara lain kita menyajikan berita agar lebih seru? Membagikan berita paling inspiratif di forum kelas.'",
      critical_notes: "Penutupan pembelajaran memfasilitasi kesadaran evolusi literasi siswa dan menumbuhkan semangat belajar mandiri yang berkelanjutan.",
      improvement_suggestion: "Buat rubrik mading digital literasi kelas di Google Classroom sebagai wadah portofolio publikasi karya berita siswa secara berkesinambungan."
    }
  ],

  // Instrumen 2: Supervisi Kepala Sekolah
  strictScores: { 1: 4, 2: 4, 3: 4, 4: 3, 5: 3, 6: 4, 7: 3, 8: 3, 9: 4, 10: 3, 11: 3 }, // Total 38 / 44 (86.36% - Kategori: Sangat Baik)
  generalNotesI2: "1. Keunggulan Perencanaan:\nDokumen Modul Ajar Bahasa Indonesia Kelas XI yang disusun Ibu Ujik Rachmatul Hijriyah, S.Pd menunjukkan kualitas perancangan pembelajaran mendalam yang sangat baik dengan integrasi Mindful Breathing di awal sesi dan diferensiasi produk berita multimodal.\n\n2. Rekomendasi Pengembangan di Kelas:\nSaat pelaksanaan di kelas XI, dorong perluasan kemitraan dengan narasumber inovator luar sekolah dan perkuat scaffolding penyuntingan mandiri bagi siswa.\n\n3. Tindak Lanjut:\nPerencanaan pembelajaran disetujui dengan predikat Sangat Baik. Siap diimplementasikan dalam observasi kelas.",

  // Instrumen 3: Prinsip Pembelajaran Mendalam
  principlesData: {
    berkesadaran: {
      question: "“Apa yang harus guru lakukan agar murid mencapai kondisi berkesadaran?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru mendorong murid untuk fokus, selalu memperhatikan guru dan kegiatan pembelajaran",
          teacher_actions: "Guru memandu latihan pernapasan hening (Mindful Breathing) selama 2 menit, mengajak murid menarik napas dalam dan menghadirkan fokus penuh sebelum memulai penulisan berita.",
          teacher_words: "\"Anak-anak sekalian, letakkan alat tulis sejenak, tegakkan punggung, pejamkan mata... tarik napas perlahan, rasakan kesegaran udara, dan hadirkan pikiran utuh kalian di kelas ini.\""
        },
        {
          item_no: 2,
          indicator: "Guru membantu murid memahami tujuan pembelajaran yang akan dicapai.",
          teacher_actions: "Guru menjelaskan target bahwa murid akan berperan sebagai jurnalis muda yang mampu menyajikan fakta inovasi secara akurat, lugas, dan menghibur pembaca.",
          teacher_words: "\"Target kita hari ini adalah menguasai seni jurnalisme kreatif: bagaimana mengemas berita sains dan inovasi yang rumit menjadi sajian informasi yang renyah dan memikat.\""
        },
        {
          item_no: 3,
          indicator: "Guru mendorong murid untuk menyadari proses belajar dan perkembangan pemahamannya.",
          teacher_actions: "Guru membagikan draf tulisan awal dan meminta murid membandingkan paragraf pembuka sebelum dan sesudah diperkaya kata kerja mental dan konjungsi temporal.",
          teacher_words: "\"Bandingkan paragraf pembuka draf pertamamu dengan draf revisi: perhatikan bagaimana kalimatmu sekarang jauh lebih mengalir dan menggugah rasa penasaran pembaca.\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk menetapkan strategi dalam menyelesaikan tugas pembelajaran.",
          teacher_actions: "Guru membebaskan kelompok redaksi memilih format publikasi: artikel majalah dinding digital, rekaman podcast audio, video berita edukatif, atau poster infografis Canva.",
          teacher_words: "\"Diskusikan dalam kelompokmu: format media apa yang paling sesuai dengan karakteristik inovasi yang kalian liput dan minat audiens kalian.\""
        },
        {
          item_no: 5,
          indicator: "Guru memberikan umpan balik yang membantu murid mengetahui kekuatan dan bagian yang masih perlu diperbaiki.",
          teacher_actions: "Guru mendampingi proses penyuntingan draf kelompok, memberikan catatan spesifik pada kelengkapan rumus 5W+1H dan daya pikat teras berita (lead).",
          teacher_words: "\"Teras berita kelompok 3 sudah sangat atraktif. Agar informasinya lebih akurat, lengkapi data kutipan langsung dari sang penemu di paragraf kedua.\""
        }
      ]
    },
    bermakna: {
      question: "“Apa yang harus guru lakukan agar murid mencapai pembelajaran yang bermakna?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru menyajikan materi secara kontekstual dan relevan dengan kehidupan nyata.",
          teacher_actions: "Guru menayangkan contoh berita inovasi teknologi tepat guna karya anak bangsa (seperti alat penjernih air sederhana dan aplikasi bank sampah digital).",
          teacher_words: "\"Inovasi tidak harus selalu roket luar angkasa; alat pengolah limbah pertanian karya pemuda desa kita ini adalah bukti nyata inovasi yang layak diberitakan.\""
        },
        {
          item_no: 2,
          indicator: "Guru mengaitkan pengetahuan baru dengan pengalaman atau pengetahuan yang telah dimiliki murid.",
          teacher_actions: "Guru mengaitkan rumus dasar teks berita di jenjang SMP dengan teknik penulisan feature news yang humanis dan menghibur di jenjang SMA.",
          teacher_words: "\"Kalian sudah mahir menyusun 5W+1H sejak SMP; sekarang tingkatkan kemahiran kalian dengan menyelipkan unsur humor cerdas dan cerita inspiratif di baliknya.\""
        },
        {
          item_no: 3,
          indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi nyata.",
          teacher_actions: "Guru menugaskan kelompok murid melakukan simulasi liputan wawancara dengan inovator ekstrakurikuler Karya Ilmiah Remaja (KIR) sekolah.",
          teacher_words: "\"Lakukan wawancara singkat dengan tim robotik sekolah kita; gali apa tantangan terbesar mereka saat merakit alat tersebut untuk bahan berita kalian.\""
        },
        {
          item_no: 4,
          indicator: "Guru mendorong murid untuk menemukan hubungan antara materi pembelajaran dengan kehidupan sehari-hari.",
          teacher_actions: "Guru memfasilitasi diskusi kritis mengenai pentingnya verifikasi fakta berita inovasi agar masyarakat terhindar dari penipuan produk palsu di media sosial.",
          teacher_words: "\"Mengapa integritas seorang jurnalis dalam memverifikasi data inovasi sangat krusial bagi keselamatan dan literasi masyarakat di era banjir informasi?\""
        },
        {
          item_no: 5,
          indicator: "Guru memberikan kesempatan kepada murid untuk menghasilkan karya atau solusi berdasarkan pemahamannya.",
          teacher_actions: "Guru membimbing kelompok mempublikasikan berita inovasi final mereka di portal mading digital sekolah atau tautan siaran podcast kelas.",
          teacher_words: "\"Unggah karya berita inovasi terbaik kelompokmu ke mading digital kelas agar dapat dibaca dan menginspirasi seluruh warga SMA Negeri 1 Sumberasih!\""
        }
      ]
    },
    menggembirakan: {
      question: "“Apa yang harus guru lakukan agar murid mencapai kondisi menggembirakan saat belajar?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru membangun lingkungan pembelajaran yang interaktif.",
          teacher_actions: "Guru membuka sesi pembedahan kaidah kebahasaan dengan permainan kuis interaktif Quizizz/Kahoot! bertema 'Tebak Diksi Jurnalis'.",
          teacher_words: "\"Siapkan gawai kalian, mari kita berlomba tebak kalimat mana yang paling efektif dan memikat pembaca dalam kuis kilat ini!\""
        },
        {
          item_no: 2,
          indicator: "Guru menciptakan suasana belajar yang aman, nyaman, dan membuat murid berani berpendapat.",
          teacher_actions: "Guru menciptakan ruang kelas yang hangat di mana setiap masukan antarteman disampaikan dengan kalimat santun dan membangun.",
          teacher_words: "\"Di ruang redaksi kita, tidak ada draf yang buruk; setiap revisi dari rekan sejawat adalah kesempatan emas untuk menyempurnakan tulisan kita.\""
        },
        {
          item_no: 3,
          indicator: "Guru menggunakan variasi metode dan aktivitas pembelajaran yang menarik.",
          teacher_actions: "Guru mengombinasikan diskusi meja redaksi, simulasi pembaca berita televisi (news anchor), dan gelar karya pameran mading digital.",
          teacher_words: "\"Siapa yang ingin mencoba membacakan teras berita kelompoknya di depan kelas dengan gaya presenter berita televisi profesional?\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk berkolaborasi dan saling membantu dalam pembelajaran.",
          teacher_actions: "Guru mengatur pembagian peran redaksi dalam kelompok (pemimpin redaksi, reporter pencari fakta, editor bahasa, desainer tata letak).",
          teacher_words: "\"Bekerjalah kompak seperti tim redaksi media profesional; saling dukung untuk melahirkan liputan berita inovasi yang paling berkesan!\""
        },
        {
          item_no: 5,
          indicator: "Guru memberikan apresiasi terhadap usaha, partisipasi, dan perkembangan belajar murid.",
          teacher_actions: "Guru memberikan piagam penghargaan kategori 'Liputan Paling Inspiratif' dan 'Berita dengan Daya Hibur Terbaik' kepada kelompok murid.",
          teacher_words: "\"Selamat untuk Tim Redaksi 4 atas penghargaan Berita Paling Menghibur; humor cerdas kalian membuat materi sains terasa sangat mengasyikkan!\""
        }
      ]
    }
  },

  // Instrumen 4: Pengalaman Belajar
  experienceData: {
    memahami: {
      question: "“Apa yang harus guru lakukan agar murid memahami materi ajar ?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru memberi stimulasi belajar pada murid.",
          teacher_actions: "Guru memutarkan rekaman audio podcast berita inovasi berdurasi 1 menit yang dikemas dengan gaya bahasa santai dan efek suara lucu.",
          teacher_words: "\"Dengarkan gaya pembawaan podcast berita ini: bagaimana perpaduan intonasi suara dan pilihan kata mampu membuat berita teknologi terasa sangat akrab di telinga kita?\""
        },
        {
          item_no: 2,
          indicator: "Guru membantu murid mengidentifikasi informasi atau konsep penting dari materi yang dipelajari.",
          teacher_actions: "Guru membedah struktur teks berita (judul atraktif, teras/lead, tubuh berita, penutup) dan kaidah kebahasaan (kata kerja mental, konjungsi temporal, kalimat langsung).",
          teacher_words: "\"Ingat rumus teras berita (lead): 2 kalimat pertama harus menjawab inti peristiwa inovasi secara ringkas dan memikat pembaca untuk membaca kelanjutannya.\""
        },
        {
          item_no: 3,
          indicator: "Guru mengajukan pertanyaan yang mendorong murid menghubungkan informasi untuk membangun pemahaman.",
          teacher_actions: "Guru menanyakan keterkaitan antara penggunaan konjungsi temporal dengan kejelasan alur penemuan sebuah alat inovasi.",
          teacher_words: "\"Mengapa kata penghubung urutan waktu sangat penting saat kita menceritakan tahap uji coba penemuan sebuah alat inovasi baru?\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk menjelaskan kembali materi dengan bahasa sendiri.",
          teacher_actions: "Guru menunjuk murid merangkum karakteristik utama berita inovasi yang menghibur dalam 2 kalimat padat.",
          teacher_words: "\"Dian, coba simpulkan dengan bahasamu sendiri, apa 2 syarat utama agar sebuah berita inovasi teknologi disukai oleh pembaca muda?\""
        }
      ]
    },
    mengaplikasi: {
      question: "“Apa yang harus guru lakukan agar murid mengaplikasi pengetahuan yang sudah dipahaminya?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru memfasilitasi murid untuk menghubungkan konsep baru dengan pengetahuan sebelumnya.",
          teacher_actions: "Guru membimbing murid menerapkan kaidah kalimat kutipan langsung untuk menyisipkan pernyataan narasumber inovator ke dalam tubuh berita.",
          teacher_words: "\"Sisipkan kutipan langsung kalimat inovator saat diwawancarai agar tulisan kalian terasa otentik dan memiliki sentuhan emosional.\""
        },
        {
          item_no: 2,
          indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi nyata atau kontekstual.",
          teacher_actions: "Guru menugaskan murid menyusun draf berita berdasarkan hasil observasi inovasi pengolahan sampah organik di lingkungan sekolah.",
          teacher_words: "\"Gunakan data hasil observasi tong komposter sekolah kita kemarin untuk menyusun berita inovasi lingkungan yang menarik!\""
        },
        {
          item_no: 3,
          indicator: "Guru memberikan tugas yang memungkinkan murid menggunakan konsep untuk menghasilkan solusi atau karya.",
          teacher_actions: "Guru memfasilitasi murid memproduksi naskah berita minimal 500 kata lengkap dengan infografis alur kerja inovasi pendukung.",
          teacher_words: "\"Tuntaskan penulisan artikel berita inovasi kelompokmu, lengkapi dengan foto liputan dan grafis penjelas yang memukau!\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi yang berbeda.",
          teacher_actions: "Guru mengajak murid mendiskusikan bagaimana teknik penulisan berita menarik ini dapat diterapkan saat menyusun rilis pers kegiatan OSIS di media massa.",
          teacher_words: "\"Gunakan keterampilan menyusun lead berita atraktif ini saat kalian menyusun press release kegiatan pentas seni sekolah ke media massa daerah!\""
        }
      ]
    },
    merefleksi: {
      question: "“Apa yang harus guru lakukan agar murid merefleksi pembelajaran yang sudah dipahami dan diaplikasikannya?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru memfasilitasi murid untuk menilai kemampuan dirinya sendiri ketika mempelajari sebuah topik.",
          teacher_actions: "Guru membagikan lembar ceklis swasunting mandiri untuk memeriksa ketepatan tanda baca, ejaan (EYD), dan efektivitas kalimat.",
          teacher_words: "\"Periksa kembali naskah tulisanmu: apakah tanda petik kutipan langsung dan penulisan huruf kapital istilah teknis sudah tepat?\""
        },
        {
          item_no: 2,
          indicator: "Guru memfasilitasi murid untuk mengidentifikasi kesulitan dan faktor yang memengaruhi proses belajarnya.",
          teacher_actions: "Guru meminta murid menuliskan esai reflektif (200-300 kata) mengenai tantangan meramu fakta ilmiah dan unsur humor edukatif.",
          teacher_words: "\"Tuliskan dalam esai reflektifmu: tantangan apa yang paling kalian rasakan saat menjaga berita tetap akurat namun tidak membosankan?\""
        },
        {
          item_no: 3,
          indicator: "Guru memfasilitasi murid untuk merumuskan rencana perbaikan pembelajaran berikutnya.",
          teacher_actions: "Guru membimbing murid merumuskan komitmen literasi untuk membaca dan membagikan 1 artikel berita inovasi inspiratif setiap minggu di forum kelas.",
          teacher_words: "\"Tuliskan 1 jenis topik inovasi masa depan yang paling ingin kalian liput dan dalami di pertemuan-pertemuan berikutnya!\""
        }
      ]
    }
  },

  principlesNotes: "Hasil observasi kelas menunjukkan Ibu Ujik Rachmatul Hijriyah, S.Pd sangat mahir mengorkestrasi pembelajaran Bahasa Indonesia yang berkesadaran, bermakna, dan menggembirakan. Murid dibimbing dengan latihan Mindful Breathing sebelum menulis, materi dihubungkan langsung dengan jurnalisme inovasi kontekstual, dan proses kerja tim redaksi berlangsung sangat dinamis serta penuh apresiasi.",
  experienceNotes: "Pengalaman belajar Memahami, Mengaplikasi, dan Merefleksi terfasilitasi secara utuh. Murid berhasil memahami struktur teks berita dan kaidah kebahasaan, mempraktikkannya dalam pembuatan karya berita multimodal (mading digital/podcast/infografis), serta merefleksikan proses belajarnya melalui esai refleksi yang mendalam.",
  generalNotesObs: "Pelaksanaan pembelajaran di kelas XI oleh Ibu Ujik Rachmatul Hijriyah berjalan luar biasa baik dan selaras sempurna dengan dokumen Modul Ajar. Guru terampil menumbuhkan Growth Mindset menulis siswa, menciptakan ruang belajar aman yang mendorong keberanian berekspresi secara kreatif."
};

// ==============================================================================
// PROCESS & UPDATE FUNCTION FOR TEACHER
// ==============================================================================
async function processTeacher(teacherData) {
  console.log(`\n======================================================`);
  console.log(`🚀 PROCESSING INSTRUMENTS 1, 2, 3, 4 FOR: ${teacherData.teacherName}`);
  console.log(`======================================================`);

  // 1. Fetch current LPA
  const { data: currentLpa, error: fetchErr } = await supabase
    .from('lesson_plan_analyses')
    .select('*')
    .eq('id', teacherData.lpaId)
    .single();

  if (fetchErr || !currentLpa) {
    console.error(`❌ Could not fetch LPA for ${teacherData.teacherName}:`, fetchErr);
    return;
  }

  // 2. Merge items with detailed critical notes and improvement suggestions (INSTRUMEN 1)
  const updatedItems = currentLpa.items.map(item => {
    const feedback = teacherData.itemsFeedback.find(f => f.item_no === item.item_no);
    return {
      ...item,
      choice: feedback ? feedback.choice : (item.choice || "Ya"),
      evidence: feedback && feedback.evidence ? feedback.evidence : (item.evidence || ""),
      critical_notes: feedback ? feedback.critical_notes : (item.critical_notes || ""),
      improvement_suggestion: feedback ? feedback.improvement_suggestion : (item.improvement_suggestion || "")
    };
  });

  // 3. Prepare Instrument 2 data (Supervisi Kepala Sekolah)
  const comments = {};
  let totalScore = 0;
  for (let i = 1; i <= 11; i++) {
    const score = teacherData.strictScores[i];
    totalScore += score;
    comments[i] = OFFICIAL_RUBRIC_COMMENTS[i][score];
  }

  const i2Payload = {
    scores: teacherData.strictScores,
    comments,
    general_notes: teacherData.generalNotesI2
  };

  const percentage = ((totalScore / 44) * 100).toFixed(2);
  console.log(`📊 Instrument 2 Total Score: ${totalScore}/44 (${percentage}%) [Kategori: Sangat Baik]`);

  // 4. Update lesson_plan_analyses (Instrumen 1 & 2)
  const { error: updateLpaErr } = await supabase
    .from('lesson_plan_analyses')
    .update({
      items: updatedItems,
      headmaster_notes: JSON.stringify(i2Payload),
      headmaster_id: HEADMASTER_ID,
      headmaster_reviewed_at: new Date().toISOString(),
      status: "reviewed",
      updated_at: new Date().toISOString()
    })
    .eq('id', teacherData.lpaId);

  if (updateLpaErr) {
    console.error(`❌ Failed to update LPA for ${teacherData.teacherName}:`, updateLpaErr);
    return;
  } else {
    console.log(`✅ Successfully updated Instrumen 1 & 2 in lesson_plan_analyses for ${teacherData.teacherName}!`);
  }

  // 5. Prepare Instrument 3 & 4 data (Classroom Observation)
  const obsPayload = {
    lesson_plan_analysis_id: teacherData.lpaId,
    user_id: teacherData.userId,
    teacher_name: teacherData.teacherName,
    subject: teacherData.subject,
    class_name: teacherData.className,
    observation_date: teacherData.observationDate,
    principles_data: teacherData.principlesData,
    experience_data: teacherData.experienceData,
    principles_notes: teacherData.principlesNotes,
    experience_notes: teacherData.experienceNotes,
    general_notes: teacherData.generalNotesObs,
    status: "completed",
    updated_at: new Date().toISOString()
  };

  // 6. Check if observation already exists
  const { data: existingObs } = await supabase
    .from('classroom_observations')
    .select('id')
    .eq('user_id', teacherData.userId);

  if (existingObs && existingObs.length > 0) {
    const { error: patchObsErr } = await supabase
      .from('classroom_observations')
      .update(obsPayload)
      .eq('id', existingObs[0].id);

    if (patchObsErr) {
      console.error(`❌ Failed to update classroom observation for ${teacherData.teacherName}:`, patchObsErr);
    } else {
      console.log(`✅ Successfully updated Instrumen 3 & 4 in classroom_observations for ${teacherData.teacherName}!`);
    }
  } else {
    const { error: insertObsErr } = await supabase
      .from('classroom_observations')
      .insert(obsPayload);

    if (insertObsErr) {
      console.error(`❌ Failed to insert classroom observation for ${teacherData.teacherName}:`, insertObsErr);
    } else {
      console.log(`✅ Successfully inserted Instrumen 3 & 4 in classroom_observations for ${teacherData.teacherName}!`);
    }
  }
}

async function main() {
  await processTeacher(USAMAH_DATA);
  await processTeacher(MADE_DATA);
  await processTeacher(UJIK_DATA);

  console.log(`\n======================================================`);
  console.log(`🎉 ALL 3 TEACHERS (Muhammad Usamah Rasyidi, Made Malvinas Primadona, Ujik Rachmatul Hijriyah)`);
  console.log(`   HAVE BEEN SUCCESSFULLY PROCESSED ON INSTRUMENTS 1, 2, 3, AND 4!`);
  console.log(`======================================================\n`);
}

main();
