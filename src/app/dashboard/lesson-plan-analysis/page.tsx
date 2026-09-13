"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import {
  LessonPlanAnalysis,
  LessonPlanItem,
  LESSON_PLAN_PPB_ASPECTS,
  createInitialLessonPlanItems,
} from "@/types/lesson-plan-analysis";
import {
  ClassroomObservation,
  createInitialObservationData,
} from "@/types/classroom-observation";
import LessonPlanPrintDocument from "@/components/instruments/LessonPlanPrintDocument";
import LessonPlanLandscapePrintDocument from "@/components/instruments/LessonPlanLandscapePrintDocument";
import DeepLearningPrinciplesPrintDocument from "@/components/instruments/DeepLearningPrinciplesPrintDocument";
import DeepLearningExperiencePrintDocument from "@/components/instruments/DeepLearningExperiencePrintDocument";
import { useRouter } from "next/navigation";
import { Status3Indicator } from "@/app/dashboard/headmaster/lesson-plan-supervision/page";
import { setDocumentPrintTitle } from "@/lib/print-helpers";
import Link from "next/link";

export default function TeacherLessonPlanAnalysisPage() {
  const router = useRouter();
  const { profile, isTeacher, isSuperAdmin, isHeadmaster, loading: profileLoading } = useProfile();

  const [analyses, setAnalyses] = useState<LessonPlanAnalysis[]>([]);
  const [activeAnalysis, setActiveAnalysis] = useState<LessonPlanAnalysis | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [printMode, setPrintMode] = useState(false);
  const [appConfig, setAppConfig] = useState<any>(null);
  const [headmasterSignature, setHeadmasterSignature] = useState<string | null>(null);
  const [teacherSignature, setTeacherSignature] = useState<string | null>(null);

  // Form State
  const [teacherName, setTeacherName] = useState("");
  const [subject, setSubject] = useState("");
  const [className, setClassName] = useState("");
  const [analysisDate, setAnalysisDate] = useState(new Date().toISOString().split("T")[0]);
  const [pdfFileUrl, setPdfFileUrl] = useState<string | null>(null);
  const [pdfFileName, setPdfFileName] = useState<string | null>(null);
  const [items, setItems] = useState<LessonPlanItem[]>(createInitialLessonPlanItems());
  const [status, setStatus] = useState<"draft" | "submitted" | "revision" | "approved" | "reviewed">("draft");

  // Print & Observation State
  const [selectedPrintDoc, setSelectedPrintDoc] = useState<"rpp" | "rpp_landscape" | "principles" | "experience">("rpp");
  const [teacherObservation, setTeacherObservation] = useState<ClassroomObservation | null>(null);

  async function getAuthToken(): Promise<string | null> {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      let token = sessionData?.session?.access_token;
      if (!token) {
        const { data: refreshData } = await supabase.auth.refreshSession();
        token = refreshData?.session?.access_token;
      }
      return token || null;
    } catch {
      return null;
    }
  }

  async function loadObservation(lpaId: string) {
    try {
      const token = await getAuthToken();
      if (!token) return;
      const res = await fetch(`/api/classroom-observation?lesson_plan_analysis_id=${lpaId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await res.json();
      if (result.success && result.data && result.data.length > 0) {
        setTeacherObservation(result.data[0]);
      } else {
        setTeacherObservation(null);
      }
    } catch (e) {
      console.warn("Failed to load observation:", e);
    }
  }

  async function loadAnalyses() {
    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) return;

      const res = await fetch("/api/lesson-plan-analysis", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await res.json();
      if (result.success) {
        setAnalyses(result.data || []);
        if (result.data && result.data.length > 0 && !activeAnalysis && !isCreatingNew) {
          selectAnalysis(result.data[0]);
        } else if (!result.data || result.data.length === 0) {
          initNewForm();
        }
      }
    } catch (err) {
      console.error("Gagal memuat analisis:", err);
    } finally {
      setLoading(false);
    }
  }

  async function loadMetadata() {
    try {
      const [resConfig, resSig, resTeacherSig] = await Promise.all([
        supabase.from("app_config").select("*").eq("id", 1).maybeSingle(),
        supabase.from("app_settings").select("value").eq("key", "headmaster_signature").maybeSingle(),
        profile?.user_id
          ? supabase.from("app_settings").select("value").in("key", [`user_signature_${profile.user_id}`, `user_signature_${profile.id}`]).limit(1).maybeSingle()
          : Promise.resolve({ data: null }),
      ]);
      if (resConfig?.data) setAppConfig(resConfig.data);
      if (resSig?.data?.value?.base64) setHeadmasterSignature(resSig.data.value.base64);
      if (resTeacherSig?.data?.value) {
        setTeacherSignature(resTeacherSig.data.value.url || resTeacherSig.data.value.base64 || null);
      }
    } catch (e) {
      console.error(e);
    }
  }

  useEffect(() => {
    if (profile && !profileLoading) {
      if (!isTeacher && !isSuperAdmin && !isHeadmaster) {
        router.replace("/dashboard");
        return;
      }
      loadAnalyses();
      loadMetadata();
    }
  }, [profile, profileLoading, isTeacher, isSuperAdmin, isHeadmaster, router]);

  function initNewForm() {
    setIsCreatingNew(true);
    setActiveAnalysis(null);
    setTeacherObservation(null);
    setTeacherName(profile?.full_name || "");
    setSubject("");
    setClassName(profile?.class_name || "");
    setAnalysisDate(new Date().toISOString().split("T")[0]);
    setPdfFileUrl(null);
    setPdfFileName(null);
    setItems(createInitialLessonPlanItems());
    setStatus("draft");
  }

  function selectAnalysis(analysis: LessonPlanAnalysis) {
    setIsCreatingNew(false);
    setActiveAnalysis(analysis);
    setTeacherName(analysis.teacher_name || profile?.full_name || "");
    setSubject(analysis.subject || "");
    setClassName(analysis.class_name || "");
    setAnalysisDate(analysis.analysis_date || new Date().toISOString().split("T")[0]);
    setPdfFileUrl(analysis.pdf_file_url || null);
    setPdfFileName(analysis.pdf_file_name || null);
    setStatus(analysis.status);

    // Load observation if exists
    if (analysis.id) {
      loadObservation(analysis.id);
    }

    // Merge with master aspects to guarantee all 10 exist
    const merged: LessonPlanItem[] = LESSON_PLAN_PPB_ASPECTS.map((aspect) => {
      const existing = (analysis.items || []).find((it) => it.item_no === aspect.number);
      const choiceVal: "Ya" | "Tidak" | "" =
        existing?.choice === "Ya" || existing?.choice === "Tidak" ? existing.choice : "";
      return {
        item_no: aspect.number,
        aspect: aspect.aspect,
        choice: choiceVal,
        evidence: existing?.evidence || "",
        critical_notes: existing?.critical_notes || "",
        improvement_suggestion: existing?.improvement_suggestion || "",
      };
    });
    setItems(merged);
  }

  const handleItemChoice = (itemNo: number, choice: "Ya" | "Tidak") => {
    setItems((prev) =>
      prev.map((it) => (it.item_no === itemNo ? { ...it, choice } : it))
    );
  };

  const handleItemEvidence = (itemNo: number, text: string) => {
    setItems((prev) =>
      prev.map((it) => (it.item_no === itemNo ? { ...it, evidence: text } : it))
    );
  };

  const safeOpenPdf = (url?: string | null) => {
    if (!url) return;
    if (url.startsWith("data:")) {
      try {
        const parts = url.split(",");
        const mime = parts[0].match(/:(.*?);/)?.[1] || "application/pdf";
        const bstr = atob(parts[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        const blob = new Blob([u8arr], { type: mime });
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, "_blank");
      } catch (e) {
        console.error("Failed to convert Data URL to Blob:", e);
        window.open(url, "_blank");
      }
    } else {
      window.open(url, "_blank");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      alert("Hanya file PDF yang diperbolehkan.");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      alert("Ukuran file maksimal 20MB.");
      return;
    }

    setUploadingPdf(true);
    try {
      const token = await getAuthToken();
      const formData = new FormData();
      formData.append("file", file);
      if (pdfFileUrl) {
        formData.append("old_file_url", pdfFileUrl);
      }

      const res = await fetch("/api/lesson-plan-analysis/upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await res.json();
      if (result.success && result.data?.file_url) {
        setPdfFileUrl(result.data.file_url);
        setPdfFileName(result.data.file_name);
      } else {
        throw new Error(result.message || "Gagal mengunggah file melalui API.");
      }
    } catch (err: any) {
      console.warn("Server upload fallback, trying direct client storage:", err.message);
      try {
        const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const filePath = `rpp/${Date.now()}_${sanitizedName}`;
        const { error: uploadError } = await supabase.storage
          .from("public_assets")
          .upload(filePath, file, { upsert: true });

        if (!uploadError) {
          const { data } = supabase.storage.from("public_assets").getPublicUrl(filePath);
          setPdfFileUrl(data.publicUrl);
          setPdfFileName(file.name);
        } else {
          // Last fallback to base64 Data URL
          const reader = new FileReader();
          reader.onload = () => {
            setPdfFileUrl(reader.result as string);
            setPdfFileName(file.name);
            setUploadingPdf(false);
          };
          reader.readAsDataURL(file);
          return;
        }
      } catch (fallbackErr: any) {
        alert("Gagal mengunggah file PDF: " + fallbackErr.message);
      }
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleSave = async (submitStatus: "draft" | "submitted") => {
    if (!subject.trim()) {
      alert("Silakan isi Mata Pelajaran.");
      return;
    }
    if (!className.trim()) {
      alert("Silakan isi Kelas.");
      return;
    }

    if (submitStatus === "submitted") {
      // Validate answers
      const unanswered = items.filter((it) => !it.choice);
      if (unanswered.length > 0) {
        alert(
          `Ada ${unanswered.length} butir aspek yang belum dijawab (Ya/Tidak). Harap lengkapi semua aspek sebelum mengirim.`
        );
        return;
      }

      const emptyEvidence = items.filter((it) => it.choice === "Ya" && !it.evidence.trim());
      if (emptyEvidence.length > 0) {
        if (
          !confirm(
            `Terdapat ${emptyEvidence.length} butir yang Anda pilih 'Ya' namun belum mengisi bukti kalimat dalam RPP. Tetap lanjutkan pengiriman?`
          )
        ) {
          return;
        }
      }
    }

    setSaving(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        alert("Sesi login tidak ditemukan. Silakan muat ulang halaman atau login kembali.");
        setSaving(false);
        return;
      }

      const payload = {
        id: activeAnalysis?.id,
        teacher_name: teacherName || profile?.full_name,
        subject,
        class_name: className,
        analysis_date: analysisDate,
        pdf_file_url: pdfFileUrl,
        pdf_file_name: pdfFileName,
        items,
        status: submitStatus,
      };

      const res = await fetch("/api/lesson-plan-analysis", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (result.success) {
        alert(result.message);
        await loadAnalyses();
        if (result.data) {
          selectAnalysis(result.data);
        }
      } else {
        alert("Gagal menyimpan: " + result.message);
      }
    } catch (err: any) {
      alert("Terjadi kesalahan: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!activeAnalysis) return;
    if (!confirm("Hapus data telaah perencanaan pembelajaran ini?")) return;

    try {
      const token = await getAuthToken();
      if (!token) {
        alert("Sesi login tidak ditemukan.");
        return;
      }

      const res = await fetch(`/api/lesson-plan-analysis/${activeAnalysis.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await res.json();
      if (result.success) {
        alert("Data berhasil dihapus.");
        setActiveAnalysis(null);
        await loadAnalyses();
      } else {
        alert("Gagal menghapus: " + result.message);
      }
    } catch (err: any) {
      alert("Error: " + err.message);
    }
  };

  if (profileLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600"></div>
      </div>
    );
  }

  // Active analysis document for print
  const currentPrintData: LessonPlanAnalysis = {
    id: activeAnalysis?.id || "preview",
    user_id: profile?.user_id || "",
    teacher_name: teacherName || profile?.full_name || "",
    subject: subject || "—",
    class_name: className || "—",
    analysis_date: analysisDate,
    pdf_file_url: pdfFileUrl,
    pdf_file_name: pdfFileName,
    items,
    status,
    headmaster_notes: activeAnalysis?.headmaster_notes || null,
    headmaster_reviewed_at: activeAnalysis?.headmaster_reviewed_at || null,
    created_at: activeAnalysis?.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
    profile: {
      full_name: profile?.full_name || "",
      employee_number: profile?.employee_number || null,
    },
  };

  const getDocInstrumentName = (docType: "rpp" | "rpp_landscape" | "principles" | "experience") => {
    switch (docType) {
      case "rpp":
        return "telaah_rpp";
      case "rpp_landscape":
        return "skor_telaah_perencanaan_pembelajaran";
      case "principles":
        return "prinsip_pembelajaran_mendalam";
      case "experience":
        return "pengalaman_belajar";
      default:
        return "telaah_rpp";
    }
  };

  const handlePrint = () => {
    const currentTeacher = teacherName || profile?.full_name || "guru";
    setDocumentPrintTitle(getDocInstrumentName(selectedPrintDoc), currentTeacher);
    window.print();
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-16 print:p-0 print:space-y-0">
      {/* Sticky Header Print Toggle & Back Bar */}
      <div className="sticky top-0 z-20 print:hidden space-y-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm mb-3">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 rounded-full text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Instrumen Khusus Guru
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
              Analisis Perencanaan Pembelajaran Terintegrasi PPB
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 max-w-2xl">
              Telaah integrasi Pola Pikir Bertumbuh (PPB) dalam RPP/Modul Ajar dengan 10 butir aspek kritis.
            </p>
          </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={initNewForm}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs sm:text-sm shadow-md shadow-indigo-500/20 transition flex items-center gap-1.5"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Buat Telaah Baru
              </button>

              <button
                onClick={() => setPrintMode(!printMode)}
                className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition flex items-center gap-1.5 border ${
                  printMode
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                    : "bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700"
                }`}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                {printMode ? "Kembali ke Form" : "Pratinjau / Cetak"}
              </button>
            </div>
          </div>
        </div>

        {/* History / Submissions List */}
        {analyses.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
            <span className="text-xs font-bold text-slate-500 shrink-0">Riwayat Telaah:</span>
            {analyses.map((an) => {
              const isSel = activeAnalysis?.id === an.id && !isCreatingNew;
              return (
                <button
                  key={an.id}
                  onClick={() => selectAnalysis(an)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition flex items-center gap-2 border ${
                    isSel
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                      : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-indigo-300"
                  }`}
                >
                  <span>{an.subject || "Mapel"} ({an.class_name || "Kelas"})</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                      an.status === "reviewed" || an.status === "approved"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : an.status === "revision"
                        ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                        : an.status === "submitted"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {an.status === "reviewed" || an.status === "approved"
                      ? "✓ Diterima"
                      : an.status === "revision"
                      ? "⚠️ Perlu Revisi"
                      : an.status === "submitted"
                      ? "⏳ Diserahkan"
                      : "Draft"}
                  </span>
                </button>
              );
            })}
          </div>
        )}

      {/* PRINT PREVIEW VIEW */}
      {printMode ? (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-indigo-50 dark:bg-indigo-950/40 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-900/40 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-xs text-slate-500 uppercase tracking-wider mr-1">
                Pilih Dokumen Cetak:
              </span>
              <button
                type="button"
                onClick={() => setSelectedPrintDoc("rpp")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  selectedPrintDoc === "rpp"
                    ? "bg-indigo-600 text-white shadow"
                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                }`}
              >
                1. Analisis RPP
              </button>
              <button
                type="button"
                onClick={() => setSelectedPrintDoc("rpp_landscape")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  selectedPrintDoc === "rpp_landscape"
                    ? "bg-rose-600 text-white shadow"
                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                }`}
              >
                2. Skor Telaah Perencanaan Pembelajaran
              </button>
              <button
                type="button"
                onClick={() => setSelectedPrintDoc("principles")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  selectedPrintDoc === "principles"
                    ? "bg-purple-600 text-white shadow"
                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                }`}
              >
                3. Prinsip Pembelajaran Mendalam
              </button>
              <button
                type="button"
                onClick={() => setSelectedPrintDoc("experience")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  selectedPrintDoc === "experience"
                    ? "bg-teal-600 text-white shadow"
                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                }`}
              >
                4. Pengalaman Belajar
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setPrintMode(false)}
                className="px-4 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 transition"
              >
                Kembali ke Formulir
              </button>
              <button
                onClick={handlePrint}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-indigo-500/20 transition flex items-center gap-2 cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Cetak / Simpan PDF
              </button>
            </div>
          </div>

          <div className="p-3 sm:p-6 bg-slate-200 dark:bg-slate-900 rounded-3xl overflow-x-auto print:p-0 print:bg-transparent print:overflow-visible">
            <div 
              id="printable-area"
              className={`w-full mx-auto bg-white text-black shadow-2xl rounded-sm p-6 sm:p-10 print:p-0 print:m-0 print:shadow-none print:max-w-none print:w-full print:border-none ${
                selectedPrintDoc === "rpp_landscape" ? "max-w-[297mm]" : "max-w-[210mm]"
              }`}
            >
              {selectedPrintDoc === "rpp" && (
                <LessonPlanPrintDocument
                  data={currentPrintData}
                  headmasterSignature={headmasterSignature}
                  teacherSignature={teacherSignature}
                  appConfig={appConfig}
                />
              )}
              {selectedPrintDoc === "rpp_landscape" && (
                <LessonPlanLandscapePrintDocument
                  data={currentPrintData}
                  headmasterSignature={headmasterSignature}
                  teacherSignature={teacherSignature}
                  appConfig={appConfig}
                />
              )}
              {selectedPrintDoc === "principles" && (
                <DeepLearningPrinciplesPrintDocument
                  data={
                    teacherObservation || {
                      id: "",
                      lesson_plan_analysis_id: currentPrintData.id,
                      user_id: currentPrintData.user_id,
                      teacher_name: currentPrintData.teacher_name,
                      subject: currentPrintData.subject,
                      class_name: currentPrintData.class_name,
                      observation_date: currentPrintData.analysis_date,
                      principles_data: createInitialObservationData().principles_data,
                      experience_data: createInitialObservationData().experience_data,
                      principles_notes: "",
                      experience_notes: "",
                      general_notes: "",
                      status: "draft",
                      created_at: new Date().toISOString(),
                      updated_at: new Date().toISOString(),
                      teacher_profile: currentPrintData.profile,
                    }
                  }
                  headmasterSignature={headmasterSignature}
                  teacherSignature={teacherSignature}
                  appConfig={appConfig}
                />
              )}
              {selectedPrintDoc === "experience" && (
                <DeepLearningExperiencePrintDocument
                  data={
                    teacherObservation || {
                      id: "",
                      lesson_plan_analysis_id: currentPrintData.id,
                      user_id: currentPrintData.user_id,
                      teacher_name: currentPrintData.teacher_name,
                      subject: currentPrintData.subject,
                      class_name: currentPrintData.class_name,
                      observation_date: currentPrintData.analysis_date,
                      principles_data: createInitialObservationData().principles_data,
                      experience_data: createInitialObservationData().experience_data,
                      principles_notes: "",
                      experience_notes: "",
                      general_notes: "",
                      status: "draft",
                      created_at: new Date().toISOString(),
                      updated_at: new Date().toISOString(),
                      teacher_profile: currentPrintData.profile,
                    }
                  }
                  headmasterSignature={headmasterSignature}
                  teacherSignature={teacherSignature}
                  appConfig={appConfig}
                />
              )}
            </div>
          </div>
        </div>
      ) : (
        /* FORM VIEW */
        <div className="space-y-8 print:hidden">
          {/* Status Alert if Revision */}
          {status === "revision" && (
            <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-300 dark:border-amber-700/80 flex items-start gap-3.5 shadow-sm">
              <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 shrink-0">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div className="flex-1 space-y-1">
                <h4 className="font-black text-amber-950 dark:text-amber-200 text-sm sm:text-base">
                  RPP Memerlukan Revisi dari Kepala Sekolah
                </h4>
                <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-300 leading-relaxed">
                  Kepala Sekolah telah menelaah RPP Anda dan meminta perbaikan. Silakan periksa <strong>Catatan Kritis</strong> & <strong>Saran Perbaikan</strong> pada masing-masing butir di bawah, perbarui bukti atau unggah ulang file PDF RPP yang telah direvisi (file lama otomatis terhapus), lalu klik <strong>"Kirim Ulang Revisi ke Kepala Sekolah"</strong>.
                </p>
                {activeAnalysis?.headmaster_notes && (
                  <div className="mt-2 text-xs p-3.5 bg-white/80 dark:bg-slate-900/80 rounded-xl border border-amber-300 dark:border-amber-700 text-slate-800 dark:text-slate-200">
                    <strong className="text-amber-900 dark:text-amber-300 block mb-0.5">Catatan Instruksi Kepala Sekolah:</strong>
                    <div className="whitespace-pre-line leading-relaxed font-medium">
                      {(() => {
                        let text = activeAnalysis.headmaster_notes || "";
                        if (text.startsWith("{")) {
                          try {
                            const parsed = JSON.parse(text);
                            text = parsed.general_notes || "";
                          } catch (e) {}
                        }
                        return text.trim() || activeAnalysis.headmaster_notes;
                      })()}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Status Alert if Reviewed / Approved */}
          {(status === "reviewed" || status === "approved") && (
            <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-300 dark:border-emerald-700/80 flex items-start gap-3.5 shadow-sm">
              <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-300 shrink-0">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <h4 className="font-black text-emerald-950 dark:text-emerald-200 text-sm sm:text-base">
                  Supervisi Disetujui & Selesai (Diterima)
                </h4>
                <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300 mt-0.5 leading-relaxed">
                  Kepala Sekolah telah menerima perencanaan pembelajaran ini dan menyelesaikan supervisi. Anda dapat mencetak atau menyimpan dokumen instrumen resmi melalui tombol "Pratinjau / Cetak".
                </p>
                {activeAnalysis?.headmaster_notes && (
                  <div className="mt-2 text-xs p-3.5 bg-white/80 dark:bg-slate-900/80 rounded-xl border border-emerald-200 dark:border-emerald-800 text-slate-800 dark:text-slate-200">
                    <strong className="text-emerald-900 dark:text-emerald-300 block mb-0.5">Catatan Umum Kepala Sekolah:</strong>
                    <div className="whitespace-pre-line leading-relaxed font-medium">
                      {(() => {
                        let text = activeAnalysis.headmaster_notes || "";
                        if (text.startsWith("{")) {
                          try {
                            const parsed = JSON.parse(text);
                            text = parsed.general_notes || "";
                          } catch (e) {}
                        }
                        return text.trim() || activeAnalysis.headmaster_notes;
                      })()}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Section 1: Identitas */}
          <div className="glass-card p-6 sm:p-8 rounded-3xl space-y-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-400 text-xs font-bold flex items-center justify-center">
                1
              </span>
              Identitas Pendidik & Rencana Pembelajaran
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                  Nama Pendidik yang Ditelaah *
                </label>
                <input
                  type="text"
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 font-semibold text-sm outline-none focus:border-indigo-500"
                  placeholder="Nama Lengkap Guru"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                  Mata Pelajaran *
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 font-semibold text-sm outline-none focus:border-indigo-500"
                  placeholder="Contoh: Matematika / Fisika / Biologi"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                  Kelas *
                </label>
                <input
                  type="text"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 font-semibold text-sm outline-none focus:border-indigo-500"
                  placeholder="Contoh: X-1 / XI MIPA 2"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                  Tanggal Analisis *
                </label>
                <input
                  type="date"
                  value={analysisDate}
                  onChange={(e) => setAnalysisDate(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 font-semibold text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Unggah PDF Rencana Pembelajaran */}
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">
                Unggah Dokumen Rencana Pembelajaran (Modul Ajar / RPP - Format PDF) *
              </label>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <label className="cursor-pointer px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 rounded-xl font-bold text-xs transition border border-indigo-200 dark:border-indigo-800 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  {uploadingPdf ? "Mengunggah PDF..." : "Pilih File PDF"}
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileUpload}
                    className="hidden"
                    disabled={uploadingPdf}
                  />
                </label>

                {pdfFileName ? (
                  <div className="flex items-center gap-2 px-3.5 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <svg className="w-4 h-4 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                    <span className="truncate max-w-xs">{pdfFileName}</span>
                    {pdfFileUrl && (
                      <button
                        type="button"
                        onClick={() => safeOpenPdf(pdfFileUrl)}
                        className="text-indigo-600 dark:text-indigo-400 underline font-bold ml-1 hover:text-indigo-800 cursor-pointer"
                      >
                        Buka File PDF
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setPdfFileUrl(null);
                        setPdfFileName(null);
                      }}
                      className="text-rose-500 hover:text-rose-700 ml-1 p-0.5"
                      title="Hapus lampiran"
                    >
                      &times;
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400 italic">
                    Belum ada file PDF yang dipilih (File ini dapat dibuka langsung oleh Kepala Sekolah saat supervisi).
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Section 2: 10 Butir Aspek Instrumen */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-400 text-xs font-bold flex items-center justify-center">
                  2
                </span>
                10 Butir Aspek Perencanaan Pembelajaran Terintegrasi PPB
              </h2>
              <span className="text-xs text-slate-500 font-medium">
                Terjawab: {items.filter((i) => i.choice).length} / 10
              </span>
            </div>

            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.item_no}
                  className={`glass-card p-5 sm:p-6 rounded-2xl border transition ${
                    item.choice === "Ya"
                      ? "border-indigo-300 dark:border-indigo-800/80 bg-indigo-50/20 dark:bg-indigo-950/20"
                      : item.choice === "Tidak"
                      ? "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      : "border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50"
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-start gap-4">
                    {/* Number Badge */}
                    <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                      {item.item_no}
                    </div>

                    {/* Aspek Text & Controls */}
                    <div className="flex-1 space-y-4">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <p className="text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-100 leading-relaxed">
                          {item.aspect}
                        </p>

                        {/* Opsi Ya / Tidak */}
                        <div className="flex items-center gap-2 shrink-0 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                          <button
                            type="button"
                            onClick={() => handleItemChoice(item.item_no, "Ya")}
                            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                              item.choice === "Ya"
                                ? "bg-emerald-600 text-white shadow-sm"
                                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                            }`}
                          >
                            <span>✓</span> Ya
                          </button>

                          <button
                            type="button"
                            onClick={() => handleItemChoice(item.item_no, "Tidak")}
                            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                              item.choice === "Tidak"
                                ? "bg-rose-600 text-white shadow-sm"
                                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                            }`}
                          >
                            <span>✗</span> Tidak
                          </button>
                        </div>
                      </div>

                      {/* Evidence Input - Tetap terbuka baik opsi Ya maupun Tidak */}
                      <div className="p-4 rounded-xl bg-white dark:bg-slate-950/70 border border-indigo-200 dark:border-indigo-900/50 space-y-2">
                        <label className="block text-xs font-bold text-indigo-700 dark:text-indigo-300">
                          Bukti dalam Rencana Pembelajaran (Tunjukkan teks atau kalimat yang ada di dalam dokumen PDF)
                        </label>
                        <textarea
                          value={item.evidence}
                          onChange={(e) => handleItemEvidence(item.item_no, e.target.value)}
                          placeholder="Tuliskan atau salin kutipan kalimat/paragraf dari dokumen rencana pembelajaran (Modul Ajar/RPP)..."
                          className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500 min-h-[80px]"
                        />
                      </div>

                      {/* Headmaster Supervision Feedback (If Reviewed or has notes) */}
                      {(item.critical_notes || item.improvement_suggestion) && (
                        <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 space-y-3">
                          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                            Catatan Supervisi Kepala Sekolah
                          </div>

                          {item.critical_notes && (
                            <div>
                              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                                Catatan Kritis:
                              </span>
                              <p className="text-xs text-slate-800 dark:text-slate-200 mt-0.5 whitespace-pre-wrap">
                                {item.critical_notes}
                              </p>
                            </div>
                          )}

                          {item.improvement_suggestion && (
                            <div className="pt-2 border-t border-amber-200/60 dark:border-amber-900/40">
                              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                                Saran Perbaikan:
                              </span>
                              <p className="text-xs text-slate-800 dark:text-slate-200 mt-0.5 whitespace-pre-wrap">
                                {item.improvement_suggestion}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="sticky bottom-4 z-20 glass-card p-4 rounded-2xl border border-indigo-200 dark:border-indigo-900/50 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-bold text-slate-500">Status Supervisi:</span>
              <Status3Indicator status={status} />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              {activeAnalysis && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={saving}
                  className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl font-bold text-xs sm:text-sm transition disabled:opacity-50 cursor-pointer"
                >
                  Hapus
                </button>
              )}

              <button
                type="button"
                onClick={() => handleSave("draft")}
                disabled={saving}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs sm:text-sm transition disabled:opacity-50 cursor-pointer"
              >
                {saving ? "Menyimpan..." : "Simpan Draft"}
              </button>

              <button
                type="button"
                onClick={() => handleSave("submitted")}
                disabled={saving}
                className={`px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md transition disabled:opacity-50 flex items-center gap-2 cursor-pointer ${
                  status === "revision"
                    ? "bg-amber-600 hover:bg-amber-700 text-white shadow-amber-500/20"
                    : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-500/20"
                }`}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
                {saving
                  ? "Mengirim..."
                  : status === "revision"
                  ? "Kirim Ulang Hasil Revisi ke Kepala Sekolah"
                  : status === "submitted"
                  ? "Perbarui & Kirim ke Kepala Sekolah"
                  : "Kirim ke Kepala Sekolah"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Print Isolation Styles */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          @page {
            size: A4 portrait;
            margin: 12mm 15mm 15mm 15mm;
          }
          html, body {
            background: white !important;
            color: black !important;
            overflow: visible !important;
            height: auto !important;
            min-height: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          body * {
            visibility: hidden;
          }
          #printable-area, #printable-area * {
            visibility: visible;
          }
          #printable-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            background: white !important;
            color: black !important;
            display: block !important;
          }
          aside, nav, header, button {
            display: none !important;
          }
        }
      `}} />
    </div>
  );
}
