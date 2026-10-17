"use client";

import React, { useEffect, useState } from "react";
import { useProfile } from "@/providers/ProfileProvider";
import { LessonPlanAnalysis, LessonPlanItem } from "@/types/lesson-plan-analysis";
import {
  ClassroomObservation,
  createInitialObservationData,
} from "@/types/classroom-observation";
import { supabase } from "@/lib/supabase";
import LessonPlanPrintDocument from "@/components/instruments/LessonPlanPrintDocument";
import DeepLearningPrinciplesPrintDocument from "@/components/instruments/DeepLearningPrinciplesPrintDocument";
import DeepLearningExperiencePrintDocument from "@/components/instruments/DeepLearningExperiencePrintDocument";
import LessonPlanLandscapePrintDocument from "@/components/instruments/LessonPlanLandscapePrintDocument";
import SupervisionSchedulePrintDocument from "@/components/instruments/SupervisionSchedulePrintDocument";
import { SupervisionScheduleItem } from "@/app/api/headmaster/supervision-schedule/route";
import { setDocumentPrintTitle } from "@/lib/print-helpers";
import AcademicSupervisionReports from "@/components/supervision/AcademicSupervisionReports";
import BlankSupervisionInstrumentPrintDocument, {
  BlankInstrumentType,
  PrefilledTeacherInfo,
} from "@/components/instruments/BlankSupervisionInstrumentPrintDocument";


const INSTRUMENT_2_ASPECTS = [
  { item_no: 1, title: "Keselarasan 8 DPL", text: "Tujuan pembelajaran, langkah pembelajaran, dan asesmen pembelajaran sudah mengarah pada pencapaian Dimensi Profil Lulusan" },
  { item_no: 2, title: "Kerangka Pembelajaran", text: "Praktik pedagogis yang dituliskan sudah tergambar pada langkah pembelajaran dan/atau asesmen pembelajaran" },
  { item_no: 3, title: "Kerangka Pembelajaran", text: "Lingkungan belajar yang dituliskan sudah tergambar pada langkah pembelajaran dan/atau asesmen pembelajaran" },
  { item_no: 4, title: "Kerangka Pembelajaran", text: "Kemitraan pembelajaran yang dituliskan sudah tergambar pada langkah pembelajaran dan/atau asesmen pembelajaran" },
  { item_no: 5, title: "Kerangka Pembelajaran", text: "Pemanfaatan digital yang dituliskan sudah tergambar pada langkah pembelajaran dan/atau asesmen pembelajaran" },
  { item_no: 6, title: "Langkah Pembelajaran (Pengalaman Belajar)", text: "Langkah pembelajaran dapat memfasilitasi murid untuk merasakan pengalaman belajar MEMAHAMI..." },
  { item_no: 7, title: "Langkah Pembelajaran (Pengalaman Belajar)", text: "Langkah pembelajaran dapat memfasilitasi murid untuk merasakan pengalaman belajar MENGAPLIKASI..." },
  { item_no: 8, title: "Langkah Pembelajaran (Pengalaman Belajar)", text: "Langkah pembelajaran dapat memfasilitasi murid untuk merasakan pengalaman belajar MEREFLEKSI..." },
  { item_no: 9, title: "Langkah Pembelajaran (Pengalaman Belajar)", text: "Langkah perencanaan pembelajaran dapat memfasilitasi tindakan saling MEMULIAKAN antara pendidik-Murid, Murid-pendidik, Murid-Murid yang tercermin dalam bahasa verbal dan nonverbal" },
  { item_no: 10, title: "Langkah Pembelajaran (Pengalaman Belajar)", text: "Prinsip pembelajaran mendalam berupa berkesadaran, bermakna, dan/atau menggembirakan sudah tergambar pada setiap pengalaman belajar di langkah pembelajaran" },
  { item_no: 11, title: "Langkah Pembelajaran (Pengalaman Belajar)", text: "Perencanaan pembelajaran sudah mengakomodir pengalaman belajar yang sesuai dengan karakteristik peserta didik" },
];

