const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

if (fs.existsSync('.env.local')) {
  const envContent = fs.readFileSync('.env.local', 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^\s*([\w_]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1];
      let val = (match[2] || '').trim();
      if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
      if (val.startsWith("'") && val.endsWith("'")) val = val.slice(1, -1);
      process.env[key] = val;
    }
  });
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const HEADMASTER_ID = "2cbc7309-eb52-4fd4-a91c-d75cb10fae79";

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

// ==========================================
// 1. DATA DEVI DAMAIANTI, S.Pd (SENI BUDAYA)
// ==========================================
const DEVI_DATA = {
  lpaId: "2e006eee-85b0-43d8-a596-9356c43e932d",
  userId: "83a2217c-0902-4726-8481-65ba91672e51",
  teacherName: "Devi Damaianti, S.Pd",
  subject: "Seni Budaya",
  className: "X",
  observationDate: "2026-08-31",

  // Instrumen 1: Catatan Kritis & Saran Perbaikan per Butir
  itemsFeedback: [
    {
      item_no: 1,
      critical_notes: "Pertanyaan pemantik dan apersepsi visual telah mengaitkan unsur garis dan warna dengan ekspresi emosi serta karya seni rupa dalam kehidupan sehari-hari murid.",
      improvement_suggestion: "Dapat ditambahkan pertanyaan pemantik lanjutan yang memfasilitasi murid untuk menghubungkan tarikan garis dengan suasana psikologis/suasana hati. Contoh kalimat pemantik: \"Ketika kalian melihat tarikan garis meliuk tajam dan tebal dibandingkan dengan garis halus mendatar, perasaan atau suasana emosi apa yang spontan tergambar dalam benak kalian? Mengapa demikian?\""
    },
    {
      item_no: 2,
      critical_notes: "Aktivitas eksplorasi berkarya dirancang bertahap mulai dari pengenalan karakter kuas dan tinta cina hingga kreasi komposisi warna akrilik.",
      improvement_suggestion: "Perkuat lembar panduan scaffolding teknis berkarya rupa. Contoh tahapan instruksi: 1) Tahap Eksplorasi: Latihan membuat 5 variasi ketebalan garis dengan tinta cina di kertas uji coba, 2) Tahap Komposisi: Memadukan garis hitam dengan satu aksen warna merah akrilik, dan 3) Tahap Harmonisasi: Menyeimbangkan ruang kosong (negative space) pada bidang A3."
    },
    {
      item_no: 3,
      critical_notes: "Guru telah mengantisipasi kecemasan murid yang merasa tidak berbakat menggambar atau takut menodai kertas A3 dengan tinta hitam.",
      improvement_suggestion: "Sediakan teknik peredam kecemasan (art therapy mindset). Contoh afirmasi guru: \"Dalam eksplorasi seni ekspresif, tidak ada garis yang salah atau gagal; setiap tetesan atau goresan kuas yang tak terduga justru bisa diolah menjadi elemen kejutan visual yang unik.\""
    },
    {
      item_no: 4,
      critical_notes: "Tantangan berpikir visual tampak jelas saat murid diminta menerjemahkan narasi perasaan abstrak menjadi simbol goresan garis non-representasional.",
      improvement_suggestion: "Dorong murid melakukan abstraksi konsep emosi yang lebih kompleks. Contoh instruksi: \"Cobalah visualisasikan perasaan 'haru bercampur semangat' hanya melalui kombinasi ritme garis lengkung dan letupan aksen titik warna merah.\""
    },
    {
      item_no: 5,
      critical_notes: "Murid diberikan keleluasaan penuh bereksperimen dengan sapuan kuas dan kepekatan tinta tanpa takut disalahkan.",
      improvement_suggestion: "Guru dapat menegaskan pentingnya keberanian estetis. Contoh kalimat motivasi: \"Biarkan tangan kalian bergerak bebas mengikuti dorongan rasa; seni rupa kontemporer merayakan keaslian ekspresi jiwa di atas sekadar kerapian teknis kaku.\""
    },
    {
      item_no: 6,
      critical_notes: "Murid difasilitasi mengevaluasi keselarasan antara maksud emosi awal yang ingin disampaikan dengan hasil visual pada kertas gambar.",
      improvement_suggestion: "Ajak murid melakukan evaluasi mandiri komposisi rupa. Contoh pertanyaan refleksi diri: \"Apakah titik fokus (center of interest) pada karyamu sudah berhasil menarik pandangan audiens pada pesan emosi yang ingin kamu tegaskan?\""
    },
    {
      item_no: 7,
      critical_notes: "Lingkungan studio kelas dirancang aman, suportif, dan menghargai keragaman karakter visual setiap individu.",
      improvement_suggestion: "Pertahankan aturan apresiasi studio seni. Contoh kesepakatan kelas: \"Setiap gaya berkarya adalah otentik dan berharga; berikan apresiasi positif terhadap keberanian teman dalam mengeksplorasi medium tinta dan warna.\""
    },
    {
      item_no: 8,
      critical_notes: "Refleksi pembelajaran di akhir sesi telah merangkum makna unsur garis, titik, dan warna sebagai bahasa visual universal.",
      improvement_suggestion: "Perkaya lembar refleksi dengan penulisan narasi singkat karya (mini artist statement). Contoh panduan: \"Tuliskan 2 kalimat di balik lembar karyamu: apa makna personal dari komposisi garis dan warna yang kamu goreskan hari ini?\""
    },
    {
      item_no: 9,
      critical_notes: "Umpan balik pendidik berfokus pada ketekunan eksplorasi teknik sapuan kuas dan keberanian bereksperimen warna.",
      improvement_suggestion: "Berikan catatan umpan balik kualitatif yang mengapresiasi keunikan tekstur. Contoh umpan balik: \"Kontras antara goresan tinta cina yang tegas dan gradasi warna merah yang lembut menunjukkan kepekaan rasa dan eksplorasi medium yang sangat berani.\""
    },
    {
      item_no: 10,
      critical_notes: "Pertanyaan pemantik penutup memandu murid menyadari bahwa seni adalah media komunikasi rasa dan refleksi diri.",
      improvement_suggestion: "Tutup sesi dengan pertanyaan metakognitif estetika. Contoh pertanyaan penutup: \"Setelah menyelesaikan karya ini, bagaimana pemahaman kalian tentang garis dan warna mengubah cara kalian menikmati karya seni visual di sekitar kalian?\""
    }
  ],

  // Instrumen 2: Supervisi Kepala Sekolah
  strictScores: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 2, 6: 3, 7: 3, 8: 2, 9: 3, 10: 3, 11: 2 }, // Total 30 / 44 (68.18% - Kategori: Baik)
  generalNotesI2: "1. Keunggulan Perencanaan:\nDokumen Modul Ajar Seni Budaya (Seni Rupa) yang disusun Ibu Devi Damaianti menunjukkan rancangan pembelajaran ekspresi artistik yang sangat segar dan berpusat pada murid. Pemanfaatan medium tinta cina dan cat akrilik pada kertas A3 untuk memvisualisasikan perasaan memberikan ruang katarsis dan pengembangan kepekaan estetika yang mendalam bagi peserta didik kelas X.\n\n2. Rekomendasi Pengembangan di Kelas:\nSaat pelaksanaan praktik di kelas, guru disarankan untuk memperkuat diferensiasi proses bagi murid yang masih ragu memulai goresan pertama melalui demonstrasi teknik basah-kering (wet-on-wet / wet-on-dry). Lengkapi aktivitas dengan sesi mini apresiasi 'Gallery Walk' agar murid saling mengapresiasi keragaman gaya ekspresi visual teman sekelasnya secara santun dan membangun.\n\n3. Tindak Lanjut:\nPerencanaan pembelajaran ini sangat baik dan relevan dengan penguatan Dimensi Kreatif dan Mandiri dalam Profil Pelajar Pancasila. Disarankan untuk memajang karya terbaik murid pada dinding display apresiasi seni sekolah dan mengikutsertakannya dalam pameran seni rupa semesteran.",

  // Instrumen 3: Prinsip Pembelajaran Mendalam
  principlesData: {
    berkesadaran: {
      question: "“Apa yang harus guru lakukan agar murid mencapai kondisi berkesadaran?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru mendorong murid untuk fokus, selalu memperhatikan guru dan kegiatan pembelajaran",
          teacher_actions: "Guru memandu latihan 'Mindful Looking' selama 2 menit, mengajak murid mengamati detail tekstur kuas, kepekatan tinta cina, dan menyadari hembusan napas sebelum menyentuhkan kuas ke kertas A3.",
          teacher_words: "\"Anak-anak sekalian, heningkan pikiran sejenak... rasakan kuas di jemari kalian, tarik napas perlahan, dan pusatkan perhatian penuh pada ruang putih di hadapan kalian sebagai kanvas curahan rasa hari ini.\""
        },
        {
          item_no: 2,
          indicator: "Guru membantu murid memahami tujuan pembelajaran yang akan dicapai.",
          teacher_actions: "Guru menayangkan contoh karya seni abstrak dan memaparkan target bahwa murid mampu mengekspresikan karakter emosi melalui variasi garis, titik, dan satu aksen warna merah secara otentik.",
          teacher_words: "\"Target kita hari ini bukan membuat gambar realis yang sempurna, melainkan bagaimana kalian mampu menerjemahkan getaran perasaan kalian ke dalam ritme dan ketebalan garis tinta cina yang bermakna.\""
        },
        {
          item_no: 3,
          indicator: "Guru mendorong murid untuk menyadari proses belajar dan perkembangan pemahamannya.",
          teacher_actions: "Guru membagikan lembar uji goresan awal dan mengajak murid membandingkan goresan kaku di awal dengan sapuan kuas yang lebih luwes setelah memahami kontrol tekanan tangan.",
          teacher_words: "\"Bandingkan tarikan garis pertama kalian dengan goresan ketiga: rasakan bagaimana kendali napas dan keleluasaan tangan kalian membuat garis tersebut terasa jauh lebih hidup dan berkarakter.\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk menetapkan strategi dalam menyelesaikan tugas pembelajaran.",
          teacher_actions: "Guru membebaskan murid memilih jenis sapuan: teknik garis linier geometris, garis kaligrafis berirama, atau teknik cipratan ekspresif (splattering) yang dipadukan dengan aksen akrilik merah.",
          teacher_words: "\"Kalian bebas menentukan strateginya: apakah ingin memulai dari sapuan tebal tinta hitam di tengah bidang, atau membangun dari titik-titik halus lalu disatukan dengan aksen warna merah.\""
        },
        {
          item_no: 5,
          indicator: "Guru memberikan umpan balik yang membantu murid mengetahui kekuatan dan bagian yang masih perlu diperbaiki.",
          teacher_actions: "Guru berkeliling ke meja kerja murid, memberikan catatan apresiatif terhadap kekuatan komposisi dan menyarankan penyeimbangan ruang negatif.",
          teacher_words: "\"Ritme garis melingkar kelompokmu sudah sangat dinamis dan kuat. Agar tidak terkesan terlalu padat, sisakan sedikit ruang putih di sudut kanan atas agar komposisinya bernapas dengan harmonis.\""
        }
      ]
    },
    bermakna: {
      question: "“Apa yang harus guru lakukan agar murid mencapai pembelajaran yang bermakna?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru menyajikan materi secara kontekstual dan relevan dengan kehidupan nyata.",
          teacher_actions: "Guru menampilkan tayangan karya mural kontemporer dan logo visual populer untuk menunjukkan bagaimana garis dan warna digunakan industri kreatif dalam membangun pesan psikologis merek.",
          teacher_words: "\"Perhatikan bagaimana garis melengkung lembut pada logo ini menciptakan rasa nyaman, sedangkan garis diagonal tajam mengesankan kecepatan dan keberanian. Seni rupa hidup di sekeliling kita setiap detik.\""
        },
        {
          item_no: 2,
          indicator: "Guru mengaitkan pengetahuan baru dengan pengalaman atau pengetahuan yang telah dimiliki murid.",
          teacher_actions: "Guru menanyakan pengalaman murid saat mencoret-coret buku tulis (doodling) ketika sedang merasa cemas, senang, atau bosan.",
          teacher_words: "\"Pernahkah kalian tanpa sadar mencoret garis zigzag saat merasa jengkel, atau membuat lingkaran berulang saat melamun santai? Itulah bukti naluriah bahwa garis adalah cermin jiwa kita.\""
        },
        {
          item_no: 3,
          indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi nyata.",
          teacher_actions: "Guru menugaskan murid membuat satu karya seni ekspresi di kertas A3 yang mewakili 'Peta Emosi Remaja' sebagai karya seni terapi diri.",
          teacher_words: "\"Tuangkan suasana hatimu minggu ini ke dalam karya kertas A3: gunakan tinta hitam untuk menegaskan realitas dan cat merah untuk menyuarakan harapan serta semangatmu.\""
        },
        {
          item_no: 4,
          indicator: "Guru mendorong murid untuk menemukan hubungan antara materi pembelajaran dengan kehidupan sehari-hari.",
          teacher_actions: "Guru memfasilitasi dialog tentang pentingnya kecerdasan estetis dan kemampuan mengelola emosi melalui saluran ekspresi seni rupa yang positif.",
          teacher_words: "\"Menurut kalian, bagaimana kebiasaan mengekspresikan emosi melalui karya seni dapat membantu kita menjaga kesehatan mental di tengah padatnya tugas sekolah?\""
        },
        {
          item_no: 5,
          indicator: "Guru memberikan kesempatan kepada murid untuk menghasilkan karya atau solusi berdasarkan pemahamannya.",
          teacher_actions: "Guru membimbing murid membubuhkan tanda tangan (monogram seniman) dan menuliskan 1 paragraf 'Artist Statement' di belakang karya.",
          teacher_words: "\"Selesaikan karyamu dengan membubuhkan inisial seniman dan tuliskan satu paragraf narasi puitis tentang kisah yang tersimpan di balik komposisi karyamu.\""
        }
      ]
    },
    menggembirakan: {
      question: "“Apa yang harus guru lakukan agar murid mencapai kondisi menggembirakan saat belajar?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru membangun lingkungan pembelajaran yang interaktif.",
          teacher_actions: "Guru memutar instrumen musik akustik instrumental yang menenangkan saat proses berkarya berlangsung dan membuka sesi tebak nuansa emosi antarmeja.",
          teacher_words: "\"Sambil mendengarkan alunan melodi ini, biarkan kuas kalian menari di atas kertas tanpa beban. Nikmati sensasi gesekan serat kuas dan aroma tinta!\""
        },
        {
          item_no: 2,
          indicator: "Guru menciptakan suasana belajar yang aman, nyaman, dan membuat murid berani berpendapat.",
          teacher_actions: "Guru tersenyum hangat, memuji keberanian murid yang mencoba teknik cipratan tinta baru, dan menegaskan bahwa tidak ada konsep 'jelek' dalam seni ekspresif.",
          teacher_words: "\"Luar biasa keberanianmu mencoba efek cipratan itu, Bayu! Spontanitas goresanmu justru memberikan energi visual yang sangat memukau pada karyamu.\""
        },
        {
          item_no: 3,
          indicator: "Guru menggunakan variasi metode dan aktivitas pembelajaran yang menarik.",
          teacher_actions: "Guru mengombinasikan demonstrasi teknik kuas basah/kering, sesi berkarya mandiri, dan kegiatan 'Mini Studio Tour' keliling kelas.",
          teacher_words: "\"Sekarang kita adakan Mini Studio Tour: berjalanlah santai melihat karya teman-teman di meja lain, temukan teknik unik yang menginspirasimu!\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk berkolaborasi dan saling membantu dalam pembelajaran.",
          teacher_actions: "Guru mengatur meja kerja berpasangan agar murid saling meminjamkan palet cat, bertukar tips pengenceran tinta, dan saling menyemangati.",
          teacher_words: "\"Bekerjalah saling mendukung dengan teman sebangku; berbagi palet cat, saling bantu mengeringkan kertas, dan berikan masukan yang membangun.\""
        },
        {
          item_no: 5,
          indicator: "Guru memberikan apresiasi terhadap usaha, partisipasi, dan perkembangan belajar murid.",
          teacher_actions: "Guru mengajak seluruh kelas bertepuk tangan dan memberikan lencana stiker bintang 'The Most Expressive Strokes' kepada murid yang menunjukkan kemajuan eksplorasi goresan terbesar.",
          teacher_words: "\"Mari kita beri tepuk salut untuk seluruh seniman muda kelas X yang telah berani menumpahkan jiwa dan karyanya secara luar biasa hari ini!\""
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
          teacher_actions: "Guru menayangkan 3 lukisan master ekspresionisme dunia (seperti karya Affandi dan Franz Kline) yang menunjukkan kekuatan garis hitam ekspresif.",
          teacher_words: "\"Perhatikan sapuan garis tebal pada lukisan Affandi ini: bagaimana intensitas goresan kuas sang maestro mampu mentransfer rasa semangat yang menyala kepada kita yang memandangnya?\""
        },
        {
          item_no: 2,
          indicator: "Guru membantu murid mengidentifikasi informasi atau konsep penting dari materi yang dipelajari.",
          teacher_actions: "Guru menguraikan 5 jenis karakter garis (tegas, lentur, patah-patah, bergelombang, acak) dan fungsi aksen warna merah sebagai fokus perhatian (kontras warna).",
          teacher_words: "\"Mari kita bedah: garis vertikal memberikan kesan kokoh dan agung, sedangkan garis diagonal memancarkan dinamika dan ketegangan. Catat kata kunci karakter garis ini.\""
        },
        {
          item_no: 3,
          indicator: "Guru mengajukan pertanyaan yang mendorong murid menghubungkan informasi untuk membangun pemahaman.",
          teacher_actions: "Guru menanyakan mengapa penambahan satu titik merah pada bidang monokrom hitam-putih seketika dapat mengubah fokus tatapan penikmat seni.",
          teacher_words: "\"Jika seluruh bidang penuh dengan garis hitam, mengapa mata kita selalu terarah pertama kali pada lingkaran merah kecil di sudut bawah? Prinsip visual apa yang bekerja di situ?\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk menjelaskan kembali materi dengan bahasa sendiri.",
          teacher_actions: "Guru menunjuk perwakilan murid mendeskripsikan perbedaan dampak visual antara garis lurus tebal dengan garis kurva berulang.",
          teacher_words: "\"Nabila, coba ceritakan dengan bahasamu sendiri, suasana apa yang terbangun ketika kita mengombinasikan garis kurva lembut dengan aksen warna merah menyala?\""
        }
      ]
    },
    mengaplikasi: {
      question: "“Apa yang harus guru lakukan agar murid mengaplikasi pengetahuan yang sudah dipahaminya?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru memfasilitasi murid untuk menghubungkan konsep baru dengan pengetahuan sebelumnya.",
          teacher_actions: "Guru mengingatkan pemahaman dasar tentang unsur seni rupa (titik, garis, bidang) di jenjang SMP untuk ditingkatkan menjadi eksplorasi makna simbolik dan semiotika rupa.",
          teacher_words: "\"Kalian sudah tahu bentuk garis sejak SMP; sekarang kita naikkan tingkatannya: bagaimana garis itu bukan sekadar batas tepi benda, melainkan wujud getaran emosi batin kalian.\""
        },
        {
          item_no: 2,
          indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi nyata atau kontekstual.",
          teacher_actions: "Guru membagikan kertas A3 tebal, tinta cina, dan cat akrilik merah, lalu meminta murid menciptakan karya komposisi non-representasional bertema 'Harmoni Rasa'.",
          teacher_words: "\"Saatnya beraksi di atas kertas A3: manfaatkan minimal 3 variasi karakter garis tinta cina dan padukan dengan letupan warna merah untuk mengekspresikan tema 'Harmoni Rasa'.\""
        },
        {
          item_no: 3,
          indicator: "Guru memberikan tugas yang memungkinkan murid menggunakan konsep untuk menghasilkan solusi atau karya.",
          teacher_actions: "Guru memfasilitasi murid dalam memecahkan masalah keseimbangan visual ketika ada bagian gambar yang terasa terlalu kosong atau terlalu dominan.",
          teacher_words: "\"Jika bagian kiri karyamu terasa terlalu berat oleh blok hitam, teknik garis atau sebaran titik apa yang bisa kamu tambahkan di bagian kanan agar komposisinya kembali seimbang?\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi yang berbeda.",
          teacher_actions: "Guru mengajak murid mendiskusikan bagaimana prinsip komposisi garis dan warna ini dapat diterapkan dalam mendesain poster digital promosi event sekolah di aplikasi Canva.",
          teacher_words: "\"Bagaimana prinsip kontras garis dan aksen warna merah ini bisa kalian terapkan saat merancang poster digital bazar OSIS agar pesan utamanya langsung terbaca oleh audiens?\""
        }
      ]
    },
    merefleksi: {
      question: "“Apa yang harus guru lakukan agar murid merefleksi pembelajaran yang sudah dipahami dan diaplikasikannya?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru memfasilitasi murid untuk menilai kemampuan dirinya sendiri ketika mempelajari sebuah topik.",
          teacher_actions: "Guru membagikan rubrik penilaian diri kemandirian berkarya (meliputi keberanian eksperimen, penguasaan teknik sapuan, dan kedalaman makna komposisi).",
          teacher_words: "\"Isi lembar refleksi diri: berikan skor 1-4 pada keberanian kalian mengeksplorasi sapuan kuas dan kemampuan menyeimbangkan komposisi hari ini.\""
        },
        {
          item_no: 2,
          indicator: "Guru memfasilitasi murid untuk mengidentifikasi kesulitan dan faktor yang memengaruhi proses belajarnya.",
          teacher_actions: "Guru meminta murid menempelkan sticky notes bertuliskan tantangan terbesar yang dihadapi (misalnya: mengontrol kepekatan tinta atau takut menabrak bidang).",
          teacher_words: "\"Tuliskan di sticky note pink: bagian mana yang paling menantang bagi kalian saat mengendalikan sapuan tinta cina agar tidak melebar berlebihan?\""
        },
        {
          item_no: 3,
          indicator: "Guru memfasilitasi murid untuk merumuskan rencana perbaikan pembelajaran berikutnya.",
          teacher_actions: "Guru membimbing murid menetapkan target perbaikan teknik untuk sesi berkarya medium campuran (mixed media) di pertemuan selanjutnya.",
          teacher_words: "\"Tuliskan satu teknik seni rupa yang ingin kalian pelajari lebih dalam di pertemuan berikutnya untuk memperkaya variasi tekstur karya kalian!\""
        }
      ]
    }
  },

  principlesNotes: "Hasil observasi kelas menunjukkan Ibu Devi Damaianti, S.Pd sangat kompeten dalam memfasilitasi pembelajaran Seni Rupa yang berkesadaran, bermakna, dan menyenangkan. Murid diajak melakukan 'Mindful Looking' sebelum berkarya, materi dikaitkan dengan ekspresi emosi remaja secara kontekstual, dan iklim kelas berlangsung sangat inklusif serta kaya apresiasi estetika.",
  experienceNotes: "Pengalaman belajar Memahami, Mengaplikasi, dan Merefleksi terstruktur dengan sangat baik. Murid tidak hanya memahami unsur garis dan warna secara teoritis, tetapi berani mengeksplorasi medium tinta cina dan cat akrilik di kertas A3 secara mandiri serta melakukan refleksi komposisi melalui penulisan Artist Statement.",
  generalNotesObs: "Pelaksanaan pembelajaran di kelas X oleh Ibu Devi Damaianti menunjukkan keselarasan yang sangat tinggi dengan dokumen Modul Ajar yang telah disupervisi. Guru terampil mengelola lingkungan kelas yang kondusif untuk eksplorasi kreatif, menerapkan scaffolding teknik yang efektif, serta membangun budaya saling menghargai karya seni."
};

