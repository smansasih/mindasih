"use client";

import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { setDocumentPrintTitle } from "@/lib/print-helpers";

type MetadataLK = {
  nomorLK: string;
  namaPeserta: string;
  namaSekolah: string;
  kabupaten: string;
  fase: string;
  tanggalDokumen: string;
};

type Bagian1Item = {
  kelompok: string;
  aspirasi: string;
  permasalahan: string;
  kaitanVisiMisi: string;
  catatan: string;
};

type Bagian2Item = {
  tema: string;
  uraian: string;
  sumber: string;
};

type Bagian3Item = {
  temuanUtama: string;
  implikasi: string;
};

type Bagian4State = {
  pertanyaan1: string;
  pertanyaan2: string;
  pertanyaan3: string;
};

type RawResponseItem = {
  respondentName: string;
  roleName: string;
  questionText: string;
  textResponse: string;
  scoreValue?: number | null;
  instrumentTitle: string;
  answeredAt?: string;
};

export default function HeadmasterAspirationsPage() {
  const { profile, isHeadmaster, isSuperAdmin, isAdmin } = useProfile();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<"input-data" | "lk05" | "print">("input-data");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSavedInDb, setIsSavedInDb] = useState(false);

  // Filter & search for Raw Responses Tab
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // LK 05 State
  const [metadata, setMetadata] = useState<MetadataLK>({
    nomorLK: "LK 05. Pemetaan Aspirasi Warga Satuan Pendidikan",
    namaPeserta: "",
    namaSekolah: "",
    kabupaten: "Probolinggo",
    fase: "Implementasi",
    tanggalDokumen: "",
  });

  const [bagian1, setBagian1] = useState<Bagian1Item[]>([]);
  const [bagian2, setBagian2] = useState<Bagian2Item[]>([]);
  const [bagian3, setBagian3] = useState<Bagian3Item[]>([]);
  const [bagian4, setBagian4] = useState<Bagian4State>({
    pertanyaan1: "",
    pertanyaan2: "",
    pertanyaan3: "",
  });

  // Raw responses from incoming surveys
  const [rawResponses, setRawResponses] = useState<{
    guru: RawResponseItem[];
    siswa: RawResponseItem[];
    orangTua: RawResponseItem[];
    komite: RawResponseItem[];
    tendik: RawResponseItem[];
  }>({
    guru: [],
    siswa: [],
    orangTua: [],
    komite: [],
    tendik: [],
  });

  const [headmasterSignatureUrl, setHeadmasterSignatureUrl] = useState<string | null>(null);
  const [headmasterNip, setHeadmasterNip] = useState<string>("-");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (!token) return;

      const res = await fetch("/api/headmaster/aspirations", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await res.json();

      if (result.success && result.data) {
        const { savedLkData, isSaved, rawResponsesByGroup, headmasterSignatureUrl, headmasterNip } = result.data;

        setIsSavedInDb(Boolean(isSaved));

        if (savedLkData) {
          setMetadata(savedLkData.metadata || {});
          setBagian1(savedLkData.bagian1 || []);
          setBagian2(savedLkData.bagian2 || []);
          setBagian3(savedLkData.bagian3 || []);
          setBagian4(savedLkData.bagian4 || { pertanyaan1: "", pertanyaan2: "", pertanyaan3: "" });
        }

        if (rawResponsesByGroup) {
          setRawResponses(rawResponsesByGroup);
        }

        setHeadmasterSignatureUrl(headmasterSignatureUrl);
        setHeadmasterNip(headmasterNip || "-");

        // Default tab selection: if user has saved data or answers, open input-data or lk05
        if (isSaved) {
          // If already saved, headmaster might want to see the document first
          setActiveTab("lk05");
        } else {
          setActiveTab("input-data");
        }
      }
    } catch (err) {
      console.error("Gagal memuat LK 05 Aspirasi:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!profile) return;
    if (!isHeadmaster && !isSuperAdmin && !isAdmin) {
      router.replace("/dashboard");
      return;
    }
    loadData();
  }, [profile, isHeadmaster, isSuperAdmin, isAdmin]);

  const handleSave = async () => {
    setSaving(true);
    setSaveSuccess(false);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (!token) throw new Error("Sesi login berakhir.");

      const payload = {
        metadata,
        bagian1,
        bagian2,
        bagian3,
        bagian4,
      };

      const res = await fetch("/api/headmaster/aspirations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (!result.success) {
        throw new Error(result.message || "Gagal menyimpan.");
      }

      setIsSavedInDb(true);
      setSaveSuccess(true);
      showToast("✓ Lembar Kerja LK 05 Pemetaan Aspirasi berhasil disimpan secara permanen!");
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: any) {
      alert("Gagal menyimpan data: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    setDocumentPrintTitle(`LK05_Pemetaan_Aspirasi_${metadata.namaSekolah || "Sekolah"}`, metadata.namaPeserta || "Kepala_Sekolah");
    window.print();
  };

  // Helper to compile/synthesize incoming responses into LK 05
  const synthesizeResponsesToLK = () => {
    const totalCount =
      rawResponses.guru.length +
      rawResponses.siswa.length +
      rawResponses.orangTua.length +
      rawResponses.komite.length +
      rawResponses.tendik.length;

    if (totalCount === 0) {
      alert("Belum ada data respon yang masuk dari warga sekolah (Guru, Siswa, Orang Tua, Komite/Masyarakat, Tendik). Anda dapat mengisi LK 05 secara manual atau menunggu responden.");
      setActiveTab("lk05");
      return;
    }

    // Helper to extract texts
    const extractText = (items: RawResponseItem[]) =>
      items
        .map((i) => i.textResponse?.trim())
        .filter((t): t is string => Boolean(t && t.length > 0));

    const guruTexts = extractText(rawResponses.guru);
    const siswaTexts = extractText(rawResponses.siswa);
    const orangTuaTexts = extractText(rawResponses.orangTua);
    const komiteTexts = extractText(rawResponses.komite);
    const tendikTexts = extractText(rawResponses.tendik);

    // 1. Bagian 1 Synthesized
    const synthesizedBagian1: Bagian1Item[] = [
      {
        kelompok: "Guru",
        aspirasi: guruTexts.length > 0 
          ? guruTexts.slice(0, 3).join("; ")
          : "Penguatan pelatihan implementasi Pembelajaran Mendalam (Deep Learning) serta media ajar kolaboratif.",
        permasalahan: guruTexts.length > 3
          ? guruTexts.slice(3, 5).join("; ")
          : "Alokasi waktu penyusunan modul ajar diferensiasi dan telaah PPB yang terbatas.",
        kaitanVisiMisi: "Mendukung Visi: Mewujudkan lulusan berkarakter, unggul dalam mutu pembelajaran, dan adaptif terhadap inovasi.",
        catatan: `Ditarik dari ${rawResponses.guru.length} tanggapan guru.`,
      },
      {
        kelompok: "Peserta Didik",
        aspirasi: siswaTexts.length > 0 
          ? siswaTexts.slice(0, 3).join("; ")
          : "Suasana kelas interaktif, variasi metode belajar kontekstual, serta fasilitas pendukung bakat minat.",
        permasalahan: siswaTexts.length > 3
          ? siswaTexts.slice(3, 5).join("; ")
          : "Beban tugas tertulis yang bersamaan dan sarana praktik belajar.",
        kaitanVisiMisi: "Mendukung Misi: Menciptakan lingkungan belajar yang berpusat pada murid dan membangkitkan motivasi intrinsik.",
        catatan: `Ditarik dari ${rawResponses.siswa.length} tanggapan siswa.`,
      },
      {
        kelompok: "Orang Tua / Wali Siswa",
        aspirasi: orangTuaTexts.length > 0 
          ? orangTuaTexts.slice(0, 3).join("; ")
          : "Komunikasi berkala mengenai perkembangan akhlak dan akademik anak serta keterbukaan program sekolah.",
        permasalahan: orangTuaTexts.length > 3
          ? orangTuaTexts.slice(3, 5).join("; ")
          : "Waktu koordinasi langsung antara orang tua dan wali kelas.",
        kaitanVisiMisi: "Mendukung Tujuan: Membangun kemitraan strategis trisentra pendidikan (sekolah, keluarga, masyarakat).",
        catatan: `Ditarik dari ${rawResponses.orangTua.length} tanggapan orang tua.`,
      },
      {
        kelompok: "Komite / Masyarakat",
        aspirasi: komiteTexts.length > 0 
          ? komiteTexts.slice(0, 3).join("; ")
          : "Peningkatan kemitraan dengan dunia usaha, tokoh masyarakat sekitar, dan pelestarian budaya lokal.",
        permasalahan: komiteTexts.length > 3
          ? komiteTexts.slice(3, 5).join("; ")
          : "Keterlibatan mitra eksternal belum terprogram secara berkala.",
        kaitanVisiMisi: "Mendukung Visi: Menghasilkan lulusan berdaya saing global yang berakar pada kearifan lokal.",
        catatan: `Ditarik dari ${rawResponses.komite.length} tanggapan komite & masyarakat.`,
      },
      {
        kelompok: "Tenaga Kependidikan",
        aspirasi: tendikTexts.length > 0 
          ? tendikTexts.slice(0, 3).join("; ")
          : "Peningkatan integrasi sistem informasi administrasi sekolah berbasis digital dan layanan prima.",
        permasalahan: tendikTexts.length > 3
          ? tendikTexts.slice(3, 5).join("; ")
          : "Pengelolaan data berkas manual pada periode evaluasi.",
        kaitanVisiMisi: "Mendukung Misi: Tata kelola satuan pendidikan yang akuntabel, efektif, dan berbasis teknologi.",
        catatan: `Ditarik dari ${rawResponses.tendik.length} tanggapan tenaga kependidikan.`,
      },
    ];

    // 2. Bagian 2 Synthesized Themes
    const synthesizedBagian2: Bagian2Item[] = [
      {
        tema: "Pembelajaran",
        uraian: "Penerapan model pembelajaran aktif yang kontekstual, diferensiasi asesmen, dan penguatan literasi-numerasi murid.",
        sumber: "Guru, Peserta Didik",
      },
      {
        tema: "Lingkungan Belajar",
        uraian: "Penyediaan ruang kelas yang aman, nyaman, inklusif, ramah anak, dan bebas dari perundungan (bullying).",
        sumber: "Peserta Didik, Orang Tua",
      },
      {
        tema: "Karakter Murid",
        uraian: "Pembiasaan budaya positif, profil pelajar Pancasila, kejujuran, integritas, dan kedisiplinan beribadah.",
        sumber: "Guru, Orang Tua, Komite",
      },
      {
        tema: "Kemitraan",
        uraian: "Kolaborasi aktif dengan paguyuban wali murid, dunia usaha/industri, dan tokoh masyarakat sekitar sekolah.",
        sumber: "Komite, Masyarakat, Orang Tua",
      },
      {
        tema: "Lainnya",
        uraian: "Digitalisasi tata kelola administrasi dan peningkatan sarana pendukung teknologi informasi sekolah.",
        sumber: "Tenaga Kependidikan, Guru",
      },
    ];

    // 3. Bagian 3 Synthesized Findings
    const synthesizedBagian3: Bagian3Item[] = [
      {
        temuanUtama: `Berdasarkan ${totalCount} respon warga sekolah, mayoritas menghendaki transformasi pembelajaran yang lebih bermakna, berpusat pada murid, serta lingkungan sekolah yang aman dan nyaman.`,
        implikasi: "Perlu revitalisasi KOSP dengan fokus pada penguatan kompetensi esensial, asesmen autentik, dan pembelajaran berbasis projek nyata.",
      },
      {
        temuanUtama: "Harapan tinggi terhadap penguatan karakter, budaya positif, dan sinergi komunikasi intensif antara sekolah dan orang tua.",
        implikasi: "Penyusunan program budaya positif yang terukur serta optimalisasi forum paguyuban kelas berkala.",
      },
    ];

    // 4. Bagian 4 Synthesized Reflection
    const synthesizedBagian4: Bagian4State = {
      pertanyaan1: "Aspirasi yang paling banyak muncul adalah keinginan bersama untuk mewujudkan pembelajaran yang variatif, berpusat pada murid, lingkungan sekolah yang suportif, serta kemitraan yang transparan dengan orang tua dan masyarakat.",
      pertanyaan2: "Aspirasi penguatan pembelajaran aktif berbasis projek dan pemikiran kritis murid sangat relevan karena menjadi pilar utama implementasi Pembelajaran Mendalam (Deep Learning).",
      pertanyaan3: "Tantangan utama adalah menyelaraskan ekspektasi yang beragam dari berbagai latar belakang warga sekolah serta memastikan tindak lanjut program dijalankan secara konsisten dan terukur.",
    };

    setBagian1(synthesizedBagian1);
    setBagian2(synthesizedBagian2);
    setBagian3(synthesizedBagian3);
    setBagian4(synthesizedBagian4);

    setActiveTab("lk05");
    showToast(`⚡ Berhasil menarik dan merangkum ${totalCount} data respon warga sekolah ke dalam LK 05! Silakan tinjau dan klik Simpan.`);
  };

  // Helper to load standard template example
  const loadExampleTemplate = () => {
    setBagian1([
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
    ]);

    setBagian2([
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
    ]);

    setBagian3([
      {
        temuanUtama: "Mayoritas warga sekolah menghendaki transformasi pembelajaran yang lebih bermakna dan berorientasi pada pemahaman mendalam bukan sekadar hafalan.",
        implikasi: "Perlu revitalisasi KOSP dengan fokus pada penguatan kompetensi esensial dan pembelajaran berbasis projek nyata.",
      },
      {
        temuanUtama: "Harapan tinggi terhadap penguatan karakter dan lingkungan belajar yang aman serta suportif.",
        implikasi: "Penyusunan program budaya positif sekolah yang terukur dan pelibatan konseling serta pembiasaan nilai kebajikan.",
      },
    ]);

    setBagian4({
      pertanyaan1: "Aspirasi yang paling banyak muncul adalah keinginan untuk mewujudkan pembelajaran yang variatif, berpusat pada murid, lingkungan sekolah yang inklusif dan menyenangkan, serta kemitraan yang transparan dengan orang tua.",
      pertanyaan2: "Aspirasi penguatan pembelajaran aktif berbasis projek dan pemikiran kritis murid sangat relevan karena menjadi pilar utama implementasi Pembelajaran Mendalam (Deep Learning).",
      pertanyaan3: "Tantangan utama adalah menyelaraskan ekspektasi yang beragam dari berbagai latar belakang warga sekolah serta memastikan keterlibatan seluruh unsur secara inklusif dan berkelanjutan.",
    });

    showToast("📋 Template standar LK 05 telah disematkan ke formulir.");
  };

  const handleClearForm = () => {
    if (!confirm("Apakah Anda yakin ingin mengosongkan seluruh isian formulir LK 05?")) return;
    setBagian1([
      { kelompok: "Guru", aspirasi: "", permasalahan: "", kaitanVisiMisi: "", catatan: "" },
      { kelompok: "Peserta Didik", aspirasi: "", permasalahan: "", kaitanVisiMisi: "", catatan: "" },
      { kelompok: "Orang Tua / Wali Siswa", aspirasi: "", permasalahan: "", kaitanVisiMisi: "", catatan: "" },
      { kelompok: "Komite / Masyarakat", aspirasi: "", permasalahan: "", kaitanVisiMisi: "", catatan: "" },
      { kelompok: "Tenaga Kependidikan", aspirasi: "", permasalahan: "", kaitanVisiMisi: "", catatan: "" },
    ]);
    setBagian2([
      { tema: "Pembelajaran", uraian: "", sumber: "Guru, Peserta Didik" },
      { tema: "Lingkungan Belajar", uraian: "", sumber: "Peserta Didik, Orang Tua" },
      { tema: "Karakter Murid", uraian: "", sumber: "Guru, Orang Tua, Komite" },
      { tema: "Kemitraan", uraian: "", sumber: "Komite, Masyarakat, Orang Tua" },
      { tema: "Lainnya", uraian: "", sumber: "Tenaga Kependidikan" },
    ]);
    setBagian3([{ temuanUtama: "", implikasi: "" }]);
    setBagian4({ pertanyaan1: "", pertanyaan2: "", pertanyaan3: "" });
    showToast("Formulir LK 05 telah dikosongkan.");
  };

  // Row management helpers
  const addBagian1Row = () => {
    setBagian1([...bagian1, { kelompok: "Kelompok Warga Baru", aspirasi: "", permasalahan: "", kaitanVisiMisi: "", catatan: "" }]);
  };
  const removeBagian1Row = (index: number) => {
    if (bagian1.length <= 1) return;
    setBagian1(bagian1.filter((_, i) => i !== index));
  };
  const addBagian2Row = () => {
    setBagian2([...bagian2, { tema: "Tema Baru", uraian: "", sumber: "Warga Satuan Pendidikan" }]);
  };
  const removeBagian2Row = (index: number) => {
    if (bagian2.length <= 1) return;
    setBagian2(bagian2.filter((_, i) => i !== index));
  };
  const addBagian3Row = () => {
    setBagian3([...bagian3, { temuanUtama: "", implikasi: "" }]);
  };
  const removeBagian3Row = (index: number) => {
    if (bagian3.length <= 1) return;
    setBagian3(bagian3.filter((_, i) => i !== index));
  };

  // Filtered raw responses for Tab 1
  const allRawResponsesList = useMemo(() => {
    const list: (RawResponseItem & { groupKey: string })[] = [];
    rawResponses.guru.forEach((item) => list.push({ ...item, groupKey: "GURU" }));
    rawResponses.siswa.forEach((item) => list.push({ ...item, groupKey: "SISWA" }));
    rawResponses.orangTua.forEach((item) => list.push({ ...item, groupKey: "ORANG_TUA" }));
    rawResponses.komite.forEach((item) => list.push({ ...item, groupKey: "KOMITE" }));
    rawResponses.tendik.forEach((item) => list.push({ ...item, groupKey: "TENDIK" }));
    return list;
  }, [rawResponses]);

  const filteredResponses = useMemo(() => {
    return allRawResponsesList.filter((item) => {
      const matchRole = roleFilter === "ALL" || item.groupKey === roleFilter;
      const matchQuery =
        !searchQuery ||
        item.respondentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.questionText.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.textResponse.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.roleName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchRole && matchQuery;
    });
  }, [allRawResponsesList, roleFilter, searchQuery]);

  const totalRawCount = allRawResponsesList.length;

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-300">
      
      {/* ======================================================== */}
      {/* TOP HEADER & ACTION BAR                                  */}
      {/* ======================================================== */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-xs border border-indigo-200 dark:border-indigo-800">
              Modul Pemetaan Aspirasi Satuan Pendidikan
            </span>
            <span className="text-xs text-slate-400">Fase Implementasi</span>
            {isSavedInDb && (
              <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-extrabold">
                ✓ LK 05 Tersimpan
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            Pemetaan Aspirasi Warga Satuan Pendidikan
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Penjaringan input dari Guru, Tendik, Siswa, Komite & Masyarakat untuk diselaraskan ke dalam LK 05.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={synthesizeResponsesToLK}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold transition shadow-md shadow-indigo-500/20 flex items-center gap-1.5"
            title="Rangkum seluruh tanggapan masuk warga sekolah ke LK 05"
          >
            <span>⚡</span>
            <span>Tarik Kesimpulan ke LK 05</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center gap-1.5 border border-slate-300 dark:border-slate-700"
          >
            <span>🖨️</span>
            <span>Cetak PDF</span>
          </button>

          {activeTab === "lk05" && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-md shadow-emerald-600/20 disabled:opacity-50 flex items-center gap-1.5"
            >
              {saving ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <span>💾</span>
                  <span>Simpan LK 05</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Notification Toast */}
      {toastMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100 text-xs font-bold animate-in fade-in flex items-center justify-between shadow-sm print:hidden">
          <div className="flex items-center gap-2">
            <span className="text-base">📢</span>
            <span>{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-emerald-600 hover:text-emerald-800 text-xs">
            ✕
          </button>
        </div>
      )}

      {/* ======================================================== */}
      {/* SUB-MENU TABS NAVIGATION                                 */}
      {/* ======================================================== */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto print:hidden">
        <button
          onClick={() => setActiveTab("input-data")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "input-data"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60"
          }`}
        >
          <span>📥</span>
          <span>Data Input Warga Sekolah</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              activeTab === "input-data"
                ? "bg-white/20 text-white"
                : "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
            }`}
          >
            {totalRawCount}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("lk05")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "lk05"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60"
          }`}
        >
          <span>📑</span>
          <span>Lembar Kerja LK 05</span>
          {isSavedInDb && <span className="w-2 h-2 rounded-full bg-emerald-400"></span>}
        </button>

        <button
          onClick={() => setActiveTab("print")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "print"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60"
          }`}
        >
          <span>🖨️</span>
          <span>Pratinjau Cetak Resmi</span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: DATA INPUT WARGA SEKOLAH                          */}
      {/* ======================================================== */}
      {activeTab === "input-data" && (
        <div className="space-y-4 print:hidden animate-in fade-in duration-200">
          
          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            <div className="glass-card p-3 rounded-2xl border-l-4 border-l-indigo-600">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Total Respon</div>
              <div className="text-xl font-black text-indigo-600 dark:text-indigo-400">{totalRawCount}</div>
            </div>
            <div className="glass-card p-3 rounded-2xl border-l-4 border-l-emerald-500">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Guru</div>
              <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">{rawResponses.guru.length}</div>
            </div>
            <div className="glass-card p-3 rounded-2xl border-l-4 border-l-sky-500">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Peserta Didik</div>
              <div className="text-xl font-black text-sky-600 dark:text-sky-400">{rawResponses.siswa.length}</div>
            </div>
            <div className="glass-card p-3 rounded-2xl border-l-4 border-l-rose-500">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Orang Tua</div>
              <div className="text-xl font-black text-rose-600 dark:text-rose-400">{rawResponses.orangTua.length}</div>
            </div>
            <div className="glass-card p-3 rounded-2xl border-l-4 border-l-purple-500">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Komite / Masy.</div>
              <div className="text-xl font-black text-purple-600 dark:text-purple-400">{rawResponses.komite.length}</div>
            </div>
            <div className="glass-card p-3 rounded-2xl border-l-4 border-l-amber-500">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Tendik</div>
              <div className="text-xl font-black text-amber-600 dark:text-amber-400">{rawResponses.tendik.length}</div>
            </div>
          </div>

          {/* Filtering & Search Bar */}
          <div className="glass-card p-4 rounded-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-slate-500 mr-1">Filter Kelompok:</span>
              {[
                { key: "ALL", label: "Semua" },
                { key: "GURU", label: "Guru" },
                { key: "SISWA", label: "Siswa" },
                { key: "ORANG_TUA", label: "Orang Tua" },
                { key: "KOMITE", label: "Komite/Masyarakat" },
                { key: "TENDIK", label: "Tendik" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setRoleFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    roleFilter === tab.key
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="w-full sm:w-72 relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama / butir / isi..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-indigo-500 text-slate-900 dark:text-white"
              />
              <span className="absolute left-2.5 top-2 text-slate-400 text-xs">🔍</span>
            </div>
          </div>

          {/* Incoming Responses List */}
          {totalRawCount === 0 ? (
            <div className="glass-card p-10 rounded-3xl text-center space-y-3 border-2 border-dashed border-slate-200 dark:border-slate-800">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-2xl">
                📥
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Belum Ada Data Input Masuk dari Warga Sekolah
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Warga sekolah (Guru, Tendik, Siswa, Komite/Masyarakat) belum menyelesaikan pengisian instrumen kuesioner. Tanggapan yang masuk nantinya akan otomatis muncul di halaman ini dan dapat ditarik ke LK 05.
              </p>
              <div className="pt-2 flex items-center justify-center gap-3 flex-wrap">
                <button
                  onClick={() => setActiveTab("lk05")}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition"
                >
                  Buka Lembar Kerja LK 05 (Input Manual)
                </button>
                <button
                  onClick={loadExampleTemplate}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition border border-slate-200 dark:border-slate-700"
                >
                  Salin Template Standar LK 05
                </button>
              </div>
            </div>
          ) : filteredResponses.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
              Tidak ada data respon yang cocok dengan filter atau kata kunci pencarian.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredResponses.map((item, idx) => (
                <div
                  key={idx}
                  className="glass-card p-4 rounded-2xl space-y-2 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 transition duration-200 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                        {item.roleName}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {item.answeredAt ? new Date(item.answeredAt).toLocaleString("id-ID") : "-"}
                      </span>
                    </div>

                    <div className="font-bold text-xs text-slate-900 dark:text-white">
                      {item.respondentName}
                    </div>

                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      📋 <strong>Pertanyaan:</strong> {item.questionText}
                    </div>
                  </div>

                  <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    {item.textResponse ? (
                      <div className="p-2.5 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 text-indigo-950 dark:text-indigo-200 text-xs leading-relaxed italic">
                        "{item.textResponse}"
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <span className="font-semibold">Skor Pilihan:</span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-bold text-indigo-600">
                          {item.scoreValue}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2 & TAB 3: LEMBAR KERJA LK 05 (EDITOR & PRINT)       */}
      {/* ======================================================== */}
      {(activeTab === "lk05" || activeTab === "print") && (
        <div className="space-y-6">
          
          {/* Quick Toolbar for LK 05 Editor */}
          {activeTab === "lk05" && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs print:hidden">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-medium">
                <span>📌 Status LK 05:</span>
                <span className={`font-bold ${isSavedInDb ? "text-emerald-600" : "text-amber-600"}`}>
                  {isSavedInDb ? "Tersimpan Permanen di Sistem" : "Draf / Belum Disimpan"}
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={synthesizeResponsesToLK}
                  className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-bold hover:bg-indigo-100 transition"
                  title="Otomatis isi ringkasan dari tanggapan warga sekolah"
                >
                  ⚡ Tarik dari Data Respon ({totalRawCount})
                </button>

                <button
                  type="button"
                  onClick={loadExampleTemplate}
                  className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-300 dark:hover:bg-slate-700 transition"
                  title="Gunakan contoh teks sesuai pedoman LK 05"
                >
                  📋 Contoh Template
                </button>

                <button
                  type="button"
                  onClick={handleClearForm}
                  className="px-3 py-1.5 rounded-xl text-rose-600 dark:text-rose-400 font-bold hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                  title="Kosongkan seluruh isian"
                >
                  🗑️ Kosongkan
                </button>
              </div>
            </div>
          )}

          {/* Official Document Container */}
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8 print:p-0 print:border-none print:shadow-none print:bg-white print:text-black">
            
            {/* Document Header */}
            <div className="border-b-2 border-slate-900 dark:border-slate-100 pb-4 text-center space-y-1.5 print:border-black">
              <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white uppercase print:text-black">
                {metadata.nomorLK}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium print:text-gray-700">
                Penyelarasan Visi, Misi, dan Tujuan Satuan Pendidikan Berdasarkan Aspirasi Warga Sekolah
              </p>
            </div>

            {/* Metadata Section */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-950/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 print:bg-transparent print:border print:border-black print:p-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold w-36 shrink-0 text-slate-700 dark:text-slate-300 print:text-black">Nama Peserta / KS:</span>
                  <input
                    type="text"
                    value={metadata.namaPeserta}
                    onChange={(e) => setMetadata({ ...metadata, namaPeserta: e.target.value })}
                    className="flex-1 font-semibold bg-transparent border-b border-dotted border-slate-400 outline-none text-slate-900 dark:text-white print:text-black"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold w-36 shrink-0 text-slate-700 dark:text-slate-300 print:text-black">Satuan Pendidikan:</span>
                  <input
                    type="text"
                    value={metadata.namaSekolah}
                    onChange={(e) => setMetadata({ ...metadata, namaSekolah: e.target.value })}
                    className="flex-1 font-semibold bg-transparent border-b border-dotted border-slate-400 outline-none text-slate-900 dark:text-white print:text-black"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold w-28 shrink-0 text-slate-700 dark:text-slate-300 print:text-black">Kabupaten/Kota:</span>
                  <input
                    type="text"
                    value={metadata.kabupaten}
                    onChange={(e) => setMetadata({ ...metadata, kabupaten: e.target.value })}
                    className="flex-1 font-semibold bg-transparent border-b border-dotted border-slate-400 outline-none text-slate-900 dark:text-white print:text-black"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold w-28 shrink-0 text-slate-700 dark:text-slate-300 print:text-black">Fase:</span>
                  <input
                    type="text"
                    value={metadata.fase}
                    onChange={(e) => setMetadata({ ...metadata, fase: e.target.value })}
                    className="flex-1 font-semibold bg-transparent border-b border-dotted border-slate-400 outline-none text-slate-900 dark:text-white print:text-black"
                  />
                </div>
              </div>
            </div>

            {/* Petunjuk Pengisian */}
            <div className="p-3.5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900/40 text-xs space-y-1 print:hidden">
              <strong className="text-indigo-950 dark:text-indigo-200 font-bold block mb-1">
                📌 Petunjuk Pengisian LK 05:
              </strong>
              <ol className="list-decimal list-inside space-y-0.5 text-slate-600 dark:text-slate-300">
                <li>Laksanakan kegiatan penjaringan aspirasi warga satuan pendidikan melalui kuesioner digital MINDASIH.</li>
                <li>Catat aspirasi yang disampaikan oleh setiap kelompok warga satuan pendidikan (Guru, Siswa, Orang Tua, Komite, Tendik).</li>
                <li>Identifikasi keterkaitan aspirasi dengan pengembangan visi, misi, dan tujuan satuan pendidikan.</li>
                <li>Kelompokkan aspirasi berdasarkan tema atau fokus pengembangan sekolah.</li>
                <li>Susun ringkasan hasil aspirasi sebagai bahan penyelarasan visi, misi, dan tujuan satuan pendidikan.</li>
              </ol>
            </div>

            {/* ======================================================== */}
            {/* BAGIAN 1: PEMETAAN ASPIRASI WARGA SATUAN PENDIDIKAN     */}
            {/* ======================================================== */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider print:text-black">
                  Bagian 1. Pemetaan Aspirasi Warga Satuan Pendidikan
                </h3>
                <button
                  type="button"
                  onClick={addBagian1Row}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline print:hidden flex items-center gap-1"
                >
                  <span>+ Tambah Baris Kelompok</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-slate-300 dark:border-slate-700 print:border-black">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 print:bg-gray-100 print:text-black">
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[18%]">
                        Kelompok Warga Satuan Pendidikan
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[23%]">
                        Aspirasi / Harapan
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[20%]">
                        Permasalahan yang Disampaikan
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[22%]">
                        Kaitan dengan Visi, Misi, dan Tujuan
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[17%]">
                        Catatan
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 p-2 text-center w-8 print:hidden"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {bagian1.map((item, idx) => (
                      <tr key={idx} className="align-top hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 font-bold text-slate-900 dark:text-white print:text-black">
                          <input
                            type="text"
                            value={item.kelompok}
                            onChange={(e) => {
                              const updated = [...bagian1];
                              updated[idx].kelompok = e.target.value;
                              setBagian1(updated);
                            }}
                            className="w-full font-bold bg-transparent outline-none border-b border-transparent focus:border-indigo-500 print:border-none"
                          />
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.aspirasi}
                            onChange={(e) => {
                              const updated = [...bagian1];
                              updated[idx].aspirasi = e.target.value;
                              setBagian1(updated);
                            }}
                            placeholder="Tuliskan aspirasi / harapan..."
                            className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                          />
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.permasalahan}
                            onChange={(e) => {
                              const updated = [...bagian1];
                              updated[idx].permasalahan = e.target.value;
                              setBagian1(updated);
                            }}
                            placeholder="Tuliskan permasalahan..."
                            className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                          />
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.kaitanVisiMisi}
                            onChange={(e) => {
                              const updated = [...bagian1];
                              updated[idx].kaitanVisiMisi = e.target.value;
                              setBagian1(updated);
                            }}
                            placeholder="Kaitan visi misi..."
                            className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                          />
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.catatan}
                            onChange={(e) => {
                              const updated = [...bagian1];
                              updated[idx].catatan = e.target.value;
                              setBagian1(updated);
                            }}
                            placeholder="Catatan..."
                            className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                          />
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => removeBagian1Row(idx)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                            title="Hapus baris ini"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ======================================================== */}
            {/* BAGIAN 2: PENGELOMPOKAN ASPIRASI                         */}
            {/* ======================================================== */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider print:text-black">
                  Bagian 2. Pengelompokan Aspirasi
                </h3>
                <button
                  type="button"
                  onClick={addBagian2Row}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline print:hidden flex items-center gap-1"
                >
                  <span>+ Tambah Tema Aspirasi</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-slate-300 dark:border-slate-700 print:border-black">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 print:bg-gray-100 print:text-black">
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[25%]">
                        Tema Aspirasi
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[50%]">
                        Uraian Aspirasi
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[25%]">
                        Sumber (Warga Satuan Pendidikan)
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 p-2 text-center w-8 print:hidden"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {bagian2.map((item, idx) => (
                      <tr key={idx} className="align-top hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 font-bold text-slate-900 dark:text-white print:text-black">
                          <input
                            type="text"
                            value={item.tema}
                            onChange={(e) => {
                              const updated = [...bagian2];
                              updated[idx].tema = e.target.value;
                              setBagian2(updated);
                            }}
                            className="w-full font-bold bg-transparent outline-none border-b border-transparent focus:border-indigo-500 print:border-none"
                          />
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={2}
                            value={item.uraian}
                            onChange={(e) => {
                              const updated = [...bagian2];
                              updated[idx].uraian = e.target.value;
                              setBagian2(updated);
                            }}
                            placeholder="Uraian tema aspirasi..."
                            className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                          />
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <input
                            type="text"
                            value={item.sumber}
                            onChange={(e) => {
                              const updated = [...bagian2];
                              updated[idx].sumber = e.target.value;
                              setBagian2(updated);
                            }}
                            placeholder="Sumber responden..."
                            className="w-full bg-transparent outline-none text-xs"
                          />
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => removeBagian2Row(idx)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                            title="Hapus baris ini"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ======================================================== */}
            {/* BAGIAN 3: RINGKASAN HASIL ASPIRASI                       */}
            {/* ======================================================== */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider print:text-black">
                  Bagian 3. Ringkasan Hasil Aspirasi
                </h3>
                <button
                  type="button"
                  onClick={addBagian3Row}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline print:hidden flex items-center gap-1"
                >
                  <span>+ Tambah Temuan Utama</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-slate-300 dark:border-slate-700 print:border-black">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 print:bg-gray-100 print:text-black">
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[50%]">
                        Temuan Utama
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[50%]">
                        Implikasi terhadap visi, misi, dan tujuan satuan pendidikan
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 p-2 text-center w-8 print:hidden"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {bagian3.map((item, idx) => (
                      <tr key={idx} className="align-top hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={2}
                            value={item.temuanUtama}
                            onChange={(e) => {
                              const updated = [...bagian3];
                              updated[idx].temuanUtama = e.target.value;
                              setBagian3(updated);
                            }}
                            placeholder="Tuliskan temuan utama..."
                            className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                          />
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={2}
                            value={item.implikasi}
                            onChange={(e) => {
                              const updated = [...bagian3];
                              updated[idx].implikasi = e.target.value;
                              setBagian3(updated);
                            }}
                            placeholder="Tuliskan implikasi program..."
                            className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                          />
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => removeBagian3Row(idx)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                            title="Hapus baris ini"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ======================================================== */}
            {/* BAGIAN 4: REFLEKSI PESERTA (KEPALA SEKOLAH)              */}
            {/* ======================================================== */}
            <div className="space-y-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider print:text-black">
                Bagian 4. Refleksi Peserta
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-slate-300 dark:border-slate-700 print:border-black">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 print:bg-gray-100 print:text-black">
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[40%]">
                        Pertanyaan Refleksi
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[60%]">
                        Jawaban & Uraian Refleksi Kepala Sekolah
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="align-top">
                      <td className="border border-slate-300 dark:border-slate-700 print:border-black p-3 font-semibold text-slate-900 dark:text-white print:text-black">
                        Apa aspirasi yang paling banyak muncul?
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2">
                        <textarea
                          rows={3}
                          value={bagian4.pertanyaan1}
                          onChange={(e) => setBagian4({ ...bagian4, pertanyaan1: e.target.value })}
                          placeholder="Tuliskan ulasan aspirasi dominan..."
                          className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                        />
                      </td>
                    </tr>

                    <tr className="align-top">
                      <td className="border border-slate-300 dark:border-slate-700 print:border-black p-3 font-semibold text-slate-900 dark:text-white print:text-black">
                        Aspirasi mana yang paling relevan untuk mendukung implementasi Pembelajaran Mendalam?
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2">
                        <textarea
                          rows={3}
                          value={bagian4.pertanyaan2}
                          onChange={(e) => setBagian4({ ...bagian4, pertanyaan2: e.target.value })}
                          placeholder="Tuliskan relevansi aspirasi dengan implementasi Pembelajaran Mendalam..."
                          className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                        />
                      </td>
                    </tr>

                    <tr className="align-top">
                      <td className="border border-slate-300 dark:border-slate-700 print:border-black p-3 font-semibold text-slate-900 dark:text-white print:text-black">
                        Tantangan dalam menjaring aspirasi warga satuan pendidikan
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2">
                        <textarea
                          rows={3}
                          value={bagian4.pertanyaan3}
                          onChange={(e) => setBagian4({ ...bagian4, pertanyaan3: e.target.value })}
                          placeholder="Tuliskan kendala atau tantangan yang dihadapi saat penjaringan aspirasi..."
                          className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* ======================================================== */}
            {/* TANDA TANGAN & PENGESAHAN DOKUMEN                         */}
            {/* ======================================================== */}
            <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex justify-end text-xs print:pt-4 print:border-black">
              <div className="w-64 text-center space-y-2">
                <p className="text-slate-600 dark:text-slate-400 print:text-black">
                  {metadata.kabupaten}, {metadata.tanggalDokumen || "........................ 2026"}
                </p>
                <p className="font-bold text-slate-900 dark:text-white print:text-black">
                  Kepala {metadata.namaSekolah || "SMA Negeri 1 Sumberasih"},
                </p>

                <div className="h-20 flex items-center justify-center">
                  {headmasterSignatureUrl ? (
                    <img
                      src={headmasterSignatureUrl}
                      alt="Tanda Tangan Digital / Barcode Kepala Sekolah"
                      className="h-16 w-auto object-contain mx-auto"
                    />
                  ) : (
                    <div className="text-[10px] text-slate-400 italic">
                      [Tanda Tangan Digital]
                    </div>
                  )}
                </div>

                <div>
                  <p className="font-black underline text-slate-900 dark:text-white print:text-black">
                    {metadata.namaPeserta || "Muhlas Fauzi, S.Pd., M.Pd"}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 print:text-black">
                    NIP. {headmasterNip}
                  </p>
                </div>
              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
