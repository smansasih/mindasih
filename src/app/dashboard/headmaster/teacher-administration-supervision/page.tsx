"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useProfile } from "@/providers/ProfileProvider";
import { supabase } from "@/lib/supabase";
import {
  TeacherAdminSupervisionRecord,
  TeacherAdminSupervisionType,
  ADMINISTRATION_SUPERVISION_ITEMS,
  ATP_SUPERVISION_ITEMS,
  LEARNING_EXECUTION_ITEMS,
  calculateSupervisionScore,
  SupervisionItemDef,
  OFFICIAL_TEACHERS_REFERENCE,
  OfficialTeacherReference,
  TeacherAdminSupervisionScheduleItem,
  OFFICIAL_TEACHER_ADMIN_SCHEDULES,
} from "@/types/teacher-administration-supervision";
import TeacherAdminSupervisionPrintDocument from "@/components/instruments/TeacherAdminSupervisionPrintDocument";
import TeacherAdminSupervisionRecapPrintDocument, {
  groupSupervisionByTeacher,
} from "@/components/instruments/TeacherAdminSupervisionRecapPrintDocument";
import TeacherAdminSupervisionSchedulePrintDocument from "@/components/instruments/TeacherAdminSupervisionSchedulePrintDocument";
import {
  exportTeacherAdminSupervisionToExcel,
  exportTeacherAdminScheduleToExcel,
} from "@/lib/excel-export";
import { setDocumentPrintTitle, formatPersonNameWithTitle } from "@/lib/print-helpers";
import { getAdminHeadmasterSignature } from "@/lib/documentSignature";
import {
  generateSupervisionFormData,
  generateBatchSupervisionRecords,
  SupervisionAutoFillPreset,
} from "@/lib/supervision-auto-generator";

const DEFAULT_SUBJECTS = [
  "Pendidikan Agama & Budi Pekerti",
  "Pendidikan Pancasila",
  "Bahasa Indonesia",
  "Matematika",
  "Sejarah",
  "Bahasa Inggris",
  "Seni Budaya",
  "Penjaskes (PJOK)",
  "Informatika",
  "Biologi",
  "Fisika",
  "Kimia",
  "Ekonomi",
  "Geografi",
  "Sosiologi",
  "Prakarya & Kewirausahaan (PKWU)",
  "Bimbingan & Konseling (BK)",
  "Muatan Lokal / Bahasa Jawa",
];