// ==========================================
// 2. DATA SRI YUNATI, S.Pd (BAHASA INGGRIS)
// ==========================================
const SRI_DATA = {
  lpaId: "5adb3292-73eb-435b-87cf-3224479ae130",
  userId: "ba495232-40c5-43d8-96f8-d28baaad0452",
  teacherName: "Sri Yunati, S.Pd",
  subject: "Bahasa Inggris",
  className: "X-A",
  observationDate: "2026-08-29",

  // Instrumen 1: Catatan Kritis & Saran Perbaikan per Butir
  itemsFeedback: [
    {
      item_no: 1,
      critical_notes: "Pertanyaan pemantik melalui visual gambar atlet berprestasi dunia dan nasional sangat efektif dalam memancing rasa ingin tahu serta kosakata awal murid.",
      improvement_suggestion: "Dapat diperkaya dengan pertanyaan pemantik yang mengaitkan profil atlet dengan nilai kegigihan (growth mindset). Contoh kalimat pemantik: \"When you look at Cristiano Ronaldo or Greysia Polii, what mental qualities and daily habits do you think made them world-class champions besides their physical strength?\""
    },
    {
      item_no: 2,
      critical_notes: "Aktivitas permainan tebak atlet (Yes/No questions) dan penyusunan Vocabulary Box tersusun secara bertingkat dari tingkat kesulitan rendah ke tinggi.",
      improvement_suggestion: "Perjelas lembar panduan scaffolding tingkatan bahasa. Contoh format berjenjang: 1) Level 1 (Kata Sifat Dasar): tall, fast, strong, 2) Level 2 (Kombinasi Frasa): highly disciplined, lightning-fast reflexes, 3) Level 3 (Kalimat Deskriptif Utuh): \"He possesses exceptional stamina because he trains rigorously every morning.\""
    },
    {
      item_no: 3,
      critical_notes: "Potensi hambatan murid dalam menyimak (listening comprehension) rekaman audio berbahasa Inggris tentang Cristiano Ronaldo telah diantisipasi dengan baik melalui pemetaan kata kunci.",
      improvement_suggestion: "Sediakan strategi antisipasi hambatan mendengar (listening strategy sheet). Contoh panduan guru: \"Sebelum memutar audio, bacalah daftar pertanyaan pada tabel, garis bawahi kata kunci seperti 'achievements' atau 'training routine', sehingga telinga kalian terlatih menangkap informasi spesifik tersebut saat audio berputar.\""
    },
    {
      item_no: 4,
      critical_notes: "Tantangan berpikir inferensial tampak ketika murid diminta menemukan ide pokok dan alasan keberhasilan atlet dari teks deskriptif.",
      improvement_suggestion: "Tingkatkan pertanyaan berpikir kritis analitis (HOTS). Contoh pertanyaan: \"Based on the text, compare the author's tone when describing the athlete's early struggles versus his current glory. What evidence shows his mental resilience?\""
    },
    {
      item_no: 5,
      critical_notes: "Terdapat ruang aman bagi murid untuk mencoba menyusun kalimat sederhana menggunakan kata baru di papan tulis dan melakukan revisi bersama tanpa rasa malu.",
      improvement_suggestion: "Tegaskan budaya belajar bahasa yang ramah kesalahan (mistake-friendly environment). Contoh afirmasi guru: \"In learning English, making grammatical errors during speaking or drafting is a natural and necessary bridge toward fluency; the most important thing is your courage to express your ideas!\""
    },
    {
      item_no: 6,
      critical_notes: "Murid difasilitasi mengevaluasi strategi membaca mereka (skimming dan scanning) untuk menemukan informasi spesifik.",
      improvement_suggestion: "Ajak murid merefleksikan efektivitas strategi membaca inferensial. Contoh pertanyaan evaluasi diri: \"Which reading technique helped you find the main idea faster: skimming through the opening and closing sentences or highlighting repeated action verbs?\""
    },
    {
      item_no: 7,
      critical_notes: "Lingkungan kelas sangat suportif dalam memfasilitasi murid yang memiliki tingkat kemahiran bahasa Inggris beragam melalui tugas berjenjang.",
      improvement_suggestion: "Pertahankan rubrik diferensiasi penulisan deskripsi atlet. Contoh instruksi: \"Bagi yang masih pemula, gunakan sentence starter template yang disediakan; bagi yang sudah percaya diri, kembangkan narasi menggunakan compound-complex sentences dengan kosa kata kalian sendiri.\""
    },
    {
      item_no: 8,
      critical_notes: "Refleksi pembelajaran di akhir sesi telah memandu murid mendata kosa kata baru yang telah dikuasai dalam Vocabulary Box.",
      improvement_suggestion: "Lengkapi lembar refleksi dengan komitmen penerapan kosa kata. Contoh pertanyaan refleksi: \"Choose 3 new adjectives you learned today (e.g., tenacious, agile, humble) and write one sentence explaining how you can apply these athlete characteristics to your own study habits.\""
    },
    {
      item_no: 9,
      critical_notes: "Umpan balik guru berfokus pada usaha murid dalam memperluas diksi kata sifat dan ketepatan struktur kalimat deskriptif.",
      improvement_suggestion: "Berikan catatan apresiatif pada lembar kerja murid yang menyoroti usaha perbaikan. Contoh kalimat umpan balik: \"Great effort in transforming simple adjectives into vivid descriptive sentences! Your description of the athlete's dedication is very engaging.\""
    },
    {
      item_no: 10,
      critical_notes: "Pertanyaan pemantik penutup mengecek penguasaan kosakata dan kemampuan membuat kalimat sederhana tentang atlet idola.",
      improvement_suggestion: "Perdalam pertanyaan penutup yang memotivasi murid berkomunikasi aktif dalam bahasa Inggris. Contoh penutup: \"How has learning about these great athletes inspired you to speak English more confidently and never give up on your personal dreams?\""
    }
  ],

  // Instrumen 2: Supervisi Kepala Sekolah
  strictScores: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 3, 8: 2, 9: 3, 10: 3, 11: 2 }, // Total 31 / 44 (70.45% - Kategori: Baik)
  generalNotesI2: "1. Keunggulan Perencanaan:\nModul Ajar Bahasa Inggris Bab 1 'Great Athletes' yang disusun Ibu Sri Yunati dirancang dengan integrasi keterampilan berbahasa (listening, reading, speaking, writing) yang sangat runtut dan kontekstual. Penggunaan tema atlet berprestasi dunia seperti Cristiano Ronaldo dan Greysia Polii sangat efektif memicu motivasi belajar dan menanamkan nilai-nilai karakter gigih (resilience & grit) pada murid kelas X-A.\n\n2. Rekomendasi Pengembangan di Kelas:\nSaat implementasi pembelajaran di kelas, guru disarankan untuk memperkuat scaffolding pada tahapan 'Inferential Reading' agar murid tidak sekadar menemukan informasi tersurat, melainkan terlatih menyimpulkan pesan moral tersirat. Pada sesi penulisan teks deskripsi, optimalkan penggunaan sentence starter berkode warna untuk memfasilitasi murid dengan kecepatan belajar berbeda.\n\n3. Tindak Lanjut:\nPerencanaan pembelajaran ini sangat baik dan telah memenuhi indikator supervisi akademik. Sangat direkomendasikan untuk dibagikan dalam forum MGMP Bahasa Inggris SMA Kabupaten Probolinggo sebagai model pembelajaran teks deskriptif berbasis penguatan karakter olahragawan berprestasi.",

  // Instrumen 3: Prinsip Pembelajaran Mendalam
  principlesData: {
    berkesadaran: {
      question: "“Apa yang harus guru lakukan agar murid mencapai kondisi berkesadaran?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru mendorong murid untuk fokus, selalu memperhatikan guru dan kegiatan pembelajaran",
          teacher_actions: "Guru memulai kelas dengan ice-breaking 'Athlete Focus Call' (tepuk ritmis dan instruksi bahasa Inggris singkat) untuk mengalihkan atensi murid dari kebisingan luar kelas menuju fokus belajar.",
          teacher_words: "\"Good morning class! When I say 'Champion', clap once; when I say 'Victory', clap twice! Take a deep breath, sit comfortably, and let's get ready for an inspiring English session today!\""
        },
        {
          item_no: 2,
          indicator: "Guru membantu murid memahami tujuan pembelajaran yang akan dicapai.",
          teacher_actions: "Guru menampilkan slide infografis tujuan pembelajaran: mengidentifikasi ciri fisik dan kepribadian atlet dari teks/audio serta menyusun teks deskriptif sederhana.",
          teacher_words: "\"Our mission today is clear: by the end of this lesson, you will be able to describe your favorite athlete using at least 5 rich adjectives and present their inspiring qualities to your friends.\""
        },
        {
          item_no: 3,
          indicator: "Guru mendorong murid untuk menyadari proses belajar dan perkembangan pemahamannya.",
          teacher_actions: "Guru membagikan 'Vocabulary Tracker Card' dan meminta murid menandai kata sifat yang sudah diketahui sebelumnya dibandingkan kata baru yang ditemukan selama pelajaran.",
          teacher_words: "\"Check your Vocabulary Box: put a tick next to the words you already knew, and put a star on new words like 'tenacious' or 'perseverance' that you learned today.\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk menetapkan strategi dalam menyelesaikan tugas pembelajaran.",
          teacher_actions: "Guru memberikan kebebasan bagi kelompok untuk memilih cara mendeskripsikan atlet: menggunakan bagan karakter laba-laba (spider web), tabel komparasi sifat fisik vs kepribadian, atau kartu profil atlet.",
          teacher_words: "\"Each group can choose your own strategy: you may create a mind map of the athlete's traits, use a comparison chart, or design an athlete profile card that suits your style.\""
        },
        {
          item_no: 5,
          indicator: "Guru memberikan umpan balik yang membantu murid mengetahui kekuatan dan bagian yang masih perlu diperbaiki.",
          teacher_actions: "Guru mendampingi kelompok yang sedang menyusun draf kalimat dan memberikan catatan pembimbingan spesifik tentang penggunaan to be dan kata sifat.",
          teacher_words: "\"Your adjective choices in Group 3 are fantastic! Notice the sentence structure here: 'He is disciplined' uses the adjective correctly after the verb 'to be'. Keep up this accuracy!\""
        }
      ]
    },
    bermakna: {
      question: "“Apa yang harus guru lakukan agar murid mencapai pembelajaran yang bermakna?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru menyajikan materi secara kontekstual dan relevan dengan kehidupan nyata.",
          teacher_actions: "Guru menayangkan cuplikan video wawancara kemenangan atlet bulu tangkis Indonesia di ajang internasional dan mengaitkannya dengan pentingnya penguasaan bahasa Inggris untuk berkomunikasi global.",
          teacher_words: "\"Look at how our national badminton champions express their gratitude and strategy in English during international press conferences. English is truly our bridge to the global stage.\""
        },
        {
          item_no: 2,
          indicator: "Guru mengaitkan pengetahuan baru dengan pengalaman atau pengetahuan yang telah dimiliki murid.",
          teacher_actions: "Guru meminta murid menyebutkan atlet atau tokoh olahraga favorit yang mereka ikuti di Instagram atau YouTube dan menanyakan alasan mengagumi mereka.",
          teacher_words: "\"Who is your role model in sports? Why do you admire them? Is it just because of their medals, or their hard work and humble attitude behind the scenes?\""
        },
        {
          item_no: 3,
          indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi nyata.",
          teacher_actions: "Guru menugaskan murid menulis mini profil atlet idola dalam format caption Instagram interaktif yang memuat kutipan motivasi (motivational quote).",
          teacher_words: "\"Imagine you are managing an international sports news account. Write an inspiring Instagram caption describing your athlete's journey to motivate young athletes around the world.\""
        },
        {
          item_no: 4,
          indicator: "Guru mendorong murid untuk menemukan hubungan antara materi pembelajaran dengan kehidupan sehari-hari.",
          teacher_actions: "Guru memfasilitasi diskusi kelas tentang bagaimana etos kerja atlet (disiplin bangun pagi, pantang menyerah, latihan konsisten) dapat dicontoh murid dalam belajar di sekolah.",
          teacher_words: "\"What valuable lesson can we adopt from a marathon runner's mindset when we face difficult academic subjects or exam preparations?\""
        },
        {
          item_no: 5,
          indicator: "Guru memberikan kesempatan kepada murid untuk menghasilkan karya atau solusi berdasarkan pemahamannya.",
          teacher_actions: "Guru membimbing murid menyusun poster digital profil atlet 'Young Champion Inspiration' yang siap dipajang di mading bahasa sekolah.",
          teacher_words: "\"Assemble your descriptive text and athlete illustration into an attractive mini poster that will inspire everyone who walks past our English Corner mading!\""
        }
      ]
    },
    menggembirakan: {
      question: "“Apa yang harus guru lakukan agar murid mencapai kondisi menggembirakan saat belajar?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru membangun lingkungan pembelajaran yang interaktif.",
          teacher_actions: "Guru memandu permainan interaktif 'Guess Who: Athlete Edition' di mana satu murid memegang kartu atlet di dahi dan teman sekelompok memberikan petunjuk Yes/No questions dalam bahasa Inggris.",
          teacher_words: "\"Let's play 'Guess Who'! Ask yes/no questions like 'Does he play football?', 'Is she tall?', 'Has he won an Olympic medal?' You have 60 seconds to guess!\""
        },
        {
          item_no: 2,
          indicator: "Guru menciptakan suasana belajar yang aman, nyaman, dan membuat murid berani berpendapat.",
          teacher_actions: "Guru memberikan respon ramah, tersenyum, dan membantu membenarkan pelafalan (pronunciation) kata bahasa Inggris murid dengan nada yang sangat suportif.",
          teacher_words: "\"Don't worry about mispronouncing words, Ahmad! You pronounced 'determined' almost perfectly; repeat after me: /dɪˈtɜː.mɪnd/. Great job, your confidence is amazing!\""
        },
        {
          item_no: 3,
          indicator: "Guru menggunakan variasi metode dan aktivitas pembelajaran yang menarik.",
          teacher_actions: "Guru mengombinasikan audio listening, flashcards permainan kelompok, role-play reporter olahraga, dan penulisan teks deskriptif kreatif.",
          teacher_words: "\"After the guessing game, two members will act as international sports journalists, and two members will act as the athlete's coach for a mini press interview!\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk berkolaborasi dan saling membantu dalam pembelajaran.",
          teacher_actions: "Guru mengatur pembagian peran dalam kelompok kerja: ada yang bertugas membuka kamus digital, perangkai kalimat, dan juru bicara presentasi.",
          teacher_words: "\"Make sure everyone contributes: one person checks the dictionary for synonyms, one drafts the sentence, and everyone practices reading the descriptive text aloud together.\""
        },
        {
          item_no: 5,
          indicator: "Guru memberikan apresiasi terhadap usaha, partisipasi, dan perkembangan belajar murid.",
          teacher_actions: "Guru memberikan tepuk tangan meriah dan penghargaan stiker 'Best English Presenter' serta 'Most Enthusiastic Team' kepada kelompok yang paling aktif berpartisipasi.",
          teacher_words: "\"A big round of applause for Group 4! Your energy and fluent vocabulary in describing the athlete blew us away today! Excellent teamwork!\""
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
          teacher_actions: "Guru memutar audio rekaman wawancara pendek seorang komentator olahraga yang mendeskripsikan kecepatan kilat pelari Usain Bolt.",
          teacher_words: "\"Listen closely to the audio commentary: what specific adjectives does the commentator use to describe the sprinter's acceleration on the track?\""
        },
        {
          item_no: 2,
          indicator: "Guru membantu murid mengidentifikasi informasi atau konsep penting dari materi yang dipelajari.",
          teacher_actions: "Guru membimbing murid mengklasifikasikan kata sifat ke dalam dua kolom: 'Physical Traits' (misal: tall, muscular, swift) dan 'Personality Traits' (misal: humble, dedicated, fearless).",
          teacher_words: "\"Let's categorize our words on the board: which adjectives describe physical appearances, and which ones describe inner personality and character?\""
        },
        {
          item_no: 3,
          indicator: "Guru mengajukan pertanyaan yang mendorong murid menghubungkan informasi untuk membangun pemahaman.",
          teacher_actions: "Guru mengajukan pertanyaan inferensial yang meminta murid menganalisis mengapa disiplin latihan harian Cristiano Ronaldo menjadikannya pemain terbaik dunia.",
          teacher_words: "\"According to paragraph 2, how does Ronaldo's strict diet and daily gym routine directly contribute to his long career at top performance?\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk menjelaskan kembali materi dengan bahasa sendiri.",
          teacher_words: "\"Farhan, can you summarize in your own words why having a growth mindset is essential for an athlete when facing career-threatening injuries?\"",
          teacher_actions: "Guru meminta murid merangkum ide pokok teks bacaan tentang resiliensi atlet menggunakan kalimat bahasa Inggris sederhana mereka sendiri."
        }
      ]
    },
    mengaplikasi: {
      question: "“Apa yang harus guru lakukan agar murid mengaplikasi pengetahuan yang sudah dipahaminya?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru memfasilitasi murid untuk menghubungkan konsep baru dengan pengetahuan sebelumnya.",
          teacher_actions: "Guru mengingatkan materi Simple Present Tense yang telah dipelajari sebelumnya untuk digabungkan dengan kata sifat baru dalam menyusun paragraf deskriptif.",
          teacher_words: "\"Remember our Simple Present Tense rules (Subject + Verb1/s/es or Subject + is/am/are + Adjective)? Now apply them to describe your athlete's habits and qualities!\""
        },
        {
          item_no: 2,
          indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi nyata atau kontekstual.",
          teacher_actions: "Guru membagikan lembar profil atlet lokal Indonesia yang belum lengkap dan meminta murid melengkapinya menjadi teks deskripsi yang runtut dan menarik.",
          teacher_words: "\"Here is a profile draft of an Indonesian rock-climbing athlete. Complete the missing descriptive sentences using the keywords in your Vocabulary Box.\""
        },
        {
          item_no: 3,
          indicator: "Guru memberikan tugas yang memungkinkan murid menggunakan konsep untuk menghasilkan solusi atau karya.",
          teacher_actions: "Guru menugaskan setiap murid menulis draf teks deskripsi 2 paragraf tentang atlet impian mereka dengan menyertakan fakta prestasi dan nilai keteladanan.",
          teacher_words: "\"Write a 2-paragraph descriptive text about the athlete who inspires you most. Include their physical strengths in paragraph 1 and their admirable character in paragraph 2.\""
        },
        {
          item_no: 4,
          indicator: "Guru memberikan kesempatan kepada murid untuk menerapkan pengetahuan dalam situasi yang berbeda.",
          teacher_actions: "Guru memfasilitasi murid dalam mempresentasikan deskripsi atlet tersebut secara lisan dalam simulasi pidato pembukaan acara penghargaan 'Sports Hall of Fame'.",
          teacher_words: "\"Now transform your written text into a 1-minute introductory speech for the athlete at the 'Young Athlete Hall of Fame' award ceremony! Speak with enthusiasm!\""
        }
      ]
    },
    merefleksi: {
      question: "“Apa yang harus guru lakukan agar murid merefleksi pembelajaran yang sudah dipahami dan diaplikasikannya?”",
      items: [
        {
          item_no: 1,
          indicator: "Guru memfasilitasi murid untuk menilai kemampuan dirinya sendiri ketika mempelajari sebuah topik.",
          teacher_actions: "Guru membagikan lembar penilaian diri 'English Mastery Check' (skala 1-4) tentang kemahiran memahami teks deskriptif, kosakata kata sifat, dan berbicara di depan kelas.",
          teacher_words: "\"Open your self-assessment checklist: rate your own confidence in using descriptive adjectives and speaking in front of the class today.\""
        },
        {
          item_no: 2,
          indicator: "Guru memfasilitasi murid untuk mengidentifikasi kesulitan dan faktor yang memengaruhi proses belajarnya.",
          teacher_actions: "Guru mengajak murid menuliskan kendala utama dalam memahami audio listening atau merangkai tata bahasa (grammar) pada selembar kertas refleksi.",
          teacher_words: "\"What was the most challenging part of today's lesson? Was it catching the fast audio pronunciation or putting words in the correct adjective order?\""
        },
        {
          item_no: 3,
          indicator: "Guru memfasilitasi murid untuk merumuskan rencana perbaikan pembelajaran berikutnya.",
          teacher_actions: "Guru membimbing murid menuliskan satu komitmen personal untuk memperkaya literasi bahasa Inggris mandiri di rumah.",
          teacher_words: "\"Write one actionable learning goal on your journal: e.g., 'I will watch one 5-minute English sports video with English subtitles every day this week.'\""
        }
      ]
    }
  },

  principlesNotes: "Observasi kelas menunjukkan Ibu Sri Yunati, S.Pd sangat mahir menciptakan atmosfer pembelajaran Bahasa Inggris yang interaktif, komunikatif, dan memotivasi. Penerapan ice-breaking terarah membangun kesadaran belajar sejak awal, materi atlet dikaitkan secara bermakna dengan pembentukan mental juara murid, serta aktivitas permainan Yes/No guessing game dan mini press interview membuat suasana kelas sangat menyenangkan dan hidup.",
  experienceNotes: "Tahapan pengalaman belajar Memahami, Mengaplikasi, dan Merefleksi berjalan sangat terpadu. Murid aktif mengidentifikasi kata sifat melalui audio dan teks, mengaplikasikannya dalam penulisan caption inspiratif dan pidato Hall of Fame, serta menutup pembelajaran dengan refleksi metakognitif penguasaan kosakata baru secara mandiri.",
  generalNotesObs: "Praktik pembelajaran Bahasa Inggris di kelas X-A oleh Ibu Sri Yunati menunjukkan keselarasan penuh dengan rancangan Modul Ajar yang telah disupervisi. Guru menunjukkan keterampilan tinggi dalam memfasilitasi diferensiasi belajar, menerapkan strategi koreksi ramah kesalahan (mistake-friendly), dan mendorong murid aktif berbicara bahasa Inggris dengan percaya diri."
};

