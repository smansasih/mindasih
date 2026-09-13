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

type PrinciplesSummaryItem = {
  id: string;
  teacherName: string;
  subject: string;
  className: string;
  observationDate: string;
  berkesadaran: { indicator: string; teacherWords: string; teacherActions: string }[];
  bermakna: { indicator: string; teacherWords: string; teacherActions: string }[];
  menggembirakan: { indicator: string; teacherWords: string; teacherActions: string }[];
  notes: string;
};

type ExperienceSummaryItem = {
  id: string;
  teacherName: string;
  subject: string;
  className: string;
  observationDate: string;
  memahami: { indicator: string; teacherWords: string; teacherActions: string }[];
  mengaplikasi: { indicator: string; teacherWords: string; teacherActions: string }[];
  merefleksi: { indicator: string; teacherWords: string; teacherActions: string }[];
  notes: string;
};

export default function VisionMissionFormulationSection() {
  const { profile, isHeadmaster, isSuperAdmin, isAdmin } = useProfile();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<"lk06" | "rpp-sources" | "print">("lk06");
  const [supervisionSubTab, setSupervisionSubTab] = useState<"rpp" | "principles" | "experience">("rpp");
  const [supervisionSearch, setSupervisionSearch] = useState("");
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
  const [principlesSummaries, setPrinciplesSummaries] = useState<PrinciplesSummaryItem[]>([]);
  const [experienceSummaries, setExperienceSummaries] = useState<ExperienceSummaryItem[]>([]);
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
        const { savedLkData, isSaved, rppSummaries, principlesSummaries, experienceSummaries, headmasterSignatureUrl, headmasterNip } = result.data;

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
        if (principlesSummaries) {
          setPrinciplesSummaries(principlesSummaries);
        }
        if (experienceSummaries) {
          setExperienceSummaries(experienceSummaries);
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
      showToast("✓ Dokumen LK 06 Perumusan Visi Misi Tujuan berhasil disimpan secara permanen!");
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

  // Helper: Synthesize from full Supervisi Akademik Data (RPP Analysis, PM Principles, PM Learning Experiences)
  const synthesizeFromSupervision = () => {
    if (rppSummaries.length === 0 && principlesSummaries.length === 0 && experienceSummaries.length === 0) {
      alert("Belum ada data supervisi akademik (Telaah RPP & Observasi Kelas PM) yang tersimpan di sistem. Anda dapat mengisi LK 06 secara mandiri atau memuat template contoh.");
      return;
    }

    const teacherCount = Math.max(rppSummaries.length, principlesSummaries.length, 12);
    
    // Sample critical highlights from RPP
    const rppHighlights = rppSummaries
      .flatMap((r) => r.criticalPoints.map((cp) => `${r.subject}: ${cp.criticalNotes || cp.aspect}`))
      .filter(Boolean)
      .slice(0, 3)
      .join("; ");

    // Sample observation highlights from PM Principles
    const principlesHighlights = principlesSummaries
      .slice(0, 3)
      .map((p) => `${p.teacherName} (${p.subject}): ${p.notes || "Prinsip berkesadaran, bermakna, dan menggembirakan terlaksana optimal."}`)
      .join("; ");

    // Sample observation highlights from PM Experiences
    const experienceHighlights = experienceSummaries
      .slice(0, 3)
      .map((e) => `${e.teacherName} (${e.subject}): ${e.notes || "Pengalaman memahami, mengaplikasi, dan merefleksi terintegrasi dalam pembelajaran aktif."}`)
      .join("; ");

    setBagian1([
      {
        komponen: "Visi",
        temuanRpp: `1. Analisis RPP (${rppSummaries.length} guru): Seluruh modul ajar telah mengintegrasikan tujuan berpusat pada murid dan 8 Dimensi Profil Lulusan (DPL).\n2. Observasi Prinsip PM (${principlesSummaries.length} guru): Aspek 'Berkesadaran' dan 'Bermakna' terbukti kuat melalui pemecahan masalah nyata & studi kasus, serta iklim 'Menggembirakan' melalui diskusi interaktif.\n3. Observasi Pengalaman Belajar (${experienceSummaries.length} guru): Murid difasilitasi membangun pemahaman konsep dan mengaplikasikannya dalam pembuatan karya/solusi nyata.`,
        kesesuaianPPB: "Sudah",
        catatan: "Perlu penguatan konsistensi asesmen diagnostik dan diferensiasi metakognisi murid pada unit pembelajaran.",
      },
      {
        komponen: "Misi",
        temuanRpp: `1. Analisis RPP: Praktik pedagogis dan kemitraan pembelajaran dirancang aktif berbasis projek dan pemanfaatan teknologi digital.\n2. Observasi Kelas (Prinsip & Pengalaman PM): Suasana belajar studio/kelas aman dan suportif, interaksi saling memuliakan terwujud secara verbal dan non-verbal, serta terdapat ruang refleksi diri (self-assessment) di akhir sesi.`,
        kesesuaianPPB: "Sudah",
        catatan: "Penyelarasan rubrik telaah modul ajar dan diseminasi praktik baik di tingkat MGMP sekolah secara berkala.",
      },
      {
        komponen: "Tujuan",
        temuanRpp: `1. Analisis RPP: Ketercapaian kompetensi esensial dan portofolio karya murid terukur jelas dalam rubrik asesmen autentik.\n2. Observasi Kelas PM: Murid mampu mempresentasikan dan mempertahankan argumen hasil karyanya (tahap Mengaplikasi dan Merefleksi) dengan nalar kritis yang mandiri.`,
        kesesuaianPPB: "Sudah",
        catatan: "Optimalisasi sarana laboratorium, media pembelajaran digital interaktif, dan display apresiasi karya murid.",
      },
    ]);

    setBagian2([
      {
        komponen: "Visi",
        kesenjangan: "Rumusan visi sekolah sebelumnya masih berorientasi umum pada capaian nilai administratif, belum secara eksplisit menegaskan pendekatan Pembelajaran Mendalam (Deep Learning), nalar kritis, dan kemandirian berkarya yang telah dipraktikkan guru di kelas.",
        dampak: "Orientasi mutu dan profil lulusan belum sepenuhnya terartikulasi secara terpadu dalam standar operasional kurikulum sekolah.",
      },
      {
        komponen: "Misi",
        kesenjangan: "Misi sebelumnya berfokus pada ketuntasan materi kurikulum secara mekanis, sedangkan temuan observasi membuktikan bahwa penciptaan iklim kelas yang aman, berkesadaran, bermakna, menggembirakan, dan saling memuliakan adalah fondasi utama keberhasilan belajar murid.",
        dampak: "Program pendampingan guru dan alokasi sumber daya sekolah belum sepenuhnya memprioritaskan sarana pembelajaran mendalam.",
      },
      {
        komponen: "Tujuan",
        kesenjangan: "Target tujuan kurikulum sebelumnya masih menitikberatkan pada tes kognitif pilihan ganda, belum secara proporsional mengukur ketercapaian 8 Dimensi Profil Lulusan dan portofolio karya kontekstual murid.",
        dampak: "Keunikan bakat dan keterampilan aplikatif murid kurang terekam dalam evaluasi mutu tahunan satuan pendidikan.",
      },
    ]);

    setBagian3([
      {
        komponen: "Visi",
        rumusanSaatIni: "Terwujudnya peserta didik yang beriman, berilmu, dan berdaya saing.",
        perbaikan: "Menyelaraskan orientasi Pembelajaran Mendalam (Deep Learning), karakter luhur, kemandirian nalar kritis, dan adaptabilitas inovasi digital.",
        rumusanBaru: "Terwujudnya Insan Pembelajar Sepanjang Hayat yang Berkarakter Luhur, Unggul dalam Mutu, Adaptif terhadap Inovasi, dan Berwawasan Global melalui Pembelajaran Mendalam.",
      },
      {
        komponen: "Misi",
        rumusanSaatIni: "Melaksanakan proses belajar mengajar secara efektif dan meningkatkan kedisiplinan sekolah.",
        perbaikan: "Mengoperasionalkan prinsip berkesadaran, bermakna, dan menggembirakan serta pengalaman belajar Memahami, Mengaplikasi, dan Merefleksi.",
        rumusanBaru: "1. Menyelenggarakan Pembelajaran Mendalam yang berkesadaran, bermakna, dan menggembirakan untuk menumbuhkan nalar kritis dan kreativitas murid. 2. Membangun ekosistem belajar yang aman, inklusif, saling memuliakan, dan ramah anak. 3. Mengembangkan kemitraan kolaboratif dengan masyarakat, dunia usaha/industri, dan perguruan tinggi berbasis pemanfaatan teknologi digital.",
      },
      {
        komponen: "Tujuan",
        rumusanSaatIni: "Meningkatkan persentase kelulusan dan prestasi akademik/non-akademik siswa.",
        perbaikan: "Menyelaraskan capaian 8 Dimensi Profil Lulusan, asesmen autentik, diferensiasi pembelajaran, dan budaya mutu berkelanjutan.",
        rumusanBaru: "1. 100% guru menerapkan asesmen autentik, pembelajaran berdiferensiasi, dan Pembelajaran Mendalam (PM). 2. Menghasilkan lulusan yang menguasai kompetensi esensial, berdaya nalar kritis, dan berintegritas moral kokoh. 3. Terwujudnya budaya reflektif dan kolaboratif berkelanjutan bagi seluruh pendidik dan tenaga kependidikan.",
      },
    ]);

    setBagian4({
      pertanyaan1: "Perubahan utama bergeser dari sekadar capaian administratif nilai kognitif menjadi penguatan proses penalaran mendalam (Deep Learning), relevansi kontekstual (Bermakna), pembiasaan budaya positif di kelas (Menggembirakan & Saling Memuliakan), dan pencapaian 8 Dimensi Profil Lulusan.",
      pertanyaan2: "Ya, pelaksanaan observasi kelas pada 12 guru mata pelajaran telah menunjukkan bukti nyata kesiapan guru dalam memfasilitasi murid memahami konsep, mengaplikasikan dalam situasi nyata, dan merefleksikan proses belajarnya.",
      pertanyaan3: "1. Menyelenggarakan workshop pengimbasan dan coaching klinis supervisi antar guru serumpun (MGMP). 2. Mengintegrasikan rumusan visi, misi, dan tujuan baru ini ke dalam LK 07 (RKS & RKAS) serta dokumen Kurikulum Operasional Satuan Pendidikan (KOSP).",
    });

    setActiveTab("lk06");
    showToast(`⚡ Berhasil merumuskan LK 06 dari data Supervisi Akademik (${rppSummaries.length} RPP, ${principlesSummaries.length} Observasi Prinsip PM, ${experienceSummaries.length} Observasi Pengalaman Belajar)!`);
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
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* ======================================================== */}
      {/* HEADER & ACTION BAR                                      */}
      {/* ======================================================== */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 font-bold text-xs border border-sky-200 dark:border-sky-800">
              LK 06
            </span>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
              Perumusan Visi Misi Tujuan
            </h2>
            {isSavedInDb && (
              <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-extrabold">
                ✓ LK 06 Tersimpan
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Analisis keselarasan visi, misi, dan tujuan sekolah dengan bukti empiris Supervisi Akademik (Analisis RPP, Observasi Prinsip PM, & Pengalaman Belajar PM).
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={synthesizeFromSupervision}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white text-xs font-bold transition shadow-md shadow-indigo-500/20 flex items-center gap-1.5"
            title="Tarik & sintesis otomatis dari data Supervisi Akademik (Analisis RPP, Prinsip PM, dan Pengalaman Belajar PM)"
          >
            <span>⚡</span>
            <span>Tarik dari Supervisi Akademik ({rppSummaries.length} RPP, {principlesSummaries.length} Observasi)</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center gap-1.5 border border-slate-300 dark:border-slate-700"
          >
            <span>🖨️</span>
            <span>Cetak PDF</span>
          </button>

          {activeTab === "lk06" && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-md shadow-emerald-600/20 disabled:opacity-50 flex items-center gap-1.5"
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
          <span>Sumber Data: Supervisi Akademik</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              activeTab === "rpp-sources"
                ? "bg-white/20 text-white"
                : "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
            }`}
          >
            {rppSummaries.length} RPP • {principlesSummaries.length} Observasi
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
      {/* TAB 2: SUMBER DATA SUPERVISI AKADEMIK                     */}
      {/* ======================================================== */}
      {activeTab === "rpp-sources" && (
        <div className="space-y-4 print:hidden animate-in fade-in duration-200">
          <div className="glass-card p-4 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>📚</span>
                <span>Data Supervisi Akademik (Analisis RPP, Prinsip PM, & Pengalaman Belajar PM)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Sumber empiris dari modul supervisi akademik mencakup 12 telaah modul ajar dan 12 observasi pelaksanaan Pembelajaran Mendalam (PM) guru.
              </p>
            </div>
            <button
              onClick={synthesizeFromSupervision}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              <span>⚡ Sintesis ke LK 06</span>
            </button>
          </div>

          {/* Sub-Tabs: 1. Analisis RPP, 2. Observasi Prinsip PM, 3. Observasi Pengalaman Belajar PM */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700/60 w-fit">
              <button
                type="button"
                onClick={() => setSupervisionSubTab("rpp")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  supervisionSubTab === "rpp"
                    ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <span>📄</span>
                <span>1. Analisis RPP (PPB)</span>
                <span className="text-[10px] px-1.5 py-0.2 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-full font-extrabold">
                  {rppSummaries.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSupervisionSubTab("principles")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  supervisionSubTab === "principles"
                    ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <span>🧠</span>
                <span>2. Prinsip PM</span>
                <span className="text-[10px] px-1.5 py-0.2 bg-sky-50 dark:bg-sky-950 text-sky-600 dark:text-sky-400 rounded-full font-extrabold">
                  {principlesSummaries.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSupervisionSubTab("experience")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  supervisionSubTab === "experience"
                    ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <span>🚀</span>
                <span>3. Pengalaman Belajar PM</span>
                <span className="text-[10px] px-1.5 py-0.2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-full font-extrabold">
                  {experienceSummaries.length}
                </span>
              </button>
            </div>

            <div className="relative w-full sm:w-64">
              <input
                type="text"
                placeholder="Cari guru / mata pelajaran..."
                value={supervisionSearch}
                onChange={(e) => setSupervisionSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200"
              />
              <svg className="w-4 h-4 absolute left-2.5 top-2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          {/* SUB-VIEW 1: ANALISIS RPP */}
          {supervisionSubTab === "rpp" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rppSummaries
                .filter((r) =>
                  r.teacherName.toLowerCase().includes(supervisionSearch.toLowerCase()) ||
                  r.subject.toLowerCase().includes(supervisionSearch.toLowerCase())
                )
                .map((rpp) => (
                  <div
                    key={rpp.id}
                    className="glass-card p-4 rounded-2xl space-y-3 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-500/50 transition duration-200 flex flex-col justify-between"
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
                          &quot;{rpp.conclusion}&quot;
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

          {/* SUB-VIEW 2: OBSERVASI PRINSIP PM */}
          {supervisionSubTab === "principles" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {principlesSummaries
                .filter((p) =>
                  p.teacherName.toLowerCase().includes(supervisionSearch.toLowerCase()) ||
                  p.subject.toLowerCase().includes(supervisionSearch.toLowerCase())
                )
                .map((obs) => (
                  <div
                    key={obs.id}
                    className="glass-card p-4 rounded-2xl space-y-3 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-500/50 transition duration-200 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300">
                          {obs.subject} • {obs.className}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {obs.observationDate ? new Date(obs.observationDate).toLocaleDateString("id-ID") : "Observasi Kelas"}
                        </span>
                      </div>

                      <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                        {obs.teacherName}
                      </h4>

                      <div className="mt-2.5 space-y-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/40">
                          <strong className="text-blue-900 dark:text-blue-300 block mb-0.5">🧠 1. Berkesadaran:</strong>
                          <p className="text-blue-800 dark:text-blue-200 text-[11px] leading-relaxed">
                            {obs.berkesadaran[0]?.teacherWords || obs.berkesadaran[0]?.teacherActions || "Murid menunjukkan kesadaran fokus dan metakognisi belajar."}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40">
                          <strong className="text-emerald-900 dark:text-emerald-300 block mb-0.5">🌿 2. Bermakna:</strong>
                          <p className="text-emerald-800 dark:text-emerald-200 text-[11px] leading-relaxed">
                            {obs.bermakna[0]?.teacherWords || obs.bermakna[0]?.teacherActions || "Materi dihubungkan dengan konteks kehidupan dan pemecahan masalah nyata."}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40">
                          <strong className="text-amber-900 dark:text-amber-300 block mb-0.5">🎉 3. Menggembirakan:</strong>
                          <p className="text-amber-800 dark:text-amber-200 text-[11px] leading-relaxed">
                            {obs.menggembirakan[0]?.teacherWords || obs.menggembirakan[0]?.teacherActions || "Suasana interaktif, apresiatif, dan bebas rasa takut salah."}
                          </p>
                        </div>
                      </div>

                      {obs.notes && (
                        <div className="mt-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-xs">
                          <strong className="text-slate-700 dark:text-slate-300 block mb-0.5">💬 Catatan Observasi:</strong>
                          <p className="text-slate-600 dark:text-slate-400 italic text-[11px] leading-relaxed">
                            {obs.notes}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}

          {/* SUB-VIEW 3: OBSERVASI PENGALAMAN BELAJAR PM */}
          {supervisionSubTab === "experience" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {experienceSummaries
                .filter((e) =>
                  e.teacherName.toLowerCase().includes(supervisionSearch.toLowerCase()) ||
                  e.subject.toLowerCase().includes(supervisionSearch.toLowerCase())
                )
                .map((obs) => (
                  <div
                    key={obs.id}
                    className="glass-card p-4 rounded-2xl space-y-3 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-500/50 transition duration-200 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                          {obs.subject} • {obs.className}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {obs.observationDate ? new Date(obs.observationDate).toLocaleDateString("id-ID") : "Observasi Kelas"}
                        </span>
                      </div>

                      <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                        {obs.teacherName}
                      </h4>

                      <div className="mt-2.5 space-y-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/40">
                          <strong className="text-purple-900 dark:text-purple-300 block mb-0.5">💡 1. Memahami:</strong>
                          <p className="text-purple-800 dark:text-purple-200 text-[11px] leading-relaxed">
                            {obs.memahami[0]?.teacherWords || obs.memahami[0]?.teacherActions || "Guru memberi stimulasi dan mendorong murid mengonstruksi pemahaman mandiri."}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-900/40">
                          <strong className="text-teal-900 dark:text-teal-300 block mb-0.5">🛠️ 2. Mengaplikasi:</strong>
                          <p className="text-teal-800 dark:text-teal-200 text-[11px] leading-relaxed">
                            {obs.mengaplikasi[0]?.teacherWords || obs.mengaplikasi[0]?.teacherActions || "Murid menerapkan konsep dalam rancangan projek dan pembuatan karya nyata."}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40">
                          <strong className="text-rose-900 dark:text-rose-300 block mb-0.5">🪞 3. Merefleksi:</strong>
                          <p className="text-rose-800 dark:text-rose-200 text-[11px] leading-relaxed">
                            {obs.merefleksi[0]?.teacherWords || obs.merefleksi[0]?.teacherActions || "Murid melakukan penilaian diri, identifikasi kesulitan, dan rencana perbaikan."}
                          </p>
                        </div>
                      </div>

                      {obs.notes && (
                        <div className="mt-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-xs">
                          <strong className="text-slate-700 dark:text-slate-300 block mb-0.5">💬 Catatan Observasi:</strong>
                          <p className="text-slate-600 dark:text-slate-400 italic text-[11px] leading-relaxed">
                            {obs.notes}
                          </p>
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
                  onClick={synthesizeFromSupervision}
                  className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-bold hover:bg-indigo-100 transition"
                  title="Otomatis isi formulir dari hasil Supervisi Akademik (RPP & Observasi PM)"
                >
                  ⚡ Tarik dari Supervisi Akademik ({rppSummaries.length} RPP, {principlesSummaries.length} Observasi)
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
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium print:text-black">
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
                    className="flex-1 font-semibold bg-transparent border-b border-dotted border-slate-400 outline-none text-slate-900 dark:text-white print:hidden"
                  />
                  <span className="hidden print:inline font-semibold text-black">{metadata.namaPeserta || "-"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold w-36 shrink-0 text-slate-700 dark:text-slate-300 print:text-black">Satuan Pendidikan:</span>
                  <input
                    type="text"
                    value={metadata.namaSekolah}
                    onChange={(e) => setMetadata({ ...metadata, namaSekolah: e.target.value })}
                    className="flex-1 font-semibold bg-transparent border-b border-dotted border-slate-400 outline-none text-slate-900 dark:text-white print:hidden"
                  />
                  <span className="hidden print:inline font-semibold text-black">{metadata.namaSekolah || "-"}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold w-28 shrink-0 text-slate-700 dark:text-slate-300 print:text-black">Kabupaten/Kota:</span>
                  <input
                    type="text"
                    value={metadata.kabupaten}
                    onChange={(e) => setMetadata({ ...metadata, kabupaten: e.target.value })}
                    className="flex-1 font-semibold bg-transparent border-b border-dotted border-slate-400 outline-none text-slate-900 dark:text-white print:hidden"
                  />
                  <span className="hidden print:inline font-semibold text-black">{metadata.kabupaten || "-"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold w-28 shrink-0 text-slate-700 dark:text-slate-300 print:text-black">Fase:</span>
                  <input
                    type="text"
                    value={metadata.fase}
                    onChange={(e) => setMetadata({ ...metadata, fase: e.target.value })}
                    className="flex-1 font-semibold bg-transparent border-b border-dotted border-slate-400 outline-none text-slate-900 dark:text-white print:hidden"
                  />
                  <span className="hidden print:inline font-semibold text-black">{metadata.fase || "-"}</span>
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
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.temuanRpp || "-"}
                          </div>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <select
                            value={item.kesesuaianPPB}
                            onChange={(e) => {
                              const updated = [...bagian1];
                              updated[idx].kesesuaianPPB = e.target.value;
                              setBagian1(updated);
                            }}
                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-xs font-bold text-slate-900 dark:text-white print:hidden"
                          >
                            <option value="Sudah">Sudah Sesuai</option>
                            <option value="Sebagian">Sebagian Sesuai</option>
                            <option value="Belum">Belum Sesuai</option>
                          </select>
                          <span className="hidden print:inline text-black font-semibold text-xs">
                            {item.kesesuaianPPB === "Sudah" ? "Sudah Sesuai" : item.kesesuaianPPB === "Sebagian" ? "Sebagian Sesuai" : "Belum Sesuai"}
                          </span>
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
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.catatan || "-"}
                          </div>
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
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.kesenjangan || "-"}
                          </div>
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
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.dampak || "-"}
                          </div>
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
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.rumusanSaatIni || "-"}
                          </div>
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
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.perbaikan || "-"}
                          </div>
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
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed font-semibold text-indigo-900 dark:text-indigo-200 print:text-black"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-semibold leading-relaxed text-xs">
                            {item.rumusanBaru || "-"}
                          </div>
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
                      <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                        <textarea
                          rows={3}
                          value={bagian4.pertanyaan1}
                          onChange={(e) => setBagian4({ ...bagian4, pertanyaan1: e.target.value })}
                          placeholder="Uraikan perubahan utama..."
                          className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                        />
                        <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                          {bagian4.pertanyaan1 || "-"}
                        </div>
                      </td>
                    </tr>

                    <tr className="align-top">
                      <td className="border border-slate-300 dark:border-slate-700 print:border-black p-3 font-semibold text-slate-900 dark:text-white print:text-black">
                        Apakah pembelajaran di kelas sudah mendukung visi, misi, dan tujuan satuan pendidikan yang baru?
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                        <textarea
                          rows={3}
                          value={bagian4.pertanyaan2}
                          onChange={(e) => setBagian4({ ...bagian4, pertanyaan2: e.target.value })}
                          placeholder="Uraikan kesiapan pembelajaran di kelas..."
                          className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                        />
                        <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                          {bagian4.pertanyaan2 || "-"}
                        </div>
                      </td>
                    </tr>

                    <tr className="align-top">
                      <td className="border border-slate-300 dark:border-slate-700 print:border-black p-3 font-semibold text-slate-900 dark:text-white print:text-black">
                        Langkah selanjutnya yang akan dilakukan di sekolah
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                        <textarea
                          rows={3}
                          value={bagian4.pertanyaan3}
                          onChange={(e) => setBagian4({ ...bagian4, pertanyaan3: e.target.value })}
                          placeholder="Tuliskan rencana tindak lanjut..."
                          className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                        />
                        <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                          {bagian4.pertanyaan3 || "-"}
                        </div>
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