export function Status3Indicator({ status }: { status: string }) {
  const isRevision = status === "revision";
  const isApproved = status === "approved" || status === "reviewed";

  return (
    <div className="inline-flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/90 rounded-xl border border-slate-200 dark:border-slate-700/60 shadow-sm">
      {/* 1. Indikator Revisi */}
      <div
        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 ${
          isRevision
            ? "bg-amber-500 text-white shadow-sm ring-2 ring-amber-300 dark:ring-amber-900 animate-pulse font-extrabold"
            : "text-slate-400 dark:text-slate-500 opacity-40 bg-transparent"
        }`}
        title={isRevision ? "Status: Perlu Revisi" : "Indikator Revisi (Tidak Aktif / Gelap)"}
      >
        <span>⚠️</span>
        <span>Revisi</span>
      </div>

      {/* Separator */}
      <span className="text-slate-300 dark:text-slate-600 text-xs font-bold">&bull;</span>

      {/* 2. Indikator Diterima */}
      <div
        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 ${
          isApproved
            ? "bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-300 dark:ring-emerald-900 font-extrabold"
            : "text-slate-400 dark:text-slate-500 opacity-40 bg-transparent"
        }`}
        title={isApproved ? "Status: Diterima" : "Indikator Diterima (Belum Aktif / Gelap)"}
      >
        <span>✓</span>
        <span>Diterima</span>
      </div>

      {/* 3. Indikator Selesai */}
      <div
        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 ${
          isApproved
            ? "bg-teal-600 text-white shadow-sm ring-2 ring-teal-300 dark:ring-teal-900 font-extrabold"
            : "text-slate-400 dark:text-slate-500 opacity-40 bg-transparent"
        }`}
        title={isApproved ? "Status: Selesai" : "Indikator Selesai (Belum Aktif / Gelap)"}
      >
        <span>✓</span>
        <span>Selesai</span>
      </div>
    </div>
  );
}

export default function HeadmasterLessonPlanSupervisionPage() {
  const { profile, isHeadmaster, isSuperAdmin, loading: profileLoading } = useProfile();

  // Main Section Tab: 1. Perencanaan & Jadwal vs 2. Pelaksanaan Supervisi (1-4) vs 3. Laporan Supervisi Akademik
  const [mainSectionTab, setMainSectionTab] = useState<"schedule" | "supervision" | "reports">("schedule");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab");
      if (tab === "reports" || tab === "laporan") {
        setMainSectionTab("reports");
      } else if (tab === "supervision" || tab === "pelaksanaan") {
        setMainSectionTab("supervision");
      } else if (tab === "schedule" || tab === "perencanaan") {
        setMainSectionTab("schedule");
      }
    }
  }, []);

  // Orientasi Kertas Cetak A4 untuk Tab Laporan Supervisi
  const [reportPaperOrientation, setReportPaperOrientation] = useState<"portrait" | "landscape">("portrait");

  // Schedules State
  const [schedules, setSchedules] = useState<SupervisionScheduleItem[]>([]);
  const [loadingSchedules, setLoadingSchedules] = useState(false);
  const [academicYear, setAcademicYear] = useState("2026/2027");
  const [semester, setSemester] = useState("Ganjil");
  const [editingScheduleModal, setEditingScheduleModal] = useState<SupervisionScheduleItem | null>(null);
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);
  const [scheduleSearchQuery, setScheduleSearchQuery] = useState("");
  const [teacherUsers, setTeacherUsers] = useState<{
    id: string;
    user_id: string;
    full_name: string;
    employee_number: string;
    role?: string;
  }[]>([]);

  const [analyses, setAnalyses] = useState<LessonPlanAnalysis[]>([]);
  const [observations, setObservations] = useState<Record<string, ClassroomObservation>>({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal Supervision State (RPP)
  const [selectedAnalysis, setSelectedAnalysis] = useState<LessonPlanAnalysis | null>(null);
  const [editingItems, setEditingItems] = useState<LessonPlanItem[]>([]);
  const [headmasterNotes, setHeadmasterNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [instrument2Data, setInstrument2Data] = useState<{ scores: Record<number, number>; comments: Record<number, string>; general_notes: string }>({ scores: {}, comments: {}, general_notes: "" });
  const [supervisionTab, setSupervisionTab] = useState<"instrumen1" | "instrumen2">("instrumen1");

  // State Modal Arahan / Instruksi Revisi untuk Guru
  const [revisionModalOpen, setRevisionModalOpen] = useState(false);
  const [revisionMessage, setRevisionMessage] = useState("");

  const REVISION_PRESETS = [
    {
      title: "Salah Dokumen / Modul Ajar",
      icon: "📄",
      desc: "Dokumen yang diunggah keliru (misal: modul ajar kelas/mapel lain atau belum lengkap). Silakan periksa kembali dan unggah dokumen RPP/Modul Ajar yang sesuai.",
    },
    {
      title: "Belum Memuat Integrasi PPB",
      icon: "🧠",
      desc: "Tujuan dan langkah pembelajaran belum memuat integrasi Pola Pikir Bertumbuh (Growth Mindset/PPB) dan Dimensi Profil Lulusan. Silakan lengkapi narasi pembelajaran mendalam.",
    },
    {
      title: "Diferensiasi & Pengalaman Belajar Belum Jelas",
      icon: "👥",
      desc: "Langkah kegiatan pembelajaran belum memfasilitasi diferensiasi dan pengalaman belajar Memahami, Mengaplikasi, dan Merefleksi secara eksplisit. Mohon dilengkapi.",
    },
    {
      title: "Bukti Telaah Mandiri Tidak Sinkron",
      icon: "🔍",
      desc: "Kutipan bukti kalimat telaah mandiri pada butir analisis belum sinkron dengan isi dokumen RPP yang dilampirkan. Silakan sesuaikan kembali.",
    },
  ];

  const handleOpenRevisionModal = () => {
    if (!selectedAnalysis) return;
    let initialMsg = headmasterNotes.trim();
    if (!initialMsg) {
      initialMsg = REVISION_PRESETS[0].desc;
    }
    setRevisionMessage(initialMsg);
    setRevisionModalOpen(true);
  };

  const handleConfirmRevisionSubmit = async () => {
    if (!revisionMessage.trim()) {
      alert("Silakan ketikkan pesan atau pilih instruksi revisi yang akan disampaikan kepada guru.");
      return;
    }

    const updatedI2 = { ...instrument2Data, general_notes: revisionMessage.trim() };
    setInstrument2Data(updatedI2);
    setHeadmasterNotes(revisionMessage.trim());

    setIsSubmitting(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        alert("Sesi login tidak ditemukan. Silakan muat ulang halaman atau login kembali.");
        setIsSubmitting(false);
        return;
      }

      const res = await fetch("/api/headmaster/lesson-plan-analysis", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: selectedAnalysis?.id,
          items: editingItems,
          headmaster_notes: JSON.stringify(updatedI2),
          status: "revision",
        }),
      });

      const result = await res.json();
      if (result.success) {
        alert(`Instruksi revisi berhasil dikirimkan kepada ${selectedAnalysis?.teacher_name}.\n\nPesan:\n"${revisionMessage.trim()}"`);
        setRevisionModalOpen(false);
        setSelectedAnalysis(null);
        await loadData();
      } else {
        alert("Gagal mengirim instruksi revisi: " + result.message);
      }
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Modal Observasi Kelas State (Supervisi Lanjutan)
  const [activeObservation, setActiveObservation] = useState<ClassroomObservation | null>(null);
  const [observationTab, setObservationTab] = useState<"principles" | "experience">("principles");
  const [isSavingObservation, setIsSavingObservation] = useState(false);

  // Print Preview Modal State
  const [printPreviewItem, setPrintPreviewItem] = useState<LessonPlanAnalysis | null>(null);
  const [printDocType, setPrintDocType] = useState<"schedule" | "rpp" | "rpp_landscape" | "principles" | "experience">("rpp");
  const [printPreviewObservation, setPrintPreviewObservation] = useState<ClassroomObservation | null>(null);
  const [appConfig, setAppConfig] = useState<any>(null);
  const [headmasterSignature, setHeadmasterSignature] = useState<string | null>(null);
  const [teacherSignature, setTeacherSignature] = useState<string | null>(null);

  // Blank Instrument Modal State (Opsi A: Format Cetak Lembar Kosong dengan Kop Sekolah)
  const [blankModalOpen, setBlankModalOpen] = useState(false);
  const [blankInstrumentType, setBlankInstrumentType] = useState<BlankInstrumentType>("all");
  const [blankPrefilledInfo, setBlankPrefilledInfo] = useState<PrefilledTeacherInfo | null>(null);

  useEffect(() => {
    async function loadTeacherSig() {
      const targetUid = printPreviewItem?.user_id || (printPreviewItem as any)?.profiles?.user_id;
      if (!targetUid) {
        setTeacherSignature(null);
        return;
      }
      try {
        const { data } = await supabase
          .from("app_settings")
          .select("value")
          .eq("key", `user_signature_${targetUid}`)
          .maybeSingle();

        setTeacherSignature(data?.value?.url || data?.value?.base64 || null);
      } catch {
        setTeacherSignature(null);
      }
    }
    loadTeacherSig();
  }, [printPreviewItem]);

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

  const safeOpenPdf = (url?: string | null) => {
    if (!url) {
      alert("Dokumen PDF belum dilampirkan oleh guru.");
      return;
    }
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

  async function loadSchedules() {
    try {
      setLoadingSchedules(true);
      const res = await fetch("/api/headmaster/supervision-schedule").then((r) => r.json());
      if (res.success && Array.isArray(res.schedules)) {
        setSchedules(res.schedules);
        if (res.academic_year) setAcademicYear(res.academic_year);
        if (res.semester) setSemester(res.semester);
      }
    } catch (e) {
      console.error("Failed to load schedules:", e);
    } finally {
      setLoadingSchedules(false);
    }
  }

  async function loadData() {
    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) return;

      const [resAnalyses, resObs, resConfig, resSig] = await Promise.all([
        fetch("/api/headmaster/lesson-plan-analysis", {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()),
        fetch("/api/headmaster/classroom-observation", {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()),
        supabase.from("app_config").select("*").eq("id", 1).maybeSingle(),
        supabase.from("app_settings").select("value").eq("key", "headmaster_signature").maybeSingle(),
      ]);

      if (resAnalyses.success) {
        setAnalyses(resAnalyses.data || []);
      }

      if (resObs.success && Array.isArray(resObs.data)) {
        const obsMap: Record<string, ClassroomObservation> = {};
        resObs.data.forEach((o: ClassroomObservation) => {
          if (o.lesson_plan_analysis_id) {
            obsMap[o.lesson_plan_analysis_id] = o;
          }
        });
        setObservations(obsMap);
      }

      if (resConfig?.data) setAppConfig(resConfig.data);
      if (resSig?.data?.value?.base64) setHeadmasterSignature(resSig.data.value.base64);

      try {
        let userList: any[] = [];

        // 1. Fetch from /api/users
        try {
          const resUsers = await fetch("/api/users", {
            headers: { Authorization: `Bearer ${token}` },
          }).then((r) => r.json());

          if (resUsers.success && Array.isArray(resUsers.data)) {
            userList = resUsers.data;
          }
        } catch (apiErr) {
          console.warn("Fetch /api/users fallback to profiles:", apiErr);
        }

        // 2. Fallback / supplementary query to profiles table
        if (userList.length === 0) {
          const { data: profs } = await supabase
            .from("profiles")
            .select(`
              id,
              user_id,
              full_name,
              employee_number,
              profile_roles (
                roles (
                  code,
                  name
                )
              )
            `)
            .order("full_name", { ascending: true });
          if (profs && profs.length > 0) {
            userList = profs;
          }
        }

        const teacherMap = new Map<string, { id: string; user_id: string; full_name: string; employee_number: string; role?: string }>();

        userList.forEach((p: any) => {
          const roles = p.profile_roles?.map((pr: any) => pr.roles?.name?.toLowerCase() || pr.roles?.code?.toLowerCase() || "") || [];
          const isStudent = roles.some((r: string) => r.includes("siswa") || r.includes("student"));
          if (!isStudent && p.full_name) {
            teacherMap.set(p.full_name.trim().toLowerCase(), {
              id: p.id || p.user_id,
              user_id: p.user_id || p.id,
              full_name: p.full_name.trim(),
              employee_number: p.employee_number && p.employee_number !== "-" ? p.employee_number : "",
              role: p.profile_roles?.[0]?.roles?.name || "Guru",
            });
          }
        });

        // Add from analyses if any teacher not yet in map
        (resAnalyses.data || []).forEach((a: any) => {
          if (a.teacher_name && !teacherMap.has(a.teacher_name.trim().toLowerCase())) {
            const prof = a.profile || a.profiles;
            teacherMap.set(a.teacher_name.trim().toLowerCase(), {
              id: a.user_id || `prof-${a.id}`,
              user_id: a.user_id,
              full_name: a.teacher_name.trim(),
              employee_number: prof?.employee_number || "",
              role: "Guru",
            });
          }
        });

        // Convert to sorted array
        const sortedTeachers = Array.from(teacherMap.values()).sort((a, b) =>
          a.full_name.localeCompare(b.full_name, "id-ID")
        );

        setTeacherUsers(sortedTeachers);
      } catch (profErr) {
        console.warn("Could not load registered teachers for supervisor delegation:", profErr);
      }

      await loadSchedules();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isHeadmaster || isSuperAdmin) {
      loadData();
    }
  }, [isHeadmaster, isSuperAdmin]);


  // --- RPP SUPERVISION HANDLERS ---
  const openReview = (item: LessonPlanAnalysis) => {
    setSelectedAnalysis(item);
    setSupervisionTab("instrumen1");
    setEditingItems(
      (item.items || []).map((it) => ({
        ...it,
        critical_notes: it.critical_notes || "",
        improvement_suggestion: it.improvement_suggestion || "",
      }))
    );
    
    let parsedI2 = { scores: {}, comments: {}, general_notes: "" };
    if (item.headmaster_notes) {
      if (item.headmaster_notes.startsWith("{")) {
        try {
          parsedI2 = JSON.parse(item.headmaster_notes);
        } catch (e) {
          parsedI2.general_notes = item.headmaster_notes;
        }
      } else {
        parsedI2.general_notes = item.headmaster_notes;
      }
    }
    setInstrument2Data(parsedI2);
    setHeadmasterNotes(parsedI2.general_notes);
  };

  const handleNotesChange = (itemNo: number, field: "critical_notes" | "improvement_suggestion", val: string) => {
    setEditingItems((prev) =>
      prev.map((it) => (it.item_no === itemNo ? { ...it, [field]: val } : it))
    );
  };

  const handleI2ScoreChange = (itemNo: number, score: number) => {
    setInstrument2Data(prev => ({
      ...prev,
      scores: { ...prev.scores, [itemNo]: score }
    }));
  };
  
  const handleI2CommentChange = (itemNo: number, comment: string) => {
    setInstrument2Data(prev => ({
      ...prev,
      comments: { ...prev.comments, [itemNo]: comment }
    }));
  };

  const handleI2GeneralNotesChange = (val: string) => {
    setInstrument2Data(prev => ({ ...prev, general_notes: val }));
    setHeadmasterNotes(val);
  };

  const handleSubmitReview = async (targetStatus: "revision" | "reviewed") => {
    if (!selectedAnalysis) return;

    if (targetStatus === "revision") {
      const hasAnyNotes =
        editingItems.some(
          (it) => it.critical_notes.trim() || it.improvement_suggestion.trim()
        ) || headmasterNotes.trim();

      if (!hasAnyNotes) {
        if (
          !confirm(
            "Anda belum mengisi catatan kritis atau saran perbaikan. Tetap kirim instruksi 'Perlu Revisi' ke guru?"
          )
        ) {
          return;
        }
      }
    }

    setIsSubmitting(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        alert("Sesi login tidak ditemukan. Silakan muat ulang halaman atau login kembali.");
        setIsSubmitting(false);
        return;
      }

      const res = await fetch("/api/headmaster/lesson-plan-analysis", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: selectedAnalysis.id,
          items: editingItems,
          headmaster_notes: JSON.stringify(instrument2Data),
          status: targetStatus,
        }),
      });

      const result = await res.json();
      if (result.success) {
        alert(result.message);
        setSelectedAnalysis(null);
        await loadData();
      } else {
        alert("Gagal menyimpan supervisi: " + result.message);
      }
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- CLASSROOM OBSERVATION (SUPERVISI LANJUTAN) HANDLERS ---
  const openObservationModal = async (lpa: LessonPlanAnalysis) => {
    const sched = schedules.find(
      (s) =>
        (s.teacher_id && s.teacher_id === lpa.user_id) ||
        (s.teacher_name && lpa.teacher_name && s.teacher_name.toLowerCase().trim() === lpa.teacher_name.toLowerCase().trim())
    );
    const scheduledObsDate = sched?.observation_date;

    const existing = observations[lpa.id];
    if (existing) {
      const cloned = JSON.parse(JSON.stringify(existing));
      if (scheduledObsDate) {
        cloned.observation_date = scheduledObsDate;
      }
      setActiveObservation(cloned);
    } else {
      const initial = createInitialObservationData();
      const newObs: ClassroomObservation = {
        id: "",
        lesson_plan_analysis_id: lpa.id,
        user_id: lpa.user_id,
        teacher_name: lpa.teacher_name,
        subject: lpa.subject,
        class_name: lpa.class_name,
        observation_date: scheduledObsDate || new Date().toISOString().split("T")[0],
        principles_data: initial.principles_data,
        experience_data: initial.experience_data,
        principles_notes: "",
        experience_notes: "",
        general_notes: "",
        status: "draft",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        teacher_profile: lpa.profile || (lpa as any)?.profiles,
      };
      setActiveObservation(newObs);
    }
    setObservationTab("principles");
  };


  const handleObservationFieldChange = (
    docType: "principles" | "experience",
    category: string,
    itemNo: number,
    field: "teacher_actions" | "teacher_words",
    val: string
  ) => {
    if (!activeObservation) return;
    const updated = { ...activeObservation };

    if (docType === "principles") {
      const principles = { ...updated.principles_data } as any;
      if (principles[category]?.items) {
        principles[category].items = principles[category].items.map((it: any) =>
          it.item_no === itemNo ? { ...it, [field]: val } : it
        );
        updated.principles_data = principles;
      }
    } else {
      const experience = { ...updated.experience_data } as any;
      if (experience[category]?.items) {
        experience[category].items = experience[category].items.map((it: any) =>
          it.item_no === itemNo ? { ...it, [field]: val } : it
        );
        updated.experience_data = experience;
      }
    }
    setActiveObservation(updated);
  };

  const handleSaveObservation = async (statusVal: "draft" | "completed") => {
    if (!activeObservation) return;
    setIsSavingObservation(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        alert("Sesi login tidak ditemukan. Silakan muat ulang halaman.");
        return;
      }

      const payload = {
        ...activeObservation,
        status: statusVal,
      };

      const res = await fetch("/api/headmaster/classroom-observation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (result.success) {
        alert(
          statusVal === "completed"
            ? "Supervisi Lanjutan Observasi Kelas berhasil diselesaikan & disimpan."
            : "Draft Observasi Kelas berhasil disimpan."
        );
        setActiveObservation(result.data);
        await loadData();
      } else {
        alert("Gagal menyimpan observasi: " + result.message);
      }
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setIsSavingObservation(false);
    }
  };

  const openPrintModalForLpa = async (lpa: LessonPlanAnalysis, docType: "rpp" | "rpp_landscape" | "principles" | "experience") => {
    setPrintDocType(docType);

    // For the landscape Skor Telaah document, always fetch fresh data so headmaster_notes is up-to-date
    if (docType === "rpp_landscape") {
      try {
        const token = await getAuthToken();
        const res = await fetch(`/api/headmaster/lesson-plan-analysis?id=${lpa.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();
        if (json.success && json.data) {
          setPrintPreviewItem(json.data);
        } else {
          setPrintPreviewItem(lpa);
        }
      } catch {
        setPrintPreviewItem(lpa);
      }
    } else {
      setPrintPreviewItem(lpa);
    }

    const sched = schedules.find(
      (s) =>
        (s.teacher_id && s.teacher_id === lpa.user_id) ||
        (s.teacher_name && lpa.teacher_name && s.teacher_name.toLowerCase().trim() === lpa.teacher_name.toLowerCase().trim())
    );
    const scheduledObsDate = sched?.observation_date;

    const obs = observations[lpa.id];
    if (obs) {
      setPrintPreviewObservation({
        ...obs,
        observation_date: scheduledObsDate || obs.observation_date || lpa.analysis_date || new Date().toISOString().split("T")[0]
      });
    } else {
      const initial = createInitialObservationData();
      setPrintPreviewObservation({
        id: "",
        lesson_plan_analysis_id: lpa.id,
        user_id: lpa.user_id,
        teacher_name: lpa.teacher_name,
        subject: lpa.subject,
        class_name: lpa.class_name,
        observation_date: scheduledObsDate || lpa.analysis_date || new Date().toISOString().split("T")[0],
        principles_data: initial.principles_data,
        experience_data: initial.experience_data,
        principles_notes: "",
        experience_notes: "",
        general_notes: "",
        status: "draft",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        teacher_profile: lpa.profile || (lpa as any)?.profiles,
      });
    }
  };


  const handleOpenSchedulePrint = () => {
    setPrintDocType("schedule");
    setPrintPreviewItem({} as any);
  };

  const handleSyncFromAnalyses = async () => {
    const currentSchedules = [...schedules];
    let addedCount = 0;

    const hmName = (appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd").replace(/MUHLAS FAUZI/g, "Muhlas Fauzi");
    const hmNip = appConfig?.headmaster_nip || "19770214 201001 1 013";

    analyses.forEach((lpa) => {
      const exists = currentSchedules.some(
        (s) =>
          (s.teacher_id && s.teacher_id === lpa.user_id) ||
          (s.teacher_name && lpa.teacher_name && s.teacher_name.toLowerCase().trim() === lpa.teacher_name.toLowerCase().trim())
      );

      if (!exists && lpa.teacher_name) {
        const teacherProf = lpa.profile || (lpa as any)?.profiles;
        currentSchedules.push({
          id: `sched-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          teacher_id: lpa.user_id,
          teacher_name: lpa.teacher_name,
          teacher_nip: teacherProf?.employee_number || "",
          subject: lpa.subject,
          class_name: lpa.class_name,
          pre_observation_date: lpa.analysis_date || new Date().toISOString().split("T")[0],
          pre_observation_status: lpa.status === "reviewed" || lpa.status === "approved" ? "completed" : lpa.status === "revision" ? "revision" : "pending",
          observation_date: new Date().toISOString().split("T")[0],
          observation_time_slot: "08.00 - 09.30 WIB (Jam Ke 2-3)",
          observation_status: observations[lpa.id]?.status === "completed" ? "completed" : "scheduled",
          focus_area: "Implementasi Pembelajaran Mendalam & Diferensiasi",
          supervisor_name: hmName,
          supervisor_nip: hmNip,
          notes: `Otomatis disinkronkan dari setoran RPP tanggal ${lpa.analysis_date || "-"}`
        });
        addedCount++;
      }
    });

    if (addedCount === 0) {
      alert("Semua guru yang telah mengajukan/setor RPP sudah terdaftar di matriks jadwal supervisi.");
      return;
    }

    setIsSavingSchedule(true);
    try {
      const res = await fetch("/api/headmaster/supervision-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          academic_year: academicYear,
          semester: semester,
          schedules: currentSchedules
        })
      }).then(r => r.json());

      if (res.success) {
        setSchedules(currentSchedules);
        alert(`Berhasil menambahkan ${addedCount} guru dari setoran RPP ke matriks jadwal supervisi!`);
      } else {
        alert("Gagal menyinkronkan jadwal: " + res.message);
      }
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setIsSavingSchedule(false);
    }
  };

  const handleDeleteScheduleItem = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus jadwal supervisi untuk guru ini?")) return;
    setIsSavingSchedule(true);
    try {
      const updatedSchedules = schedules.filter(s => s.id !== id);
      const res = await fetch("/api/headmaster/supervision-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          academic_year: academicYear,
          semester: semester,
          schedules: updatedSchedules
        })
      }).then(r => r.json());

      if (res.success) {
        setSchedules(updatedSchedules);
        setEditingScheduleModal(null);
        alert("Jadwal supervisi berhasil dihapus.");
      } else {
        alert("Gagal menghapus jadwal: " + res.message);
      }
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setIsSavingSchedule(false);
    }
  };

  const handleSaveScheduleItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingScheduleModal) return;
    if (!editingScheduleModal.teacher_name) {
      alert("Silakan pilih guru yang telah setor RPP/Modul terlebih dahulu.");
      return;
    }
    setIsSavingSchedule(true);
    try {
      const updatedSchedules = [...schedules];
      const existingIdx = updatedSchedules.findIndex((s) => s.id === editingScheduleModal.id);
      if (existingIdx >= 0) {
        updatedSchedules[existingIdx] = editingScheduleModal;
      } else {
        updatedSchedules.push({
          ...editingScheduleModal,
          id: editingScheduleModal.id || `sched-${Date.now()}`
        });
      }

      const res = await fetch("/api/headmaster/supervision-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          academic_year: academicYear,
          semester: semester,
          schedules: updatedSchedules
        })
      }).then(r => r.json());

      if (res.success) {
        setSchedules(updatedSchedules);
        setEditingScheduleModal(null);
        alert("Jadwal supervisi berhasil disimpan!");
      } else {
        alert("Gagal menyimpan jadwal: " + res.message);
      }
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setIsSavingSchedule(false);
    }
  };

  if (profileLoading) return <div className="p-8 text-center">Memuat profil...</div>;

  if (!isHeadmaster && !isSuperAdmin) {
    return <div className="p-8 text-center text-slate-500">Akses Ditolak. Khusus Kepala Sekolah.</div>;
  }

  const pendingCount = analyses.filter((a) => a.status === "submitted").length;
  const revisionCount = analyses.filter((a) => a.status === "revision").length;
  const reviewedCount = analyses.filter((a) => a.status === "reviewed" || a.status === "approved").length;

  const filteredList = analyses.filter((an) => {
    let matchStatus = true;
    if (statusFilter === "submitted") matchStatus = an.status === "submitted";
    else if (statusFilter === "revision") matchStatus = an.status === "revision";
    else if (statusFilter === "reviewed") matchStatus = an.status === "reviewed" || an.status === "approved";

    const q = searchQuery.toLowerCase();
    const matchQuery =
      !q ||
      an.teacher_name?.toLowerCase().includes(q) ||
      an.subject?.toLowerCase().includes(q) ||
      an.class_name?.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const getSupervisorRoleLabel = (supName?: string) => {
    if (!supName) return "Kepala Sekolah";
    const cleanSup = supName.trim().toLowerCase();
    const hmName = (appConfig?.headmaster_name || profile?.full_name || "Muhlas Fauzi, S.Pd., M.Pd").replace(/MUHLAS FAUZI/g, "Muhlas Fauzi");
    const cleanHm = hmName.trim().toLowerCase();

    if (cleanSup.includes("muhlas") || cleanSup === cleanHm) {
      return "Kepala Sekolah";
    }

    const match = teacherUsers.find(
      (t) => t.full_name.trim().toLowerCase() === cleanSup
    );

    if (match?.role && match.role.toLowerCase() !== "guru") {
      return match.role;
    }
    if (cleanSup.includes("sri yunati") || cleanSup.includes("sucik ambarwati")) {
      return "Guru / Wakil Kepala Sekolah";
    }
    if (match?.role) {
      return match.role;
    }

    return "Guru / Observer";
  };

  const filteredSchedules = schedules.filter((s) => {
    const q = scheduleSearchQuery.toLowerCase();
    return (
      !q ||
      s.teacher_name?.toLowerCase().includes(q) ||
      s.subject?.toLowerCase().includes(q) ||
      s.class_name?.toLowerCase().includes(q) ||
      s.focus_area?.toLowerCase().includes(q)
    );
  });

  const preObsCompletedCount = schedules.filter(
    (s) => s.pre_observation_status === "completed" || (s as any).status === "completed" || (s as any).status === "rpp_reviewed"
  ).length;
  const inClassCompletedCount = schedules.filter(
    (s) => s.observation_status === "completed" || (s as any).status === "completed"
  ).length;
  const inClassPendingCount = schedules.length - inClassCompletedCount;

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-16 print:p-0 print:space-y-0">
      {/* Sticky Header Banner */}
      <div className="sticky top-0 z-20 glass-card p-4 sm:p-5 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-sm print:hidden">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <span>Supervisi Akademik & Pembelajaran Mendalam</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              Siklus Lengkap: Perencanaan & Jadwal &rarr; Telaah RPP &rarr; Observasi Kelas &rarr; Refleksi Tindak Lanjut
            </p>
          </div>

          {/* Top Main Section Switcher */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm">
            <button
              type="button"
              onClick={() => setMainSectionTab("schedule")}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-2 cursor-pointer ${
                mainSectionTab === "schedule"
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25"
                  : "text-slate-600 dark:text-slate-300 hover:text-indigo-600 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
              }`}
            >
              <span>📅</span>
              <span>1. Perencanaan & Jadwal</span>
              <span className="px-1.5 py-0.5 rounded-md bg-black/15 text-[10px] text-white font-bold">
                {schedules.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMainSectionTab("supervision")}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-2 cursor-pointer ${
                mainSectionTab === "supervision"
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25"
                  : "text-slate-600 dark:text-slate-300 hover:text-indigo-600 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
              }`}
            >
              <span>📋</span>
              <span>2. Pelaksanaan (Instrumen 1-4)</span>
              <span className="px-1.5 py-0.5 rounded-md bg-black/15 text-[10px] text-white font-bold">
                {analyses.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMainSectionTab("reports")}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-2 cursor-pointer ${
                mainSectionTab === "reports"
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25"
                  : "text-slate-600 dark:text-slate-300 hover:text-indigo-600 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
              }`}
            >
              <span>📑</span>
              <span>3. Laporan Supervisi Akademik</span>
              <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/30 text-[10px] text-white font-bold">
                3 Format
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAMPILAN TAB 1: PERENCANAAN & JADWAL SUPERVISI AKADEMIK                     */}
      {/* ========================================================================= */}
      {mainSectionTab === "schedule" && (
        <div className="space-y-6 print:hidden">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card p-5 rounded-3xl border border-indigo-100 dark:border-indigo-900/40 bg-indigo-50/40 dark:bg-indigo-950/20">
              <div className="text-xs font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider mb-1">
                Total Guru Terjadwal
              </div>
              <div className="text-3xl font-black text-indigo-950 dark:text-indigo-100">
                {schedules.length} <span className="text-xs font-normal text-slate-500">Pendidik</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1 font-medium">Tahun Ajaran {academicYear} ({semester})</div>
            </div>

            <div className="glass-card p-5 rounded-3xl border border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-1">
                Tahap 1: Pra-Observasi
              </div>
              <div className="text-3xl font-black text-emerald-950 dark:text-emerald-100">
                {preObsCompletedCount} <span className="text-xs font-normal text-slate-500">Guru</span>
              </div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold">✓ Telaah RPP Selesai</div>
            </div>

            <div className="glass-card p-5 rounded-3xl border border-teal-100 dark:border-teal-900/40 bg-teal-50/40 dark:bg-teal-950/20">
              <div className="text-xs font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wider mb-1">
                Tahap 2: Observasi Kelas
              </div>
              <div className="text-3xl font-black text-teal-950 dark:text-teal-100">
                {inClassCompletedCount} <span className="text-xs font-normal text-slate-500">Guru</span>
              </div>
              <div className="text-[11px] text-teal-600 dark:text-teal-400 mt-1 font-semibold">✓ Observasi Terlaksana</div>
            </div>

            <div className="glass-card p-5 rounded-3xl border border-amber-100 dark:border-amber-900/40 bg-amber-50/40 dark:bg-amber-950/20">
              <div className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider mb-1">
                Menunggu Observasi
              </div>
              <div className="text-3xl font-black text-amber-950 dark:text-amber-100">
                {inClassPendingCount} <span className="text-xs font-normal text-slate-500">Guru</span>
              </div>
              <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 font-medium">Sesuai agenda supervisi</div>
            </div>
          </div>

          {/* Action Bar & Search */}
          <div className="glass-card p-5 sm:p-6 rounded-3xl flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 shadow-sm border border-slate-200 dark:border-slate-800">
            <div className="relative w-full md:w-80">
              <svg
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={scheduleSearchQuery}
                onChange={(e) => setScheduleSearchQuery(e.target.value)}
                placeholder="Cari guru, mapel, kelas, fokus..."
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/30 transition shadow-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setBlankPrefilledInfo(null);
                  setBlankInstrumentType("all");
                  setBlankModalOpen(true);
                }}
                className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-md shadow-indigo-500/20 cursor-pointer"
                title="Cetak format lembar instrumen kosong resmi dengan Kop Sekolah untuk observasi langsung"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span>Cetak Blanko Instrumen (Kosong)</span>
              </button>

              <button
                type="button"
                onClick={handleOpenSchedulePrint}
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-sm cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                <span>Cetak Matriks Jadwal (Lanskap)</span>
              </button>

              <button
                type="button"
                onClick={handleSyncFromAnalyses}
                disabled={isSavingSchedule}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                title="Tambahkan otomatis guru yang telah mengajukan RPP ke matriks jadwal"
              >
                <span>🔄</span>
                <span>Sinkronkan dari RPP Masuk</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingScheduleModal({
                    id: `sched-${Date.now()}`,
                    teacher_id: "",
                    teacher_name: "",
                    teacher_nip: "",
                    subject: "",
                    class_name: "",
                    pre_observation_date: new Date().toISOString().split("T")[0],
                    pre_observation_status: "completed",
                    observation_date: new Date().toISOString().split("T")[0],
                    observation_time_slot: "08.00 - 09.30 WIB (Jam Ke 2-3)",
                    observation_status: "scheduled",
                    focus_area: "Implementasi Pembelajaran Mendalam & Diferensiasi",
                    supervisor_name: (appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd").replace(/MUHLAS FAUZI/g, "Muhlas Fauzi"),
                    supervisor_nip: appConfig?.headmaster_nip || "19770214 201001 1 013",
                    notes: ""
                  } as any);
                }}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <span>➕</span>
                <span>Tambah Jadwal Guru</span>
              </button>
            </div>
          </div>

          {/* Schedule Table */}
          <div className="glass-card rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex justify-between items-center">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  Matriks Perencanaan &amp; Pelaksanaan Supervisi Akademik
                </h3>
                <p className="text-xs text-slate-500">
                  SMAN 1 Sumberasih &bull; Semester {semester} Tahun Ajaran {academicYear}
                </p>
              </div>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-3 py-1 rounded-full border border-indigo-200 dark:border-indigo-900">
                {filteredSchedules.length} Jadwal Terdaftar
              </span>
            </div>

            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100/80 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <th rowSpan={2} className="p-3 w-8 text-center border-r border-slate-200 dark:border-slate-700">No</th>
                    <th rowSpan={2} className="p-3 w-44">Nama Guru / NIP</th>
                    <th rowSpan={2} className="p-3 w-32">Mata Pelajaran &amp; Kelas</th>
                    <th colSpan={2} className="p-2 text-center bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 border-x border-slate-200 dark:border-slate-700">
                      1. Pra-Observasi (Telaah RPP)
                    </th>
                    <th colSpan={2} className="p-2 text-center bg-teal-50/70 dark:bg-teal-950/40 text-teal-900 dark:text-teal-200 border-r border-slate-200 dark:border-slate-700">
                      2. Observasi Kelas
                    </th>
                    <th rowSpan={2} className="p-3">Fokus Pengamatan</th>
                    <th rowSpan={2} className="p-3 w-32">Supervisor</th>
                    <th rowSpan={2} className="p-3 w-20 text-center">Aksi</th>
                  </tr>
                  <tr className="bg-slate-100/80 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700 text-[10px]">
                    <th className="p-2 text-center w-24 border-l border-slate-200 dark:border-slate-700">Tanggal</th>
                    <th className="p-2 text-center w-28 border-r border-slate-200 dark:border-slate-700">Status</th>
                    <th className="p-2 text-center w-28">Tanggal &amp; Sesi</th>
                    <th className="p-2 text-center w-28 border-r border-slate-200 dark:border-slate-700">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                  {filteredSchedules.map((item, idx) => {
                    const lpaMatch = analyses.find((a) => a.teacher_name?.toLowerCase() === item.teacher_name?.toLowerCase());
                    const preDate = item.pre_observation_date || (item as any).rpp_deadline;
                    const preStatus = item.pre_observation_status || ((item as any).status === "completed" ? "completed" : "pending");
                    const obsDate = item.observation_date;
                    const obsTime = item.observation_time_slot || (item as any).time_slot || "08.00 - 09.30 WIB";
                    const obsStatus = item.observation_status || ((item as any).status === "completed" ? "completed" : "scheduled");

                    return (
                      <tr key={item.id || idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition">
                        <td className="p-3 text-center font-bold text-slate-400 border-r border-slate-100 dark:border-slate-800">{idx + 1}</td>
                        <td className="p-3 font-bold">
                          <div className="text-slate-900 dark:text-white">{item.teacher_name}</div>
                          <div className="text-[10px] text-slate-500 font-normal">NIP. {item.teacher_nip || "—"}</div>
                        </td>
                        <td className="p-3">
                          <span className="font-semibold text-indigo-600 dark:text-indigo-400">{item.subject}</span>
                          <div className="text-[10px] text-slate-500">Kelas {item.class_name}</div>
                        </td>
                        
                        {/* Tahap 1: Pra-Observasi */}
                        <td className="p-3 text-center font-medium border-l border-slate-100 dark:border-slate-800">
                          {preDate
                            ? new Date(preDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
                            : "—"}
                        </td>
                        <td className="p-3 text-center border-r border-slate-100 dark:border-slate-800">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                              preStatus === "completed"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                                : preStatus === "revision"
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 dark:border-rose-800"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800"
                            }`}
                          >
                            {preStatus === "completed" ? "✓ Selesai Ditelaah" : preStatus === "revision" ? "⚠️ Perlu Revisi" : "Menunggu Telaah"}
                          </span>
                        </td>

                        {/* Tahap 2: Observasi Kelas */}
                        <td className="p-3 text-center">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {obsDate
                              ? new Date(obsDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
                              : "—"}
                          </div>
                          <div className="text-[9.5px] text-slate-500">{obsTime}</div>
                        </td>
                        <td className="p-3 text-center border-r border-slate-100 dark:border-slate-800">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                              obsStatus === "completed"
                                ? "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border border-teal-300 dark:border-teal-800"
                                : obsStatus === "scheduled"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300 dark:border-blue-800"
                                : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700"
                            }`}
                          >
                            {obsStatus === "completed" ? "✓ Selesai Diobservasi" : obsStatus === "scheduled" ? "📅 Terjadwal" : "⏳ Menunggu"}
                          </span>
                        </td>

                        <td className="p-3 text-slate-600 dark:text-slate-300">
                          {item.focus_area || "Implementasi Pembelajaran Mendalam"}
                        </td>
                        <td className="p-3">
                          <div className="font-medium text-slate-900 dark:text-white">{item.supervisor_name}</div>
                          <div className="text-[10px] mt-0.5">
                            {item.supervisor_name && !item.supervisor_name.toLowerCase().includes((appConfig?.headmaster_name || "muhlas").toLowerCase().split(" ")[0]) ? (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 font-bold border border-amber-200 dark:border-amber-800 text-[9px] inline-flex items-center gap-1">
                                <span>👥</span> {getSupervisorRoleLabel(item.supervisor_name)}
                              </span>
                            ) : (
                              <span className="text-slate-500 font-medium">Kepala Sekolah</span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingScheduleModal(item)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                              title="Edit Jadwal Supervisi Guru Ini"
                            >
                              ✏️
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setBlankPrefilledInfo({
                                  teacher_name: item.teacher_name,
                                  teacher_nip: item.teacher_nip,
                                  subject: item.subject,
                                  class_name: item.class_name,
                                  observation_date: item.observation_date,
                                  time_slot: item.observation_time_slot,
                                });
                                setBlankInstrumentType("all");
                                setBlankModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 transition cursor-pointer"
                              title={`Cetak Blanko Lembar Supervisi untuk ${item.teacher_name || "Guru Ini"}`}
                            >
                              📄
                            </button>
                            {lpaMatch && (
                              <button
                                type="button"
                                onClick={() => openReview(lpaMatch)}
                                className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 transition cursor-pointer"
                                title="Buka Dokumen Telaah RPP"
                              >
                                📑
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}


      {/* ========================================================================= */}
      {/* TAMPILAN TAB 2: PELAKSANAAN SUPERVISI & OBSERVASI (INSTRUMEN 1 - 4)        */}
      {/* ========================================================================= */}
      {mainSectionTab === "supervision" && (
        <div className="space-y-6">
          {/* Quick Stats Banner */}
          <div className="glass-card p-5 rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-wrap justify-between items-center gap-4 bg-white/70 dark:bg-slate-900/60 shadow-sm print:hidden">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                Status Pelaksanaan Telaah & Observasi Kelas
              </h3>
              <p className="text-xs text-slate-500">
                Pilih guru untuk melakukan supervisi instrumen 1, 2, 3, dan 4
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/40 text-center min-w-[70px]">
                <div className="text-[10px] font-bold text-amber-700 dark:text-amber-400">Menunggu</div>
                <div className="text-sm font-black text-amber-900 dark:text-amber-200">{pendingCount}</div>
              </div>
              <div className="px-2.5 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 text-center min-w-[70px]">
                <div className="text-[10px] font-bold text-rose-700 dark:text-rose-400">Perlu Revisi</div>
                <div className="text-sm font-black text-rose-900 dark:text-rose-200">{revisionCount}</div>
              </div>
              <div className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/40 text-center min-w-[70px]">
                <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">Diterima</div>
                <div className="text-sm font-black text-emerald-900 dark:text-emerald-200">{reviewedCount}</div>
              </div>
            </div>
          </div>

          {/* FILTER & PENCARIAN DI ATAS CARD */}
          <div className="glass-card p-5 sm:p-6 rounded-3xl space-y-4 print:hidden shadow-sm">
            <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
              {/* Status Filter Tabs */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setStatusFilter("ALL")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                    statusFilter === "ALL"
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-md"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <span>Semua</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-black/10 dark:bg-white/20 text-[10px]">
                    {analyses.length}
                  </span>
                </button>
                <button
                  onClick={() => setStatusFilter("submitted")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                    statusFilter === "submitted"
                      ? "bg-amber-600 text-white shadow-md shadow-amber-500/20"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <span>Menunggu Telaah</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-black/10 dark:bg-white/20 text-[10px]">
                    {pendingCount}
                  </span>
                </button>
                <button
                  onClick={() => setStatusFilter("revision")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                    statusFilter === "revision"
                      ? "bg-rose-600 text-white shadow-md shadow-rose-500/20"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <span>Perlu Revisi</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-black/10 dark:bg-white/20 text-[10px]">
                    {revisionCount}
                  </span>
                </button>
                <button
                  onClick={() => setStatusFilter("reviewed")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                    statusFilter === "reviewed"
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/20"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <span>Diterima / Selesai</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-black/10 dark:bg-white/20 text-[10px]">
                    {reviewedCount}
                  </span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setBlankPrefilledInfo(null);
                    setBlankInstrumentType("all");
                    setBlankModalOpen(true);
                  }}
                  className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-md shadow-indigo-500/20 cursor-pointer shrink-0"
                  title="Cetak format lembar instrumen kosong resmi dengan Kop Sekolah untuk observasi langsung"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span>Cetak Blanko Instrumen (Kosong)</span>
                </button>

                {/* Search Box */}
                <div className="relative w-full sm:w-72">
                  <svg
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama guru, mapel, kelas..."
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/30 transition shadow-sm"
                  />
                </div>
              </div>
            </div>
          </div>


      {/* DAFTAR CARD INSTRUMEN (MEMANJANG KE SAMPING / LEBAR PENUH) */}
      <div className="space-y-4 print:hidden">
        {loading ? (
          <div className="glass-card p-12 text-center flex flex-col items-center gap-3 rounded-3xl">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-xs font-medium text-slate-500">Memuat data telaah & supervisi...</span>
          </div>
        ) : filteredList.length === 0 ? (
          <div className="glass-card text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl">
            <p className="text-sm font-bold text-slate-600 dark:text-slate-400">
              Belum ada data perencanaan pembelajaran yang cocok dengan filter ini.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 grid-cols-1">
            {filteredList.map((item) => {
              const isApproved = item.status === "reviewed" || item.status === "approved";
              const existingObs = observations[item.id];
              const isObsDone = existingObs?.status === "completed";

              return (
                <div
                  key={item.id}
                  className={`glass-card p-5 sm:p-6 rounded-3xl border transition flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:shadow-lg ${
                    isApproved
                      ? "border-emerald-200/80 dark:border-emerald-900/40 bg-white/80 dark:bg-slate-900/60"
                      : "border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50"
                  }`}
                >
                  {/* Info Guru & Metadata (Memanjang ke Samping) */}
                  <div className="space-y-3 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
                        {item.teacher_name}
                      </h3>
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800">
                        {item.subject} &bull; Kelas {item.class_name}
                      </span>
                      <Status3Indicator status={item.status} />
                    </div>

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <span className="font-semibold text-slate-500">📅 Tanggal:</span>
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {item.analysis_date
                            ? new Date(item.analysis_date).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              })
                            : "—"}
                        </span>
                      </span>

                      {item.pdf_file_name && (
                        <span className="inline-flex items-center gap-1.5 font-semibold bg-indigo-50 dark:bg-indigo-950/50 px-2.5 py-1 rounded-lg text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900/40">
                          <svg className="w-4 h-4 text-rose-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                          </svg>
                          <span className="max-w-[220px] truncate">{item.pdf_file_name}</span>
                          {item.pdf_file_url && (
                            <button
                              type="button"
                              onClick={() => safeOpenPdf(item.pdf_file_url)}
                              className="underline font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 ml-1 cursor-pointer"
                            >
                              (Buka PDF)
                            </button>
                          )}
                        </span>
                      )}

                      {/* Observasi Kelas Badge */}
                      {isApproved && (
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border ${
                            isObsDone
                              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                              : "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800"
                          }`}
                        >
                          <span>🔭 Observasi Kelas:</span>
                          <span>{isObsDone ? "✓ Selesai Terisi" : "Belum / Sedang Observasi"}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Action Buttons (Kanan) */}
                  <div className="flex flex-wrap items-center lg:justify-end gap-2.5 shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800">
                    <button
                      onClick={() => openPrintModalForLpa(item, "rpp")}
                      className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                      title="Cetak Dokumen Instrumen RPP"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                      </svg>
                      Cetak RPP
                    </button>

                    {isApproved && (
                      <button
                        onClick={() => openPrintModalForLpa(item, "principles")}
                        className="px-3.5 py-2 bg-purple-50 hover:bg-purple-100 dark:bg-purple-950 dark:hover:bg-purple-900 text-purple-700 dark:text-purple-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-purple-200 dark:border-purple-800 shadow-sm"
                        title="Cetak Instrumen Observasi Kelas"
                      >
                        Cetak Observasi
                      </button>
                    )}

                    <button
                      onClick={() => openReview(item)}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-sm shadow-indigo-500/20 flex items-center gap-1 cursor-pointer"
                    >
                      {isApproved ? "Lihat RPP" : "Beri Supervisi"} &rarr;
                    </button>

                    {isApproved && (
                      <button
                        onClick={() => openObservationModal(item)}
                        className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-purple-500/20 flex items-center gap-1.5 cursor-pointer ring-2 ring-purple-400/50"
                        title="Lakukan Pengamatan / Observasi Guru Mengajar di Kelas"
                      >
                        <span>🔭</span>
                        <span>Supervisi Lanjutan</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  )}

      {/* 1. MODAL SUPERVISI RPP */}

      {selectedAnalysis && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 print:hidden">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => !isSubmitting && setSelectedAnalysis(null)}
          ></div>
          <div className="relative bg-white dark:bg-[#0f172a] rounded-3xl w-full max-w-5xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-wrap justify-between items-center gap-3 bg-slate-50 dark:bg-slate-900/50">
              <div>
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-0.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-full text-[11px] font-bold uppercase tracking-wider">
                    Supervisi Perencanaan Pembelajaran (RPP)
                  </span>
                  <Status3Indicator status={selectedAnalysis.status} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1.5">
                  {selectedAnalysis.teacher_name} &bull; {selectedAnalysis.subject} ({selectedAnalysis.class_name})
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {selectedAnalysis.pdf_file_url ? (
                  <button
                    type="button"
                    onClick={() => safeOpenPdf(selectedAnalysis.pdf_file_url)}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm shadow-rose-500/20 cursor-pointer"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                    Buka Dokumen PDF RPP
                  </button>
                ) : (
                  <span className="text-xs text-slate-400 italic px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                    Tidak ada file PDF terlampir
                  </span>
                )}

                <button
                  onClick={() => setSelectedAnalysis(null)}
                  className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition text-slate-500"
                >
                  &times;
                </button>
              </div>
            </div>

            {/* Tabs Instrumen Supervisi */}
            <div className="flex px-6 border-b border-slate-200 dark:border-slate-800 gap-6 bg-slate-50 dark:bg-slate-900/50 shrink-0">
              <button
                type="button"
                onClick={() => setSupervisionTab("instrumen1")}
                className={`pb-3 font-bold text-sm border-b-2 transition-all ${
                  supervisionTab === "instrumen1"
                    ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
                    : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                }`}
              >
                1. Analisis RPP (Guru)
              </button>
              <button
                type="button"
                onClick={() => setSupervisionTab("instrumen2")}
                className={`pb-3 font-bold text-sm border-b-2 transition-all ${
                  supervisionTab === "instrumen2"
                    ? "border-rose-600 text-rose-600 dark:border-rose-400 dark:text-rose-400"
                    : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                }`}
              >
                2. Skor Telaah (Kepala Sekolah)
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-6 custom-scrollbar">
              {supervisionTab === "instrumen1" && (
                <>
                  <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 rounded-2xl text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong>Panduan Instrumen 1:</strong> Periksa 10 indikator RPP yang diinput oleh guru. Berikan <strong>Catatan Kritis</strong> serta <strong>Saran Perbaikan</strong> pada masing-masing butir jika diperlukan.
                  </div>

                  <div className="space-y-6">
                    {editingItems.map((item) => (
                      <div
                        key={item.item_no}
                        className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-4"
                      >
                        {/* Item Prompt & Teacher Answer */}
                        <div className="flex items-start gap-3">
                          <div className="w-7 h-7 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            {item.item_no}
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                              {item.aspect}
                            </p>
                            <div className="mt-2 flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-500">Pilihan Guru:</span>
                              <span
                                className={`px-2 py-0.5 rounded text-xs font-black ${
                                  item.choice === "Ya"
                                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                    : item.choice === "Tidak"
                                    ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                    : "bg-slate-200 text-slate-600"
                                }`}
                              >
                                {item.choice || "Belum dipilih"}
                              </span>
                            </div>

                            {item.evidence && (
                              <div className="mt-2 p-3 bg-white dark:bg-slate-950 rounded-xl border border-indigo-100 dark:border-indigo-900/50">
                                <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 block mb-1">
                                  Bukti dalam Rencana Pembelajaran (Diinput oleh Guru):
                                </span>
                                <p className="text-xs text-slate-800 dark:text-slate-200 italic whitespace-pre-wrap">
                                  "{item.evidence}"
                                </p>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Inputs for Kepala Sekolah - Atas Bawah Berurutan & Lega */}
                        <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">


                      {/* 1. Catatan Kritis */}
                      <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 space-y-2">
                        <label className="block text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                          <svg className="w-4 h-4 text-amber-600 dark:text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          1. Catatan Kritis (Butir {item.item_no})
                        </label>
                        <textarea
                          value={item.critical_notes}
                          onChange={(e) =>
                            handleNotesChange(item.item_no, "critical_notes", e.target.value)
                          }
                          placeholder="Tuliskan catatan kritis evaluatif untuk butir ini..."
                          className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200 dark:focus:ring-amber-900/30 transition min-h-[95px] leading-relaxed"
                        />
                      </div>

                      {/* 2. Saran Perbaikan */}
                      <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 space-y-2">
                        <label className="block text-xs sm:text-sm font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                          <svg className="w-4 h-4 text-emerald-600 dark:text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          2. Saran Perbaikan (Butir {item.item_no})
                        </label>
                        <textarea
                          value={item.improvement_suggestion}
                          onChange={(e) =>
                            handleNotesChange(item.item_no, "improvement_suggestion", e.target.value)
                          }
                          placeholder="Tuliskan rekomendasi tindak lanjut dan langkah perbaikan untuk guru..."
                          className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 dark:focus:ring-emerald-900/30 transition min-h-[95px] leading-relaxed"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Score Summary used to be here, moved to instrumen2 */}

              {/* General Headmaster Notes */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Catatan Umum / Kesimpulan Supervisi Kepala Sekolah
                </label>
                <textarea
                  value={headmasterNotes}
                  onChange={(e) => handleI2GeneralNotesChange(e.target.value)}
                  placeholder="Ketikkan kesimpulan umum supervisi RPP..."
                  className="w-full p-3 text-xs rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-indigo-500 min-h-[80px]"
                />
              </div>
                </>
              )}

              {supervisionTab === "instrumen2" && (
                <>
                  <div className="p-4 bg-rose-50/50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/40 rounded-2xl text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong>Panduan Instrumen 2:</strong> Berikan <strong>Skor (0-4)</strong> dan <strong>Catatan Kritis</strong> pada 11 butir telaah perencanaan pembelajaran (RPP) di bawah ini. Hasil perhitungan skor, persentase, dan kategori akan terakumulasi otomatis di bagian bawah.
                  </div>

                  <div className="space-y-6">
                    {INSTRUMENT_2_ASPECTS.map((item) => (
                      <div
                        key={item.item_no}
                        className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-4"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-7 h-7 rounded-full bg-rose-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            {item.item_no}
                          </div>
                          <div className="flex-1">
                            <h4 className="text-xs font-black text-rose-600 dark:text-rose-400 uppercase tracking-wider mb-1">{item.title}</h4>
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                              {item.text}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                          {/* Skor */}
                          <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900/40 space-y-2">
                            <label className="block text-xs sm:text-sm font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5 mb-2">
                              <svg className="w-4 h-4 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                              </svg>
                              Skor Indikator (0-4)
                            </label>
                            <div className="flex gap-2">
                              {[0, 1, 2, 3, 4].map((scoreValue) => {
                                const currentScore = instrument2Data.scores?.[item.item_no];
                                return (
                                  <button
                                    key={scoreValue}
                                    type="button"
                                    onClick={() => handleI2ScoreChange(item.item_no, scoreValue)}
                                    className={`flex-1 py-1.5 sm:py-2 text-xs sm:text-sm font-bold rounded-xl border transition ${
                                      currentScore === scoreValue
                                        ? "bg-indigo-600 text-white border-indigo-600 shadow"
                                        : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700"
                                    }`}
                                  >
                                    {scoreValue}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Catatan Kritis */}
                          <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 space-y-2">
                            <label className="block text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                              <svg className="w-4 h-4 text-amber-600 dark:text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                              Catatan Kritis (Butir {item.item_no})
                            </label>
                            <textarea
                              value={instrument2Data.comments?.[item.item_no] || ""}
                              onChange={(e) => handleI2CommentChange(item.item_no, e.target.value)}
                              placeholder="Tuliskan catatan evaluatif untuk indikator ini..."
                              className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-amber-500 min-h-[80px]"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Score Summary for Instrument 2 */}
                  {Object.keys(instrument2Data.scores || {}).length > 0 && (() => {
                    const scores = Object.values(instrument2Data.scores);
                    const totalScore = scores.reduce((acc, val) => acc + val, 0);
                    const maxScore = 44; // 11 items * 4
                    const percentage = ((totalScore / maxScore) * 100).toFixed(2);
                    let category = "Kurang";
                    if (totalScore >= 12 && totalScore <= 22) category = "Cukup";
                    else if (totalScore >= 23 && totalScore <= 33) category = "Baik";
                    else if (totalScore >= 34) category = "Sangat Baik";
                    
                    return (
                      <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                        <h3 className="font-bold text-blue-900 dark:text-blue-300 mb-3 flex items-center gap-2 text-sm">
                          <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                          </svg>
                          Hasil Penilaian (Otomatis)
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-center shadow-sm">
                            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1 font-bold">Skor Total</div>
                            <div className="text-xl font-black text-slate-800 dark:text-white">{totalScore} <span className="text-sm font-medium text-slate-400">/ {maxScore}</span></div>
                          </div>
                          <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-center shadow-sm">
                            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1 font-bold">Persentase</div>
                            <div className="text-xl font-black text-blue-600 dark:text-blue-400">{percentage}%</div>
                          </div>
                          <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-center shadow-sm">
                            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1 font-bold">Kategori</div>
                            <div className={`text-xl font-black ${
                              category === 'Sangat Baik' ? 'text-emerald-600 dark:text-emerald-400' :
                              category === 'Baik' ? 'text-blue-600 dark:text-blue-400' :
                              category === 'Cukup' ? 'text-amber-500 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'
                            }`}>{category}</div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* General Headmaster Notes Copy */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Catatan Umum / Kesimpulan Supervisi Kepala Sekolah
                    </label>
                    <textarea
                      value={headmasterNotes}
                      onChange={(e) => handleI2GeneralNotesChange(e.target.value)}
                      placeholder="Ketikkan kesimpulan umum supervisi RPP..."
                      className="w-full p-3 text-xs rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-indigo-500 min-h-[80px]"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer with 2 action buttons */}
            <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex flex-wrap justify-between items-center gap-3">
              <button
                onClick={() => setSelectedAnalysis(null)}
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition"
              >
                Tutup
              </button>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleOpenRevisionModal}
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-amber-500 hover:bg-amber-600 text-white shadow-md shadow-amber-500/20 transition disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <span>Minta Revisi</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSubmitReview("reviewed")}
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-500/20 transition disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {isSubmitting ? "Menyimpan..." : "Diterima & Selesai"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* POPUP MODAL INSTRUKSI REVISI OLEH KEPALA SEKOLAH */}
      {revisionModalOpen && selectedAnalysis && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6 print:hidden">
          <div
            className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => !isSubmitting && setRevisionModalOpen(false)}
          ></div>
          <div className="relative bg-white dark:bg-[#0f172a] rounded-3xl w-full max-w-2xl shadow-2xl border-2 border-rose-400 dark:border-rose-700 overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-5 border-b border-rose-100 dark:border-rose-950 bg-rose-50/90 dark:bg-rose-950/40 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-rose-600/30">
                  <svg className="w-6 h-6 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-base font-black text-rose-950 dark:text-rose-100">
                    Instruksi & Pesan Revisi RPP
                  </h3>
                  <p className="text-xs text-rose-700 dark:text-rose-300">
                    Tujukan kepada: <strong>{selectedAnalysis.teacher_name}</strong> ({selectedAnalysis.subject} - Kelas {selectedAnalysis.class_name})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setRevisionModalOpen(false)}
                disabled={isSubmitting}
                className="p-1.5 rounded-full hover:bg-rose-200/50 dark:hover:bg-rose-900/50 text-rose-600 transition"
              >
                &times;
              </button>
            </div>

            {/* Content Body */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs sm:text-sm">
              {/* Pilihan Cepat / Preset Masalah Umum */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  ⚡ Rekomendasi Pilihan Cepat Poin Revisi:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {REVISION_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setRevisionMessage(preset.desc)}
                      className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 hover:border-rose-400 hover:bg-rose-50/50 dark:hover:bg-rose-950/30 text-left transition flex items-start gap-2 group cursor-pointer"
                    >
                      <span className="text-base shrink-0">{preset.icon}</span>
                      <div>
                        <div className="font-bold text-[11px] text-slate-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400">
                          {preset.title}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                          {preset.desc}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Textarea Pesan Instruksi */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
                  <span>📝 Rincian Pesan & Arahan yang Akan Diterima Guru:</span>
                  <span className="text-[10px] font-normal text-slate-400">Dapat diedit bebas</span>
                </label>
                <textarea
                  value={revisionMessage}
                  onChange={(e) => setRevisionMessage(e.target.value)}
                  placeholder="Ketikkan instruksi revisi yang jelas, misalnya: File yang diunggah keliru modul ajar kelas lain, silakan perbaiki bagian langkah pembelajaran..."
                  className="w-full p-3.5 text-xs sm:text-sm rounded-2xl border-2 border-rose-300 dark:border-rose-800/80 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-200 dark:focus:ring-rose-900/40 transition min-h-[120px] leading-relaxed"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-snug">
                  ℹ️ <em>Pesan ini akan otomatis tampil di Beranda/Dasbor Guru dan halaman Telaah RPP sebagai panduan perbaikan yang harus ditindaklanjuti.</em>
                </p>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex justify-end items-center gap-2.5">
              <button
                type="button"
                onClick={() => setRevisionModalOpen(false)}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmRevisionSubmit}
                disabled={isSubmitting || !revisionMessage.trim()}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-rose-600/30 flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
                <span>{isSubmitting ? "Mengirimkan..." : "Kirim Instruksi Revisi ke Guru"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. MODAL SUPERVISI LANJUTAN (OBSERVASI KELAS PEMBELAJARAN MENDALAM) */}
      {activeObservation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 print:hidden">
          <div
            className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm"
            onClick={() => !isSavingObservation && setActiveObservation(null)}
          ></div>
          <div className="relative bg-white dark:bg-[#0f172a] rounded-3xl w-full max-w-6xl shadow-2xl border border-purple-300 dark:border-purple-900/50 overflow-hidden flex flex-col max-h-[92vh]">
            {/* Modal Observation Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-purple-900/20 via-indigo-900/20 to-slate-900/30 flex flex-wrap justify-between items-center gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 bg-purple-600 text-white rounded-full text-[11px] font-extrabold uppercase tracking-wider shadow-sm">
                    🔭 Supervisi Lanjutan: Observasi Kelas
                  </span>
                  <span className="text-xs text-slate-500 font-semibold">
                    (Pengamatan Langsung Saat Guru Mengajar)
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1.5">
                  {activeObservation.teacher_name} &bull; {activeObservation.subject} ({activeObservation.class_name})
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openPrintModalForLpa(
                    analyses.find((a) => a.id === activeObservation.lesson_plan_analysis_id) || (activeObservation as any),
                    observationTab === "principles" ? "principles" : "experience"
                  )}
                  className="px-3.5 py-2 bg-purple-100 hover:bg-purple-200 dark:bg-purple-950 dark:hover:bg-purple-900 text-purple-800 dark:text-purple-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-purple-300 dark:border-purple-800 cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  Pratinjau Cetak
                </button>
                <button
                  onClick={() => setActiveObservation(null)}
                  className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition text-slate-500"
                >
                  &times;
                </button>
              </div>
            </div>

            {/* TAB SELECTOR (2 INSTRUMEN) */}
            <div className="px-6 pt-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/40 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setObservationTab("principles")}
                className={`px-5 py-2.5 rounded-t-2xl font-black text-xs sm:text-sm transition-all border-b-2 flex items-center gap-2 cursor-pointer ${
                  observationTab === "principles"
                    ? "bg-white dark:bg-[#0f172a] text-purple-600 dark:text-purple-400 border-purple-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-800 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <span>📜</span>
                <span>1. Instrumen Prinsip Pembelajaran Mendalam</span>
              </button>
              <button
                type="button"
                onClick={() => setObservationTab("experience")}
                className={`px-5 py-2.5 rounded-t-2xl font-black text-xs sm:text-sm transition-all border-b-2 flex items-center gap-2 cursor-pointer ${
                  observationTab === "experience"
                    ? "bg-white dark:bg-[#0f172a] text-indigo-600 dark:text-indigo-400 border-indigo-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-800 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <span>💡</span>
                <span>2. Instrumen Pengalaman Belajar Pembelajaran Mendalam</span>
              </button>
            </div>

            {/* TAB CONTENT */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6 custom-scrollbar">
              {/* TAB 1: PRINSIP PEMBELAJARAN MENDALAM */}
              {observationTab === "principles" && (
                <div className="space-y-6">
                  <div className="p-4 bg-purple-50/60 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/40 rounded-2xl text-xs text-purple-900 dark:text-purple-200 leading-relaxed">
                    <strong>Petunjuk Pengamatan Prinsip:</strong> Amati pelaksanaan proses belajar mengajar di kelas. Untuk setiap indikator pada 3 Prinsip (<em>Berkesadaran</em>, <em>Bermakna</em>, <em>Menggembirakan</em>), isikan catatan pengamatan konkret mengenai <strong>Tindakan guru</strong> dan <strong>Perkataan guru</strong> (disusun atas-bawah secara lega).
                  </div>

                  {/* 1. Berkesadaran */}
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300 block">
                        Bagian 1
                      </span>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Prinsip Berkesadaran
                      </h3>
                      <p className="text-xs italic text-slate-600 dark:text-slate-400 mt-0.5">
                        {activeObservation.principles_data.berkesadaran.question}
                      </p>
                    </div>

                    <div className="space-y-4">
                      {activeObservation.principles_data.berkesadaran.items.map((it) => (
                        <div
                          key={it.item_no}
                          className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-4"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-7 h-7 rounded-full bg-purple-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                              {it.item_no}
                            </div>
                            <div className="flex-1 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 leading-snug">
                              {it.indicator}
                            </div>
                          </div>

                          {/* Kolom Atas Bawah Berurutan & Lebih Lega */}
                          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                            {/* Tindakan Guru */}
                            <div className="p-3.5 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/80 dark:border-purple-900/40 space-y-1.5">
                              <label className="block text-xs sm:text-sm font-bold text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
                                <svg className="w-4 h-4 text-purple-600 dark:text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                Tindakan Guru (Pengamatan Nyata Butir {it.item_no}):
                              </label>
                              <textarea
                                value={it.teacher_actions}
                                onChange={(e) =>
                                  handleObservationFieldChange(
                                    "principles",
                                    "berkesadaran",
                                    it.item_no,
                                    "teacher_actions",
                                    e.target.value
                                  )
                                }
                                placeholder="Tuliskan tindakan/aktivitas konkret yang dilakukan guru saat mengajar..."
                                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200 dark:focus:ring-purple-900/30 transition min-h-[85px] leading-relaxed"
                              />
                            </div>

                            {/* Perkataan Guru */}
                            <div className="p-3.5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900/40 space-y-1.5">
                              <label className="block text-xs sm:text-sm font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                                <svg className="w-4 h-4 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                </svg>
                                Perkataan Guru (Ucapan/Kalimat Guru Butir {it.item_no}):
                              </label>
                              <textarea
                                value={it.teacher_words}
                                onChange={(e) =>
                                  handleObservationFieldChange(
                                    "principles",
                                    "berkesadaran",
                                    it.item_no,
                                    "teacher_words",
                                    e.target.value
                                  )
                                }
                                placeholder="Kutip perkataan/kalimat verbal yang diucapkan guru kepada murid..."
                                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900/30 transition min-h-[85px] leading-relaxed italic"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2. Bermakna */}
                  <div className="space-y-4 pt-4">
                    <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 block">
                        Bagian 2
                      </span>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Prinsip Bermakna
                      </h3>
                      <p className="text-xs italic text-slate-600 dark:text-slate-400 mt-0.5">
                        {activeObservation.principles_data.bermakna.question}
                      </p>
                    </div>

                    <div className="space-y-4">
                      {activeObservation.principles_data.bermakna.items.map((it) => (
                        <div
                          key={it.item_no}
                          className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-4"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-7 h-7 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                              {it.item_no}
                            </div>
                            <div className="flex-1 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 leading-snug">
                              {it.indicator}
                            </div>
                          </div>

                          {/* Kolom Atas Bawah Berurutan */}
                          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                            {/* Tindakan Guru */}
                            <div className="p-3.5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900/40 space-y-1.5">
                              <label className="block text-xs sm:text-sm font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                                <svg className="w-4 h-4 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                Tindakan Guru (Pengamatan Nyata Butir {it.item_no}):
                              </label>
                              <textarea
                                value={it.teacher_actions}
                                onChange={(e) =>
                                  handleObservationFieldChange(
                                    "principles",
                                    "bermakna",
                                    it.item_no,
                                    "teacher_actions",
                                    e.target.value
                                  )
                                }
                                placeholder="Tuliskan tindakan kontekstual yang dilakukan guru..."
                                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900/30 transition min-h-[85px] leading-relaxed"
                              />
                            </div>

                            {/* Perkataan Guru */}
                            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-1.5">
                              <label className="block text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-300 flex items-center gap-1.5">
                                <svg className="w-4 h-4 text-slate-600 dark:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                </svg>
                                Perkataan Guru (Ucapan/Kalimat Guru Butir {it.item_no}):
                              </label>
                              <textarea
                                value={it.teacher_words}
                                onChange={(e) =>
                                  handleObservationFieldChange(
                                    "principles",
                                    "bermakna",
                                    it.item_no,
                                    "teacher_words",
                                    e.target.value
                                  )
                                }
                                placeholder="Kutip perkataan guru dalam menghubungkan materi..."
                                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200 dark:focus:ring-slate-800 transition min-h-[85px] leading-relaxed italic"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 3. Menggembirakan */}
                  <div className="space-y-4 pt-4">
                    <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-pink-700 dark:text-pink-300 block">
                        Bagian 3
                      </span>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Prinsip Menggembirakan
                      </h3>
                      <p className="text-xs italic text-slate-600 dark:text-slate-400 mt-0.5">
                        {activeObservation.principles_data.menggembirakan.question}
                      </p>
                    </div>

                    <div className="space-y-4">
                      {activeObservation.principles_data.menggembirakan.items.map((it) => (
                        <div
                          key={it.item_no}
                          className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-4"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-7 h-7 rounded-full bg-pink-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                              {it.item_no}
                            </div>
                            <div className="flex-1 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 leading-snug">
                              {it.indicator}
                            </div>
                          </div>

                          {/* Kolom Atas Bawah Berurutan */}
                          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                            {/* Tindakan Guru */}
                            <div className="p-3.5 rounded-2xl bg-pink-50/50 dark:bg-pink-950/20 border border-pink-200/80 dark:border-pink-900/40 space-y-1.5">
                              <label className="block text-xs sm:text-sm font-bold text-pink-900 dark:text-pink-300 flex items-center gap-1.5">
                                <svg className="w-4 h-4 text-pink-600 dark:text-pink-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                Tindakan Guru (Pengamatan Nyata Butir {it.item_no}):
                              </label>
                              <textarea
                                value={it.teacher_actions}
                                onChange={(e) =>
                                  handleObservationFieldChange(
                                    "principles",
                                    "menggembirakan",
                                    it.item_no,
                                    "teacher_actions",
                                    e.target.value
                                  )
                                }
                                placeholder="Tuliskan tindakan menciptakan suasana belajar interaktif..."
                                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-200 dark:focus:ring-pink-900/30 transition min-h-[85px] leading-relaxed"
                              />
                            </div>

                            {/* Perkataan Guru */}
                            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-1.5">
                              <label className="block text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-300 flex items-center gap-1.5">
                                <svg className="w-4 h-4 text-slate-600 dark:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                </svg>
                                Perkataan Guru (Ucapan/Kalimat Guru Butir {it.item_no}):
                              </label>
                              <textarea
                                value={it.teacher_words}
                                onChange={(e) =>
                                  handleObservationFieldChange(
                                    "principles",
                                    "menggembirakan",
                                    it.item_no,
                                    "teacher_words",
                                    e.target.value
                                  )
                                }
                                placeholder="Kutip kalimat apresiasi atau dorongan semangat dari guru..."
                                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-200 dark:focus:ring-pink-900/30 transition min-h-[85px] leading-relaxed italic"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Catatan Kesimpulan Supervisi Prinsip Pembelajaran Mendalam */}
                  <div className="p-5 rounded-2xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/50 space-y-2">
                    <label className="block text-xs sm:text-sm font-bold text-purple-900 dark:text-purple-200 flex items-center gap-2">
                      <svg className="w-4 h-4 text-purple-600 dark:text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      Catatan Kesimpulan Supervisi Kepala Sekolah (Prinsip Pembelajaran Mendalam):
                    </label>
                    <textarea
                      value={activeObservation.principles_notes || ""}
                      onChange={(e) =>
                        setActiveObservation((prev) =>
                          prev ? { ...prev, principles_notes: e.target.value } : null
                        )
                      }
                      placeholder="Tuliskan kesimpulan menyeluruh, evaluasi ketercapaian 3 prinsip (Berkesadaran, Bermakna, Menggembirakan), serta rekomendasi tindak lanjut bagi guru..."
                      className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-purple-500 min-h-[95px] leading-relaxed"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: PENGALAMAN BELAJAR PEMBELAJARAN MENDALAM */}
              {observationTab === "experience" && (
                <div className="space-y-6">
                  <div className="p-4 bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/40 rounded-2xl text-xs text-indigo-900 dark:text-indigo-200 leading-relaxed">
                    <strong>Petunjuk Pengamatan Pengalaman Belajar:</strong> Amati bagaimana murid difasilitasi dalam 3 tahap pengalaman belajar (<em>Memahami</em>, <em>Mengaplikasi</em>, <em>Merefleksi</em>), lalu catat <strong>Tindakan guru</strong> dan <strong>Perkataan guru</strong> secara lengkap (disusun atas-bawah secara lega).
                  </div>

                  {/* 1. Memahami */}
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-300 block">
                        Tahap 1
                      </span>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Pengalaman Belajar: Memahami
                      </h3>
                      <p className="text-xs italic text-slate-600 dark:text-slate-400 mt-0.5">
                        {activeObservation.experience_data.memahami.question}
                      </p>
                    </div>

                    <div className="space-y-4">
                      {activeObservation.experience_data.memahami.items.map((it) => (
                        <div
                          key={it.item_no}
                          className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-4"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-7 h-7 rounded-full bg-teal-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                              {it.item_no}
                            </div>
                            <div className="flex-1 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 leading-snug">
                              {it.indicator}
                            </div>
                          </div>

                          {/* Kolom Atas Bawah Berurutan */}
                          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                            {/* Tindakan Guru */}
                            <div className="p-3.5 rounded-2xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-200/80 dark:border-teal-900/40 space-y-1.5">
                              <label className="block text-xs sm:text-sm font-bold text-teal-900 dark:text-teal-300 flex items-center gap-1.5">
                                <svg className="w-4 h-4 text-teal-600 dark:text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                Tindakan Guru (Pengamatan Nyata Butir {it.item_no}):
                              </label>
                              <textarea
                                value={it.teacher_actions}
                                onChange={(e) =>
                                  handleObservationFieldChange(
                                    "experience",
                                    "memahami",
                                    it.item_no,
                                    "teacher_actions",
                                    e.target.value
                                  )
                                }
                                placeholder="Tuliskan tindakan stimulasi belajar yang dilakukan guru..."
                                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200 dark:focus:ring-teal-900/30 transition min-h-[85px] leading-relaxed"
                              />
                            </div>

                            {/* Perkataan Guru */}
                            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-1.5">
                              <label className="block text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-300 flex items-center gap-1.5">
                                <svg className="w-4 h-4 text-slate-600 dark:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                </svg>
                                Perkataan Guru (Ucapan/Kalimat Guru Butir {it.item_no}):
                              </label>
                              <textarea
                                value={it.teacher_words}
                                onChange={(e) =>
                                  handleObservationFieldChange(
                                    "experience",
                                    "memahami",
                                    it.item_no,
                                    "teacher_words",
                                    e.target.value
                                  )
                                }
                                placeholder="Kutip pertanyaan/stimulasi lisan yang diajukan guru..."
                                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200 dark:focus:ring-slate-800 transition min-h-[85px] leading-relaxed italic"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2. Mengaplikasi */}
                  <div className="space-y-4 pt-4">
                    <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300 block">
                        Tahap 2
                      </span>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Pengalaman Belajar: Mengaplikasi
                      </h3>
                      <p className="text-xs italic text-slate-600 dark:text-slate-400 mt-0.5">
                        {activeObservation.experience_data.mengaplikasi.question}
                      </p>
                    </div>

                    <div className="space-y-4">
                      {activeObservation.experience_data.mengaplikasi.items.map((it) => (
                        <div
                          key={it.item_no}
                          className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-4"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                              {it.item_no}
                            </div>
                            <div className="flex-1 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 leading-snug">
                              {it.indicator}
                            </div>
                          </div>

                          {/* Kolom Atas Bawah Berurutan */}
                          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                            {/* Tindakan Guru */}
                            <div className="p-3.5 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-900/40 space-y-1.5">
                              <label className="block text-xs sm:text-sm font-bold text-blue-900 dark:text-blue-300 flex items-center gap-1.5">
                                <svg className="w-4 h-4 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                Tindakan Guru (Pengamatan Nyata Butir {it.item_no}):
                              </label>
                              <textarea
                                value={it.teacher_actions}
                                onChange={(e) =>
                                  handleObservationFieldChange(
                                    "experience",
                                    "mengaplikasi",
                                    it.item_no,
                                    "teacher_actions",
                                    e.target.value
                                  )
                                }
                                placeholder="Tuliskan fasilitasi tugas/karya kontekstual oleh guru..."
                                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/30 transition min-h-[85px] leading-relaxed"
                              />
                            </div>

                            {/* Perkataan Guru */}
                            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-1.5">
                              <label className="block text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-300 flex items-center gap-1.5">
                                <svg className="w-4 h-4 text-slate-600 dark:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                </svg>
                                Perkataan Guru (Ucapan/Kalimat Guru Butir {it.item_no}):
                              </label>
                              <textarea
                                value={it.teacher_words}
                                onChange={(e) =>
                                  handleObservationFieldChange(
                                    "experience",
                                    "mengaplikasi",
                                    it.item_no,
                                    "teacher_words",
                                    e.target.value
                                  )
                                }
                                placeholder="Kutip arahan/instruksi guru saat murid mengaplikasikan materi..."
                                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200 dark:focus:ring-slate-800 transition min-h-[85px] leading-relaxed italic"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 3. Merefleksi */}
                  <div className="space-y-4 pt-4">
                    <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300 block">
                        Tahap 3
                      </span>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Pengalaman Belajar: Merefleksi
                      </h3>
                      <p className="text-xs italic text-slate-600 dark:text-slate-400 mt-0.5">
                        {activeObservation.experience_data.merefleksi.question}
                      </p>
                    </div>

                    <div className="space-y-4">
                      {activeObservation.experience_data.merefleksi.items.map((it) => (
                        <div
                          key={it.item_no}
                          className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-4"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-7 h-7 rounded-full bg-amber-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                              {it.item_no}
                            </div>
                            <div className="flex-1 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 leading-snug">
                              {it.indicator}
                            </div>
                          </div>

                          {/* Kolom Atas Bawah Berurutan */}
                          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                            {/* Tindakan Guru */}
                            <div className="p-3.5 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 space-y-1.5">
                              <label className="block text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                                <svg className="w-4 h-4 text-amber-600 dark:text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                Tindakan Guru (Pengamatan Nyata Butir {it.item_no}):
                              </label>
                              <textarea
                                value={it.teacher_actions}
                                onChange={(e) =>
                                  handleObservationFieldChange(
                                    "experience",
                                    "merefleksi",
                                    it.item_no,
                                    "teacher_actions",
                                    e.target.value
                                  )
                                }
                                placeholder="Tuliskan fasilitasi refleksi diri dan evaluasi pembelajaran..."
                                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200 dark:focus:ring-amber-900/30 transition min-h-[85px] leading-relaxed"
                              />
                            </div>

                            {/* Perkataan Guru */}
                            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-1.5">
                              <label className="block text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-300 flex items-center gap-1.5">
                                <svg className="w-4 h-4 text-slate-600 dark:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                </svg>
                                Perkataan Guru (Ucapan/Kalimat Guru Butir {it.item_no}):
                              </label>
                              <textarea
                                value={it.teacher_words}
                                onChange={(e) =>
                                  handleObservationFieldChange(
                                    "experience",
                                    "merefleksi",
                                    it.item_no,
                                    "teacher_words",
                                    e.target.value
                                  )
                                }
                                placeholder="Kutip pertanyaan reflektif yang diajukan guru kepada murid..."
                                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200 dark:focus:ring-slate-800 transition min-h-[85px] leading-relaxed italic"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Catatan Kesimpulan Supervisi Pengalaman Belajar Pembelajaran Mendalam */}
                  <div className="p-5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 space-y-2">
                    <label className="block text-xs sm:text-sm font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-2">
                      <svg className="w-4 h-4 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      Catatan Kesimpulan Supervisi Kepala Sekolah (Pengalaman Belajar Pembelajaran Mendalam):
                    </label>
                    <textarea
                      value={activeObservation.experience_notes || ""}
                      onChange={(e) =>
                        setActiveObservation((prev) =>
                          prev ? { ...prev, experience_notes: e.target.value } : null
                        )
                      }
                      placeholder="Tuliskan kesimpulan menyeluruh mengenai pengalaman belajar murid (Memahami, Mengaplikasi, Merefleksi) dan saran pengembangan metode mengajar guru..."
                      className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-indigo-500 min-h-[95px] leading-relaxed"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex flex-wrap justify-between items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveObservation(null)}
                disabled={isSavingObservation}
                className="px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition"
              >
                Tutup
              </button>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleSaveObservation("draft")}
                  disabled={isSavingObservation}
                  className="px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition disabled:opacity-50 cursor-pointer"
                >
                  {isSavingObservation ? "Menyimpan..." : "Simpan Draft Observasi"}
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveObservation("completed")}
                  disabled={isSavingObservation}
                  className="px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg shadow-purple-500/20 transition disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {isSavingObservation ? "Menyimpan..." : "Selesaikan Observasi Kelas"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAMPILAN TAB 3: LAPORAN SUPERVISI AKADEMIK (3 FORMAT LAPORAN RESMI)       */}
      {/* ========================================================================= */}
      {mainSectionTab === "reports" && (
        <AcademicSupervisionReports
          schedules={schedules}
          analyses={analyses}
          observations={observations}
          academicYear={academicYear}
          semester={semester}
          appConfig={appConfig}
          teacherUsers={teacherUsers}
          paperOrientation={reportPaperOrientation}
          setPaperOrientation={setReportPaperOrientation}
        />
      )}

      {/* 3. MODAL EDIT / TAMBAH JADWAL SUPERVISI */}
      {editingScheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 print:hidden">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => !isSavingSchedule && setEditingScheduleModal(null)}
          ></div>
          <div className="relative bg-white dark:bg-[#0f172a] rounded-3xl w-full max-w-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
              <div>
                <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-2">
                  <span>📅</span>
                  <span>Pengaturan &amp; Delegasi Supervisi Guru</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tentukan supervisor pelaksana (Kepala Sekolah / Guru Delegasi), tanggal telaah RPP, dan observasi kelas
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingScheduleModal(null)}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition text-slate-500 font-bold"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveScheduleItem} className="p-6 overflow-y-auto space-y-4 text-xs">
              {/* IDENTITAS GURU YANG DISUPERVISI (TERKUNCI / BERDASARKAN RPP) */}
              {!editingScheduleModal.teacher_name ? (
                <div className="p-5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="block font-bold text-indigo-950 dark:text-indigo-200 text-xs">
                      Pilih Guru dari Setoran RPP / Modul Ajar:
                    </label>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 font-bold">
                      {analyses.length} RPP Masuk
                    </span>
                  </div>
                  
                  {analyses.length === 0 ? (
                    <div className="p-3 bg-white dark:bg-slate-900 rounded-xl text-slate-500 text-xs">
                      Belum ada guru yang menyetor RPP / Modul Ajar.
                    </div>
                  ) : (
                    <select
                      value=""
                      onChange={(e) => {
                        const selectedAnalysis = analyses.find((a) => a.id === e.target.value || a.user_id === e.target.value);
                        if (selectedAnalysis) {
                          const prof = selectedAnalysis.profile || (selectedAnalysis as any)?.profiles;
                          setEditingScheduleModal({
                            ...editingScheduleModal,
                            teacher_id: selectedAnalysis.user_id,
                            teacher_name: selectedAnalysis.teacher_name,
                            teacher_nip: prof?.employee_number || "",
                            subject: selectedAnalysis.subject,
                            class_name: selectedAnalysis.class_name,
                            pre_observation_date: selectedAnalysis.analysis_date || new Date().toISOString().split("T")[0],
                            pre_observation_status: selectedAnalysis.status === "reviewed" || selectedAnalysis.status === "approved" ? "completed" : selectedAnalysis.status === "revision" ? "revision" : "pending",
                          });
                        }
                      }}
                      className="w-full p-2.5 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-indigo-500 font-bold text-xs shadow-sm"
                    >
                      <option value="">-- Pilih Guru yang Telah Mengajukan RPP --</option>
                      {analyses.map((a) => (
                        <option key={a.id} value={a.id}>
                          👤 {a.teacher_name} — Mapel: {a.subject} (Kelas {a.class_name})
                        </option>
                      ))}
                    </select>
                  )}
                  <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                    💡 <em>Guru yang dipilih akan otomatis mengunci nama, NIP, mata pelajaran, dan kelas sesuai berkas RPP yang disetor.</em>
                  </p>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <span>🔒</span>
                      <span>Identitas Guru &amp; Modul Ajar (Terkunci Otomatis)</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      ✓ Sesuai Setoran RPP
                    </span>
                  </div>

                  <div className="p-3.5 bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                    <div>
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{editingScheduleModal.teacher_name}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 font-medium">
                        NIP. {editingScheduleModal.teacher_nip || "—"}
                      </div>
                    </div>

                    <div className="sm:text-right">
                      <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                        {editingScheduleModal.subject} &bull; Kelas {editingScheduleModal.class_name}
                      </span>
                    </div>
                  </div>
                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400 italic">
                    * Data guru, mata pelajaran, dan kelas terkunci dari pengajuan RPP/Modul dan tidak perlu diubah manual.
                  </p>
                </div>
              )}

              {/* PENETAPAN & PENDELEGASIAN SUPERVISOR (PILIH DARI SELURUH DATA GURU DI APLIKASI) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 space-y-3.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-amber-950 dark:text-amber-200 uppercase tracking-wider flex items-center gap-1.5">
                    <span>👥</span>
                    <span>Penetapan Supervisor / Observer</span>
                  </label>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/80 text-amber-900 dark:text-amber-200 font-bold border border-amber-300 dark:border-amber-700">
                    {editingScheduleModal.supervisor_name && !editingScheduleModal.supervisor_name.toLowerCase().includes((appConfig?.headmaster_name || "muhlas").toLowerCase().split(" ")[0])
                      ? "👥 Delegasi Guru Observer"
                      : "🎖️ Kepala Sekolah"}
                  </span>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      Nama Supervisor yang Ditugaskan:
                    </label>
                    <span className="text-[10px] text-amber-700 dark:text-amber-300 font-semibold">
                      (Tersedia {teacherUsers.length} Guru di Aplikasi)
                    </span>
                  </div>

                  <select
                    value={
                      editingScheduleModal.supervisor_name === (appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd").replace(/MUHLAS FAUZI/g, "Muhlas Fauzi")
                        ? "headmaster"
                        : teacherUsers.find(t => t.full_name.toLowerCase().trim() === editingScheduleModal.supervisor_name.toLowerCase().trim())?.user_id || editingScheduleModal.supervisor_name
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "headmaster") {
                        const hmName = (appConfig?.headmaster_name || profile?.full_name || "Muhlas Fauzi, S.Pd., M.Pd").replace(/MUHLAS FAUZI/g, "Muhlas Fauzi");
                        const hmNip = appConfig?.headmaster_nip || profile?.employee_number || "19770214 201001 1 013";
                        setEditingScheduleModal({
                          ...editingScheduleModal,
                          supervisor_name: hmName,
                          supervisor_nip: hmNip,
                        });
                      } else {
                        const selectedTeacher = teacherUsers.find(t => t.user_id === val || t.full_name === val);
                        if (selectedTeacher) {
                          setEditingScheduleModal({
                            ...editingScheduleModal,
                            supervisor_name: selectedTeacher.full_name,
                            supervisor_nip: selectedTeacher.employee_number && selectedTeacher.employee_number !== "-" ? selectedTeacher.employee_number : "",
                          });
                        }
                      }
                    }}
                    className="w-full p-2.5 sm:p-3 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-amber-500 font-bold text-xs shadow-sm"
                  >
                    <optgroup label="Supervisor Utama">
                      <option value="headmaster">
                        🎖️ Kepala Sekolah — {(appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd").replace(/MUHLAS FAUZI/g, "Muhlas Fauzi")} (NIP: {appConfig?.headmaster_nip || "19770214 201001 1 013"})
                      </option>
                    </optgroup>
                    {teacherUsers.length > 0 && (
                      <optgroup label={`Pendelegasian Supervisor (Pilih dari ${teacherUsers.length} Guru Terdaftar)`}>
                        {teacherUsers
                          .filter(t => t.full_name.toLowerCase().trim() !== (editingScheduleModal.teacher_name || "").toLowerCase().trim())
                          .map((t) => (
                            <option key={t.user_id || t.full_name} value={t.user_id || t.full_name}>
                              👤 {t.full_name} {t.employee_number && t.employee_number !== "-" ? `(NIP: ${t.employee_number})` : ""}
                            </option>
                          ))}
                      </optgroup>
                    )}
                  </select>
                </div>

                {/* KARTU INFORMASI SUPERVISOR & NIP OTOMATIS */}
                <div className="p-3.5 bg-white dark:bg-slate-950 rounded-xl border border-amber-200 dark:border-amber-900/60 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                  <div>
                    <span className="text-[10px] font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider block">
                      Supervisor / Observer Terpilih (NIP Otomatis):
                    </span>
                    <div className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">
                      {editingScheduleModal.supervisor_name || (appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd")}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 font-medium">
                      NIP. {editingScheduleModal.supervisor_nip || appConfig?.headmaster_nip || "19770214 201001 1 013"}
                    </div>
                  </div>

                  <div className="sm:text-right">
                    {editingScheduleModal.supervisor_name && !editingScheduleModal.supervisor_name.toLowerCase().includes((appConfig?.headmaster_name || "muhlas").toLowerCase().split(" ")[0]) ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800">
                        <span>👥</span> Delegasi Guru Observer
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800">
                        <span>🎖️</span> Kepala Sekolah
                      </span>
                    )}
                  </div>
                </div>

                {editingScheduleModal.supervisor_name && !editingScheduleModal.supervisor_name.toLowerCase().includes((appConfig?.headmaster_name || "muhlas").toLowerCase().split(" ")[0]) ? (
                  <div className="p-3 rounded-xl bg-amber-100/90 dark:bg-amber-900/50 text-amber-950 dark:text-amber-200 text-[11px] flex items-start gap-2 border border-amber-300 dark:border-amber-700">
                    <span className="text-base leading-none">💡</span>
                    <div>
                      <strong>Pendelegasian Resmi:</strong> Kepala Sekolah mendelegasikan tugas supervisi &amp; observasi kelas untuk guru ini kepada <strong>{editingScheduleModal.supervisor_name}</strong> (NIP: {editingScheduleModal.supervisor_nip || "—"}).
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 text-[11px] flex items-center gap-2 border border-emerald-200 dark:border-emerald-800">
                    <span>🎖️</span>
                    <span>Supervisi akademik &amp; observasi kelas dilaksanakan langsung oleh <strong>Kepala Sekolah</strong>.</span>
                  </div>
                )}
              </div>

              {/* SECTION 1: TAHAP 1 - PRA-OBSERVASI (TELAAH RPP) */}
              <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 space-y-3">
                <div className="text-xs font-bold text-indigo-900 dark:text-indigo-200 uppercase tracking-wider flex items-center gap-1.5">
                  <span>📑</span>
                  <span>Tahap 1: Pra-Observasi (Telaah RPP / Modul Ajar)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Tanggal Pra-Observasi / Telaah</label>
                    <input
                      type="date"
                      required
                      value={editingScheduleModal.pre_observation_date || (editingScheduleModal as any).rpp_deadline || ""}
                      onChange={(e) => setEditingScheduleModal({ ...editingScheduleModal, pre_observation_date: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-indigo-500 font-medium text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Status Pra-Observasi</label>
                    <select
                      value={editingScheduleModal.pre_observation_status || ((editingScheduleModal as any).status === "completed" ? "completed" : "pending")}
                      onChange={(e) => setEditingScheduleModal({ ...editingScheduleModal, pre_observation_status: e.target.value as any })}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-indigo-500 font-bold text-xs"
                    >
                      <option value="completed">✓ Selesai Ditelaah</option>
                      <option value="pending">⏳ Menunggu Telaah</option>
                      <option value="revision">⚠️ Perlu Revisi RPP</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION 2: TAHAP 2 - OBSERVASI KELAS */}
              <div className="p-4 rounded-2xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-100 dark:border-teal-900/50 space-y-3">
                <div className="text-xs font-bold text-teal-900 dark:text-teal-200 uppercase tracking-wider flex items-center gap-1.5">
                  <span>🏫</span>
                  <span>Tahap 2: Observasi Pelaksanaan Pembelajaran di Kelas</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Tanggal Observasi</label>
                    <input
                      type="date"
                      required
                      value={editingScheduleModal.observation_date || ""}
                      onChange={(e) => setEditingScheduleModal({ ...editingScheduleModal, observation_date: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-teal-500 font-medium text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Jam / Sesi Observasi</label>
                    <input
                      type="text"
                      required
                      value={editingScheduleModal.observation_time_slot || (editingScheduleModal as any).time_slot || ""}
                      onChange={(e) => setEditingScheduleModal({ ...editingScheduleModal, observation_time_slot: e.target.value })}
                      placeholder="Contoh: 08.00 - 09.30 WIB"
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-teal-500 font-medium text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Status Observasi</label>
                    <select
                      value={editingScheduleModal.observation_status || ((editingScheduleModal as any).status === "completed" ? "completed" : "scheduled")}
                      onChange={(e) => setEditingScheduleModal({ ...editingScheduleModal, observation_status: e.target.value as any })}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-teal-500 font-bold text-xs"
                    >
                      <option value="completed">✓ Selesai Diobservasi</option>
                      <option value="scheduled">📅 Terjadwal (Menunggu)</option>
                      <option value="waiting">⏳ Menunggu Jadwal KS</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1 text-xs">Fokus Pengamatan / Sasaran Pengembangan</label>
                <textarea
                  rows={2}
                  value={editingScheduleModal.focus_area}
                  onChange={(e) => setEditingScheduleModal({ ...editingScheduleModal, focus_area: e.target.value })}
                  placeholder="Contoh: Asesmen Diagnostik & Pembelajaran Mendalam Keruangan"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-indigo-500 font-medium text-xs"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center gap-3">
                {schedules.some(s => s.id === editingScheduleModal.id) ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteScheduleItem(editingScheduleModal.id)}
                    className="px-3.5 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl font-bold transition flex items-center gap-1.5 cursor-pointer border border-rose-200 dark:border-rose-900"
                  >
                    <span>🗑️</span>
                    <span>Hapus Jadwal</span>
                  </button>
                ) : (
                  <div></div>
                )}

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditingScheduleModal(null)}
                    className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold hover:bg-slate-300 transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingSchedule}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition shadow shadow-indigo-500/20 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                  >
                    {isSavingSchedule ? "Menyimpan..." : "Simpan Jadwal"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. PRINT PREVIEW MODAL (MATRIKS JADWAL & DOKUMEN SUPERVISI) */}
      {printPreviewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 print:p-0 print:static print:block print:inset-auto">
          <div
            className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm print:hidden"
            onClick={() => setPrintPreviewItem(null)}
          ></div>
          <div className="relative bg-white dark:bg-slate-900 rounded-3xl w-full max-w-6xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[95vh] print:max-h-none print:h-auto print:border-none print:shadow-none print:rounded-none print:overflow-visible print:static print:w-full print:max-w-none">
            {/* Header with Document Type Tabs */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap justify-between items-center gap-3 bg-slate-100 dark:bg-slate-800/80 print:hidden shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-xs text-slate-500 uppercase tracking-wider mr-1">
                  Pilih Dokumen:
                </span>
                <button
                  type="button"
                  onClick={() => setPrintDocType("schedule")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    printDocType === "schedule"
                      ? "bg-indigo-700 text-white shadow"
                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  }`}
                >
                  📅 Matriks Jadwal Supervisi
                </button>
                <button
                  type="button"
                  onClick={() => setPrintDocType("rpp")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    printDocType === "rpp"
                      ? "bg-indigo-600 text-white shadow"
                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  }`}
                >
                  1. Analisis RPP
                </button>
                <button
                  type="button"
                  onClick={() => setPrintDocType("rpp_landscape")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    printDocType === "rpp_landscape"
                      ? "bg-rose-600 text-white shadow"
                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  }`}
                >
                  2. Skor Telaah Perencanaan
                </button>
                <button
                  type="button"
                  onClick={() => setPrintDocType("principles")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    printDocType === "principles"
                      ? "bg-purple-600 text-white shadow"
                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  }`}
                >
                  3. Prinsip Pembelajaran Mendalam
                </button>
                <button
                  type="button"
                  onClick={() => setPrintDocType("experience")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    printDocType === "experience"
                      ? "bg-teal-600 text-white shadow"
                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  }`}
                >
                  4. Pengalaman Belajar
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const getDocName = () => {
                      switch (printDocType) {
                        case "schedule":
                          return "matriks_jadwal_supervisi";
                        case "rpp":
                          return "supervisi_rpp";
                        case "rpp_landscape":
                          return "supervisi_rpp_landscape";
                        case "principles":
                          return "prinsip_pembelajaran_mendalam";
                        case "experience":
                          return "pengalaman_belajar";
                        default:
                          return "supervisi_rpp";
                      }
                    };
                    const teacherName =
                      printDocType === "schedule"
                        ? "Semua_Guru"
                        : printPreviewItem?.teacher_name ||
                          printPreviewItem?.profile?.full_name ||
                          printPreviewObservation?.teacher_name ||
                          "guru";
                    setDocumentPrintTitle(getDocName(), teacherName);
                    window.print();
                  }}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  Cetak / Simpan PDF
                </button>
                <button
                  onClick={() => setPrintPreviewItem(null)}
                  className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition text-slate-600 dark:text-slate-300 font-bold text-lg cursor-pointer"
                >
                  &times;
                </button>
              </div>
            </div>

            {/* Print Document Body */}
            <div className="p-4 sm:p-8 overflow-y-auto flex-1 bg-slate-200 dark:bg-slate-950 text-black custom-scrollbar print:p-0 print:bg-white print:overflow-visible print:block print:static">
              <div 
                id="printable-area"
                className={`w-full mx-auto bg-white text-black shadow-2xl rounded-sm p-6 sm:p-10 print:p-0 print:m-0 print:shadow-none print:max-w-none print:w-full print:border-none ${
                  printDocType === "rpp_landscape" || printDocType === "schedule" ? "max-w-[297mm]" : "max-w-[210mm]"
                }`}
              >
                {printDocType === "schedule" && (
                  <SupervisionSchedulePrintDocument
                    schedules={schedules}
                    academicYear={academicYear}
                    semester={semester}
                    appConfig={appConfig}
                    teacherUsers={teacherUsers}
                  />
                )}
                {printDocType === "rpp" && (
                  <LessonPlanPrintDocument
                    data={printPreviewItem}
                    headmasterSignature={headmasterSignature}
                    teacherSignature={teacherSignature}
                    appConfig={appConfig}
                  />
                )}
                {printDocType === "rpp_landscape" && (
                  <LessonPlanLandscapePrintDocument
                    data={printPreviewItem}
                    headmasterSignature={headmasterSignature}
                    teacherSignature={teacherSignature}
                    appConfig={appConfig}
                  />
                )}
                {printDocType === "principles" && printPreviewObservation && (
                  <DeepLearningPrinciplesPrintDocument
                    data={printPreviewObservation}
                    headmasterSignature={headmasterSignature}
                    teacherSignature={teacherSignature}
                    appConfig={appConfig}
                  />
                )}
                {printDocType === "experience" && printPreviewObservation && (
                  <DeepLearningExperiencePrintDocument
                    data={printPreviewObservation}
                    headmasterSignature={headmasterSignature}
                    teacherSignature={teacherSignature}
                    appConfig={appConfig}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL CETAK LEMBAR BLANKO INSTRUMEN (KOSONG DENGAN KOP SEKOLAH)           */}
      {/* ========================================================================= */}
      {blankModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static print:block animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-5xl w-full h-[95vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden print:w-full print:h-auto print:border-none print:shadow-none print:rounded-none print:block print:static">
            
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap justify-between items-center gap-3 bg-slate-50 dark:bg-slate-800/80 print:hidden shrink-0">
              <div className="flex flex-col">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>📄</span>
                  <span>Cetak Lembar Blanko Instrumen Supervisi</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    Kop Kedinasan Resmi
                  </span>
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {blankPrefilledInfo?.teacher_name
                    ? `Format blanko untuk diobservasi: ${blankPrefilledInfo.teacher_name} (${blankPrefilledInfo.subject || "Mapel"} - ${blankPrefilledInfo.class_name || "Kelas"})`
                    : "Format lembar instrumen kosong siap cetak untuk penilaian tatap muka di kelas"}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {blankPrefilledInfo && (
                  <button
                    type="button"
                    onClick={() => setBlankPrefilledInfo(null)}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-200/70 dark:bg-slate-700/60 hover:bg-slate-300 dark:hover:bg-slate-700 transition cursor-pointer"
                    title="Kosongkan data guru agar menjadi blanko murni"
                  >
                    ✕ Kosongkan Data Guru
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const targetDocCode =
                      blankInstrumentType === "instrumen1"
                        ? "blanko_telaah_rpp_ppb"
                        : blankInstrumentType === "instrumen2"
                        ? "blanko_telaah_rpp_deep_learning"
                        : blankInstrumentType === "instrumen3"
                        ? "blanko_observasi_prinsip"
                        : blankInstrumentType === "instrumen4"
                        ? "blanko_observasi_pengalaman"
                        : "bundel_blanko_supervisi_1-4";
                    const targetLabel = blankPrefilledInfo?.teacher_name || appConfig?.school_name || "SMA_Negeri_1_Sumberasih";
                    setDocumentPrintTitle(targetDocCode, targetLabel);
                    window.print();
                  }}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-md shadow-indigo-500/20 cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  <span>Cetak / Simpan PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => setBlankModalOpen(false)}
                  className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition text-slate-600 dark:text-slate-300 font-bold text-lg cursor-pointer leading-none"
                  title="Tutup"
                >
                  &times;
                </button>
              </div>
            </div>

            {/* Tabs Selector for Blank Instrument Types */}
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center gap-2 print:hidden shrink-0">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                Pilih Format Blanko:
              </span>
              <button
                type="button"
                onClick={() => setBlankInstrumentType("all")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  blankInstrumentType === "all"
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                }`}
              >
                🌟 Semua (Bundel Lengkap 1 - 4)
              </button>
              <button
                type="button"
                onClick={() => setBlankInstrumentType("instrumen1")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  blankInstrumentType === "instrumen1"
                    ? "bg-indigo-600 text-white shadow"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                }`}
              >
                1. Telaah RPP (PPB)
              </button>
              <button
                type="button"
                onClick={() => setBlankInstrumentType("instrumen2")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  blankInstrumentType === "instrumen2"
                    ? "bg-rose-600 text-white shadow"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                }`}
              >
                2. Telaah RPP (Deep Learning)
              </button>
              <button
                type="button"
                onClick={() => setBlankInstrumentType("instrumen3")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  blankInstrumentType === "instrumen3"
                    ? "bg-purple-600 text-white shadow"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                }`}
              >
                3. Observasi Kelas (Prinsip)
              </button>
              <button
                type="button"
                onClick={() => setBlankInstrumentType("instrumen4")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  blankInstrumentType === "instrumen4"
                    ? "bg-teal-600 text-white shadow"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                }`}
              >
                4. Observasi Kelas (Pengalaman)
              </button>
            </div>

            {/* Modal Body: Printable Area */}
            <div className="p-4 sm:p-8 overflow-y-auto flex-1 bg-slate-200 dark:bg-slate-950 text-black custom-scrollbar print:p-0 print:bg-white print:overflow-visible print:block print:static">
              <div
                id="blank-printable-area"
                className="w-full max-w-[210mm] mx-auto bg-white text-black shadow-2xl rounded-sm p-6 sm:p-10 print:p-0 print:m-0 print:shadow-none print:max-w-none print:w-full print:border-none"
              >
                <BlankSupervisionInstrumentPrintDocument
                  instrumentType={blankInstrumentType}
                  appConfig={appConfig}
                  academicYear={academicYear}
                  semester={semester}
                  prefilled={blankPrefilledInfo}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Print Isolation Styles */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          @page {
            size: ${
              blankModalOpen
                ? "A4 portrait"
                : mainSectionTab === "reports"
                ? `A4 ${reportPaperOrientation}`
                : printDocType === "schedule" || printDocType === "rpp_landscape"
                ? "A4 landscape"
                : "A4 portrait"
            };
            margin: ${blankModalOpen ? "12mm 15mm 15mm 15mm" : mainSectionTab === "reports" ? "12mm 15mm 15mm 15mm" : "12mm 12mm 15mm 12mm"};
          }
          *, *::before, *::after {
            box-sizing: border-box !important;
          }
          html, body {
            background: white !important;
            color: black !important;
            overflow: visible !important;
            height: auto !important;
            min-height: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            position: static !important;
          }
          ${
            mainSectionTab === "reports"
              ? `
          /* Khusus Laporan Supervisi Akademik: mulai persis dari halaman pertama tanpa halaman awal kosong */
          body, main, div, article, section {
            margin-top: 0 !important;
            padding-top: 0 !important;
          }
          .print\\:hidden, [class*="print:hidden"] {
            display: none !important;
          }
          #printable-area {
            position: static !important;
            display: block !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            background: white !important;
            color: black !important;
          }
              `
              : `
          body * {
            visibility: hidden;
          }
          #printable-area, #printable-area *, #blank-printable-area, #blank-printable-area * {
            visibility: visible;
          }
          #printable-area, #blank-printable-area {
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
              `
          }
          /* Prevent outer flex/scroll clipping in layout */
          main, div {
            overflow: visible !important;
          }
          aside, nav, header, button {
            display: none !important;
          }
        }
      `}} />
    </div>
  );
}