export default function TeacherAdministrationSupervisionPage() {
  const { profile, isHeadmaster, isSuperAdmin, loading: profileLoading } = useProfile();

  // Active Tab
  const [activeTab, setActiveTab] = useState<TeacherAdminSupervisionType | "recap" | "jadwal">("administrasi");

  // Data State
  const [records, setRecords] = useState<TeacherAdminSupervisionRecord[]>([]);
  const [schedules, setSchedules] = useState<TeacherAdminSupervisionScheduleItem[]>(OFFICIAL_TEACHER_ADMIN_SCHEDULES);
  const [scheduleSearchQuery, setScheduleSearchQuery] = useState("");
  const [selectedScheduleDay, setSelectedScheduleDay] = useState("semua");
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [appConfig, setAppConfig] = useState<any>(null);

  // Teacher Profiles for dropdown selection — seeded with OFFICIAL_TEACHERS_REFERENCE
  const [teachersList, setTeachersList] = useState<OfficialTeacherReference[]>(OFFICIAL_TEACHERS_REFERENCE);
  const [subjectOptions, setSubjectOptions] = useState<string[]>(DEFAULT_SUBJECTS);

  // Modal Input / Edit State
  const [inputModalOpen, setInputModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TeacherAdminSupervisionRecord | null>(null);
  const [targetInstrumentType, setTargetInstrumentType] = useState<TeacherAdminSupervisionType>("administrasi");

  // Form Fields
  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [formTeacherName, setFormTeacherName] = useState("");
  const [formTeacherNip, setFormTeacherNip] = useState("");
  const [formSubject, setFormSubject] = useState("");
  const [formClassName, setFormClassName] = useState("X");
  const [formTeachingHours, setFormTeachingHours] = useState("");
  const [formTopic, setFormTopic] = useState("");
  const [formDate, setFormDate] = useState(new Date().toISOString().split("T")[0]);
  const [formScores, setFormScores] = useState<Record<number, number>>({});
  const [formNotesPerItem, setFormNotesPerItem] = useState<Record<number, string>>({});
  const [formGeneralNotes, setFormGeneralNotes] = useState("");
  const [formFollowUp, setFormFollowUp] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Batch Auto-Fill Modal State
  const [autoFillModalOpen, setAutoFillModalOpen] = useState(false);
  const [autoFillSelectedTypes, setAutoFillSelectedTypes] = useState<TeacherAdminSupervisionType[]>([
    "administrasi",
    "atp",
    "pelaksanaan",
  ]);
  const [autoFillOnlyMissing, setAutoFillOnlyMissing] = useState(true);
  const [autoFillPreset, setAutoFillPreset] = useState<SupervisionAutoFillPreset>("sangat_baik");
  const [isAutoGenerating, setIsAutoGenerating] = useState(false);

  // Print Modal State
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printMode, setPrintMode] = useState<"single" | "blank" | "recap" | "schedule">("single");
  const [printRecord, setPrintRecord] = useState<TeacherAdminSupervisionRecord | null>(null);
  const [printIsBlank, setPrintIsBlank] = useState(false);
  const [blankInstrumentType, setBlankInstrumentType] = useState<TeacherAdminSupervisionType>("administrasi");
  const [printFilterTeacherId, setPrintFilterTeacherId] = useState<string>("semua");
  const [headmasterSignature, setHeadmasterSignature] = useState<string | null>(null);

  // Fetch App Config & Headmaster Signature
  useEffect(() => {
    async function loadInitial() {
      try {
        const { data: configData } = await supabase.from("app_config").select("*").eq("id", 1).maybeSingle();
        if (configData) {
          setAppConfig(configData);
          const sig = await getAdminHeadmasterSignature(configData.school_id);
          if (sig) setHeadmasterSignature(sig);
        }
      } catch (err) {
        console.warn("Failed to load initial config:", err);
      }
    }
    loadInitial();
  }, []);

  // Fetch Supervision Records and Database Teachers via Server API
  async function loadRecords() {
    try {
      setLoading(true);
      const res = await fetch("/api/headmaster/teacher-administration-supervision");
      const json = await res.json();
      if (json.success) {
        if (Array.isArray(json.data)) {
          setRecords(json.data);
        }
        if (Array.isArray(json.teachers) && json.teachers.length > 0) {
          setTeachersList(json.teachers);

          // Extract additional subjects
          const foundSubjects = new Set<string>(DEFAULT_SUBJECTS);
          for (const t of json.teachers) {
            if (t.subject) foundSubjects.add(t.subject);
          }
          setSubjectOptions(Array.from(foundSubjects));
        }
      }
    } catch (err) {
      console.error("Failed to load supervision records:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isHeadmaster || isSuperAdmin) {
      loadRecords();
    }
  }, [isHeadmaster, isSuperAdmin]);

  // Open Create Modal
  const handleOpenCreateModal = (type: TeacherAdminSupervisionType) => {
    setTargetInstrumentType(type);
    setEditingRecord(null);
    setSelectedTeacherId("");
    setFormTeacherName("");
    setFormTeacherNip("");
    setFormSubject("");
    setFormClassName("X");
    setFormTeachingHours("24 Jam Tatap Muka");
    setFormTopic("");
    setFormDate(new Date().toISOString().split("T")[0]);
    setFormScores({});
    setFormNotesPerItem({});
    setFormGeneralNotes("");
    setFormFollowUp("");
    setInputModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (rec: TeacherAdminSupervisionRecord) => {
    setEditingRecord(rec);
    setTargetInstrumentType(rec.instrument_type);
    setSelectedTeacherId(rec.teacher_id || rec.teacher_name || "");
    setFormTeacherName(rec.teacher_name);
    setFormTeacherNip(rec.teacher_nip);
    setFormSubject(rec.subject);
    setFormClassName(rec.class_name);
    setFormTeachingHours(rec.teaching_hours || "");
    setFormTopic(rec.topic || "");
    setFormDate(rec.supervision_date);
    setFormScores(rec.scores || {});
    setFormNotesPerItem(rec.notes_per_item || {});
    setFormGeneralNotes(rec.general_notes || "");
    setFormFollowUp(rec.follow_up || "");
    setInputModalOpen(true);
  };

  // Handle Teacher Select Dropdown - Auto fills NIP, Mapel, Class, and Teaching Hours
  const handleSelectTeacher = (teacherVal: string) => {
    setSelectedTeacherId(teacherVal);
    const found = teachersList.find(
      (t) => (t.id && t.id === teacherVal) || t.full_name === teacherVal
    );
    if (found) {
      setFormTeacherName(found.full_name);
      setFormTeacherNip(found.employee_number || "");
      const subj = found.subject || (found.positions?.name ? found.positions.name.replace(/^Guru\s+/i, "").trim() : "");
      if (subj) {
        setFormSubject(subj);
      }
      if (found.teaching_hours) {
        setFormTeachingHours(found.teaching_hours);
      }
      if (found.class_name) {
        setFormClassName(found.class_name);
      } else if (!formClassName) {
        setFormClassName("X");
      }
    }
  };

  // Score Click Handler
  const handleSetScore = (itemNo: number, scoreVal: number) => {
    setFormScores((prev) => ({
      ...prev,
      [itemNo]: scoreVal,
    }));
  };

  // Item Note Change Handler
  const handleSetItemNote = (itemNo: number, noteVal: string) => {
    setFormNotesPerItem((prev) => ({
      ...prev,
      [itemNo]: noteVal,
    }));
  };

  // Live Score Calculation
  const liveScore = useMemo(() => {
    return calculateSupervisionScore(targetInstrumentType, formScores);
  }, [targetInstrumentType, formScores]);

  // Submit Handler
  const handleSaveSupervision = async () => {
    if (!formTeacherName.trim()) {
      alert("Silakan pilih atau masukkan Nama Guru.");
      return;
    }
    if (!formSubject.trim()) {
      alert("Silakan pilih atau masukkan Mata Pelajaran.");
      return;
    }

    setIsSubmitting(true);
    try {
      const matchedTeacher = teachersList.find(
        (t) => (t.id && t.id === selectedTeacherId) || t.full_name === selectedTeacherId || t.full_name === formTeacherName
      );
      const payload = {
        id: editingRecord?.id,
        instrument_type: targetInstrumentType,
        teacher_id: matchedTeacher?.id || selectedTeacherId || undefined,
        teacher_name: formTeacherName,
        teacher_nip: formTeacherNip,
        subject: formSubject,
        class_name: formClassName,
        teaching_hours: formTeachingHours,
        topic: formTopic,
        supervision_date: formDate,
        scores: formScores,
        notes_per_item: formNotesPerItem,
        general_notes: formGeneralNotes,
        follow_up: formFollowUp,
        supervisor_name: (appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd").replace(/MUHLAS FAUZI/g, "Muhlas Fauzi"),
        supervisor_nip: appConfig?.headmaster_nip || "19770214 201001 1 013",
      };

      const res = await fetch("/api/headmaster/teacher-administration-supervision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (json.success) {
        alert(editingRecord ? "Perubahan data supervisi berhasil disimpan." : "Supervisi baru berhasil disimpan.");
        setInputModalOpen(false);
        await loadRecords();
      } else {
        alert("Gagal menyimpan data: " + json.message);
      }
    } catch (err: any) {
      alert("Terjadi kesalahan: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Handler
  const handleDeleteRecord = async (rec: TeacherAdminSupervisionRecord) => {
    if (!confirm(`Hapus data supervisi untuk ${rec.teacher_name} (${rec.subject})? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/headmaster/teacher-administration-supervision?id=${rec.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        setRecords((prev) => prev.filter((r) => r.id !== rec.id));
      } else {
        alert("Gagal menghapus: " + json.message);
      }
    } catch (err: any) {
      alert("Error: " + err.message);
    }
  };

  // Print Handlers
  const handleOpenPrintRecord = (rec: TeacherAdminSupervisionRecord) => {
    setPrintRecord(rec);
    setPrintMode("single");
    setPrintIsBlank(false);
    setPrintModalOpen(true);
  };

  const handleOpenPrintBlank = (type: TeacherAdminSupervisionType) => {
    setBlankInstrumentType(type);
    setPrintRecord(null);
    setPrintMode("blank");
    setPrintIsBlank(true);
    setPrintModalOpen(true);
  };

  const handleOpenPrintRecap = (teacherId: string = "semua") => {
    setPrintMode("recap");
    setPrintFilterTeacherId(teacherId);
    setPrintRecord(null);
    setPrintIsBlank(false);
    setPrintModalOpen(true);
  };

  const handleOpenPrintSchedule = () => {
    setPrintMode("schedule");
    setPrintRecord(null);
    setPrintIsBlank(false);
    setPrintModalOpen(true);
  };

  // Single Teacher Form Auto-Fill Handler
  const handleApplySingleAutoFill = (preset: SupervisionAutoFillPreset) => {
    if (!formTeacherName.trim()) {
      alert("Silakan pilih atau masukkan nama guru terlebih dahulu.");
      return;
    }

    const autoData = generateSupervisionFormData({
      instrumentType: targetInstrumentType,
      teacherName: formTeacherName,
      subject: formSubject,
      preset,
    });

    setFormScores(autoData.scores);
    setFormNotesPerItem(autoData.notes_per_item);
    setFormGeneralNotes(autoData.general_notes);
    setFormFollowUp(autoData.follow_up);
    if (autoData.topic) setFormTopic(autoData.topic);
    if (autoData.teaching_hours && !formTeachingHours) setFormTeachingHours(autoData.teaching_hours);
  };

  // Batch Auto-Fill Execution Handler for all 17 teachers
  const handleExecuteBatchAutoFill = async () => {
    if (autoFillSelectedTypes.length === 0) {
      alert("Silakan pilih minimal satu jenis instrumen supervisi.");
      return;
    }

    try {
      setIsAutoGenerating(true);
      const supervisorName = (appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd").replace(/MUHLAS FAUZI/g, "Muhlas Fauzi");
      const supervisorNip = appConfig?.headmaster_nip || "19770214 201001 1 013";

      const generated = generateBatchSupervisionRecords({
        instrumentTypes: autoFillSelectedTypes,
        preset: autoFillPreset,
        onlyMissing: autoFillOnlyMissing,
        existingRecords: records,
        supervisorName,
        supervisorNip,
      });

      if (generated.length === 0) {
        alert(
          "Seluruh 17 guru sudah memiliki data penilaian pada instrumen terpilih. Jika Anda ingin memperbarui atau menimpa draf data, pilih opsi 'Perbarui / Buat Ulang Seluruh 17 Guru'."
        );
        setIsAutoGenerating(false);
        return;
      }

      const res = await fetch("/api/headmaster/teacher-administration-supervision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bulk_upsert",
          bulk_records: generated,
        }),
      });

      const json = await res.json();
      if (json.success) {
        alert(
          `Pengisian otomatis berhasil!\n\nSebanyak ${generated.length} data supervisi guru telah tercatat dalam sistem.\nKepala Sekolah dapat melihat, mencetak, atau mengedit nilai dan catatan masing-masing guru kapan saja agar hasilnya lebih sesuai.`
        );
        setAutoFillModalOpen(false);
        await loadRecords();
      } else {
        alert("Gagal melakukan pengisian otomatis: " + json.message);
      }
    } catch (err: any) {
      alert("Terjadi kesalahan: " + err.message);
    } finally {
      setIsAutoGenerating(false);
    }
  };

  const handleStartSupervisionFromSchedule = (
    item: TeacherAdminSupervisionScheduleItem,
    preferredType: TeacherAdminSupervisionType = "administrasi"
  ) => {
    setTargetInstrumentType(preferredType);
    setSelectedTeacherId(item.teacher_id || item.teacher_name);
    setFormTeacherName(item.teacher_name);
    setFormTeacherNip(item.teacher_nip);
    setFormSubject(item.subject);
    setFormClassName(item.class_name || "X");
    setFormDate(item.date);
    setFormTopic(item.focus_area);

    // If an existing record for this teacher and type is found, open in edit mode
    const existing = records.find(
      (r) =>
        r.instrument_type === preferredType &&
        (r.teacher_name.toLowerCase().trim() === item.teacher_name.toLowerCase().trim() ||
          (r.teacher_id && item.teacher_id && r.teacher_id === item.teacher_id))
    );

    if (existing) {
      setEditingRecord(existing);
      setFormScores(existing.scores || {});
      setFormNotesPerItem(existing.notes_per_item || {});
      setFormGeneralNotes(existing.general_notes || "");
      setFormFollowUp(existing.follow_up || "");
      if (existing.teaching_hours) setFormTeachingHours(existing.teaching_hours);
      if (existing.topic) setFormTopic(existing.topic);
    } else {
      setEditingRecord(null);
      setFormScores({});
      setFormNotesPerItem({});
      setFormGeneralNotes("");
      setFormFollowUp("");
    }
    setInputModalOpen(true);
  };

  // Filtered Schedules for Schedule Tab
  const filteredSchedules = useMemo(() => {
    return schedules.filter((s) => {
      if (selectedScheduleDay !== "semua" && s.day_name !== selectedScheduleDay) {
        return false;
      }
      if (!scheduleSearchQuery.trim()) return true;
      const q = scheduleSearchQuery.toLowerCase();
      return (
        s.teacher_name.toLowerCase().includes(q) ||
        s.subject.toLowerCase().includes(q) ||
        s.day_name.toLowerCase().includes(q) ||
        s.date_formatted.toLowerCase().includes(q) ||
        (s.class_name && s.class_name.toLowerCase().includes(q)) ||
        (s.teacher_nip && s.teacher_nip.includes(q))
      );
    });
  }, [schedules, selectedScheduleDay, scheduleSearchQuery]);

  // Filtered Records for Current Tab
  const filteredRecords = useMemo(() => {
    if (activeTab === "recap" || activeTab === "jadwal") return records;

    return records.filter((r) => {
      const matchType = r.instrument_type === activeTab;
      if (!matchType) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        r.teacher_name.toLowerCase().includes(q) ||
        r.subject.toLowerCase().includes(q) ||
        (r.class_name && r.class_name.toLowerCase().includes(q)) ||
        (r.teacher_nip && r.teacher_nip.includes(q))
      );
    });
  }, [records, activeTab, searchQuery]);

  // Grouped supervision data for recap tab
  const groupedTeachers = useMemo(() => {
    return groupSupervisionByTeacher(records);
  }, [records]);

  // Active items definition for Modal
  const activeItemsDef: SupervisionItemDef[] = useMemo(() => {
    if (targetInstrumentType === "administrasi") return ADMINISTRATION_SUPERVISION_ITEMS;
    if (targetInstrumentType === "atp") return ATP_SUPERVISION_ITEMS;
    return LEARNING_EXECUTION_ITEMS;
  }, [targetInstrumentType]);

  // Protection Guard
  if (profileLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-slate-500">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mr-3" />
        <span>Memuat data supervisi...</span>
      </div>
    );
  }

  if (!isHeadmaster && !isSuperAdmin) {
    return (
      <div className="p-8 text-center bg-rose-50 dark:bg-rose-950/20 rounded-3xl border border-rose-200 dark:border-rose-900/30 max-w-xl mx-auto my-12">
        <h2 className="text-lg font-bold text-rose-800 dark:text-rose-300 mb-2">Akses Terbatas</h2>
        <p className="text-xs text-rose-600 dark:text-rose-400">
          Menu <strong>Supervisi Administrasi Guru</strong> dikhususkan untuk Kepala Sekolah / Tim Asesor Supervisi.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-16 print:p-0 print:space-y-0">
      
      {/* Sticky Header Banner */}
      <div className="sticky top-0 z-20 glass-card p-4 sm:p-5 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-sm print:hidden">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/30">
                Menu Khusus Kepala Sekolah
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                3 Instrumen Resmi
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <span>Supervisi Administrasi Guru</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Input dan evaluasi Administrasi Pembelajaran, Penelaahan ATP, dan Pelaksanaan Pembelajaran di kelas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoFillModalOpen(true)}
              className="px-3.5 py-2.5 bg-gradient-to-r from-amber-500 via-orange-500 to-indigo-600 hover:from-amber-600 hover:to-indigo-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 shadow-md shadow-amber-500/20 cursor-pointer"
              title="Isi otomatis 3 instrumen untuk 17 guru dengan rekomendasi telaah profesional yang dapat diedit"
            >
              <span>⚡</span>
              <span>Pengisian Otomatis (17 Guru)</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenPrintBlank(activeTab === "recap" || activeTab === "jadwal" ? "administrasi" : activeTab)}
              className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-slate-300 dark:border-slate-700 cursor-pointer shadow-sm"
              title="Cetak lembar instrumen kosong resmi dengan Kop Sekolah"
            >
              <span>📄</span>
              <span>Cetak Blanko Kosong</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenCreateModal(activeTab === "recap" || activeTab === "jadwal" ? "administrasi" : activeTab)}
              className="px-4 py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 shadow-md shadow-emerald-500/20 cursor-pointer"
            >
              <span>➕</span>
              <span>Input Supervisi Baru</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 overflow-x-auto print:hidden gap-1 custom-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab("administrasi")}
          className={`px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 shrink-0 cursor-pointer ${
            activeTab === "administrasi"
              ? "border-teal-600 text-teal-600 dark:border-teal-400 dark:text-teal-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <span>📁</span>
          <span>1. Administrasi Pembelajaran</span>
          <span className="px-1.5 py-0.2 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold">
            {records.filter((r) => r.instrument_type === "administrasi").length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("atp")}
          className={`px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 shrink-0 cursor-pointer ${
            activeTab === "atp"
              ? "border-teal-600 text-teal-600 dark:border-teal-400 dark:text-teal-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <span>📑</span>
          <span>2. Penelaahan ATP</span>
          <span className="px-1.5 py-0.2 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold">
            {records.filter((r) => r.instrument_type === "atp").length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("pelaksanaan")}
          className={`px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 shrink-0 cursor-pointer ${
            activeTab === "pelaksanaan"
              ? "border-teal-600 text-teal-600 dark:border-teal-400 dark:text-teal-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <span>🏫</span>
          <span>3. Pelaksanaan Pembelajaran</span>
          <span className="px-1.5 py-0.2 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold">
            {records.filter((r) => r.instrument_type === "pelaksanaan").length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("jadwal")}
          className={`px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 shrink-0 cursor-pointer ${
            activeTab === "jadwal"
              ? "border-teal-600 text-teal-600 dark:border-teal-400 dark:text-teal-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <span>📅</span>
          <span>Jadwal Supervisi (Juli 2026)</span>
          <span className="px-1.5 py-0.2 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 text-[10px] font-bold border border-teal-200 dark:border-teal-800">
            {schedules.length} Guru
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("recap")}
          className={`px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 shrink-0 cursor-pointer ${
            activeTab === "recap"
              ? "border-teal-600 text-teal-600 dark:border-teal-400 dark:text-teal-400"
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          <span>📊</span>
          <span>Rekap & Ketercapaian Semua Guru</span>
        </button>
      </div>

      {/* FILTER & PENCARIAN (Tab 1, 2, 3) */}
      {activeTab !== "recap" && activeTab !== "jadwal" && (
        <div className="glass-card p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 print:hidden shadow-sm">
          <div className="relative w-full sm:w-80">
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
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama guru, mapel, atau NIP..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm outline-none focus:border-teal-500 transition"
            />
          </div>

          <div className="text-xs text-slate-500 self-center">
            Menampilkan <strong>{filteredRecords.length}</strong> guru disupervisi
          </div>
        </div>
      )}

      {/* TAB CONTENT: INSTRUMENT RECORDS LIST (Tab 1, 2, 3) */}
      {activeTab !== "recap" && activeTab !== "jadwal" && (
        <div className="space-y-4 print:hidden">
          {filteredRecords.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
              <div className="text-3xl">📂</div>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                Belum ada data supervisi pada instrumen ini.
              </p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Klik tombol "Input Supervisi Baru" di pojok kanan atas untuk mulai melakukan supervisi dan mencatat nilai guru.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5">
              {filteredRecords.map((item) => (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-base text-slate-900 dark:text-white">
                        {item.teacher_name}
                      </span>
                      {item.teacher_nip && (
                        <span className="text-[11px] text-slate-400 font-mono">
                          NIP. {item.teacher_nip}
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                          item.predicate === "Sangat Baik"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300"
                            : item.predicate === "Baik"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300"
                            : item.predicate === "Cukup"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300"
                            : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300"
                        }`}
                      >
                        {item.predicate} ({item.percentage}%)
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                      <span><strong>Mapel:</strong> {item.subject}</span>
                      {item.class_name && <span><strong>Kelas:</strong> {item.class_name}</span>}
                      {item.teaching_hours && <span><strong>Jam:</strong> {item.teaching_hours}</span>}
                      {item.topic && <span><strong>Topik:</strong> {item.topic}</span>}
                      <span><strong>Tanggal:</strong> {new Date(item.supervision_date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</span>
                    </div>

                    <div className="text-xs text-slate-500 font-medium">
                      <strong>Skor:</strong> {item.total_score} / {item.max_score} &bull; {item.general_notes ? `Catatan: "${item.general_notes}"` : "Tidak ada catatan khusus"}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {/* Tombol Cetak / Save As PDF Per Guru */}
                    <button
                      type="button"
                      onClick={() => handleOpenPrintRecord(item)}
                      className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-indigo-600/20 cursor-pointer"
                      title="Cetak atau Simpan PDF Hasil Supervisi Guru Ini (Dilengkapi Kop Resmi)"
                    >
                      <span>🖨️</span>
                      <span>Cetak / Save As PDF</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(item)}
                      className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl transition text-xs font-bold cursor-pointer"
                      title="Edit Nilai & Catatan"
                    >
                      ✏️ Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteRecord(item)}
                      className="p-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900 text-rose-600 rounded-xl transition text-xs font-bold cursor-pointer"
                      title="Hapus Data Supervisi"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* REKAPITULASI & PROGRESS SEMUA GURU (Tab 4) */}
      {activeTab === "recap" && (
        <div className="space-y-6 print:hidden">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card p-5 rounded-3xl border border-teal-100 dark:border-teal-900/40 bg-teal-50/40 dark:bg-teal-950/20">
              <div className="text-xs font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wider mb-1">
                Total Supervisi Diinput
              </div>
              <div className="text-3xl font-black text-teal-950 dark:text-teal-100">
                {records.length} <span className="text-xs font-normal text-slate-500">Berkas</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1 font-medium">3 Instrumen Terintegrasi</div>
            </div>

            <div className="glass-card p-5 rounded-3xl border border-indigo-100 dark:border-indigo-900/40 bg-indigo-50/40 dark:bg-indigo-950/20">
              <div className="text-xs font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider mb-1">
                Administrasi Pembelajaran
              </div>
              <div className="text-3xl font-black text-indigo-950 dark:text-indigo-100">
                {records.filter((r) => r.instrument_type === "administrasi").length} <span className="text-xs font-normal text-slate-500">Guru</span>
              </div>
              <div className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-1 font-semibold">12 Komponen Ajar</div>
            </div>

            <div className="glass-card p-5 rounded-3xl border border-purple-100 dark:border-purple-900/40 bg-purple-50/40 dark:bg-purple-950/20">
              <div className="text-xs font-bold text-purple-700 dark:text-purple-400 uppercase tracking-wider mb-1">
                Penelaahan ATP
              </div>
              <div className="text-3xl font-black text-purple-950 dark:text-purple-100">
                {records.filter((r) => r.instrument_type === "atp").length} <span className="text-xs font-normal text-slate-500">Guru</span>
              </div>
              <div className="text-[11px] text-purple-600 dark:text-purple-400 mt-1 font-semibold">12 Indikator Alur TP</div>
            </div>

            <div className="glass-card p-5 rounded-3xl border border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-1">
                Pelaksanaan Pembelajaran
              </div>
              <div className="text-3xl font-black text-emerald-950 dark:text-emerald-100">
                {records.filter((r) => r.instrument_type === "pelaksanaan").length} <span className="text-xs font-normal text-slate-500">Guru</span>
              </div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold">13 Indikator Kelas</div>
            </div>
          </div>

          {/* Quick Action Bar Rekap */}
          <div className="flex flex-wrap justify-between items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <span>📊</span>
                <span>Rekapitulasi Ketercapaian Semua Guru</span>
              </h3>
              <p className="text-xs text-slate-500">
                Ringkasan akumulasi nilai 3 instrumen untuk seluruh guru sekolah.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => exportTeacherAdminSupervisionToExcel(records, "Rekapitulasi_Supervisi_Guru")}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                title="Ekspor ke Excel"
              >
                <span>📥</span>
                <span>Unduh Excel (.xlsx)</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenPrintRecap("semua")}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-teal-600/20 cursor-pointer"
                title="Cetak Berkas Rekapitulasi Resmi Seluruh Guru Format Landscape"
              >
                <span>🖨️</span>
                <span>Cetak Rekapitulasi Semua Guru (Save As PDF)</span>
              </button>
            </div>
          </div>

          {/* Tabel Rekapitulasi Per Guru (Grouped) */}
          <div className="glass-card p-5 rounded-3xl space-y-4 shadow-sm border border-slate-200 dark:border-slate-800">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-500">
              Daftar Guru & Ketercapaian Supervisi Terpadu
            </h4>

            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <th className="p-3 w-10">No</th>
                    <th className="p-3">Nama Guru & NIP</th>
                    <th className="p-3">Mata Pelajaran</th>
                    <th className="p-3 text-center">Kelas</th>
                    <th className="p-3 text-center">1. Adm Ajar</th>
                    <th className="p-3 text-center">2. Telaah ATP</th>
                    <th className="p-3 text-center">3. Pelaksanaan</th>
                    <th className="p-3 text-center">Rata-rata</th>
                    <th className="p-3 text-center">Predikat</th>
                    <th className="p-3 text-center">Aksi / Cetak</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {groupedTeachers.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-slate-400">
                        Belum ada guru yang disupervisi.
                      </td>
                    </tr>
                  ) : (
                    groupedTeachers.map((g, i) => (
                      <tr key={g.teacher_id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                        <td className="p-3 font-semibold text-slate-400">{i + 1}</td>
                        <td className="p-3 font-bold text-slate-900 dark:text-white">
                          {g.teacher_name}
                          {g.teacher_nip && <div className="text-[10px] text-slate-400 font-mono">NIP. {g.teacher_nip}</div>}
                        </td>
                        <td className="p-3">{g.subject || "-"}</td>
                        <td className="p-3 text-center font-semibold">{g.class_name || "-"}</td>
                        <td className="p-3 text-center">
                          {g.administrasi ? (
                            <span className="font-bold text-teal-600 dark:text-teal-400">
                              {g.administrasi.percentage}%
                            </span>
                          ) : (
                            <span className="text-slate-400 italic text-[11px]">Belum</span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {g.atp ? (
                            <span className="font-bold text-teal-600 dark:text-teal-400">
                              {g.atp.percentage}%
                            </span>
                          ) : (
                            <span className="text-slate-400 italic text-[11px]">Belum</span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {g.pelaksanaan ? (
                            <span className="font-bold text-teal-600 dark:text-teal-400">
                              {g.pelaksanaan.percentage}%
                            </span>
                          ) : (
                            <span className="text-slate-400 italic text-[11px]">Belum</span>
                          )}
                        </td>
                        <td className="p-3 text-center font-black text-slate-900 dark:text-white">
                          {g.average_percentage}%
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              g.overall_predicate === "Sangat Baik"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : g.overall_predicate === "Baik"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                : g.overall_predicate === "Cukup"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                            }`}
                          >
                            {g.overall_predicate}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleOpenPrintRecap(g.teacher_id)}
                            className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition flex items-center gap-1 mx-auto cursor-pointer"
                            title="Cetak Berkas Rekapitulasi Khusus Guru Ini"
                          >
                            <span>🖨️</span>
                            <span>Cetak / Save As PDF</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* JADWAL SUPERVISI ADMINISTRASI GURU (Tab Jadwal)                           */}
      {/* ========================================================================= */}
      {activeTab === "jadwal" && (
        <div className="space-y-6 print:hidden">
          
          {/* Header & Quick Action Bar */}
          <div className="glass-card p-5 sm:p-6 rounded-3xl border border-teal-100 dark:border-teal-900/40 bg-gradient-to-r from-teal-50/60 via-emerald-50/40 to-teal-50/60 dark:from-teal-950/20 dark:via-emerald-950/10 dark:to-teal-950/20 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border border-teal-300">
                <span>🗓️</span>
                <span>Semester Ganjil TP 2026/2027</span>
              </div>
              <h3 className="font-black text-lg sm:text-xl text-slate-900 dark:text-white flex items-center gap-2">
                <span>Jadwal Resmi Supervisi Administrasi Guru</span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                Dialokasikan secara proporsional dari <strong>15 Juli s/d 28 Juli 2026</strong> (Senin–Jumat) di <strong>Ruang Kepala Sekolah</strong>.
                Bebas benturan waktu/ruang dan <strong>100% libur pada hari Sabtu &amp; Minggu</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAutoFillModalOpen(true)}
                className="px-3.5 py-2.5 bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-600 hover:to-indigo-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                title="Isi otomatis nilai supervisi untuk seluruh jadwal 17 guru"
              >
                <span>⚡</span>
                <span>Isi Otomatis 17 Guru</span>
              </button>

              <button
                type="button"
                onClick={() => exportTeacherAdminScheduleToExcel(schedules)}
                className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                title="Unduh format tabel jadwal ke file Microsoft Excel"
              >
                <span>📥</span>
                <span>Unduh Excel (.xlsx)</span>
              </button>

              <button
                type="button"
                onClick={handleOpenPrintSchedule}
                className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-teal-600/20 cursor-pointer"
                title="Cetak Berkas Jadwal Resmi Format A4 Landscape dengan Kop & Tanda Tangan Barcode"
              >
                <span>🖨️</span>
                <span>Cetak Jadwal Resmi (Save As PDF)</span>
              </button>
            </div>
          </div>

          {/* 4 KPI Informational Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card p-4 sm:p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center justify-between">
                <span>Rentang Waktu</span>
                <span className="text-teal-600 text-base">📅</span>
              </div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                15 – 28 Juli 2026
              </div>
              <div className="text-[11px] text-teal-600 dark:text-teal-400 mt-1 font-semibold flex items-center gap-1">
                <span>✓</span> 10 Hari Kerja Efektif
              </div>
            </div>

            <div className="glass-card p-4 sm:p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center justify-between">
                <span>Total Sasaran</span>
                <span className="text-indigo-600 text-base">👥</span>
              </div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                17 Guru Mapel
              </div>
              <div className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-1 font-semibold flex items-center gap-1">
                <span>✓</span> 100% Terjadwal Lengkap
              </div>
            </div>

            <div className="glass-card p-4 sm:p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center justify-between">
                <span>Sesi &amp; Waktu</span>
                <span className="text-purple-600 text-base">⏰</span>
              </div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                2 Sesi / Hari
              </div>
              <div className="text-[11px] text-purple-600 dark:text-purple-400 mt-1 font-semibold">
                Sesi 1: 08.00 | Sesi 2: 10.00 WIB
              </div>
            </div>

            <div className="glass-card p-4 sm:p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center justify-between">
                <span>Aturan Hari Libur</span>
                <span className="text-rose-600 text-base">🛡️</span>
              </div>
              <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">
                0 Benturan
              </div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold flex items-center gap-1">
                <span>✓</span> Sabtu &amp; Minggu Bebas Tugas
              </div>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="glass-card p-4 sm:p-5 rounded-2xl flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 shadow-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
              <div className="relative flex-1 max-w-md">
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
                  placeholder="Cari guru, mata pelajaran, hari, atau tanggal..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm outline-none focus:border-teal-500 transition"
                />
              </div>

              <select
                value={selectedScheduleDay}
                onChange={(e) => setSelectedScheduleDay(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm outline-none focus:border-teal-500 transition font-medium"
              >
                <option value="semua">Semua Hari Pelaksanaan (10 Hari)</option>
                <option value="Rabu">Hari Rabu (15 &amp; 22 Juli 2026)</option>
                <option value="Kamis">Hari Kamis (16 &amp; 23 Juli 2026)</option>
                <option value="Jumat">Hari Jumat (17 &amp; 24 Juli 2026 - Pagi)</option>
                <option value="Senin">Hari Senin (20 &amp; 27 Juli 2026)</option>
                <option value="Selasa">Hari Selasa (21 &amp; 28 Juli 2026)</option>
              </select>
            </div>

            <div className="text-xs text-slate-500 self-center">
              Menampilkan <strong>{filteredSchedules.length}</strong> dari <strong>{schedules.length}</strong> jadwal guru
            </div>
          </div>

          {/* Interactive Schedule Table */}
          <div className="glass-card rounded-3xl overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px] font-black border-b border-slate-200 dark:border-slate-700">
                    <th className="p-3.5 text-center w-12">No</th>
                    <th className="p-3.5">Hari &amp; Tanggal</th>
                    <th className="p-3.5">Waktu / Sesi</th>
                    <th className="p-3.5">Nama Guru &amp; NIP</th>
                    <th className="p-3.5">Mata Pelajaran &amp; Kelas</th>
                    <th className="p-3.5">Ruang</th>
                    <th className="p-3.5">Fokus Supervisi</th>
                    <th className="p-3.5 text-center">Status Entri</th>
                    <th className="p-3.5 text-center w-36">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredSchedules.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-10 text-center text-slate-400">
                        Tidak ada jadwal yang cocok dengan kata kunci pencarian.
                      </td>
                    </tr>
                  ) : (
                    filteredSchedules.map((item, idx) => {
                      const teacherRecs = records.filter(
                        (r) =>
                          (item.teacher_id && r.teacher_id === item.teacher_id) ||
                          r.teacher_name.toLowerCase().trim() === item.teacher_name.toLowerCase().trim()
                      );
                      const hasAdm = teacherRecs.some((r) => r.instrument_type === "administrasi");
                      const hasAtp = teacherRecs.some((r) => r.instrument_type === "atp");
                      const hasPel = teacherRecs.some((r) => r.instrument_type === "pelaksanaan");
                      const countDone = [hasAdm, hasAtp, hasPel].filter(Boolean).length;

                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition"
                        >
                          <td className="p-3.5 text-center font-bold text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="p-3.5 whitespace-nowrap">
                            <div className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                              <span className="text-teal-600">🗓️</span>
                              <span>{item.day_name}, {item.date_formatted}</span>
                            </div>
                            <div className="text-[10px] text-slate-400">Semester Ganjil 2026</div>
                          </td>
                          <td className="p-3.5 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                              ⏱️ {item.time_slot} WIB
                            </span>
                          </td>
                          <td className="p-3.5">
                            <div className="font-extrabold text-slate-900 dark:text-white">
                              {item.teacher_name}
                            </div>
                            {item.teacher_nip && (
                              <div className="text-[11px] font-mono text-slate-400">
                                NIP. {item.teacher_nip}
                              </div>
                            )}
                          </td>
                          <td className="p-3.5">
                            <div className="font-bold text-slate-800 dark:text-slate-200">
                              {item.subject}
                            </div>
                            <span className="inline-block mt-0.5 px-2 py-0.2 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-semibold">
                              Kelas {item.class_name || "X"}
                            </span>
                          </td>
                          <td className="p-3.5 whitespace-nowrap">
                            <span className="text-slate-700 dark:text-slate-300 text-xs flex items-center gap-1">
                              <span>🏛️</span>
                              <span>{item.room}</span>
                            </span>
                          </td>
                          <td className="p-3.5 text-slate-600 dark:text-slate-300 max-w-xs text-[11px]">
                            {item.focus_area}
                          </td>
                          <td className="p-3.5 text-center whitespace-nowrap">
                            {countDone === 3 ? (
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300">
                                ✓ Lengkap (3/3)
                              </span>
                            ) : countDone > 0 ? (
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300">
                                ⏳ Parsial ({countDone}/3)
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-medium bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                                Belum Diinput
                              </span>
                            )}
                          </td>
                          <td className="p-3.5 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleStartSupervisionFromSchedule(item)}
                                className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold transition flex items-center gap-1 shadow-sm cursor-pointer"
                                title="Buka form input supervisi untuk guru ini dengan tanggal & identitas otomatis terisi"
                              >
                                <span>✏️</span>
                                <span>Input Nilai</span>
                              </button>

                              {teacherRecs.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenPrintRecap(item.teacher_id || item.teacher_name)}
                                  className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs transition cursor-pointer"
                                  title="Cetak Berkas Rekapitulasi Guru Ini"
                                >
                                  🖨️
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Table Note */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span className="text-emerald-600 font-bold">✓ Kepatuhan Kalender:</span>
                <span>Seluruh tanggal berada di paruh akhir Juli 2026 tanpa menyentuh hari libur akhir pekan.</span>
              </div>
              <div className="text-[11px] font-mono">
                Pengesahan Resmi: 15 Juli 2026 (Kepala Sekolah)
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL INPUT / EDIT SUPERVISI                                              */}
      {/* ========================================================================= */}
      {inputModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-4xl w-full h-[95vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/80 shrink-0">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>✏️</span>
                  <span>
                    {editingRecord ? "Edit Penilaian Supervisi" : "Input Penilaian Supervisi Baru"}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border border-teal-300">
                    {targetInstrumentType === "administrasi"
                      ? "1. Administrasi Pembelajaran"
                      : targetInstrumentType === "atp"
                      ? "2. Penelaahan ATP"
                      : "3. Pelaksanaan Pembelajaran"}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih nama guru untuk mengisi NIP & Mata Pelajaran secara otomatis, lalu berikan skor sesuai rubrik resmi.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setInputModalOpen(false)}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition text-slate-500 font-bold text-lg leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6 custom-scrollbar">
              
              {/* Form Identitas Guru */}
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700/60 space-y-4">
                <div className="font-bold text-xs uppercase tracking-wider text-slate-500 flex items-center justify-between">
                  <span>Identitas Guru & Pembelajaran</span>
                  <span className="text-[10px] font-normal text-teal-600 dark:text-teal-400">
                    Otomatis sinkron dari Manajemen Pengguna
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Select Registered Teacher */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Pilih Nama Guru: <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={selectedTeacherId}
                      onChange={(e) => handleSelectTeacher(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition font-medium"
                    >
                      <option value="">-- Pilih Nama Guru ({teachersList.length} Guru Tersedia) --</option>
                      {teachersList.map((t, idx) => {
                        const val = t.id || t.full_name;
                        const subj = t.subject || (t.positions?.name ? t.positions.name.replace(/^Guru\s+/i, "").trim() : "");
                        return (
                          <option key={val || idx} value={val}>
                            {t.full_name} {subj ? `— ${subj}` : ""} {t.employee_number ? `(NIP. ${t.employee_number})` : ""}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* NIP Guru (Otomatis) */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      NIP / NUPTK (Otomatis):
                    </label>
                    <input
                      type="text"
                      value={formTeacherNip}
                      onChange={(e) => setFormTeacherNip(e.target.value)}
                      placeholder="Terisi otomatis atau isi manual jika diperlukan"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition font-mono"
                    />
                  </div>

                  {/* Mata Pelajaran (Dropdown + Custom Input) */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Mata Pelajaran: <span className="text-rose-500">*</span>
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                      <select
                        value={subjectOptions.includes(formSubject) ? formSubject : ""}
                        onChange={(e) => {
                          if (e.target.value) setFormSubject(e.target.value);
                        }}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition font-medium"
                      >
                        <option value="">-- Pilih dari Daftar Mapel Sekolah --</option>
                        {subjectOptions.map((subj) => (
                          <option key={subj} value={subj}>
                            {subj}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={formSubject}
                        onChange={(e) => setFormSubject(e.target.value)}
                        placeholder="Atau ketik mapel spesifik / muatan lokal..."
                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition"
                      />
                    </div>
                  </div>

                  {/* Pilihan Kelas (X, XI, XII + Rombel & Kustom) */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Kelas: <span className="text-rose-500">*</span>
                      </label>
                      {/* Pilihan Cepat Tombol X, XI, XII */}
                      <div className="flex items-center gap-1">
                        {["X", "XI", "XII"].map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => setFormClassName(lvl)}
                            className={`px-2.5 py-0.5 text-[10px] font-extrabold rounded-md border transition cursor-pointer ${
                              formClassName === lvl || formClassName.startsWith(`${lvl}-`) || formClassName.startsWith(`${lvl} `)
                                ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:bg-slate-200"
                            }`}
                          >
                            Kelas {lvl}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={["X", "XI", "XII", "X-A", "X-B", "X-C", "XI-A", "XI-B", "XI-C", "XII-A", "XII-B", "XII-C"].includes(formClassName) ? formClassName : ""}
                        onChange={(e) => {
                          if (e.target.value) setFormClassName(e.target.value);
                        }}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition font-medium"
                      >
                        <option value="">-- Pilih Opsi Kelas --</option>
                        <optgroup label="Tingkat Utama">
                          <option value="X">Kelas X (Fase E)</option>
                          <option value="XI">Kelas XI (Fase F)</option>
                          <option value="XII">Kelas XII (Fase F)</option>
                        </optgroup>
                        <optgroup label="Rombongan Belajar (Rombel)">
                          <option value="X-A">X-A</option>
                          <option value="X-B">X-B</option>
                          <option value="X-C">X-C</option>
                          <option value="XI-A">XI-A</option>
                          <option value="XI-B">XI-B</option>
                          <option value="XI-C">XI-C</option>
                          <option value="XII-A">XII-A</option>
                          <option value="XII-B">XII-B</option>
                          <option value="XII-C">XII-C</option>
                        </optgroup>
                      </select>

                      <input
                        type="text"
                        value={formClassName}
                        onChange={(e) => setFormClassName(e.target.value)}
                        placeholder="Misal: X-A / Ganjil"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition"
                      />
                    </div>
                  </div>

                  {/* Jam Tatap Muka (Administrasi) / Topik (Pelaksanaan) */}
                  {targetInstrumentType === "administrasi" ? (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Jumlah Jam Tatap Muka:
                      </label>
                      <input
                        type="text"
                        value={formTeachingHours}
                        onChange={(e) => setFormTeachingHours(e.target.value)}
                        placeholder="Misal: 24 Jam Tatap Muka"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition"
                      />
                    </div>
                  ) : targetInstrumentType === "pelaksanaan" ? (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Materi / Topik / Tema Pembelajaran:
                      </label>
                      <input
                        type="text"
                        value={formTopic}
                        onChange={(e) => setFormTopic(e.target.value)}
                        placeholder="Misal: Hukum Newton & Gaya Gesek"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition"
                      />
                    </div>
                  ) : null}

                  {/* Tanggal Supervisi */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Tanggal Supervisi:
                    </label>
                    <input
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition"
                    />
                  </div>
                </div>
              </div>

              {/* Bar Tombol Pengisian Otomatis / Rekomendasi Pintar (Dapat Diedit Kembali) */}
              <div className="bg-gradient-to-r from-amber-50 via-teal-50 to-indigo-50 dark:from-amber-950/20 dark:via-teal-950/20 dark:to-indigo-950/20 p-3.5 sm:p-4 rounded-2xl border border-teal-200/80 dark:border-teal-800/80 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <span className="text-amber-500">⚡</span>
                    <span>Pengisian Otomatis Rekomendasi (Dapat Diedit Kembali)</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Otomatis mengisi skor rubrik dan catatan telaah berbasis mata pelajaran guru. Anda dapat mengubah nilai dan catatan kapan saja agar lebih sesuai.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleApplySingleAutoFill("sangat_baik")}
                    className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                    title="Isi otomatis nilai Sangat Baik (Skor 2) dengan catatan telaah positif dan konstruktif"
                  >
                    <span>🌟</span>
                    <span>Rekomendasi Sangat Baik</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleApplySingleAutoFill("baik")}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                    title="Isi otomatis nilai Baik (Kombinasi skor 2 & 1) dengan catatan telaah konstruktif"
                  >
                    <span>👍</span>
                    <span>Rekomendasi Baik</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFormScores({});
                      setFormNotesPerItem({});
                      setFormGeneralNotes("");
                      setFormFollowUp("");
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
                    title="Bersihkan seluruh skor dan catatan isian"
                  >
                    Reset
                  </button>
                </div>
              </div>

              {/* Rubrik Penilaian Instrumen */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                    Rubrik Penilaian & Indikator Komponen
                  </div>
                  <div className="text-[11px] text-slate-500 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-lg">
                    Skor: <strong>0</strong> = Tidak Ada/Tidak Sesuai | <strong>1</strong> = Kurang Sesuai | <strong>2</strong> = Sesuai Seluruhnya
                  </div>
                </div>

                <div className="border border-slate-200 dark:border-slate-700/80 rounded-2xl overflow-hidden shadow-sm divide-y divide-slate-100 dark:divide-slate-800">
                  {activeItemsDef.map((item) => {
                    const currentScore = formScores[item.item_no] ?? -1;

                    return (
                      <div
                        key={item.item_no}
                        className="p-3.5 sm:p-4 bg-white dark:bg-slate-900 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition flex flex-col md:flex-row justify-between items-start md:items-center gap-3"
                      >
                        <div className="space-y-0.5 flex-1 pr-2">
                          {item.category && (
                            <div className="text-[10px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                              {item.category} {item.sub_category ? `> ${item.sub_category}` : ""}
                            </div>
                          )}
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            {item.item_no}. {item.name}
                          </div>
                          {item.description && (
                            <div className="text-[11px] text-slate-500">
                              {item.description}
                            </div>
                          )}
                        </div>

                        {/* Nilai Skor Buttons (0, 1, 2) & Catatan Singkat */}
                        <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 shrink-0 w-full md:w-auto">
                          <input
                            type="text"
                            placeholder="Catatan butir (opsional)..."
                            value={formNotesPerItem[item.item_no] || ""}
                            onChange={(e) => handleSetItemNote(item.item_no, e.target.value)}
                            className="w-full sm:w-44 px-2.5 py-1 text-[11px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none focus:border-teal-500"
                          />

                          <div className="flex items-center gap-1 shrink-0 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                            {[0, 1, 2].map((sVal) => (
                              <button
                                key={sVal}
                                type="button"
                                onClick={() => handleSetScore(item.item_no, sVal)}
                                className={`w-8 h-8 rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center ${
                                  currentScore === sVal
                                    ? sVal === 2
                                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                                      : sVal === 1
                                      ? "bg-amber-500 text-white shadow-md shadow-amber-500/30"
                                      : "bg-rose-500 text-white shadow-md shadow-rose-500/30"
                                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                                }`}
                              >
                                {sVal}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Catatan Umum & Tindak Lanjut */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Catatan Supervisor / Rekomendasi:
                  </label>
                  <textarea
                    rows={3}
                    value={formGeneralNotes}
                    onChange={(e) => setFormGeneralNotes(e.target.value)}
                    placeholder="Tuliskan catatan apresiasi, temuan kelemahan, atau saran pengembangan..."
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tindak Lanjut Hasil Supervisi:
                  </label>
                  <textarea
                    rows={3}
                    value={formFollowUp}
                    onChange={(e) => setFormFollowUp(e.target.value)}
                    placeholder="Tuliskan arahan tindak lanjut, pembinaan, atau jadwal revisi..."
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition"
                  />
                </div>
              </div>
            </div>

            {/* Modal Sticky Footer with Live Score */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 flex flex-wrap justify-between items-center gap-3 shrink-0">
              <div className="flex items-center gap-4">
                <div className="text-xs">
                  <span className="text-slate-500 block text-[10px]">Total Skor:</span>
                  <span className="font-extrabold text-slate-900 dark:text-white text-base">
                    {liveScore.totalScore} / {liveScore.maxScore}
                  </span>
                </div>
                <div className="text-xs">
                  <span className="text-slate-500 block text-[10px]">Nilai Akhir:</span>
                  <span className="font-extrabold text-teal-600 dark:text-teal-400 text-base">
                    {liveScore.percentage}%
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Predikat:</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                      liveScore.predicate === "Sangat Baik"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300"
                        : liveScore.predicate === "Baik"
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300"
                        : liveScore.predicate === "Cukup"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300"
                        : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300"
                    }`}
                  >
                    {liveScore.predicate}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInputModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveSupervision}
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-extrabold rounded-xl bg-teal-600 hover:bg-teal-700 text-white shadow-md shadow-teal-500/20 transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isSubmitting ? "Menyimpan..." : "Simpan Hasil Supervisi"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL PENGISIAN OTOMATIS (BATCH AUTO-FILL 17 GURU)                        */}
      {/* ========================================================================= */}
      {autoFillModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/80 shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 text-lg">
                  ⚡
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>Pengisian Otomatis Supervisi Administrasi Guru</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300">
                      17 Guru
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Generate draf penilaian terstruktur untuk 3 instrumen resmi yang dapat diedit kapan saja.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAutoFillModalOpen(false)}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition text-slate-500 font-bold text-lg leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5 custom-scrollbar text-xs">
              
              {/* Highlight Info Box */}
              <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-amber-900 dark:text-amber-200 space-y-1.5">
                <div className="font-bold flex items-center gap-1.5">
                  <span>💡</span>
                  <span>Fleksibel &amp; Dapat Diedit Penuh oleh Kepala Sekolah</span>
                </div>
                <p className="text-[11px] leading-relaxed text-amber-800/90 dark:text-amber-300/90">
                  Fitur ini mengisi draf awal nilai dan catatan telaah pedagogis berbasis mata pelajaran guru sesuai jadwal resmi Juli 2026.
                  Setelah diisi otomatis, <strong>seluruh data nilai dan catatan masing-masing guru tetap dapat Anda edit satu per satu</strong> melalui tombol <strong>&ldquo;✏️ Edit&rdquo;</strong> agar sepenuhnya selaras dengan fakta lapangan.
                </p>
              </div>

              {/* 1. Pilih Instrumen yang Ingin Diisi */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-800 dark:text-slate-200">
                    1. Pilih Instrumen yang Diisi Otomatis: <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-2 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setAutoFillSelectedTypes(["administrasi", "atp", "pelaksanaan"])}
                      className="text-teal-600 dark:text-teal-400 hover:underline font-bold"
                    >
                      Pilih Semua
                    </button>
                    <span>|</span>
                    <button
                      type="button"
                      onClick={() => setAutoFillSelectedTypes([])}
                      className="text-slate-400 hover:underline"
                    >
                      Kosongkan
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {[
                    { id: "administrasi", name: "1. Supervisi Administrasi Pembelajaran", desc: "12 Komponen (Prota, Promes, ATP, Modul Ajar, Nilai, dll)" },
                    { id: "atp", name: "2. Supervisi Penelaahan ATP", desc: "12 Indikator (Identitas, CP, TP, Variasi, Kriteria Alur, P3)" },
                    { id: "pelaksanaan", name: "3. Supervisi Pelaksanaan Pembelajaran", desc: "13 Indikator (Pendahuluan, Penguasaan Materi, Strategi, & Inti)" },
                  ].map((inst) => {
                    const isChecked = autoFillSelectedTypes.includes(inst.id as TeacherAdminSupervisionType);
                    return (
                      <label
                        key={inst.id}
                        className={`flex items-start gap-3 p-3 rounded-2xl border transition cursor-pointer ${
                          isChecked
                            ? "bg-teal-50/60 dark:bg-teal-950/20 border-teal-300 dark:border-teal-700"
                            : "bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/60 opacity-80"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setAutoFillSelectedTypes((prev) => [...prev, inst.id as TeacherAdminSupervisionType]);
                            } else {
                              setAutoFillSelectedTypes((prev) => prev.filter((t) => t !== inst.id));
                            }
                          }}
                          className="mt-0.5 w-4 h-4 rounded text-teal-600 focus:ring-teal-500 border-slate-300"
                        />
                        <div className="flex-1">
                          <div className="font-bold text-slate-800 dark:text-slate-200">{inst.name}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{inst.desc}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* 2. Pilihan Target Guru */}
              <div className="space-y-2">
                <label className="font-bold text-slate-800 dark:text-slate-200 block">
                  2. Sasaran Pengisian:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label
                    className={`p-3 rounded-2xl border transition cursor-pointer flex items-start gap-2.5 ${
                      autoFillOnlyMissing
                        ? "bg-teal-50/60 dark:bg-teal-950/20 border-teal-300 dark:border-teal-700"
                        : "bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/60"
                    }`}
                  >
                    <input
                      type="radio"
                      name="autoFillTarget"
                      checked={autoFillOnlyMissing}
                      onChange={() => setAutoFillOnlyMissing(true)}
                      className="mt-0.5 text-teal-600 focus:ring-teal-500"
                    />
                    <div>
                      <div className="font-bold text-slate-800 dark:text-slate-200">
                        Hanya Guru Belum Dinilai (Rekomendasi)
                      </div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Menjaga agar data nilai guru yang sudah diedit manual tidak tertimpa.
                      </div>
                    </div>
                  </label>

                  <label
                    className={`p-3 rounded-2xl border transition cursor-pointer flex items-start gap-2.5 ${
                      !autoFillOnlyMissing
                        ? "bg-teal-50/60 dark:bg-teal-950/20 border-teal-300 dark:border-teal-700"
                        : "bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/60"
                    }`}
                  >
                    <input
                      type="radio"
                      name="autoFillTarget"
                      checked={!autoFillOnlyMissing}
                      onChange={() => setAutoFillOnlyMissing(false)}
                      className="mt-0.5 text-teal-600 focus:ring-teal-500"
                    />
                    <div>
                      <div className="font-bold text-slate-800 dark:text-slate-200">
                        Perbarui Seluruh 17 Guru
                      </div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Membuat ulang / menimpa draf nilai 17 guru sesuai jadwal resmi Juli 2026.
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* 3. Pilihan Profil Nilai & Catatan Telaah */}
              <div className="space-y-2">
                <label className="font-bold text-slate-800 dark:text-slate-200 block">
                  3. Profil Mutu Penilaian Awal:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label
                    className={`p-3 rounded-2xl border transition cursor-pointer flex items-start gap-2.5 ${
                      autoFillPreset === "sangat_baik"
                        ? "bg-teal-50/60 dark:bg-teal-950/20 border-teal-300 dark:border-teal-700"
                        : "bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/60"
                    }`}
                  >
                    <input
                      type="radio"
                      name="autoFillPreset"
                      checked={autoFillPreset === "sangat_baik"}
                      onChange={() => setAutoFillPreset("sangat_baik")}
                      className="mt-0.5 text-teal-600 focus:ring-teal-500"
                    />
                    <div>
                      <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                        <span>🌟</span>
                        <span>Rekomendasi Sangat Baik</span>
                      </div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Skor maksimal 2 pada komponen dengan catatan apresiasi &amp; penguatan berbasis mapel.
                      </div>
                    </div>
                  </label>

                  <label
                    className={`p-3 rounded-2xl border transition cursor-pointer flex items-start gap-2.5 ${
                      autoFillPreset === "baik"
                        ? "bg-teal-50/60 dark:bg-teal-950/20 border-teal-300 dark:border-teal-700"
                        : "bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/60"
                    }`}
                  >
                    <input
                      type="radio"
                      name="autoFillPreset"
                      checked={autoFillPreset === "baik"}
                      onChange={() => setAutoFillPreset("baik")}
                      className="mt-0.5 text-teal-600 focus:ring-teal-500"
                    />
                    <div>
                      <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                        <span>👍</span>
                        <span>Rekomendasi Baik (Variatif)</span>
                      </div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Kombinasi skor 2 &amp; 1 (Predikat Baik) dengan catatan ruang evaluasi perbaikan.
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* 4. Pratinjau 17 Guru yang Terjadwal */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div className="flex justify-between items-center mb-2">
                  <div className="font-bold text-slate-700 dark:text-slate-300">
                    Daftar 17 Guru Terjadwal (15 s/d 28 Juli 2026):
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Bebas benturan &amp; libur akhir pekan
                  </div>
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                  {schedules.map((s, idx) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between text-[11px] py-1 border-b border-slate-200/50 dark:border-slate-700/50 last:border-none"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 text-slate-400 font-mono text-[10px]">{idx + 1}.</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{s.teacher_name}</span>
                        <span className="text-slate-500">({s.subject})</span>
                      </div>
                      <div className="text-slate-400 font-mono text-[10px]">{s.date_formatted.split(",")[1]?.trim() || s.date}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex flex-wrap justify-between items-center gap-3 shrink-0">
              <div className="text-[11px] text-slate-500">
                * Hasil generate otomatis tersimpan ke server dan siap dicetak / diedit.
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAutoFillModalOpen(false)}
                  disabled={isAutoGenerating}
                  className="px-4 py-2 text-xs font-bold rounded-xl text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleExecuteBatchAutoFill}
                  disabled={isAutoGenerating || autoFillSelectedTypes.length === 0}
                  className="px-5 py-2 text-xs font-extrabold rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-indigo-600 hover:from-amber-600 hover:to-indigo-700 text-white shadow-md shadow-amber-500/20 transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isAutoGenerating ? (
                    <>
                      <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white" />
                      <span>Sedang Mengisi Otomatis...</span>
                    </>
                  ) : (
                    <>
                      <span>⚡</span>
                      <span>Mulai Isi Otomatis Sekarang</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL PRINT DOKUMEN SUPERVISI (DENGAN KOP RESMI SEKOLAH)                  */}
      {/* ========================================================================= */}
      {printModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static print:block animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-5xl w-full h-[95vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden print:w-full print:h-auto print:border-none print:shadow-none print:rounded-none print:block print:static">
            
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/80 print:hidden shrink-0">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>🖨️</span>
                  <span>
                    {printMode === "schedule"
                      ? "Cetak Jadwal Resmi Supervisi Administrasi Guru"
                      : printMode === "recap"
                      ? "Cetak Rekapitulasi Supervisi Administrasi Guru"
                      : printIsBlank
                      ? "Cetak Lembar Blanko Instrumen Kosong"
                      : `Cetak Dokumen Hasil Supervisi - ${printRecord?.teacher_name}`}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border border-teal-300">
                    Kop Resmi Sekolah
                  </span>
                </h2>
                <p className="text-[11px] text-slate-500">
                  {printMode === "recap" || printMode === "schedule"
                    ? "Format cetak A4 landscape standar kedinasan dengan lembar pengesahan tanda tangan."
                    : "Dokumen siap cetak format A4 portrait standar kedinasan dengan lembar pengesahan tanda tangan."}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (printMode === "schedule") {
                      setDocumentPrintTitle("jadwal_supervisi_administrasi_guru_juli_2026", "jadwal");
                    } else if (printMode === "recap") {
                      setDocumentPrintTitle("rekapitulasi_supervisi_administrasi_guru", "rekap");
                    } else {
                      const docType = printIsBlank ? blankInstrumentType : printRecord?.instrument_type || "administrasi";
                      const targetName = printIsBlank ? "blanko" : printRecord?.teacher_name ? printRecord.teacher_name.replace(/[^a-zA-Z0-9]/g, "_") : "guru";
                      setDocumentPrintTitle(`supervisi_${docType}`, targetName);
                    }
                    window.print();
                  }}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-md shadow-teal-500/20 cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  <span>Cetak / Simpan sebagai PDF (Save As PDF)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPrintModalOpen(false)}
                  className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition text-slate-500 font-bold text-lg leading-none cursor-pointer"
                  title="Tutup"
                >
                  &times;
                </button>
              </div>
            </div>

            {/* Print Body */}
            <div className="p-4 sm:p-8 overflow-y-auto flex-1 bg-slate-200 dark:bg-slate-950 text-black custom-scrollbar print:p-0 print:bg-white print:overflow-visible print:block print:static">
              <div
                id="admin-supervision-printable-area"
                className={`w-full mx-auto bg-white text-black shadow-2xl rounded-sm p-6 sm:p-10 print:p-0 print:m-0 print:shadow-none print:w-full print:border-none ${
                  printMode === "recap" || printMode === "schedule" ? "max-w-[297mm]" : "max-w-[210mm]"
                }`}
              >
                {printMode === "schedule" ? (
                  <TeacherAdminSupervisionSchedulePrintDocument
                    schedules={schedules}
                    appConfig={appConfig}
                    headmasterSignature={headmasterSignature}
                  />
                ) : printMode === "recap" ? (
                  <TeacherAdminSupervisionRecapPrintDocument
                    records={records}
                    appConfig={appConfig}
                    academicYear="2026/2027"
                    semester="Ganjil"
                    filterTeacherId={printFilterTeacherId}
                    headmasterSignature={headmasterSignature}
                  />
                ) : (
                  <TeacherAdminSupervisionPrintDocument
                    record={printRecord}
                    instrumentType={printIsBlank ? blankInstrumentType : printRecord?.instrument_type}
                    appConfig={appConfig}
                    isBlank={printIsBlank}
                    headmasterSignature={headmasterSignature}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Print Isolation Styles */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          @page {
            size: ${printMode === "recap" || printMode === "schedule" ? "A4 landscape" : "A4 portrait"};
            margin: 12mm 15mm 15mm 15mm;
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
            font-family: 'Times New Roman', Times, serif !important;
          }
          body * {
            visibility: hidden;
          }
          #admin-supervision-printable-area, #admin-supervision-printable-area * {
            visibility: visible;
          }
          #admin-supervision-printable-area {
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
