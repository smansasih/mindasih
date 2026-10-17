"use client";

import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import {
  exportReportsToExcel,
  exportTeacherAdminSupervisionToExcel,
  exportTeacherAdminScheduleToExcel,
  exportAcademicSupervisionMasterRecapToExcel,
} from "@/lib/excel-export";
import { fetchWithCache } from "@/lib/cache";
import LessonPlanPrintDocument from "@/components/instruments/LessonPlanPrintDocument";
import LessonPlanLandscapePrintDocument from "@/components/instruments/LessonPlanLandscapePrintDocument";
import DeepLearningPrinciplesPrintDocument from "@/components/instruments/DeepLearningPrinciplesPrintDocument";
import DeepLearningExperiencePrintDocument from "@/components/instruments/DeepLearningExperiencePrintDocument";
import AcademicPlanningReportPrint from "@/components/supervision/AcademicPlanningReportPrint";
import AcademicImplementationReportPrint from "@/components/supervision/AcademicImplementationReportPrint";
import AcademicEvaluationReportPrint from "@/components/supervision/AcademicEvaluationReportPrint";
import TeacherAdminSupervisionPrintDocument from "@/components/instruments/TeacherAdminSupervisionPrintDocument";
import TeacherAdminSupervisionRecapPrintDocument from "@/components/instruments/TeacherAdminSupervisionRecapPrintDocument";
import TeacherAdminSupervisionSchedulePrintDocument from "@/components/instruments/TeacherAdminSupervisionSchedulePrintDocument";
import AcademicSupervisionMasterRecapPrintDocument from "@/components/instruments/AcademicSupervisionMasterRecapPrintDocument";
import {
  TeacherAdminSupervisionRecord,
  OFFICIAL_TEACHER_ADMIN_SCHEDULES,
} from "@/types/teacher-administration-supervision";
import {
  buildPlanningReportData,
  buildImplementationReportData,
  buildEvaluationReportData,
} from "@/lib/supervisionReportData";
import {
  buildAcademicSupervisionMasterRecapData,
  AcademicSupervisionMasterRecapItem,
} from "@/types/academic-supervision-recap";
import { SupervisionScheduleItem } from "@/app/api/headmaster/supervision-schedule/route";
import { LessonPlanAnalysis } from "@/types/lesson-plan-analysis";
import { ClassroomObservation } from "@/types/classroom-observation";
import { setDocumentPrintTitle } from "@/lib/print-helpers";




type ReportRow = {
  user_id: string;
  name: string;
  nip: string;
  nis: string;
  jabatan: string;
  kelas: string;
  role: string;
  mindset: string;
  score: number;
  has_reflection: boolean;
  action_plan_status: string;
  stage1?: string;
  stage2?: any;
  stage3?: string;
  cumulative?: any;
};

type ReflectionRow = {
  id: string;
  user_id: string;
  full_name: string;
  roleName: string;
  weakest_dimension: string;
  challenge_story: string;
  fixed_voice: string;
  growth_voice: string;
  headmaster_feedback: string | null;
  created_at: string;
};

type ActionPlanRow = {
  id: string;
  user_id: string;
  full_name: string;
  roleName: string;
  target_dimension: string;
  specific_goal: string;
  success_indicator: string;
  timeframe: string;
  status: string;
  headmaster_feedback: string | null;
  created_at: string;
};

type ReportType =
  | "pengguna"
  | "analisis"
  | "pemetaan"
  | "refleksi"
  | "aksi_nyata"
  | "rpp_ppb"
  | "analisis_rpp"
  | "skor_telaah_rpp"
  | "prinsip_pm"
  | "pengalaman_belajar"
  | "rekapitulasi_hasil_supervisi_akademik"
  | "supervisi_perencanaan"
  | "supervisi_pelaksanaan"
  | "supervisi_evaluasi"
  | "supervisi_adm_jadwal"
  | "supervisi_adm_rekap"
  | "supervisi_adm_pembelajaran"
  | "supervisi_adm_atp"
  | "supervisi_adm_pelaksanaan";

type UserCategory = "semua" | "guru" | "tendik" | "siswa";

