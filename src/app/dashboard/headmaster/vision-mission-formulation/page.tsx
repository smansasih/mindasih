"use client";

import { useEffect, useState } from "react";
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
  komponen: string;
  temuanRpp: string;
  kesesuaianPPB: "Sudah" | "Sebagian" | "Belum" | string;
  catatan: string;
};

type Bagian2Item = {
  komponen: string;
  kesenjangan: string;
  dampak: string;
};

type Bagian3Item = {
  komponen: string;
  rumusanSaatIni: string;
  perbaikan: string;
  rumusanBaru: string;
};

type Bagian4State = {
  pertanyaan1: string;
  pertanyaan2: string;
  pertanyaan3: string;
};

type RppSummaryItem = {
  id: string;
  teacherName: string;
  subject: string;
  className: string;
  topic: string;
  status: string;
  score: number;
  conclusion: string;
  headmasterNotes: string;
  criticalPoints: {
    itemNo: number;
    aspect: string;
    criticalNotes: string;
    improvementSuggestion: string;
    choice: string;
  }[];
  reviewedAt: string;
};

export default function VisionMissionFormulationPage() {
  const { profile, isHeadmaster, isSuperAdmin, isAdmin } = useProfile();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<"lk06" | "rpp-sources" | "print">("lk06");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSavedInDb, setIsSavedInDb] = useState(false);

  // LK 06 States
  const [metadata, setMetadata] = useState<MetadataLK>({
    nomorLK: "LK 06. Perumusan Visi, Misi, dan Tujuan Satuan Pendidikan",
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

  const [rppSummaries, setRppSummaries] = useState<RppSummaryItem[]>([]);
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

      const res = await fetch("/api/headmaster/vision-mission-formulation", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await res.json();

      if (result.success && result.data) {
        const { savedLkData, isSaved, rppSummaries, headmasterSignatureUrl, headmasterNip } = result.data;

        setIsSavedInDb(Boolean(isSaved));

        if (savedLkData) {
          setMetadata(savedLkData.metadata || {});
          setBagian1(savedLkData.bagian1 || []);
          setBagian2(savedLkData.bagian2 || []);
          setBagian3(savedLkData.bagian3 || []);
          setBagian4(savedLkData.bagian4 || { pertanyaan1: "", pertanyaan2: "", pertanyaan3: "" });
        }

        if (rppSummaries) {
          setRppSummaries(rppSummaries);
        }

        setHeadmasterSignatureUrl(headmasterSignatureUrl);
        setHeadmasterNip(headmasterNip || "-");
      }
    } catch (err) {
      console.error("Gagal memuat LK 06:", err);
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

      const res = await fetch("/api/headmaster/vision-mission-formulation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (!result.success) throw new Error(result.message || "Gagal menyimpan.");

      setIsSavedInDb(true);
      showToast("✓ Dokumen LK 06 Perumusan Visi, Misi & Tujuan berhasil disimpan secara permanen!");
    } catch (err: any) {
      alert("Gagal menyimpan data: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    setDocumentPrintTitle(`LK06_Perumusan_Visi_Misi_${metadata.namaSekolah || "Sekolah"}`, metadata.namaPeserta || "Kepala_Sekolah");
    window.print();
  };

  // Helper: Synthesize from RPP Supervision Data
  const synthesizeFromRpp = () => {
    if (rppSummaries.length === 0) {
      alert("Belum ada data supervisi telaah RPP guru yang tersimpan di sistem. Anda dapat mengisi LK 06 secara mandiri atau memuat template contoh.");
      return;
    }

    const teacherCount = rppSummaries.length;
    const allConclusions = rppSummaries.map((r) => `${r.teacherName} (${r.subject}): ${r.conclusion}`).join("; ");
    const criticalSamples = rppSummaries
      .flatMap((r) => r.criticalPoints.map((cp) => cp.criticalNotes))
      .filter(Boolean)
      .slice(0, 3)
      .join("; ");

    setBagian1([
      {
        komponen: "Visi",
        temuanRpp: `Berdasarkan telaah ${teacherCount} RPP guru, sebagian besar telah mengintegrasikan tujuan berpusat pada murid, namun penguatan diferensiasi mendalam masih bertahap: ${criticalSamples || allConclusions.slice(0, 180)}`,
        kesesuaianPPB: "Sebagian",
        catatan: "Perlu pendampingan berkala dalam merancang asesmen autentik dan bermakna.",
      },
      {
        komponen: "Misi",
        temuanRpp: `Praktik di kelas menunjukkan penerapan model pembelajaran aktif berbasis projek, namun integrasi literasi-numerasi lintas mata pelajaran perlu disinkronkan.`,
        kesesuaianPPB: "Sebagian",
        catatan: "Penyelarasan rubrik telaah modul ajar di tingkat MGMP sekolah.",
      },
      {
        komponen: "Tujuan",
        temuanRpp: `Sebagian besar target pencapaian murid dalam RPP sudah terukur, namun penekanan pada kemandirian berpikir kritis dan profil pelajar Pancasila perlu dipertajam.`,
        kesesuaianPPB: "Sudah",
        catatan: "Dukungan fasilitas dan media pembelajaran interaktif dioptimalkan.",
      },
    ]);

    setBagian2([
      {
        komponen: "Visi",
        kesenjangan: "Visi mengharapkan lulusan berdaya saing global dan mandiri, namun beberapa RPP masih dominan berorientasi pada penyelesaian materi teks ketimbang penalaran mendalam.",
        dampak: "Potensi murid dalam berpikir kritis dan pemecahan masalah kontekstual belum terfasilitasi secara optimal.",
      },
      {
        komponen: "Misi",
        kesenjangan: "Misi menekankan kolaborasi dan inovasi, namun kegiatan pembelajaran kelompok dalam modul ajar belum sepenuhnya menerapkan peran diferensiasi yang jelas.",
        dampak: "Interaksi antar murid dalam kelompok belum merata.",
      },
      {
        komponen: "Tujuan",
        kesenjangan: "Tujuan kurikulum menargetkan ketuntasan kompetensi esensial, namun format instrumen asesmen masih terfokus pada tes kognitif pilihan ganda.",
        dampak: "Karakter dan portofolio karya murid kurang terdokumentasi komprehensif.",
      },
    ]);

    setBagian3([
      {
        komponen: "Visi",
        rumusanSaatIni: "Terwujudnya peserta didik yang beriman, berilmu, dan berdaya saing.",
        perbaikan: "Menyelaraskan orientasi pembelajaran mendalam (Deep Learning), karakter luhur, dan adaptabilitas digital.",
        rumusanBaru: "Terwujudnya Insan Pembelajar Sepanjang Hayat yang Berkarakter Luhur, Unggul dalam Mutu, Adaptif terhadap Inovasi, dan Berwawasan Global.",
      },
      {
        komponen: "Misi",
        rumusanSaatIni: "Melaksanakan proses belajar mengajar secara efektif dan meningkatkan kedisiplinan sekolah.",
        perbaikan: "Merumuskan misi operasional berpusat pada murid melalui lingkungan belajar yang aman, inklusif, dan interaktif.",
        rumusanBaru: "1. Menyelenggarakan Pembelajaran Mendalam yang kontekstual, bermakna, dan membangkitkan motivasi intrinsik murid. 2. Membangun ekosistem sekolah yang aman, ramah anak, dan bebas dari perundungan.",
      },
      {
        komponen: "Tujuan",
        rumusanSaatIni: "Meningkatkan persentase kelulusan dan prestasi siswa.",
        perbaikan: "Mengukur ketercapaian kompetensi esensial, portofolio karya nyata, serta kesiapan lulusan melanjutkan pendidikan/karier.",
        rumusanBaru: "1. 100% guru menerapkan asesmen autentik dan pembelajaran diferensiasi. 2. Terwujudnya lulusan yang memiliki kemandirian nalar kritis dan integritas moral yang kokoh.",
      },
    ]);

    setBagian4({
      pertanyaan1: "Perubahan utama bergeser dari sekadar capaian administratif nilai kognitif menjadi penguatan proses penalaran mendalam (Deep Learning), relevansi kontekstual, dan pembiasaan budaya positif di kelas.",
      pertanyaan2: "Sebagian besar sudah mulai mendukung, namun butuh penguatan berkelanjutan pada aspek telaah perencanaan modul ajar dan supervisi klinis antar guru serumpun.",
      pertanyaan3: "Menyelenggarakan workshop penulisan modul ajar terintegrasi PPB, coaching klinis supervisi, dan menyelaraskan rumusan baru ini ke dalam dokumen KOSP & RKS.",
    });

    setActiveTab("lk06");
    showToast(`⚡ Berhasil merumuskan LK 06 dari data supervisi telaah RPP ${teacherCount} guru!`);
  };

  const loadExampleTemplate = () => {
    setBagian1([
      {
        komponen: "Visi",
        temuanRpp: "RPP guru menunjukkan upaya mengaktifkan murid melalui diskusi kelompok dan penggunaan media digital, namun penguatan asesmen refleksi diri masih perlu ditingkatkan.",
        kesesuaianPPB: "Sebagian",
        catatan: "Perlu pendampingan telaah modul ajar berkelanjutan.",
      },
      {
        komponen: "Misi",
        temuanRpp: "Sebagian besar modul ajar sudah memuat kegiatan berbasis projek kontekstual sesuai tema isu lingkungan dan kearifan lokal.",
        kesesuaianPPB: "Sudah",
        catatan: "Jadwal gelar karya projek perlu disinkronkan dalam kalender akademik.",
      },
      {
        komponen: "Tujuan",
        temuanRpp: "Target ketercapaian indikator pembelajaran masih dominan pada penguasaan materi tekstual dan belum merata pada diferensiasi profil belajar murid.",
        kesesuaianPPB: "Sebagian",
        catatan: "Pelatihan asesmen diagnostik awal diperbanyak.",
      },
    ]);

    setBagian2([
      {
        komponen: "Visi",
        kesenjangan: "Visi menginginkan murid kritis dan mandiri, namun proses pembelajaran di beberapa mapel masih didominasi ceramah satu arah.",
        dampak: "Keterlibatan aktif dan motivasi intrinsik murid belum terbangun maksimal.",
      },
      {
        komponen: "Misi",
        kesenjangan: "Misi mendorong kolaborasi, namun sarana ruang praktik dan sumber belajar mandiri masih perlu peremajaan.",
        dampak: "Eksplorasi eksperimen dan proyek murid terbatas.",
      },
      {
        komponen: "Tujuan",
        kesenjangan: "Tujuan mengharapkan lulusan adaptif inovatif, namun integrasi literasi digital belum merata di semua tingkatan kelas.",
        dampak: "Kecakapan digital murid baru optimal pada mapel tertentu.",
      },
    ]);

    setBagian3([
      {
        komponen: "Visi",
        rumusanSaatIni: "Terwujudnya sekolah berprestasi, beriman, dan berbudaya lingkungan.",
        perbaikan: "Menambahkan penekanan pada Pembelajaran Mendalam dan kemandirian nalar kritis murid.",
        rumusanBaru: "Terwujudnya Lulusan yang Beriman dan Bertaqwa, Berpikir Kritis, Berkarakter Unggul, serta Adaptif Inovatif melalui Pembelajaran Mendalam.",
      },
      {
        komponen: "Misi",
        rumusanSaatIni: "Melaksanakan pembelajaran aktif dan meningkatkan sarana prasarana sekolah.",
        perbaikan: "Menguraikan aksi nyata penciptaan iklim belajar yang aman, diferensiasi asesmen, dan kemitraan kolaboratif.",
        rumusanBaru: "1. Menyelenggarakan kegiatan belajar yang berpusat pada murid dengan pendekatan Pembelajaran Mendalam. 2. Menciptakan lingkungan sekolah yang inklusif, aman, dan nyaman.",
      },
      {
        komponen: "Tujuan",
        rumusanSaatIni: "Mencapai nilai rata-rata ujian yang tinggi dan menjuarai lomba akademik.",
        perbaikan: "Menyelaraskan ketercapaian 8 Dimensi Profil Lulusan dan kesiapan masa depan murid.",
        rumusanBaru: "1. Menghasilkan lulusan yang menguasai kompetensi esensial dan literasi tingkat lanjut. 2. Terwujudnya budaya reflektif dan kolaboratif bagi seluruh pendidik.",
      },
    ]);

    setBagian4({
      pertanyaan1: "Perumusan visi, misi, dan tujuan disesuaikan dengan bukti empiris modul ajar guru sehingga tidak hanya menjadi dokumen administratif, melainkan panduan nyata kegiatan belajar di kelas.",
      pertanyaan2: "Proses transformasi sedang berjalan dan menunjukkan peningkatan motivasi belajar murid pada kelas-kelas yang telah menerapkan model pembelajaran berbasis projek.",
      pertanyaan3: "Melakukan diseminasi rumusan visi misi baru kepada seluruh komite, wali murid, dan dewan guru serta mengintegrasikannya ke dalam LK 07 (RKS & RKAS).",
    });

    showToast("📋 Template contoh LK 06 berhasil dimuat.");
  };

  const handleClearForm = () => {
    if (!confirm("Kosongkan seluruh isian formulir LK 06?")) return;
    setBagian1([
      { komponen: "Visi", temuanRpp: "", kesesuaianPPB: "Sebagian", catatan: "" },
      { komponen: "Misi", temuanRpp: "", kesesuaianPPB: "Sebagian", catatan: "" },
      { komponen: "Tujuan", temuanRpp: "", kesesuaianPPB: "Sebagian", catatan: "" },
    ]);
    setBagian2([
      { komponen: "Visi", kesenjangan: "", dampak: "" },
      { komponen: "Misi", kesenjangan: "", dampak: "" },
      { komponen: "Tujuan", kesenjangan: "", dampak: "" },
    ]);
    setBagian3([
      { komponen: "Visi", rumusanSaatIni: "", perbaikan: "", rumusanBaru: "" },
      { komponen: "Misi", rumusanSaatIni: "", perbaikan: "", rumusanBaru: "" },
      { komponen: "Tujuan", rumusanSaatIni: "", perbaikan: "", rumusanBaru: "" },
    ]);
    setBagian4({ pertanyaan1: "", pertanyaan2: "", pertanyaan3: "" });
    showToast("Formulir LK 06 telah dikosongkan.");
  };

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
      {/* HEADER & ACTION BAR                                      */}
      {/* ======================================================== */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-xs border border-indigo-200 dark:border-indigo-800">
              Visi, Misi & Tujuan Satuan Pendidikan
            </span>
            <span className="text-xs text-slate-400">Fase Implementasi</span>
            {isSavedInDb && (
              <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-extrabold">
                ✓ LK 06 Tersimpan
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            LK 06. Perumusan Visi, Misi, dan Tujuan Satuan Pendidikan
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Analisis keselarasan visi, misi, dan tujuan sekolah dengan bukti praktik pembelajaran (RPP) guru.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={synthesizeFromRpp}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white text-xs font-bold transition shadow-md shadow-indigo-500/20 flex items-center gap-1.5"
            title="Tarik & sintesis otomatis dari data telaah RPP guru di supervisi akademik"
          >
            <span>⚡</span>
            <span>Tarik dari Supervisi RPP ({rppSummaries.length})</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center gap-1.5 border border-slate-300 dark:border-slate-700"
          >
            <span>🖨️</span>
            <span>Cetak PDF</span>
          </button>

          {activeTab === "lk06" && (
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
                  <span>Simpan LK 06</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Toast Notification */}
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
      {/* TABS NAVIGATION                                          */}
      {/* ======================================================== */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto print:hidden">
        <button
          onClick={() => setActiveTab("lk06")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "lk06"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60"
          }`}
        >
          <span>📑</span>
          <span>Lembar Kerja LK 06</span>
          {isSavedInDb && <span className="w-2 h-2 rounded-full bg-emerald-400"></span>}
        </button>

        <button
          onClick={() => setActiveTab("rpp-sources")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "rpp-sources"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60"
          }`}
        >
          <span>🔍</span>
          <span>Sumber Data: Telaah RPP Guru</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              activeTab === "rpp-sources"
                ? "bg-white/20 text-white"
                : "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
            }`}
          >
            {rppSummaries.length} Dokumen
          </span>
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
      {/* TAB 2: SUMBER DATA TELAAH RPP SUPERVISI AKADEMIK         */}
      {/* ======================================================== */}
      {activeTab === "rpp-sources" && (
        <div className="space-y-4 print:hidden animate-in fade-in duration-200">
          <div className="glass-card p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>📚</span>
                <span>Data Supervisi Telaah Perencanaan Pembelajaran (RPP/Modul Ajar)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Sumber empiris dari modul supervisi akademik yang memuat kesimpulan telaah dan catatan kritis aspek Pembelajaran Mendalam (PPB) para guru.
              </p>
            </div>
            <button
              onClick={synthesizeFromRpp}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              <span>⚡ Sintesis ke LK 06</span>
            </button>
          </div>

          {rppSummaries.length === 0 ? (
            <div className="glass-card p-10 rounded-3xl text-center space-y-3 border-2 border-dashed border-slate-200 dark:border-slate-800">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-2xl">
                📄
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Belum Ada Dokumen RPP yang Ditelaah di Supervisi Akademik
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Guru dapat mengunggah RPP/Modul Ajar melalui menu Supervisi RPP, dan hasil telaah Kepala Sekolah akan menjadi sumber penyelarasan LK 06 ini.
              </p>
              <div className="pt-2 flex items-center justify-center gap-3">
                <Link
                  href="/dashboard/headmaster/lesson-plan-supervision"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition"
                >
                  Buka Modul Supervisi Akademik
                </Link>
                <button
                  onClick={loadExampleTemplate}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition border border-slate-200 dark:border-slate-700"
                >
                  Gunakan Template Standar LK 06
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rppSummaries.map((rpp) => (
                <div
                  key={rpp.id}
                  className="glass-card p-4 rounded-2xl space-y-3 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 transition duration-200 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                        {rpp.subject} • {rpp.className}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        Skor: {rpp.score}
                      </span>
                    </div>

                    <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                      {rpp.teacherName}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Materi/Topik: <strong>{rpp.topic}</strong>
                    </p>

                    <div className="mt-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-xs">
                      <strong className="text-slate-700 dark:text-slate-300 block mb-0.5">📌 Kesimpulan Guru:</strong>
                      <p className="text-slate-600 dark:text-slate-400 italic leading-relaxed">
                        "{rpp.conclusion}"
                      </p>
                    </div>

                    {rpp.headmasterNotes && (
                      <div className="mt-2 p-2.5 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/40 text-xs">
                        <strong className="text-indigo-900 dark:text-indigo-300 block mb-0.5">💬 Catatan Kepala Sekolah:</strong>
                        <p className="text-indigo-800 dark:text-indigo-200 leading-relaxed">
                          {rpp.headmasterNotes}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 flex items-center justify-between">
                    <span>{rpp.criticalPoints.length} Poin Telaah PPB</span>
                    <span>{rpp.reviewedAt ? new Date(rpp.reviewedAt).toLocaleDateString("id-ID") : "-"}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 1 & 3: FORMULIR LK 06 & PRATINJAU CETAK              */}
      {/* ======================================================== */}
      {(activeTab === "lk06" || activeTab === "print") && (
        <div className="space-y-6">
          
          {/* Quick Toolbar for LK 06 Editor */}
          {activeTab === "lk06" && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs print:hidden">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-medium">
                <span>📌 Status Dokumen:</span>
                <span className={`font-bold ${isSavedInDb ? "text-emerald-600" : "text-amber-600"}`}>
                  {isSavedInDb ? "Tersimpan Permanen di Sistem" : "Draf / Belum Disimpan"}
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={synthesizeFromRpp}
                  className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-bold hover:bg-indigo-100 transition"
                  title="Otomatis isi formulir dari hasil telaah RPP guru"
                >
                  ⚡ Tarik dari Supervisi RPP ({rppSummaries.length})
                </button>

                <button
                  type="button"
                  onClick={loadExampleTemplate}
                  className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-300 dark:hover:bg-slate-700 transition"
                  title="Gunakan contoh teks sesuai pedoman LK 06"
                >
                  📋 Contoh Template
                </button>

                <button
                  type="button"
                  onClick={handleClearForm}
                  className="px-3 py-1.5 rounded-xl text-rose-600 dark:text-rose-400 font-bold hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                  title="Kosongkan seluruh isian formulir"
                >
                  🗑️ Kosongkan
                </button>
              </div>
            </div>
          )}

          {/* Official LK 06 Document Container */}
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8 print:p-0 print:border-none print:shadow-none print:bg-white print:text-black">
            
            {/* Header Document */}
            <div className="border-b-2 border-slate-900 dark:border-slate-100 pb-4 text-center space-y-1.5 print:border-black">
              <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white uppercase print:text-black">
                {metadata.nomorLK}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium print:text-gray-700">
                Penyelarasan Visi, Misi, dan Tujuan Satuan Pendidikan Berdasarkan Bukti Praktik Pembelajaran
              </p>
            </div>

            {/* Metadata Box */}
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
                📌 Petunjuk Pengisian LK 06:
              </strong>
              <ol className="list-decimal list-inside space-y-0.5 text-slate-600 dark:text-slate-300">
                <li>Tuliskan kembali rumusan visi, misi, dan tujuan satuan pendidikan saat ini.</li>
                <li>Analisis keterkaitan visi, misi, dan tujuan satuan pendidikan dengan praktik pembelajaran (RPP) di satuan pendidikan.</li>
                <li>Identifikasi bagian visi, misi, dan tujuan satuan pendidikan yang belum mendukung Pembelajaran Mendalam.</li>
                <li>Susun rancangan penyelarasan visi, misi, dan tujuan satuan pendidikan bersama warga satuan pendidikan.</li>
                <li>Pastikan rumusan visi, misi, dan tujuan satuan pendidikan yang baru mendukung implementasi pembelajaran di kelas.</li>
              </ol>
            </div>

            {/* ======================================================== */}
            {/* BAGIAN 1: KETERKAITAN DENGAN PRAKTIK PEMBELAJARAN (RPP)  */}
            {/* ======================================================== */}
            <div className="space-y-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider print:text-black">
                Bagian 1. Keterkaitan Visi, Misi, dan Tujuan Satuan Pendidikan dengan Praktik Pembelajaran
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-slate-300 dark:border-slate-700 print:border-black">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 print:bg-gray-100 print:text-black">
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[15%]">
                        Komponen
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[45%]">
                        Temuan dari RPP / Praktik Pembelajaran
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[20%]">
                        Kesesuaian dengan Pembelajaran Mendalam
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[20%]">
                        Catatan
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {bagian1.map((item, idx) => (
                      <tr key={idx} className="align-top hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-3 font-black text-slate-900 dark:text-white print:text-black">
                          {item.komponen}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.temuanRpp}
                            onChange={(e) => {
                              const updated = [...bagian1];
                              updated[idx].temuanRpp = e.target.value;
                              setBagian1(updated);
                            }}
                            placeholder="Uraikan temuan dari dokumen RPP / praktik kelas..."
                            className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                          />
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <select
                            value={item.kesesuaianPPB}
                            onChange={(e) => {
                              const updated = [...bagian1];
                              updated[idx].kesesuaianPPB = e.target.value;
                              setBagian1(updated);
                            }}
                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs font-bold text-slate-900 dark:text-white print:bg-transparent print:border-none"
                          >
                            <option value="Sudah">Sudah Sesuai</option>
                            <option value="Sebagian">Sebagian Sesuai</option>
                            <option value="Belum">Belum Sesuai</option>
                          </select>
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
                            placeholder="Catatan penyesuaian..."
                            className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ======================================================== */}
            {/* BAGIAN 2: ANALISIS KESENJANGAN                           */}
            {/* ======================================================== */}
            <div className="space-y-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider print:text-black">
                Bagian 2. Analisis Kesenjangan
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-slate-300 dark:border-slate-700 print:border-black">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 print:bg-gray-100 print:text-black">
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[15%]">
                        Komponen
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[50%]">
                        Kesenjangan antara Visi, Misi, dan Tujuan dengan Praktik Pembelajaran
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[35%]">
                        Dampak terhadap Peserta Didik & Pembelajaran
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {bagian2.map((item, idx) => (
                      <tr key={idx} className="align-top hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-3 font-black text-slate-900 dark:text-white print:text-black">
                          {item.komponen}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.kesenjangan}
                            onChange={(e) => {
                              const updated = [...bagian2];
                              updated[idx].kesenjangan = e.target.value;
                              setBagian2(updated);
                            }}
                            placeholder="Uraikan gap / kesenjangan yang ditemukan..."
                            className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                          />
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.dampak}
                            onChange={(e) => {
                              const updated = [...bagian2];
                              updated[idx].dampak = e.target.value;
                              setBagian2(updated);
                            }}
                            placeholder="Uraikan dampak yang ditimbulkan..."
                            className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ======================================================== */}
            {/* BAGIAN 3: RANCANGAN PENYELARASAN                         */}
            {/* ======================================================== */}
            <div className="space-y-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider print:text-black">
                Bagian 3. Rancangan Penyelarasan Visi, Misi, dan Tujuan Satuan Pendidikan
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-slate-300 dark:border-slate-700 print:border-black">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 print:bg-gray-100 print:text-black">
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[12%]">
                        Komponen
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[28%]">
                        Rumusan Saat Ini
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[30%]">
                        Perbaikan / Rekomendasi
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[30%]">
                        Rumusan Baru (Diselaraskan PPB)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {bagian3.map((item, idx) => (
                      <tr key={idx} className="align-top hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-3 font-black text-slate-900 dark:text-white print:text-black">
                          {item.komponen}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.rumusanSaatIni}
                            onChange={(e) => {
                              const updated = [...bagian3];
                              updated[idx].rumusanSaatIni = e.target.value;
                              setBagian3(updated);
                            }}
                            placeholder="Tuliskan rumusan saat ini..."
                            className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                          />
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.perbaikan}
                            onChange={(e) => {
                              const updated = [...bagian3];
                              updated[idx].perbaikan = e.target.value;
                              setBagian3(updated);
                            }}
                            placeholder="Uraikan fokus perbaikan..."
                            className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                          />
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.rumusanBaru}
                            onChange={(e) => {
                              const updated = [...bagian3];
                              updated[idx].rumusanBaru = e.target.value;
                              setBagian3(updated);
                            }}
                            placeholder="Rumusan baru terintegrasi PPB..."
                            className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed font-semibold text-indigo-900 dark:text-indigo-200 print:text-black"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ======================================================== */}
            {/* BAGIAN 4: REFLEKSI PESERTA                               */}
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
                        Apa perubahan utama visi, misi, dan tujuan satuan pendidikan setelah dikaitkan dengan praktik pembelajaran?
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2">
                        <textarea
                          rows={3}
                          value={bagian4.pertanyaan1}
                          onChange={(e) => setBagian4({ ...bagian4, pertanyaan1: e.target.value })}
                          placeholder="Uraikan perubahan utama..."
                          className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                        />
                      </td>
                    </tr>

                    <tr className="align-top">
                      <td className="border border-slate-300 dark:border-slate-700 print:border-black p-3 font-semibold text-slate-900 dark:text-white print:text-black">
                        Apakah pembelajaran di kelas sudah mendukung visi, misi, dan tujuan satuan pendidikan yang baru?
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2">
                        <textarea
                          rows={3}
                          value={bagian4.pertanyaan2}
                          onChange={(e) => setBagian4({ ...bagian4, pertanyaan2: e.target.value })}
                          placeholder="Uraikan kesiapan pembelajaran di kelas..."
                          className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                        />
                      </td>
                    </tr>

                    <tr className="align-top">
                      <td className="border border-slate-300 dark:border-slate-700 print:border-black p-3 font-semibold text-slate-900 dark:text-white print:text-black">
                        Langkah selanjutnya yang akan dilakukan di sekolah
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2">
                        <textarea
                          rows={3}
                          value={bagian4.pertanyaan3}
                          onChange={(e) => setBagian4({ ...bagian4, pertanyaan3: e.target.value })}
                          placeholder="Tuliskan rencana tindak lanjut..."
                          className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* ======================================================== */}
            {/* TANDA TANGAN DIGITAL KEPALA SEKOLAH                      */}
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