async function processTeacher(teacherData) {
  console.log(`\n======================================================`);
  console.log(`Processing ${teacherData.teacherName} (${teacherData.subject})...`);
  console.log(`======================================================`);

  // 1. Fetch current LPA to merge items
  const { data: currentLpa, error: fetchErr } = await supabase
    .from('lesson_plan_analyses')
    .select('*')
    .eq('id', teacherData.lpaId)
    .single();

  if (fetchErr || !currentLpa) {
    console.error(`❌ Could not fetch LPA for ${teacherData.teacherName}:`, fetchErr);
    return;
  }

  // Merge items with detailed critical notes and improvement suggestions (INSTRUMEN 1)
  const updatedItems = currentLpa.items.map(item => {
    const feedback = teacherData.itemsFeedback.find(f => f.item_no === item.item_no);
    return {
      ...item,
      choice: item.choice || "Ya",
      critical_notes: feedback ? feedback.critical_notes : item.critical_notes || "",
      improvement_suggestion: feedback ? feedback.improvement_suggestion : item.improvement_suggestion || ""
    };
  });

  // Prepare Instrument 2 data (Supervisi Kepala Sekolah)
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
  console.log(`Instrument 2 Total Score: ${totalScore}/44 (${percentage}%) [Kategori: Baik]`);

  // Update lesson_plan_analyses (Instrumen 1 & 2)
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

  // Prepare Instrument 3 & 4 data (Classroom Observation)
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

  // Check if observation already exists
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
  await processTeacher(DEVI_DATA);
  await processTeacher(SRI_DATA);

  console.log(`\n======================================================`);
  console.log(`🎉 ALL 2 TEACHERS (Devi Damaianti & Sri Yunati) HAVE BEEN ASSESSED ON INSTRUMENTS 1, 2, 3, AND 4!`);
  console.log(`======================================================`);
}

main();