export default function ReportsPage() {
  const { profile, isHeadmaster, isSuperAdmin } = useProfile();
  
  const [loading, setLoading] = useState(true);
  const [reportType, setReportType] = useState<ReportType>("pengguna");
  const [userCategory, setUserCategory] = useState<UserCategory>("semua");
  const [selectedUserId, setSelectedUserId] = useState<string>("semua");
  const [selectedLessonPlanId, setSelectedLessonPlanId] = useState<string>("semua");
  const [selectedObservationId, setSelectedObservationId] = useState<string>("semua");
  const [selectedSupervisionTeacherId, setSelectedSupervisionTeacherId] = useState<string>("semua");
  
  // Data States
  const [rawReportData, setRawReportData] = useState<ReportRow[]>([]);
  const [reflectionsData, setReflectionsData] = useState<ReflectionRow[]>([]);
  const [actionPlansData, setActionPlansData] = useState<ActionPlanRow[]>([]);
  const [lessonPlanAnalyses, setLessonPlanAnalyses] = useState<LessonPlanAnalysis[]>([]);
  const [classroomObservations, setClassroomObservations] = useState<ClassroomObservation[]>([]);
  const [schedules, setSchedules] = useState<SupervisionScheduleItem[]>([]);
  const [teacherSupervisions, setTeacherSupervisions] = useState<TeacherAdminSupervisionRecord[]>([]);
  const [academicYear, setAcademicYear] = useState<string>("2026/2027");
  const [semester, setSemester] = useState<string>("Ganjil");
  const [supervisionOrientation, setSupervisionOrientation] = useState<"portrait" | "landscape">("portrait");
  const [headmasterSignature, setHeadmasterSignature] = useState<string | null>(null);

  const [exporting, setExporting] = useState(false);
  const [appConfig, setAppConfig] = useState<any>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const typeParam = params.get("type");
      if (typeParam) {
        setReportType(typeParam as ReportType);
      }
    }
  }, []);

  useEffect(() => {
    async function fetchAllData() {
      setLoading(true);
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData?.session?.access_token;
        if (!token) return;

        const headers = { Authorization: `Bearer ${token}` };

        // Fetch All Endpoints Concurrently with caching
        const [
          reportResult,
          reflectionResult,
          planResult,
          analysisResult,
          lessonPlanResult,
          observationResult,
          scheduleResult,
          supervisionResult,
        ] = await fetchWithCache(
          `hm_reports_bundle_v3_${token.slice(-10)}`,
          async () => {
            const [
              resReports,
              resReflections,
              resPlans,
              resAnalysis,
              resLessonPlans,
              resObservations,
              resSchedules,
              resSupervisions,
            ] = await Promise.all([
              fetch("/api/headmaster/reports", { headers }),
              fetch("/api/headmaster/reflections", { headers }),
              fetch("/api/headmaster/action-plans", { headers }),
              fetch("/api/headmaster/analysis", { headers }),
              fetch("/api/headmaster/lesson-plan-analysis", { headers }),
              fetch("/api/headmaster/classroom-observation", { headers }),
              fetch("/api/headmaster/supervision-schedule", { headers }),
              fetch("/api/headmaster/teacher-administration-supervision", { headers }),
            ]);
            return Promise.all([
              resReports.json(),
              resReflections.json(),
              resPlans.json(),
              resAnalysis.json(),
              resLessonPlans.json(),
              resObservations.json(),
              resSchedules.json(),
              resSupervisions.json(),
            ]);
          },
          30_000
        );

        if (supervisionResult && supervisionResult.success && Array.isArray(supervisionResult.data)) {
          setTeacherSupervisions(supervisionResult.data);
        }

        if (lessonPlanResult && lessonPlanResult.success) {
          setLessonPlanAnalyses(lessonPlanResult.data || []);
        }

        if (observationResult && observationResult.success) {
          setClassroomObservations(observationResult.data || []);
        }

        if (scheduleResult && scheduleResult.success && Array.isArray(scheduleResult.schedules)) {
          setSchedules(scheduleResult.schedules);
          if (scheduleResult.academic_year) setAcademicYear(scheduleResult.academic_year);
          if (scheduleResult.semester) setSemester(scheduleResult.semester);
        }

        const [resSignature, resConfig] = await Promise.all([
          supabase.from("app_settings").select("value").eq("key", "headmaster_signature").single(),
          supabase.from("app_config").select("*").eq("id", 1).single()
        ]);

        if (resSignature && resSignature.data && resSignature.data.value?.base64) {
          setHeadmasterSignature(resSignature.data.value.base64);
        }

        if (resConfig && resConfig.data) {
          setAppConfig(resConfig.data);
        }


        let combinedReportData: ReportRow[] = [];

        if (reportResult.success) {
          combinedReportData = reportResult.data.users || [];
        }

        if (analysisResult.success) {
          // Merge detailed stage2 data into reportData (analysisResult.data is an array)
          const analysisUsers = analysisResult.data || [];
          
          combinedReportData = combinedReportData.map(u => {
            const an = analysisUsers.find((a: any) => a.user_id === u.user_id);
            return {
              ...u,
              stage1: an?.stage1 ?? u.stage1,
              stage2: an?.stage2 ?? u.stage2,
              stage3: an?.stage3 ?? u.stage3,
              cumulative: an?.cumulative ?? u.cumulative
            };
          });
        }

        setRawReportData(combinedReportData);
        
        if (reflectionResult.success) {
          setReflectionsData(reflectionResult.data || []);
        }

        if (planResult.success) {
          setActionPlansData(planResult.data || []);
        }

      } catch (error) {
        console.error("Gagal mengambil data laporan:", error);
      } finally {
        setLoading(false);
      }
    }
    
    fetchAllData();
  }, []);

  const handlePrint = () => {
    if (reportType === "pemetaan" && effectiveSelectedUserId !== "semua" && selectedUser?.user_id) {
      window.open(`/dashboard/results/print?userId=${selectedUser.user_id}`, "_blank");
      return;
    }

    let instrumentName = "laporan";
    let targetName = profile?.full_name || appConfig?.school_name || "kepala_sekolah";

    if (reportType === "analisis_rpp" || reportType === "rpp_ppb") {
      instrumentName = "analisis_rpp_modul";
      if (selectedLessonPlanId === "semua") {
        targetName = "keseluruhan_guru";
      } else {
        const item = lessonPlanAnalyses.find(a => a.id === selectedLessonPlanId);
        targetName = item?.teacher_name || "guru";
      }
    } else if (reportType === "skor_telaah_rpp") {
      instrumentName = "skor_telaah_rpp_modul";
      if (selectedLessonPlanId === "semua") {
        targetName = "keseluruhan_guru";
      } else {
        const item = lessonPlanAnalyses.find(a => a.id === selectedLessonPlanId);
        targetName = item?.teacher_name || "guru";
      }
    } else if (reportType === "prinsip_pm") {
      instrumentName = "prinsip_pembelajaran_mendalam";
      if (selectedObservationId === "semua") {
        targetName = "keseluruhan_guru";
      } else {
        const item = classroomObservations.find(o => o.id === selectedObservationId);
        targetName = item?.teacher_name || "guru";
      }
    } else if (reportType === "pengalaman_belajar") {
      instrumentName = "pengalaman_belajar";
      if (selectedObservationId === "semua") {
        targetName = "keseluruhan_guru";
      } else {
        const item = classroomObservations.find(o => o.id === selectedObservationId);
        targetName = item?.teacher_name || "guru";
      }
    } else if (reportType === "rekapitulasi_hasil_supervisi_akademik") {
      instrumentName = "rekapitulasi_hasil_supervisi_akademik";
      targetName = selectedSupervisionTeacherId === "semua" ? "keseluruhan_guru" : "guru";
    } else if (reportType === "supervisi_perencanaan") {
      instrumentName = "laporan_perencanaan_supervisi_akademik";
      targetName = appConfig?.school_name || "sekolah";
    } else if (reportType === "supervisi_pelaksanaan") {
      instrumentName = "laporan_pelaksanaan_supervisi_akademik";
      targetName = appConfig?.school_name || "sekolah";
    } else if (reportType === "supervisi_evaluasi") {
      instrumentName = "laporan_evaluasi_supervisi_akademik";
      targetName = appConfig?.school_name || "sekolah";
    } else if (reportType === "supervisi_adm_jadwal") {
      instrumentName = "jadwal_supervisi_administrasi_guru_juli_2026";
      targetName = "keseluruhan_guru";
    } else if (reportType === "supervisi_adm_rekap") {
      instrumentName = "rekapitulasi_supervisi_administrasi_guru";
      targetName = selectedSupervisionTeacherId === "semua" ? "keseluruhan_guru" : "guru";
    } else if (reportType === "supervisi_adm_pembelajaran") {
      instrumentName = "supervisi_administrasi_pembelajaran";
      if (selectedSupervisionTeacherId === "semua") {
        targetName = "keseluruhan_guru";
      } else {
        const rec = teacherSupervisions.find(
          (r) => (r.teacher_id || r.teacher_name) === selectedSupervisionTeacherId && r.instrument_type === "administrasi"
        );
        targetName = rec?.teacher_name || "guru";
      }
    } else if (reportType === "supervisi_adm_atp") {
      instrumentName = "supervisi_penelaahan_atp";
      if (selectedSupervisionTeacherId === "semua") {
        targetName = "keseluruhan_guru";
      } else {
        const rec = teacherSupervisions.find(
          (r) => (r.teacher_id || r.teacher_name) === selectedSupervisionTeacherId && r.instrument_type === "atp"
        );
        targetName = rec?.teacher_name || "guru";
      }
    } else if (reportType === "supervisi_adm_pelaksanaan") {
      instrumentName = "supervisi_pelaksanaan_pembelajaran";
      if (selectedSupervisionTeacherId === "semua") {
        targetName = "keseluruhan_guru";
      } else {
        const rec = teacherSupervisions.find(
          (r) => (r.teacher_id || r.teacher_name) === selectedSupervisionTeacherId && r.instrument_type === "pelaksanaan"
        );
        targetName = rec?.teacher_name || "guru";
      }
    } else if (reportType === "pemetaan") {
      instrumentName = `laporan_pemetaan_pola_pikir_${userCategory}`;
      targetName = effectiveSelectedUserId === "semua" ? "semua_warga_sekolah" : (selectedUser?.name || "pengguna");
    } else if (reportType === "pengguna") {
      instrumentName = `data_pengguna_${userCategory}`;
      targetName = appConfig?.school_name || "sekolah";
    } else if (reportType === "analisis") {
      instrumentName = `analisis_pola_pikir_${userCategory}`;
      targetName = appConfig?.school_name || "sekolah";
    } else if (reportType === "refleksi") {
      instrumentName = `data_refleksi_diri_${userCategory}`;
      targetName = effectiveSelectedUserId === "semua" ? "semua_responden" : (selectedUser?.name || "pengguna");
    } else if (reportType === "aksi_nyata") {
      instrumentName = `rencana_aksi_nyata_${userCategory}`;
      targetName = effectiveSelectedUserId === "semua" ? "semua_guru" : (selectedUser?.name || "pengguna");
    }

    setDocumentPrintTitle(instrumentName, targetName);
    window.print();
  };

  // Map & Memoized Datasets Laporan Supervisi Akademik
  const observationsMap = useMemo(() => {
    const map: Record<string, ClassroomObservation> = {};
    classroomObservations.forEach((o) => {
      if (o.lesson_plan_analysis_id) {
        map[o.lesson_plan_analysis_id] = o;
      }
    });
    return map;
  }, [classroomObservations]);

  const planningReportItems = useMemo(
    () => buildPlanningReportData(schedules, lessonPlanAnalyses),
    [schedules, lessonPlanAnalyses]
  );

  const { scheduleItems: implementationScheduleItems, resultItems: implementationResultItems } = useMemo(
    () => buildImplementationReportData(schedules, lessonPlanAnalyses, observationsMap),
    [schedules, lessonPlanAnalyses, observationsMap]
  );

  const evaluationReportItems = useMemo(
    () => buildEvaluationReportData(schedules, lessonPlanAnalyses, observationsMap),
    [schedules, lessonPlanAnalyses, observationsMap]
  );

  const academicSupervisionMasterRecapItems = useMemo(() => {
    return buildAcademicSupervisionMasterRecapData({
      teacherSupervisions,
      lessonPlanAnalyses,
      classroomObservations,
      schedules,
    });
  }, [teacherSupervisions, lessonPlanAnalyses, classroomObservations, schedules]);

  const isSupervisionReport =
    reportType === "supervisi_perencanaan" ||
    reportType === "supervisi_pelaksanaan" ||
    reportType === "supervisi_evaluasi";

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      if (reportType === "supervisi_adm_jadwal") {
        await exportTeacherAdminScheduleToExcel(OFFICIAL_TEACHER_ADMIN_SCHEDULES);
      } else if (
        reportType === "rekapitulasi_hasil_supervisi_akademik" ||
        reportType === "supervisi_adm_rekap"
      ) {
        let exportData = academicSupervisionMasterRecapItems;
        if (selectedSupervisionTeacherId !== "semua") {
          exportData = academicSupervisionMasterRecapItems.filter(
            (it) => it.teacher_id === selectedSupervisionTeacherId || it.teacher_name === selectedSupervisionTeacherId
          );
        }
        await exportAcademicSupervisionMasterRecapToExcel(exportData);
      } else if (reportType.startsWith("supervisi_adm_")) {
        let exportData = teacherSupervisions;
        if (reportType === "supervisi_adm_pembelajaran") {
          exportData = teacherSupervisions.filter((r) => r.instrument_type === "administrasi");
        } else if (reportType === "supervisi_adm_atp") {
          exportData = teacherSupervisions.filter((r) => r.instrument_type === "atp");
        } else if (reportType === "supervisi_adm_pelaksanaan") {
          exportData = teacherSupervisions.filter((r) => r.instrument_type === "pelaksanaan");
        }
        if (selectedSupervisionTeacherId !== "semua") {
          exportData = exportData.filter(
            (r) => (r.teacher_id || r.teacher_name) === selectedSupervisionTeacherId
          );
        }
        await exportTeacherAdminSupervisionToExcel(exportData, `Laporan_${reportType}`);
      } else {
        await exportReportsToExcel(reportData, userCategory);
      }
    } catch (e) {
      console.error(e);
      alert("Gagal mengekspor data ke Excel.");
    } finally {
      setExporting(false);
    }
  };

  // Filter Data Pengguna berdasarkan Kategori (Guru, Tendik, Siswa, Semua)
  const reportData = useMemo(() => {
    let filtered = rawReportData;
    if (userCategory === "guru") {
      filtered = rawReportData.filter(r => r.role === "Guru");
    } else if (userCategory === "tendik") {
      filtered = rawReportData.filter(r => r.role === "Tenaga Kependidikan");
    } else if (userCategory === "siswa") {
      filtered = rawReportData.filter(r => r.role === "Siswa");
    }
    // Salin array sebelum di-sort agar tidak memutasi state asli
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  }, [rawReportData, userCategory]);

  const allowedUserIds = useMemo(() => {
    return new Set(reportData.map(r => r.user_id));
  }, [reportData]);

  const effectiveSelectedUserId = useMemo(() => {
    if (reportType === "pengguna" || reportType === "analisis") {
      return "semua";
    }
    if (selectedUserId !== "semua" && !allowedUserIds.has(selectedUserId)) {
      return "semua";
    }
    return selectedUserId;
  }, [reportType, selectedUserId, allowedUserIds]);

  // Hitung ulang statistik jika filter berubah
  const { schoolIndex, analysisStats } = useMemo(() => {
    const total = reportData.length;
    let selesai = 0;
    let growth = 0;
    let mixed = 0;
    let fixed = 0;
    let tScore = 0;

    reportData.forEach((u) => {
      if (u.mindset && !u.mindset.startsWith("Belum") && u.mindset !== "-") {
        selesai++;
        tScore += u.score;
        if (u.mindset === "Growth Mindset") growth++;
        else if (u.mindset === "Fixed Mindset") fixed++;
        else mixed++;
      }
    });

    const index = selesai > 0 ? tScore / selesai : 0;
    const stats = {
      total,
      selesai,
      belum: total - selesai,
      growth,
      mixed,
      fixed,
    };

    return { schoolIndex: index, analysisStats: stats };
  }, [reportData]);

  // Helper memoized data dengan filter kategori dan user
  const filteredReflections = useMemo(() => {
    let filtered = reflectionsData;
    if (userCategory !== "semua") {
      filtered = filtered.filter(r => allowedUserIds.has(r.user_id));
    }
    if (effectiveSelectedUserId !== "semua") {
      filtered = filtered.filter(r => r.user_id === effectiveSelectedUserId);
    }
    return filtered;
  }, [reflectionsData, userCategory, effectiveSelectedUserId, allowedUserIds]);

  const filteredActionPlans = useMemo(() => {
    let filtered = actionPlansData;
    if (userCategory !== "semua") {
      filtered = filtered.filter(p => allowedUserIds.has(p.user_id));
    }
    if (effectiveSelectedUserId !== "semua") {
      filtered = filtered.filter(p => p.user_id === effectiveSelectedUserId);
    }
    return filtered;
  }, [actionPlansData, userCategory, effectiveSelectedUserId, allowedUserIds]);

  const selectedUser = rawReportData.find(u => u.user_id === effectiveSelectedUserId);

  // Helper
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const renderUserPemetaanCard = (u: ReportRow, isSingle: boolean = false) => {
    return (
      <div key={u.user_id} className="border border-slate-200 print:border-black rounded-2xl p-6 print:p-4 bg-white space-y-6 print:space-y-4 break-inside-avoid shadow-sm print:shadow-none">
        {/* Header section for user */}
        <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-200 print:border-black pb-4">
          <div>
            <h3 className="text-xl print:text-base font-bold text-slate-900 print:text-black flex items-center gap-2">
              {u.name}
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-slate-800 text-indigo-700 print:text-black font-semibold border border-indigo-200 print:border-black">
                {u.role}
              </span>
            </h3>
            <p className="text-xs text-slate-500 print:text-black mt-1">
              {u.role === "Siswa" ? `NIS: ${u.nis !== "-" ? u.nis : "-"} | Kelas: ${u.kelas !== "-" ? u.kelas : "-"}` : `NIP: ${u.nip !== "-" ? u.nip : "-"} | Jabatan: ${u.jabatan !== "-" ? u.jabatan : "-"}`}
            </p>
          </div>
          {isSingle && (
            <a
              href={`/dashboard/results/print?userId=${u.user_id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="print:hidden px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
              <span>Cetak Dokumen Resmi (Format 2 Halaman)</span>
            </a>
          )}
        </div>

        {/* Ringkasan Tahap Table */}
        <table className="w-full text-sm print:text-xs border border-slate-200 print:border-black">
          <tbody>
            <tr>
              <td className="p-2.5 bg-slate-50 print:bg-slate-100 font-bold w-1/3 print:text-black border-r border-b border-slate-200 print:border-black">Pemetaan Tahap 1</td>
              <td className="p-2.5 font-medium print:text-black border-b border-slate-200 print:border-black">
                {u.stage1 === "PPB" ? "Growth Mindset" : u.stage1 === "PPT" ? "Fixed Mindset" : u.stage1 ? "Campuran" : "Belum Selesai"}
              </td>
            </tr>
            <tr>
              <td className="p-2.5 bg-slate-50 print:bg-slate-100 font-bold w-1/3 print:text-black border-r border-b border-slate-200 print:border-black">Pemetaan Tahap 2</td>
              <td className="p-2.5 font-medium print:text-black border-b border-slate-200 print:border-black">
                {u.stage2?.categoryName || "Belum Selesai"} {u.stage2?.totalScore !== undefined && <span className="text-xs text-slate-500 print:text-slate-600">(Skor: {u.stage2.totalScore} / 60)</span>}
              </td>
            </tr>
            <tr>
              <td className="p-2.5 bg-slate-50 print:bg-slate-100 font-bold w-1/3 print:text-black border-r border-b border-slate-200 print:border-black">Pemetaan Tahap 3</td>
              <td className="p-2.5 font-medium print:text-black border-b border-slate-200 print:border-black">
                {u.stage3 === "PPB" ? "Growth Mindset" : u.stage3 === "PPT" ? "Fixed Mindset" : u.stage3 ? "Campuran" : "Belum Selesai"}
              </td>
            </tr>
            <tr>
              <td className="p-2.5 bg-indigo-50 print:bg-slate-200 font-bold w-1/3 print:text-black border-r border-slate-200 print:border-black">
                Kesimpulan Pola Pikir
                <span className="text-[10px] font-normal text-slate-500 block print:text-[8px] print:text-black">
                  (Sintesis Otomatis Tahap 1, 2, & 3)
                </span>
              </td>
              <td className="p-2.5 font-black text-indigo-700 print:text-black bg-indigo-50 print:bg-slate-200">
                {u.mindset && !u.mindset.startsWith("Belum")
                  ? `${u.mindset} (${u.score.toFixed(1)}%)`
                  : "Belum Lengkap (Kalkulasi Otomatis Tahap 1-3)"}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Rincian Hasil Tahapan Pengisian */}
        {u.stage2 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-slate-50 print:bg-transparent print:border print:border-black rounded-xl p-3 border border-slate-200">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Tahap 1: Pemetaan Awal</span>
              <div className="font-bold text-sm text-slate-800">
                {u.stage1 === "PPB" ? "Pola Pikir Bertumbuh (PPB)" : u.stage1 === "PPT" ? "Pola Pikir Terpaku (PPT)" : "Campuran"}
              </div>
            </div>
            <div className="bg-slate-50 print:bg-transparent print:border print:border-black rounded-xl p-3 border border-slate-200">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Tahap 2: Kedalaman Mindset</span>
              <div className="font-bold text-sm text-slate-800">
                {u.stage2.categoryName || "Selesai"} ({u.stage2.totalScore} / 60)
              </div>
            </div>
            <div className="bg-slate-50 print:bg-transparent print:border print:border-black rounded-xl p-3 border border-slate-200">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Tahap 3: Uji Konsistensi</span>
              <div className="font-bold text-sm text-slate-800">
                {u.stage3 === "PPB" ? "Konsisten Bertumbuh" : u.stage3 === "PPT" ? "Konsisten Terpaku" : u.stage3 === "Campuran" ? "Respon Berimbang" : "Selesai"}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 text-center text-slate-500 print:text-black border border-dashed border-slate-300 print:border-black rounded-xl text-xs">
            Pengguna belum menyelesaikan instrumen secara lengkap.
          </div>
        )}

        {/* Cumulative Data Analysis */}
        {u.cumulative?.scientificData && (
          <div className="bg-indigo-50/80 print:bg-transparent print:border print:border-black rounded-2xl p-5 border border-indigo-200 space-y-4">
            <h4 className="font-bold text-indigo-900 print:text-black text-base flex items-center gap-2">
              <svg className="w-5 h-5 print:hidden" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              Analisis Mendalam & Kesimpulan Pola Pikir
            </h4>
            <p className="text-slate-700 print:text-black leading-relaxed text-justify text-xs print:text-sm">
              {u.cumulative.scientificData}
            </p>

            {u.cumulative.strongestDimensions && u.cumulative.weakestDimensions && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-indigo-200 print:border-black text-xs">
                <div className="bg-white/80 print:bg-transparent p-3 rounded-xl border border-emerald-200 print:border-black">
                  <p className="font-bold text-emerald-800 print:text-black mb-1">💪 Modal Keunggulan Utama:</p>
                  <p className="font-medium text-slate-700 print:text-black mb-1">
                    {u.cumulative.strongestDimensions.map((d: any) => d.name).join(", ")}
                  </p>
                  {u.cumulative.selfAwarenessPrompt?.strengthReflection && (
                    <p className="italic text-[11px] text-emerald-900 print:text-black mt-1">
                      💡 {u.cumulative.selfAwarenessPrompt.strengthReflection}
                    </p>
                  )}
                </div>

                <div className="bg-white/80 print:bg-transparent p-3 rounded-xl border border-amber-200 print:border-black">
                  <p className="font-bold text-amber-800 print:text-black mb-1">🌱 Area Fokus Bertumbuh:</p>
                  <p className="font-medium text-slate-700 print:text-black mb-1">
                    {u.cumulative.weakestDimensions.map((d: any) => d.name).join(", ")}
                  </p>
                  {u.cumulative.selfAwarenessPrompt?.growthReflection && (
                    <p className="italic text-[11px] text-amber-900 print:text-black mt-1">
                      🌱 {u.cumulative.selfAwarenessPrompt.growthReflection}
                    </p>
                  )}
                </div>
              </div>
            )}

            {u.cumulative.recommendations && u.cumulative.recommendations.length > 0 && (
              <div className="pt-3 border-t border-indigo-200 print:border-black">
                <h5 className="font-bold text-indigo-900 print:text-black text-xs print:text-sm mb-1.5">
                  Rekomendasi Tindak Lanjut:
                </h5>
                <ol className="list-decimal list-inside space-y-1 text-xs print:text-xs text-slate-700 print:text-black">
                  {u.cumulative.recommendations.map((rec: string, idx: number) => (
                    <li key={idx} className="leading-snug">{rec}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Sticky Header Print Control */}
      <div className="sticky top-0 z-20 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm print:hidden">
        <div>
          <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <svg className="w-5 h-5 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            <span>Cetak & Ekspor Laporan</span>
          </h1>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto">
          
          {["pengguna", "analisis", "pemetaan", "refleksi", "aksi_nyata"].includes(reportType) && (
            <select 
              value={userCategory} 
              onChange={(e) => {
                setUserCategory(e.target.value as UserCategory);
              }}
              className="w-full sm:w-auto bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg p-2 text-xs sm:text-sm outline-none focus:ring-2 focus:ring-rose-500 font-medium"
            >
              <option value="semua">Semua Warga Sekolah</option>
              <option value="guru">Khusus Guru</option>
              <option value="tendik">Khusus Tendik</option>
              <option value="siswa">Khusus Siswa</option>
            </select>
          )}
          
          <select 
            value={reportType} 
            onChange={(e) => setReportType(e.target.value as ReportType)}
            className="flex-1 sm:w-56 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg p-2 text-xs sm:text-sm outline-none focus:ring-2 focus:ring-rose-500 font-medium"
          >
            <optgroup label="Laporan Pemetaan Pola Pikir">
              <option value="pengguna">Data Pengguna</option>
              <option value="analisis">Data Analisis (Sekolah)</option>
              <option value="pemetaan">Hasil Pemetaan</option>
              <option value="refleksi">Data Refleksi Diri</option>
              <option value="aksi_nyata">Data Pengembangan</option>
            </optgroup>
            <optgroup label="Instrumen Pembelajaran & Observasi">
              <option value="analisis_rpp">1. Analisis RPP / Modul Ajar</option>
              <option value="skor_telaah_rpp">2. Skor Telaah RPP</option>
              <option value="prinsip_pm">3. Prinsip Pembelajaran Mendalam</option>
              <option value="pengalaman_belajar">4. Pengalaman Belajar</option>
            </optgroup>
            <optgroup label="Laporan Supervisi Akademik (Sekolah)">
              <option value="rekapitulasi_hasil_supervisi_akademik">⭐ Rekapitulasi Hasil Supervisi Akademik</option>
              <option value="supervisi_perencanaan">1. Laporan Perencanaan Supervisi</option>
              <option value="supervisi_pelaksanaan">2. Laporan Pelaksanaan Supervisi</option>
              <option value="supervisi_evaluasi">3. Laporan Evaluasi Supervisi</option>
            </optgroup>
            <optgroup label="Supervisi Administrasi Guru (Kepala Sekolah)">
              <option value="supervisi_adm_jadwal">📅 Jadwal Supervisi Administrasi Guru (Juli 2026)</option>
              <option value="supervisi_adm_rekap">Rekapitulasi Hasil Supervisi Akademik</option>
              <option value="supervisi_adm_pembelajaran">1. Supervisi Administrasi Pembelajaran</option>
              <option value="supervisi_adm_atp">2. Supervisi Penelaahan ATP</option>
              <option value="supervisi_adm_pelaksanaan">3. Supervisi Pelaksanaan Pembelajaran</option>
            </optgroup>
          </select>

          {isSupervisionReport && (
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setSupervisionOrientation("portrait")}
                className={`px-2.5 py-1.5 rounded-md font-bold transition-all flex items-center gap-1 ${
                  supervisionOrientation === "portrait"
                    ? "bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
                title="Format Cetak Tegak (Portrait)"
              >
                📄 Portrait
              </button>
              <button
                type="button"
                onClick={() => setSupervisionOrientation("landscape")}
                className={`px-2.5 py-1.5 rounded-md font-bold transition-all flex items-center gap-1 ${
                  supervisionOrientation === "landscape"
                    ? "bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
                title="Format Cetak Melebar (Landscape)"
              >
                📑 Landscape
              </button>
            </div>
          )}

          {(reportType === "analisis_rpp" || reportType === "skor_telaah_rpp" || reportType === "rpp_ppb") && (
            <select
              value={selectedLessonPlanId}
              onChange={(e) => setSelectedLessonPlanId(e.target.value)}
              className="flex-1 sm:w-64 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg p-2 text-xs sm:text-sm outline-none focus:ring-2 focus:ring-rose-500 font-medium"
            >
              <option value="semua">Semua Guru (Cetak Keseluruhan - {lessonPlanAnalyses.length} Dokumen)</option>
              {lessonPlanAnalyses.map((an) => (
                <option key={an.id} value={an.id}>
                  {an.teacher_name} - {an.subject} ({an.class_name})
                </option>
              ))}
            </select>
          )}

          {(reportType === "prinsip_pm" || reportType === "pengalaman_belajar") && (
            <select
              value={selectedObservationId}
              onChange={(e) => setSelectedObservationId(e.target.value)}
              className="flex-1 sm:w-64 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg p-2 text-xs sm:text-sm outline-none focus:ring-2 focus:ring-rose-500 font-medium"
            >
              <option value="semua">Semua Guru (Cetak Keseluruhan - {classroomObservations.length} Observasi)</option>
              {classroomObservations.map((obs) => (
                <option key={obs.id} value={obs.id}>
                  {obs.teacher_name} - {obs.subject} ({obs.class_name})
                </option>
              ))}
            </select>
          )}

          {(reportType === "pemetaan" || reportType === "refleksi" || reportType === "aksi_nyata") && (
            <select 
              value={selectedUserId} 
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="flex-1 sm:w-60 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg p-2 text-xs sm:text-sm outline-none focus:ring-2 focus:ring-rose-500 font-medium"
            >
              <option value="semua">Seluruh {userCategory === "guru" ? "Guru" : userCategory === "tendik" ? "Tendik" : userCategory === "siswa" ? "Siswa" : "Warga Sekolah"}</option>
              
              {(userCategory === "semua" || userCategory === "guru") && (
                <optgroup label="Guru">
                  {reportData.filter(r => r.role === "Guru").map(u => (
                    <option key={u.user_id} value={u.user_id}>{u.name} (Guru)</option>
                  ))}
                </optgroup>
              )}
              {(userCategory === "semua" || userCategory === "tendik") && (
                <optgroup label="Tenaga Kependidikan">
                  {reportData.filter(r => r.role === "Tenaga Kependidikan").map(u => (
                    <option key={u.user_id} value={u.user_id}>{u.name} (Tendik)</option>
                  ))}
                </optgroup>
              )}
              {(userCategory === "semua" || userCategory === "siswa") && (
                <optgroup label="Siswa">
                  {reportData.filter(r => r.role === "Siswa").map(u => (
                    <option key={u.user_id} value={u.user_id}>{u.name} (Siswa)</option>
                  ))}
                </optgroup>
              )}
            </select>
          )}

          {reportType.startsWith("supervisi_adm_") && reportType !== "supervisi_adm_jadwal" && (
            <select
              value={selectedSupervisionTeacherId}
              onChange={(e) => setSelectedSupervisionTeacherId(e.target.value)}
              className="flex-1 sm:w-64 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg p-2 text-xs sm:text-sm outline-none focus:ring-2 focus:ring-rose-500 font-medium"
            >
              <option value="semua">
                {reportType === "supervisi_adm_rekap"
                  ? `Semua Guru (Cetak Rekap Keseluruhan - ${new Set(teacherSupervisions.map(r => r.teacher_id || r.teacher_name)).size} Guru)`
                  : `Semua Guru (Cetak Keseluruhan - ${
                      teacherSupervisions.filter((r) => {
                        if (reportType === "supervisi_adm_pembelajaran") return r.instrument_type === "administrasi";
                        if (reportType === "supervisi_adm_atp") return r.instrument_type === "atp";
                        if (reportType === "supervisi_adm_pelaksanaan") return r.instrument_type === "pelaksanaan";
                        return true;
                      }).length
                    } Dokumen)`}
              </option>
              {Array.from(
                new Map(
                  teacherSupervisions
                    .filter((r) => {
                      if (reportType === "supervisi_adm_pembelajaran") return r.instrument_type === "administrasi";
                      if (reportType === "supervisi_adm_atp") return r.instrument_type === "atp";
                      if (reportType === "supervisi_adm_pelaksanaan") return r.instrument_type === "pelaksanaan";
                      return true;
                    })
                    .map((r) => [r.teacher_id || r.teacher_name, r])
                ).values()
              ).map((item) => (
                <option key={item.teacher_id || item.teacher_name} value={item.teacher_id || item.teacher_name}>
                  {item.teacher_name} - {item.subject} ({item.class_name || "Kelas -"})
                </option>
              ))}
            </select>
          )}

          {reportType === "rekapitulasi_hasil_supervisi_akademik" && (
            <select
              value={selectedSupervisionTeacherId}
              onChange={(e) => setSelectedSupervisionTeacherId(e.target.value)}
              className="flex-1 sm:w-64 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg p-2 text-xs sm:text-sm outline-none focus:ring-2 focus:ring-rose-500 font-medium"
            >
              <option value="semua">
                Semua Guru (Cetak Rekapitulasi Lengkap - {academicSupervisionMasterRecapItems.length} Guru)
              </option>
              {academicSupervisionMasterRecapItems.map((item) => (
                <option key={item.teacher_id} value={item.teacher_id}>
                  {item.teacher_name} - {item.subject}
                </option>
              ))}
            </select>
          )}

          {!isSupervisionReport && (
            <button 
              onClick={handleExportExcel}
              disabled={exporting || loading}
              className="w-full sm:w-auto px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition shadow-sm disabled:opacity-50"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              <span>{exporting ? "Mengekspor..." : "Ekspor Excel (.xlsx)"}</span>
            </button>
          )}
          
          <button 
            onClick={handlePrint}
            disabled={loading}
            className="w-full sm:w-auto px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs sm:text-sm shadow-md shadow-rose-500/20 transition-all flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            <span>Cetak PDF</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-rose-200 border-t-rose-600"></div>
        </div>
      ) : (
        <div className="bg-white text-slate-900 rounded-2xl shadow-xl border border-slate-300 dark:border-slate-700 p-6 md:p-8 print:p-0 print:border-none print:shadow-none print:bg-transparent overflow-hidden print:overflow-visible space-y-4 print:space-y-3" id="printable-area">
          
          {/* KOP SURAT (Tampil di UI dan saat Print - kecuali untuk instrumen dan laporan supervisi resmi yang memiliki format tersendiri) */}
          {!["rpp_ppb", "analisis_rpp", "skor_telaah_rpp", "prinsip_pm", "pengalaman_belajar", "rekapitulasi_hasil_supervisi_akademik", "supervisi_perencanaan", "supervisi_pelaksanaan", "supervisi_evaluasi", "supervisi_adm_jadwal", "supervisi_adm_rekap", "supervisi_adm_pembelajaran", "supervisi_adm_atp", "supervisi_adm_pelaksanaan"].includes(reportType) && (
            <div className="flex flex-col items-center justify-center border-b-[2.5px] border-black pb-2 mb-3 relative print:pt-0 pt-2">
              <div className="absolute left-0 top-0 bottom-2 flex items-center justify-center pl-4 print:pl-0">
                 {appConfig?.school_logo_url && (
                  <img src={appConfig.school_logo_url} alt="Logo Sekolah" className="h-12 md:h-16 print:h-12 w-auto object-contain" />
                 )}
              </div>
              
              <h1 className="text-xs md:text-sm print:text-[10px] font-bold uppercase text-slate-800 print:text-black tracking-wider text-center">
                {reportType === "pengguna"
                  ? "DATA PENGGUNA"
                  : reportType === "analisis"
                  ? "ANALISIS PEMETAAN"
                  : reportType === "pemetaan"
                  ? "HASIL PEMETAAN"
                  : reportType === "refleksi"
                  ? "REFLEKSI DIRI"
                  : reportType === "aksi_nyata"
                  ? "RENCANA AKSI NYATA"
                  : "LAPORAN DOKUMEN"}
              </h1>

              <h2 className="text-lg md:text-2xl print:text-lg font-black uppercase text-slate-900 print:text-black my-0.5 text-center tracking-wide">
                {appConfig?.school_name || "SMA NEGERI 1 SUMBERASIH"}
              </h2>
              <p className="text-[10px] md:text-xs print:text-[8.5px] text-slate-700 print:text-black text-center">
                {appConfig?.school_address || "Jl. Raya Probolinggo - Surabaya KM. 08, Kec. Sumberasih, Kab. Probolinggo"}
              </p>
            </div>
          )}
          {/* ========================================================= */}
          {reportType === "pengguna" && (
            <div>
              <div className="px-8 py-4 print:py-2 print:px-4 border-b border-slate-200 print:border-black bg-slate-50 print:bg-white text-center">
                <h2 className="text-2xl font-black text-slate-900 print:text-black uppercase tracking-wider">
                  DATA PENGGUNA
                </h2>
              </div>
              <div className="p-6 print:p-4 bg-white overflow-x-auto print:overflow-visible">
                <table className="w-full text-left border-collapse print:text-[11px] text-sm">
                  <thead>
                    <tr className="bg-indigo-50/80 print:bg-slate-200/50 border-b-2 border-indigo-200 print:border-black">
                      <th className="p-3 font-bold text-slate-900 print:text-black">No</th>
                      <th className="p-3 font-bold text-slate-900 print:text-black">Nama</th>
                      {(userCategory === "semua" || userCategory === "guru" || userCategory === "tendik") && <th className="p-3 font-bold text-slate-900 print:text-black">NIP</th>}
                      {(userCategory === "semua" || userCategory === "siswa") && <th className="p-3 font-bold text-slate-900 print:text-black">NIS</th>}
                      {(userCategory === "semua" || userCategory === "guru" || userCategory === "tendik") && <th className="p-3 font-bold text-slate-900 print:text-black">Jabatan</th>}
                      {(userCategory === "semua" || userCategory === "siswa") && <th className="p-3 font-bold text-slate-900 print:text-black">Kelas</th>}
                      {userCategory === "semua" && <th className="p-3 font-bold text-slate-900 print:text-black">Role</th>}
                      <th className="p-3 font-bold text-slate-900 print:text-black">Status Ujian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 print:divide-slate-300">
                    {reportData.map((row, idx) => (
                      <tr key={row.user_id} className="hover:bg-slate-50 print:hover:bg-transparent">
                        <td className="p-3 text-slate-600 print:text-black">{idx + 1}</td>
                        <td className="p-3 font-bold text-slate-900 print:text-black">{row.name}</td>
                        {(userCategory === "semua" || userCategory === "guru" || userCategory === "tendik") && <td className="p-3 text-slate-600 print:text-black">{row.nip !== "-" ? row.nip : "-"}</td>}
                        {(userCategory === "semua" || userCategory === "siswa") && <td className="p-3 text-slate-600 print:text-black">{row.nis !== "-" ? row.nis : "-"}</td>}
                        {(userCategory === "semua" || userCategory === "guru" || userCategory === "tendik") && <td className="p-3 text-slate-600 print:text-black">{row.jabatan !== "-" ? row.jabatan : "-"}</td>}
                        {(userCategory === "semua" || userCategory === "siswa") && <td className="p-3 text-slate-600 print:text-black">{row.kelas !== "-" ? row.kelas : "-"}</td>}
                        {userCategory === "semua" && (
                          <td className="p-3 text-slate-600 print:text-black">
                            <span className="px-2 py-1 bg-slate-100 print:bg-transparent print:border print:border-black rounded text-[10px] uppercase font-bold">{row.role}</span>
                          </td>
                        )}
                        <td className="p-3 text-slate-600 print:text-black font-medium">{row.mindset && !row.mindset.startsWith("Belum") ? "Selesai" : "Belum"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}


          {/* ========================================================= */}
          {/* VIEW 2: DATA ANALISIS */}
          {/* ========================================================= */}
          {reportType === "analisis" && (
            <div>
              <div className="px-8 py-4 print:py-2 print:px-4 border-b border-slate-200 print:border-black bg-slate-50 print:bg-white text-center">
                <h2 className="text-2xl font-black text-slate-900 print:text-black uppercase tracking-wider">
                  ANALISA PEMETAAN POLA PIKIR
                </h2>
              </div>
              <div className="p-8 print:p-4 bg-white">
                
                <div className="grid grid-cols-2 gap-8 mb-8 border-b border-slate-200 pb-8 print:border-black">
                  <div className="space-y-4">
                    <div className="flex justify-between border-b border-dashed border-slate-200 print:border-slate-400 pb-2">
                      <span className="font-bold text-slate-700 print:text-black">Total Responden</span>
                      <span className="font-black text-indigo-600 print:text-black">{analysisStats.total} orang</span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-slate-200 print:border-slate-400 pb-2">
                      <span className="font-bold text-slate-700 print:text-black">Selesai (3 Paket)</span>
                      <span className="font-black text-emerald-600 print:text-black">{analysisStats.selesai} orang</span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-slate-200 print:border-slate-400 pb-2">
                      <span className="font-bold text-slate-700 print:text-black">Belum Mengerjakan</span>
                      <span className="font-black text-rose-600 print:text-black">{analysisStats.belum} orang</span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between border-b border-dashed border-slate-200 print:border-slate-400 pb-2">
                      <span className="font-bold text-slate-700 print:text-black">Growth Mindset</span>
                      <span className="font-black text-emerald-600 print:text-black">{analysisStats.growth} ({analysisStats.selesai ? ((analysisStats.growth/analysisStats.selesai)*100).toFixed(1) : 0}%)</span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-slate-200 print:border-slate-400 pb-2">
                      <span className="font-bold text-slate-700 print:text-black">Mixed Mindset</span>
                      <span className="font-black text-amber-600 print:text-black">{analysisStats.mixed} ({analysisStats.selesai ? ((analysisStats.mixed/analysisStats.selesai)*100).toFixed(1) : 0}%)</span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-slate-200 print:border-slate-400 pb-2">
                      <span className="font-bold text-slate-700 print:text-black">Fixed Mindset</span>
                      <span className="font-black text-rose-600 print:text-black">{analysisStats.fixed} ({analysisStats.selesai ? ((analysisStats.fixed/analysisStats.selesai)*100).toFixed(1) : 0}%)</span>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 print:bg-slate-100 p-8 rounded-2xl print:border print:border-black text-center mb-8 border border-slate-200">
                  <h3 className="text-lg font-bold text-slate-700 print:text-black mb-2">Indeks Growth Mindset Sekolah</h3>
                  <p className={`text-6xl font-black ${
                    schoolIndex >= 90 ? "text-emerald-500 print:text-black" :
                    schoolIndex >= 80 ? "text-blue-500 print:text-black" :
                    schoolIndex >= 70 ? "text-amber-500 print:text-black" : "text-rose-500 print:text-black"
                  }`}>
                    {schoolIndex.toFixed(1)}%
                  </p>
                  <p className="text-xl font-bold mt-4 text-slate-600 print:text-black uppercase tracking-widest">
                    {schoolIndex >= 90 ? "Sangat Baik" : schoolIndex >= 80 ? "Baik" : schoolIndex >= 70 ? "Cukup" : "Perlu Pembinaan"}
                  </p>
                </div>

                <h3 className="text-xl font-bold text-slate-900 print:text-black mb-4">Detail Status Pengisian</h3>
                <table className="w-full text-left border-collapse print:text-[11px] text-sm">
                  <thead>
                    <tr className="bg-indigo-50/80 print:bg-slate-200/50 border-b-2 border-indigo-200 print:border-black">
                      <th className="p-3 font-bold text-slate-900 print:text-black">No</th>
                      <th className="p-3 font-bold text-slate-900 print:text-black">Nama</th>
                      {userCategory === "semua" && <th className="p-3 font-bold text-slate-900 print:text-black">Role</th>}
                      <th className="p-3 font-bold text-slate-900 print:text-black">Hasil Analisis</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 print:divide-slate-300">
                    {reportData.map((row, idx) => (
                      <tr key={row.user_id} className="hover:bg-slate-50 print:hover:bg-transparent break-inside-avoid">
                        <td className="p-3 text-slate-600 print:text-black">{idx + 1}</td>
                        <td className="p-3 font-bold text-slate-900 print:text-black">{row.name}</td>
                        {userCategory === "semua" && <td className="p-3 text-slate-600 print:text-black">{row.role}</td>}
                        <td className="p-3 text-slate-600 print:text-black">
                          {row.mindset && !row.mindset.startsWith("Belum") ? (
                            <span className="font-bold text-emerald-600 print:text-black">{row.mindset} ({row.score.toFixed(1)}%)</span>
                          ) : (
                            <span className="text-slate-400 print:text-black">Belum Lengkap</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}


          {/* ========================================================= */}
          {/* VIEW 3: HASIL PEMETAAN */}
          {/* ========================================================= */}
          {reportType === "pemetaan" && (
            <div>
              <div className="px-8 py-4 print:py-1 print:px-4 border-b border-slate-200 print:border-black bg-slate-50 print:bg-white flex flex-wrap justify-between items-center gap-4">
                <h2 className="text-2xl print:text-base font-black text-slate-900 print:text-black uppercase tracking-wider">
                  HASIL PEMETAAN PROFIL POLA PIKIR
                </h2>
                <div className="text-xs font-bold text-indigo-600 print:text-black bg-indigo-50 print:bg-transparent px-3 py-1 rounded-lg border border-indigo-200 print:border-none">
                  {effectiveSelectedUserId === "semua" 
                    ? `Seluruh ${userCategory === "guru" ? "Guru" : userCategory === "tendik" ? "Tendik" : userCategory === "siswa" ? "Siswa" : "Warga Sekolah"} (${reportData.length} Pengguna)`
                    : `Hasil Pemetaan Individu`}
                </div>
              </div>
              <div className="p-8 print:p-0 print:pt-2 bg-white space-y-8 print:space-y-6">
                {effectiveSelectedUserId === "semua" ? (
                  reportData.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 print:text-black">
                      Tidak ada data pemetaan pengguna.
                    </div>
                  ) : (
                    reportData.map(u => renderUserPemetaanCard(u, false))
                  )
                ) : (
                  selectedUser ? (
                    renderUserPemetaanCard(selectedUser, true)
                  ) : (
                    <div className="p-8 text-center text-slate-500 print:text-black">
                      Pengguna tidak ditemukan.
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 4: REFLEKSI */}
          {/* ========================================================= */}
          {reportType === "refleksi" && (
            <div>
              <div className="px-8 py-4 print:py-1 print:px-4 border-b border-slate-200 print:border-black bg-slate-50 print:bg-white text-center">
                <h2 className="text-2xl print:text-base font-black text-slate-900 print:text-black uppercase tracking-wider">
                  DATA REFLEKSI DIRI
                </h2>
              </div>
              <div className="p-6 print:p-0 print:pt-2 bg-white">
                {effectiveSelectedUserId !== "semua" && selectedUser && (
                  <table className="w-full mb-6 print:mb-2 text-sm print:text-[10px] border border-slate-200 print:border-black">
                    <tbody>
                      <tr className="border-b border-slate-200 print:border-black">
                        <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">Nama Lengkap</td>
                        <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.name}</td>
                      </tr>
                      {selectedUser.role === "Siswa" ? (
                        <>
                          <tr className="border-b border-slate-200 print:border-black">
                            <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">NIS</td>
                            <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.nis !== "-" ? selectedUser.nis : "-"}</td>
                          </tr>
                          <tr className="border-b border-slate-200 print:border-black">
                            <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">Kelas</td>
                            <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.kelas !== "-" ? selectedUser.kelas : "-"}</td>
                          </tr>
                        </>
                      ) : (
                        <>
                          <tr className="border-b border-slate-200 print:border-black">
                            <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">NIP</td>
                            <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.nip !== "-" ? selectedUser.nip : "-"}</td>
                          </tr>
                          <tr className="border-b border-slate-200 print:border-black">
                            <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">Jabatan</td>
                            <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.jabatan !== "-" ? selectedUser.jabatan : "-"}</td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                )}
                <div className="space-y-6 print:space-y-2">
                  {filteredReflections.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 print:text-black">Belum ada jurnal refleksi.</div>
                  ) : (
                    filteredReflections.map((ref, idx) => (
                      <div key={ref.id} className="border border-slate-300 print:border-slate-400 rounded-lg p-5 print:p-2 mb-4 print:mb-1 break-inside-avoid bg-white">
                        {effectiveSelectedUserId === "semua" && (
                          <div className="flex justify-between items-start border-b border-slate-200 pb-3 print:pb-1 mb-3 print:mb-1">
                            <div>
                              <h3 className="font-bold text-lg print:text-[10px] text-slate-900 print:text-black">{idx + 1}. {ref.full_name}</h3>
                              <p className="text-sm print:text-[9px] text-slate-600 print:text-black">{ref.roleName} • Dimensi: {ref.weakest_dimension}</p>
                            </div>
                            <span className="text-xs print:text-[8px] text-slate-500 print:text-black font-medium">{formatDate(ref.created_at)}</span>
                          </div>
                        )}
                        {effectiveSelectedUserId !== "semua" && (
                          <div className="flex justify-between items-start border-b border-slate-200 pb-3 print:pb-1 mb-3 print:mb-1">
                            <span className="font-bold text-indigo-700 print:text-black print:text-[9px]">Dimensi Fokus: {ref.weakest_dimension}</span>
                            <span className="text-xs print:text-[8px] text-slate-500 print:text-black font-medium">{formatDate(ref.created_at)}</span>
                          </div>
                        )}
                        
                        <div className="space-y-3 print:space-y-1">
                          <div>
                            <p className="text-xs print:text-[8px] font-bold text-slate-500 print:text-black uppercase tracking-wider mb-1 print:mb-0">Cerita Tantangan:</p>
                            <p className="text-sm print:text-[9px] text-slate-800 print:text-black print:leading-tight">{ref.challenge_story}</p>
                          </div>
                          
                          {ref.headmaster_feedback && (
                            <div className="mt-3 print:mt-1 p-3 print:p-1 bg-indigo-50/50 print:bg-transparent print:border-l-4 print:border-black rounded border border-indigo-100">
                              <p className="text-xs print:text-[8px] font-bold text-indigo-800 print:text-black uppercase mb-1 print:mb-0">Umpan Balik Kepala Sekolah:</p>
                              <p className="text-sm print:text-[9px] text-slate-800 print:text-black print:leading-tight">"{ref.headmaster_feedback}"</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 5: AKSI NYATA */}
          {/* ========================================================= */}
          {reportType === "aksi_nyata" && (
            <div>
              <div className="px-8 py-4 print:py-1 print:px-4 border-b border-slate-200 print:border-black bg-slate-50 print:bg-white text-center">
                <h2 className="text-2xl print:text-base font-black text-slate-900 print:text-black uppercase tracking-wider">
                  DATA PENGEMBANGAN DIRI
                </h2>
              </div>
              <div className="p-6 print:p-0 print:pt-2 bg-white overflow-x-auto print:overflow-visible">
                {effectiveSelectedUserId !== "semua" && selectedUser && (
                  <table className="w-full mb-6 print:mb-2 text-sm print:text-[10px] border border-slate-200 print:border-black">
                    <tbody>
                      <tr className="border-b border-slate-200 print:border-black">
                        <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">Nama Lengkap</td>
                        <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.name}</td>
                      </tr>
                      {selectedUser.role === "Siswa" ? (
                        <>
                          <tr className="border-b border-slate-200 print:border-black">
                            <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">NIS</td>
                            <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.nis !== "-" ? selectedUser.nis : "-"}</td>
                          </tr>
                          <tr className="border-b border-slate-200 print:border-black">
                            <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">Kelas</td>
                            <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.kelas !== "-" ? selectedUser.kelas : "-"}</td>
                          </tr>
                        </>
                      ) : (
                        <>
                          <tr className="border-b border-slate-200 print:border-black">
                            <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">NIP</td>
                            <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.nip !== "-" ? selectedUser.nip : "-"}</td>
                          </tr>
                          <tr className="border-b border-slate-200 print:border-black">
                            <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">Jabatan</td>
                            <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.jabatan !== "-" ? selectedUser.jabatan : "-"}</td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                )}
                <div className="space-y-6 print:space-y-2">
                  {filteredActionPlans.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 print:text-black">Belum ada rencana aksi nyata.</div>
                  ) : (
                    <table className="w-full text-left border-collapse print:text-[9px] text-sm">
                      <thead>
                        <tr className="bg-indigo-50/80 print:bg-slate-200/50 border-b-2 border-indigo-200 print:border-black">
                          {effectiveSelectedUserId === "semua" && <th className="p-3 print:py-1 print:px-2 font-bold text-slate-900 print:text-black">Nama Guru</th>}
                          <th className="p-3 print:py-1 print:px-2 font-bold text-slate-900 print:text-black">Dimensi Fokus</th>
                          <th className="p-3 print:py-1 print:px-2 font-bold text-slate-900 print:text-black">Target Tindakan Spesifik</th>
                          <th className="p-3 print:py-1 print:px-2 font-bold text-slate-900 print:text-black">Status</th>
                          <th className="p-3 print:py-1 print:px-2 font-bold text-slate-900 print:text-black">Catatan Kepala Sekolah</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 print:divide-slate-300">
                        {filteredActionPlans.map((plan) => (
                          <tr key={plan.id} className="hover:bg-slate-50 print:hover:bg-transparent break-inside-avoid">
                            {effectiveSelectedUserId === "semua" && (
                              <td className="p-3 print:py-1 print:px-2 font-bold text-slate-900 print:text-black align-top min-w-[120px] print:min-w-0">
                                {plan.full_name}<br/>
                                <span className="text-[10px] print:text-[8px] font-normal text-slate-500 print:text-black">{formatDate(plan.created_at)}</span>
                              </td>
                            )}
                            <td className="p-3 print:py-1 print:px-2 text-slate-700 print:text-black align-top font-medium max-w-[150px] print:max-w-none">
                              {plan.target_dimension}
                              {effectiveSelectedUserId !== "semua" && (
                                <span className="block text-[10px] print:text-[8px] font-normal text-slate-500 print:text-black mt-1">{formatDate(plan.created_at)}</span>
                              )}
                            </td>
                            <td className="p-3 print:py-1 print:px-2 text-slate-700 print:text-black align-top">
                              {(() => {
                                const parseInd = (str: string) => {
                                  if (!str) return "-";
                                  const trimmed = str.trim();
                                  try {
                                    if (trimmed.startsWith("{")) {
                                      const obj = JSON.parse(trimmed);
                                      return obj.coaching_note && obj.coaching_note !== "-" ? obj.coaching_note : "-";
                                    }
                                  } catch (e) {}
                                  let clean = str;
                                  if (clean.includes('{"fixed_voice"')) {
                                    clean = clean.replace(/\{"fixed_voice":.*?"coaching_note":"/g, '').replace(/"\}$/g, '');
                                  }
                                  return clean || "-";
                                };
                                const cleanCoachingNote = parseInd(plan.success_indicator);
                                return (
                                  <>
                                    <span className="font-bold block mb-1 print:mb-0">Rencana Aksi:</span> {plan.specific_goal}
                                    {cleanCoachingNote !== "-" && (
                                      <>
                                        <span className="font-bold block mt-2 print:mt-1 mb-1 print:mb-0">Tanggapan Coaching:</span> {cleanCoachingNote}
                                      </>
                                    )}
                                    <span className="text-[10px] print:text-[8px] bg-slate-100 print:bg-transparent print:border print:border-black inline-block px-2 py-1 rounded mt-2 print:mt-1 font-bold">Waktu: {plan.timeframe}</span>
                                  </>
                                );
                              })()}
                            </td>
                            <td className="p-3 print:py-1 print:px-2 font-bold text-slate-700 print:text-black align-top min-w-[100px] print:min-w-0">
                              {plan.status}
                            </td>
                            <td className="p-3 print:py-1 print:px-2 text-slate-700 print:text-black align-top min-w-[150px] print:min-w-0 italic">
                              {plan.headmaster_feedback ? `"${plan.headmaster_feedback}"` : "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}

          
          {/* ========================================================= */}
          {/* 1. ANALISIS RPP / MODUL AJAR */}
          {/* ========================================================= */}
          {(reportType === "analisis_rpp" || reportType === "rpp_ppb") && (
            <div className="space-y-8">
              <div className="px-8 py-4 print:hidden border-b border-slate-200 bg-slate-50 dark:bg-slate-900/50 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-white">
                    1. Analisis RPP / Modul Ajar Terintegrasi PPB
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Format cetak telaah RPP/Modul Ajar dengan 10 butir aspek, bukti kalimat, dan catatan kritis supervisi.
                  </p>
                </div>
              </div>

              {lessonPlanAnalyses.length === 0 ? (
                <div className="p-12 text-center text-slate-500 border-2 border-dashed rounded-2xl">
                  Belum ada data telaah perencanaan pembelajaran (RPP) yang diserahkan oleh guru.
                </div>
              ) : (
                <div className="space-y-12">
                  {(selectedLessonPlanId === "semua"
                    ? lessonPlanAnalyses
                    : lessonPlanAnalyses.filter((a) => a.id === selectedLessonPlanId)
                  ).map((analysisItem, idx) => (
                    <div
                      key={analysisItem.id}
                      className={`${idx > 0 ? "break-before-page pt-8" : ""} bg-white`}
                    >
                      <LessonPlanPrintDocument
                        data={analysisItem}
                        headmasterSignature={headmasterSignature}
                        appConfig={appConfig}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* 2. SKOR TELAAH RPP */}
          {/* ========================================================= */}
          {reportType === "skor_telaah_rpp" && (
            <div className="space-y-8">
              <div className="px-8 py-4 print:hidden border-b border-slate-200 bg-slate-50 dark:bg-slate-900/50 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-white">
                    2. Skor Telaah Perencanaan Pembelajaran (11 Aspek Supervisi)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Format cetak skor penilaian dan catatan telaah RPP/Modul Ajar (Format Landscape).
                  </p>
                </div>
              </div>

              {lessonPlanAnalyses.length === 0 ? (
                <div className="p-12 text-center text-slate-500 border-2 border-dashed rounded-2xl">
                  Belum ada data skor telaah RPP yang tersedia.
                </div>
              ) : (
                <div className="space-y-12">
                  {(selectedLessonPlanId === "semua"
                    ? lessonPlanAnalyses
                    : lessonPlanAnalyses.filter((a) => a.id === selectedLessonPlanId)
                  ).map((analysisItem, idx) => (
                    <div
                      key={analysisItem.id}
                      className={`${idx > 0 ? "break-before-page pt-8" : ""} bg-white`}
                    >
                      <LessonPlanLandscapePrintDocument
                        data={analysisItem}
                        headmasterSignature={headmasterSignature}
                        appConfig={appConfig}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* 3. PRINSIP PEMBELAJARAN MENDALAM */}
          {/* ========================================================= */}
          {reportType === "prinsip_pm" && (
            <div className="space-y-8">
              <div className="px-8 py-4 print:hidden border-b border-slate-200 bg-slate-50 dark:bg-slate-900/50 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-white">
                    3. Observasi Kelas: Prinsip Pembelajaran Mendalam
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Instrumen pengamatan aspek Berkesadaran, Bermakna, dan Menggembirakan beserta catatan tindakan & perkataan.
                  </p>
                </div>
              </div>

              {classroomObservations.length === 0 ? (
                <div className="p-12 text-center text-slate-500 border-2 border-dashed rounded-2xl">
                  Belum ada data observasi prinsip pembelajaran mendalam yang tersimpan.
                </div>
              ) : (
                <div className="space-y-12">
                  {(selectedObservationId === "semua"
                    ? classroomObservations
                    : classroomObservations.filter((o) => o.id === selectedObservationId)
                  ).map((obsItem, idx) => (
                    <div
                      key={obsItem.id}
                      className={`${idx > 0 ? "break-before-page pt-8" : ""} bg-white`}
                    >
                      <DeepLearningPrinciplesPrintDocument
                        data={obsItem}
                        headmasterSignature={headmasterSignature}
                        appConfig={appConfig}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* 4. PENGALAMAN BELAJAR */}
          {/* ========================================================= */}
          {reportType === "pengalaman_belajar" && (
            <div className="space-y-8">
              <div className="px-8 py-4 print:hidden border-b border-slate-200 bg-slate-50 dark:bg-slate-900/50 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-white">
                    4. Observasi Kelas: Pengalaman Belajar Deep Learning
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Instrumen pengamatan tahap Memahami, Mengaplikasi, dan Merefleksi pada proses pembelajaran di kelas.
                  </p>
                </div>
              </div>

              {classroomObservations.length === 0 ? (
                <div className="p-12 text-center text-slate-500 border-2 border-dashed rounded-2xl">
                  Belum ada data observasi pengalaman belajar yang tersimpan.
                </div>
              ) : (
                <div className="space-y-12">
                  {(selectedObservationId === "semua"
                    ? classroomObservations
                    : classroomObservations.filter((o) => o.id === selectedObservationId)
                  ).map((obsItem, idx) => (
                    <div
                      key={obsItem.id}
                      className={`${idx > 0 ? "break-before-page pt-8" : ""} bg-white`}
                    >
                      <DeepLearningExperiencePrintDocument
                        data={obsItem}
                        headmasterSignature={headmasterSignature}
                        appConfig={appConfig}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* REKAPITULASI HASIL SUPERVISI AKADEMIK                     */}
          {/* ========================================================= */}
          {reportType === "rekapitulasi_hasil_supervisi_akademik" && (
            <div className="space-y-6">
              <div className="px-6 py-3 print:hidden border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-white flex items-center gap-2">
                    <span className="p-1.5 bg-rose-100 text-rose-700 rounded-lg text-sm">⭐</span>
                    <span>Rekapitulasi Hasil Supervisi Akademik</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Integrasi komprehensif hasil Supervisi Administrasi Guru dan Supervisi Akademik (10 kolom kedinasan resmi sesuai berkas acuan).
                  </p>
                </div>
              </div>

              <AcademicSupervisionMasterRecapPrintDocument
                items={academicSupervisionMasterRecapItems}
                appConfig={appConfig}
                academicYear={academicYear}
                semester={semester}
                filterTeacherId={selectedSupervisionTeacherId}
                headmasterSignature={headmasterSignature}
              />
            </div>
          )}

          {/* ========================================================= */}
          {/* 5. LAPORAN PERENCANAAN SUPERVISI AKADEMIK */}
          {/* ========================================================= */}
          {reportType === "supervisi_perencanaan" && (
            <div className="space-y-6">
              <div className="px-6 py-3 print:hidden border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-white flex items-center gap-2">
                    <span className="p-1.5 bg-rose-100 text-rose-700 rounded-lg text-sm">📋</span>
                    <span>1. Laporan Perencanaan Supervisi Akademik</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Format resmi program perencanaan supervisi sekolah, latar belakang, tujuan, ruang lingkup, matriks program guru (Tabel F), dan pengesahan.
                  </p>
                </div>
              </div>

              <AcademicPlanningReportPrint
                items={planningReportItems}
                academicYear={academicYear}
                semester={semester}
                appConfig={appConfig}
                paperOrientation={supervisionOrientation}
              />
            </div>
          )}

          {/* ========================================================= */}
          {/* 6. LAPORAN PELAKSANAAN SUPERVISI AKADEMIK */}
          {/* ========================================================= */}
          {reportType === "supervisi_pelaksanaan" && (
            <div className="space-y-6">
              <div className="px-6 py-3 print:hidden border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-white flex items-center gap-2">
                    <span className="p-1.5 bg-rose-100 text-rose-700 rounded-lg text-sm">📋</span>
                    <span>2. Laporan Pelaksanaan Supervisi Akademik</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Format resmi pelaksanaan supervisi sekolah, Jadwal Pelaksanaan (Tabel E), Hasil Supervisi Pra, Observasi, &amp; Pasca (Tabel F), serta pengesahan.
                  </p>
                </div>
              </div>

              <AcademicImplementationReportPrint
                scheduleItems={implementationScheduleItems}
                resultItems={implementationResultItems}
                academicYear={academicYear}
                semester={semester}
                appConfig={appConfig}
                paperOrientation={supervisionOrientation}
              />
            </div>
          )}

          {/* ========================================================= */}
          {/* 7. LAPORAN EVALUASI SUPERVISI AKADEMIK */}
          {/* ========================================================= */}
          {reportType === "supervisi_evaluasi" && (
            <div className="space-y-6">
              <div className="px-6 py-3 print:hidden border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-white flex items-center gap-2">
                    <span className="p-1.5 bg-rose-100 text-rose-700 rounded-lg text-sm">📋</span>
                    <span>3. Laporan Evaluasi Supervisi Akademik</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Format resmi evaluasi supervisi sekolah, Evaluasi, Refleksi Akar Masalah, RTL &amp; Peran KS (Tabel F), simpulan, serta pengesahan.
                  </p>
                </div>
              </div>

              <AcademicEvaluationReportPrint
                items={evaluationReportItems}
                academicYear={academicYear}
                semester={semester}
                appConfig={appConfig}
                paperOrientation={supervisionOrientation}
              />
            </div>
          )}

          {/* ========================================================= */}
          {/* JADWAL SUPERVISI ADMINISTRASI GURU (JULI 2026)             */}
          {/* ========================================================= */}
          {reportType === "supervisi_adm_jadwal" && (
            <div className="space-y-6">
              <div className="px-6 py-3 print:hidden border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-white flex items-center gap-2">
                    <span className="p-1.5 bg-teal-100 text-teal-700 rounded-lg text-sm">📅</span>
                    <span>Jadwal Supervisi Administrasi Guru Semester Ganjil TP 2026/2027</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Jadwal resmi 17 guru mata pelajaran (15 s/d 28 Juli 2026, bebas benturan jam/ruang, hari kerja Senin s/d Jumat).
                  </p>
                </div>
              </div>

              <TeacherAdminSupervisionSchedulePrintDocument
                schedules={OFFICIAL_TEACHER_ADMIN_SCHEDULES}
                appConfig={appConfig}
                headmasterSignature={headmasterSignature}
              />
            </div>
          )}

          {/* ========================================================= */}
          {/* 8. SUPERVISI ADMINISTRASI GURU: REKAPITULASI */}
          {/* ========================================================= */}
          {reportType === "supervisi_adm_rekap" && (
            <div className="space-y-6">
              <div className="px-6 py-3 print:hidden border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-white flex items-center gap-2">
                    <span className="p-1.5 bg-teal-100 text-teal-700 rounded-lg text-sm">📊</span>
                    <span>Rekapitulasi Hasil Supervisi Akademik</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Laporan komprehensif ketercapaian supervisi akademik seluruh guru (10 kolom kedinasan resmi tanpa nilai 100, skala 1-100, terintegrasi skor telaah RPP).
                  </p>
                </div>
              </div>

              <TeacherAdminSupervisionRecapPrintDocument
                records={teacherSupervisions}
                appConfig={appConfig}
                academicYear={academicYear}
                semester={semester}
                filterTeacherId={selectedSupervisionTeacherId}
                headmasterSignature={headmasterSignature}
                lessonPlanAnalyses={lessonPlanAnalyses}
                classroomObservations={classroomObservations}
              />
            </div>
          )}

          {/* ========================================================= */}
          {/* 9. SUPERVISI ADMINISTRASI PEMBELAJARAN */}
          {/* ========================================================= */}
          {reportType === "supervisi_adm_pembelajaran" && (
            <div className="space-y-6">
              <div className="px-6 py-3 print:hidden border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-white flex items-center gap-2">
                    <span className="p-1.5 bg-teal-100 text-teal-700 rounded-lg text-sm">📁</span>
                    <span>1. Instrumen Supervisi Administrasi Pembelajaran</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Evaluasi 12 komponen administrasi guru (Prota, Promes, ATP, Modul Ajar, Nilai, Presensi, KKTP, Buku Guru/Siswa).
                  </p>
                </div>
              </div>

              {selectedSupervisionTeacherId === "semua" ? (
                <div className="space-y-8 print:space-y-0">
                  {teacherSupervisions.filter((r) => r.instrument_type === "administrasi").length === 0 ? (
                    <div className="p-8 text-center text-slate-400 italic">
                      Belum ada data supervisi Administrasi Pembelajaran.
                    </div>
                  ) : (
                    teacherSupervisions
                      .filter((r) => r.instrument_type === "administrasi")
                      .map((rec, i) => (
                        <div key={rec.id} className={i > 0 ? "break-before-page pt-6 print:pt-0" : ""}>
                          <TeacherAdminSupervisionPrintDocument
                            record={rec}
                            appConfig={appConfig}
                            headmasterSignature={headmasterSignature}
                          />
                        </div>
                      ))
                  )}
                </div>
              ) : (
                <div>
                  {teacherSupervisions.filter(
                    (r) =>
                      (r.teacher_id || r.teacher_name) === selectedSupervisionTeacherId &&
                      r.instrument_type === "administrasi"
                  ).length === 0 ? (
                    <div className="p-8 text-center text-slate-400 italic">
                      Guru ini belum memiliki data penilaian Administrasi Pembelajaran.
                    </div>
                  ) : (
                    <TeacherAdminSupervisionPrintDocument
                      record={teacherSupervisions.find(
                        (r) =>
                          (r.teacher_id || r.teacher_name) === selectedSupervisionTeacherId &&
                          r.instrument_type === "administrasi"
                      )}
                      appConfig={appConfig}
                      headmasterSignature={headmasterSignature}
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* 10. SUPERVISI PENELAAHAN ATP */}
          {/* ========================================================= */}
          {reportType === "supervisi_adm_atp" && (
            <div className="space-y-6">
              <div className="px-6 py-3 print:hidden border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-white flex items-center gap-2">
                    <span className="p-1.5 bg-teal-100 text-teal-700 rounded-lg text-sm">📑</span>
                    <span>2. Instrumen Supervisi Penelaahan Alur Tujuan Pembelajaran (ATP)</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Evaluasi 12 indikator telaah ATP (Identitas, Peta Kompetensi, Komponen ATP, dan Kriteria Alur).
                  </p>
                </div>
              </div>

              {selectedSupervisionTeacherId === "semua" ? (
                <div className="space-y-8 print:space-y-0">
                  {teacherSupervisions.filter((r) => r.instrument_type === "atp").length === 0 ? (
                    <div className="p-8 text-center text-slate-400 italic">
                      Belum ada data supervisi Penelaahan ATP.
                    </div>
                  ) : (
                    teacherSupervisions
                      .filter((r) => r.instrument_type === "atp")
                      .map((rec, i) => (
                        <div key={rec.id} className={i > 0 ? "break-before-page pt-6 print:pt-0" : ""}>
                          <TeacherAdminSupervisionPrintDocument
                            record={rec}
                            appConfig={appConfig}
                            headmasterSignature={headmasterSignature}
                          />
                        </div>
                      ))
                  )}
                </div>
              ) : (
                <div>
                  {teacherSupervisions.filter(
                    (r) =>
                      (r.teacher_id || r.teacher_name) === selectedSupervisionTeacherId &&
                      r.instrument_type === "atp"
                  ).length === 0 ? (
                    <div className="p-8 text-center text-slate-400 italic">
                      Guru ini belum memiliki data penilaian Penelaahan ATP.
                    </div>
                  ) : (
                    <TeacherAdminSupervisionPrintDocument
                      record={teacherSupervisions.find(
                        (r) =>
                          (r.teacher_id || r.teacher_name) === selectedSupervisionTeacherId &&
                          r.instrument_type === "atp"
                      )}
                      appConfig={appConfig}
                      headmasterSignature={headmasterSignature}
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* 11. SUPERVISI PELAKSANAAN PEMBELAJARAN */}
          {/* ========================================================= */}
          {reportType === "supervisi_adm_pelaksanaan" && (
            <div className="space-y-6">
              <div className="px-6 py-3 print:hidden border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-white flex items-center gap-2">
                    <span className="p-1.5 bg-teal-100 text-teal-700 rounded-lg text-sm">🏫</span>
                    <span>3. Instrumen Supervisi Pelaksanaan Pembelajaran</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Evaluasi 13 indikator kelas (Kegiatan Pendahuluan &amp; Kegiatan Inti).
                  </p>
                </div>
              </div>

              {selectedSupervisionTeacherId === "semua" ? (
                <div className="space-y-8 print:space-y-0">
                  {teacherSupervisions.filter((r) => r.instrument_type === "pelaksanaan").length === 0 ? (
                    <div className="p-8 text-center text-slate-400 italic">
                      Belum ada data supervisi Pelaksanaan Pembelajaran.
                    </div>
                  ) : (
                    teacherSupervisions
                      .filter((r) => r.instrument_type === "pelaksanaan")
                      .map((rec, i) => (
                        <div key={rec.id} className={i > 0 ? "break-before-page pt-6 print:pt-0" : ""}>
                          <TeacherAdminSupervisionPrintDocument
                            record={rec}
                            appConfig={appConfig}
                            headmasterSignature={headmasterSignature}
                          />
                        </div>
                      ))
                  )}
                </div>
              ) : (
                <div>
                  {teacherSupervisions.filter(
                    (r) =>
                      (r.teacher_id || r.teacher_name) === selectedSupervisionTeacherId &&
                      r.instrument_type === "pelaksanaan"
                  ).length === 0 ? (
                    <div className="p-8 text-center text-slate-400 italic">
                      Guru ini belum memiliki data penilaian Pelaksanaan Pembelajaran.
                    </div>
                  ) : (
                    <TeacherAdminSupervisionPrintDocument
                      record={teacherSupervisions.find(
                        (r) =>
                          (r.teacher_id || r.teacher_name) === selectedSupervisionTeacherId &&
                          r.instrument_type === "pelaksanaan"
                      )}
                      appConfig={appConfig}
                      headmasterSignature={headmasterSignature}
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {/* Footer Tanda Tangan (Hanya terlihat saat print untuk laporan umum/pemetaan) */}
          {!["rpp_ppb", "analisis_rpp", "skor_telaah_rpp", "prinsip_pm", "pengalaman_belajar", "rekapitulasi_hasil_supervisi_akademik", "supervisi_perencanaan", "supervisi_pelaksanaan", "supervisi_evaluasi", "supervisi_adm_jadwal", "supervisi_adm_rekap", "supervisi_adm_pembelajaran", "supervisi_adm_atp", "supervisi_adm_pelaksanaan"].includes(reportType) && (
            <div className="hidden print:flex justify-end pt-16 pb-8 pr-16 break-inside-avoid">
              <div className="text-left print:text-black relative">
                <p className={headmasterSignature ? "mb-2" : "mb-24"}>Mengetahui,<br/>Kepala Sekolah</p>
                
                {headmasterSignature && (
                  <div className="my-2 h-[80px] w-[160px] relative flex items-center justify-start">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img 
                      src={headmasterSignature} 
                      alt="Tanda Tangan Kepala Sekolah" 
                      className="max-h-full max-w-full object-contain mix-blend-multiply" 
                    />
                  </div>
                )}
                <p className="font-bold underline">{appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd"}</p>
                <p className="font-bold mt-1">NIP. {appConfig?.headmaster_nip || "19770214 201001 1 013"}</p>
              </div>
            </div>
          )}

        </div>
      )}

      {/* Global Print Styles */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          @page {
            size: ${
              reportType === "rekapitulasi_hasil_supervisi_akademik" ||
              reportType === "skor_telaah_rpp" ||
              reportType === "supervisi_adm_rekap" ||
              reportType === "supervisi_adm_jadwal" ||
              (isSupervisionReport && supervisionOrientation === "landscape")
                ? "A4 landscape"
                : "A4 portrait"
            };
            margin: ${
              reportType === "rekapitulasi_hasil_supervisi_akademik" ||
              reportType === "skor_telaah_rpp" ||
              reportType === "supervisi_adm_rekap" ||
              reportType === "supervisi_adm_jadwal"
                ? "10mm 12mm 10mm 12mm"
                : "12mm 15mm 15mm 15mm"
            };
          }
          body * {
            visibility: hidden;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #printable-area, #printable-area * {
            visibility: visible;
          }
          #printable-area {
            position: static;
            width: 100%;
            margin: 0;
            padding: 0;
          }
          aside, nav { display: none !important; }
          .break-inside-avoid {
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .break-before-page {
            break-before: page;
            page-break-before: always;
          }
        }
      `}} />
    </div>
  );
}
