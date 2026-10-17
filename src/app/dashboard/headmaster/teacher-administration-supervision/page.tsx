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
} from "@/types/teacher-administration-supervision";
import TeacherAdminSupervisionPrintDocument from "@/components/instruments/TeacherAdminSupervisionPrintDocument";
import { setDocumentPrintTitle, formatPersonNameWithTitle } from "@/lib/print-helpers";

export default function TeacherAdministrationSupervisionPage() {
  const { profile, isHeadmaster, isSuperAdmin, loading: profileLoading } = useProfile();

  // Active Tab
  const [activeTab, setActiveTab] = useState<TeacherAdminSupervisionType | "recap">("administrasi");

  // Data State
  const [records, setRecords] = useState<TeacherAdminSupervisionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [appConfig, setAppConfig] = useState<any>(null);

  // Teacher Profiles for dropdown selection
  const [teachersList, setTeachersList] = useState<{ id: string; full_name: string; employee_number: string }[]>([]);

  // Modal Input / Edit State
  const [inputModalOpen, setInputModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TeacherAdminSupervisionRecord | null>(null);
  const [targetInstrumentType, setTargetInstrumentType] = useState<TeacherAdminSupervisionType>("administrasi");

  // Form Fields
  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [formTeacherName, setFormTeacherName] = useState("");
  const [formTeacherNip, setFormTeacherNip] = useState("");
  const [formSubject, setFormSubject] = useState("");
  const [formClassName, setFormClassName] = useState("");
  const [formTeachingHours, setFormTeachingHours] = useState("");
  const [formTopic, setFormTopic] = useState("");
  const [formDate, setFormDate] = useState(new Date().toISOString().split("T")[0]);
  const [formScores, setFormScores] = useState<Record<number, number>>({});
  const [formNotesPerItem, setFormNotesPerItem] = useState<Record<number, string>>({});
  const [formGeneralNotes, setFormGeneralNotes] = useState("");
  const [formFollowUp, setFormFollowUp] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Print Modal State
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printRecord, setPrintRecord] = useState<TeacherAdminSupervisionRecord | null>(null);
  const [printIsBlank, setPrintIsBlank] = useState(false);
  const [blankInstrumentType, setBlankInstrumentType] = useState<TeacherAdminSupervisionType>("administrasi");

  // Fetch App Config and Teachers
  useEffect(() => {
    async function loadInitial() {
      try {
        const { data: configData } = await supabase.from("app_config").select("*").eq("id", 1).maybeSingle();
        if (configData) setAppConfig(configData);

        // Fetch teachers
        const { data: teachersData } = await supabase
          .from("profiles")
          .select("id, full_name, employee_number, profile_roles!inner(roles!inner(code))")
          .eq("profile_roles.roles.code", "TEACHER")
          .order("full_name", { ascending: true });

        if (teachersData) {
          setTeachersList(teachersData as any);
        }
      } catch (err) {
        console.warn("Failed to load initial config/teachers:", err);
      }
    }
    loadInitial();
  }, []);

  // Fetch Supervision Records
  async function loadRecords() {
    try {
      setLoading(true);
      const res = await fetch("/api/headmaster/teacher-administration-supervision");
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setRecords(json.data);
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
    setSelectedTeacherId(rec.teacher_id || "");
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

  // Handle Teacher Select Dropdown
  const handleSelectTeacher = (teacherId: string) => {
    setSelectedTeacherId(teacherId);
    const found = teachersList.find((t) => t.id === teacherId);
    if (found) {
      setFormTeacherName(found.full_name);
      setFormTeacherNip(found.employee_number || "");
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
      alert("Silakan masukkan Mata Pelajaran.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        id: editingRecord?.id,
        instrument_type: targetInstrumentType,
        teacher_id: selectedTeacherId || undefined,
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
    setPrintIsBlank(false);
    setPrintModalOpen(true);
  };

  const handleOpenPrintBlank = (type: TeacherAdminSupervisionType) => {
    setBlankInstrumentType(type);
    setPrintRecord(null);
    setPrintIsBlank(true);
    setPrintModalOpen(true);
  };

  // Items for the current target in modal
  const currentModalItems: SupervisionItemDef[] = useMemo(() => {
    if (targetInstrumentType === "administrasi") return ADMINISTRATION_SUPERVISION_ITEMS;
    if (targetInstrumentType === "atp") return ATP_SUPERVISION_ITEMS;
    return LEARNING_EXECUTION_ITEMS;
  }, [targetInstrumentType]);

  // Filtered List for Current Tab
  const filteredRecords = useMemo(() => {
    if (activeTab === "recap") return records;
    return records.filter((r) => {
      const matchesType = r.instrument_type === activeTab;
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        r.teacher_name.toLowerCase().includes(q) ||
        r.subject.toLowerCase().includes(q) ||
        r.class_name.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [records, activeTab, searchQuery]);

  // Access Guard
  if (profileLoading) {
    return (
      <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <span className="text-xs text-slate-500 font-medium">Memeriksa hak akses kepala sekolah...</span>
      </div>
    );
  }

  if (!isHeadmaster && !isSuperAdmin) {
    return (
      <div className="max-w-2xl mx-auto p-12 text-center glass-card rounded-3xl mt-12 space-y-4">
        <div className="text-4xl">🔒</div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Akses Dibatasi</h2>
        <p className="text-sm text-slate-500">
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
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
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
              onClick={() => handleOpenPrintBlank(activeTab === "recap" ? "administrasi" : activeTab)}
              className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-slate-300 dark:border-slate-700 cursor-pointer shadow-sm"
              title="Cetak lembar instrumen kosong resmi dengan Kop Sekolah"
            >
              <span>📄</span>
              <span>Cetak Blanko Kosong</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenCreateModal(activeTab === "recap" ? "administrasi" : activeTab)}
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
      {activeTab !== "recap" && (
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
              placeholder="Cari nama guru, mata pelajaran, kelas..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 dark:focus:ring-teal-900/30 transition shadow-sm"
            />
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <span>Menampilkan {filteredRecords.length} dari {records.filter((r) => r.instrument_type === activeTab).length} data supervisi</span>
          </div>
        </div>
      )}

      {/* LIST SUPERVISION CARDS (Tab 1, 2, 3) */}
      {activeTab !== "recap" && (
        <div className="space-y-4 print:hidden">
          {loading ? (
            <div className="glass-card p-12 text-center flex flex-col items-center gap-3 rounded-2xl">
              <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-xs font-medium text-slate-500">Memuat data supervisi administrasi...</span>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="glass-card text-center py-12 px-4 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
              <div className="text-3xl">📝</div>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                Belum ada data supervisi untuk instrumen ini.
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Kepala sekolah dapat langsung menginput data supervisi untuk guru dengan mengklik tombol di bawah.
              </p>
              <button
                type="button"
                onClick={() => handleOpenCreateModal(activeTab)}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
              >
                ➕ Input Supervisi Sekarang
              </button>
            </div>
          ) : (
            <div className="grid gap-3 grid-cols-1">
              {filteredRecords.map((item) => (
                <div
                  key={item.id}
                  className="glass-card p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition hover:border-teal-500/50"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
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
                    <button
                      type="button"
                      onClick={() => handleOpenPrintRecord(item)}
                      className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-xl text-xs font-bold transition flex items-center gap-1 shadow-sm cursor-pointer"
                      title="Cetak Dokumen Hasil Supervisi Lengkap dengan Kop Sekolah"
                    >
                      <span>🖨️</span>
                      <span>Cetak</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(item)}
                      className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg transition text-xs font-bold cursor-pointer"
                      title="Edit Nilai & Catatan"
                    >
                      ✏️ Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteRecord(item)}
                      className="p-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900 text-rose-600 rounded-lg transition text-xs font-bold cursor-pointer"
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

          {/* Tabel Rekapitulasi Kolektif */}
          <div className="glass-card p-5 rounded-3xl space-y-4 shadow-sm border border-slate-200 dark:border-slate-800">
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
              <span>📋</span>
              <span>Matriks Rekapitulasi Hasil Supervisi Administrasi Guru</span>
            </h3>

            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <th className="p-3">No</th>
                    <th className="p-3">Nama Guru & NIP</th>
                    <th className="p-3">Mata Pelajaran</th>
                    <th className="p-3">Jenis Instrumen</th>
                    <th className="p-3 text-center">Skor Perolehan</th>
                    <th className="p-3 text-center">Nilai Akhir (%)</th>
                    <th className="p-3 text-center">Ketercapaian</th>
                    <th className="p-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        Belum ada data supervisi yang diinput.
                      </td>
                    </tr>
                  ) : (
                    records.map((r, i) => (
                      <tr key={r.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                        <td className="p-3 font-semibold text-slate-400">{i + 1}</td>
                        <td className="p-3 font-bold text-slate-900 dark:text-white">
                          {r.teacher_name}
                          {r.teacher_nip && <div className="text-[10px] text-slate-400 font-mono">NIP. {r.teacher_nip}</div>}
                        </td>
                        <td className="p-3">{r.subject} ({r.class_name || "Kelas —"})</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {r.instrument_type === "administrasi" ? "1. Administrasi Ajar" : r.instrument_type === "atp" ? "2. Telaah ATP" : "3. Pelaksanaan Ajar"}
                          </span>
                        </td>
                        <td className="p-3 text-center font-bold">{r.total_score} / {r.max_score}</td>
                        <td className="p-3 text-center font-bold text-teal-600 dark:text-teal-400">{r.percentage}%</td>
                        <td className="p-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              r.predicate === "Sangat Baik"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : r.predicate === "Baik"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                : r.predicate === "Cukup"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                            }`}
                          >
                            {r.predicate}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleOpenPrintRecord(r)}
                            className="p-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold cursor-pointer transition"
                            title="Cetak Berkas Ini"
                          >
                            🖨️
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
                  Isi data guru dan berikan skor sesuai rubrik resmi yang telah ditentukan.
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
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/60 space-y-4">
                <div className="font-bold text-xs uppercase tracking-wider text-slate-500">
                  Identitas Supervisi
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Select Registered Teacher */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Pilih Guru (Daftar Guru Sekolah):
                    </label>
                    <select
                      value={selectedTeacherId}
                      onChange={(e) => handleSelectTeacher(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition"
                    >
                      <option value="">-- Pilih dari Daftar Guru --</option>
                      {teachersList.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.full_name} {t.employee_number ? `(${t.employee_number})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Nama Guru (Editable) */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Nama Guru: <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formTeacherName}
                      onChange={(e) => setFormTeacherName(e.target.value)}
                      placeholder="Nama lengkap guru beserta gelar"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition"
                    />
                  </div>

                  {/* NIP Guru */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      NIP / NUPTK:
                    </label>
                    <input
                      type="text"
                      value={formTeacherNip}
                      onChange={(e) => setFormTeacherNip(e.target.value)}
                      placeholder="Nomor Induk Pegawai guru"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition"
                    />
                  </div>

                  {/* Mata Pelajaran */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Mata Pelajaran: <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formSubject}
                      onChange={(e) => setFormSubject(e.target.value)}
                      placeholder="Misal: Biologi, Matematika, Kimia"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition"
                    />
                  </div>

                  {/* Kelas / Semester */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Kelas / Semester:
                    </label>
                    <input
                      type="text"
                      value={formClassName}
                      onChange={(e) => setFormClassName(e.target.value)}
                      placeholder="Misal: X-A / Semester Ganjil"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition"
                    />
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

              {/* Rubrik Penilaian Interaktif */}
              <div className="space-y-3">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div className="font-bold text-xs uppercase tracking-wider text-slate-500">
                    Butir Penilaian Instrumen ({currentModalItems.length} Butir)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Klik nilai: <strong>0</strong> (Tidak/Tdk Sesuai) &bull; <strong>1</strong> (Kurang Sesuai) &bull; <strong>2</strong> (Ada & Sesuai)
                  </div>
                </div>

                <div className="space-y-2">
                  {currentModalItems.map((item, idx) => {
                    const currentScore = formScores[item.item_no] ?? null;
                    const currentNote = formNotesPerItem[item.item_no] || "";
                    const isNewCategory =
                      item.category && (idx === 0 || currentModalItems[idx - 1].category !== item.category);

                    return (
                      <React.Fragment key={item.item_no}>
                        {isNewCategory && (
                          <div className="pt-2 pb-1 font-black text-xs text-teal-800 dark:text-teal-300 uppercase tracking-wider border-b border-teal-500/20">
                            {item.category}
                          </div>
                        )}
                        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-800/60 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                          <div className="flex-1 space-y-0.5">
                            <div className="text-xs font-bold text-slate-900 dark:text-white flex items-start gap-1.5">
                              <span className="text-teal-600 dark:text-teal-400 shrink-0">{item.item_no}.</span>
                              <span>{item.name}</span>
                            </div>
                            {item.description && (
                              <div className="text-[11px] text-slate-400 pl-4">{item.description}</div>
                            )}
                            <input
                              type="text"
                              value={currentNote}
                              onChange={(e) => handleSetItemNote(item.item_no, e.target.value)}
                              placeholder="Catatan / keterangan khusus (opsional)..."
                              className="mt-1 w-full max-w-md px-2.5 py-1 text-[11px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 outline-none focus:border-teal-500"
                            />
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                            <button
                              type="button"
                              onClick={() => handleSetScore(item.item_no, 0)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
                                currentScore === 0
                                  ? "bg-rose-600 text-white shadow"
                                  : "bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                              }`}
                              title="0: Tidak Ada / Tidak Sesuai"
                            >
                              0
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSetScore(item.item_no, 1)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
                                currentScore === 1
                                  ? "bg-amber-600 text-white shadow"
                                  : "bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                              }`}
                              title="1: Ada tetapi tidak sesuai / Kurang lengkap"
                            >
                              1
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSetScore(item.item_no, 2)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
                                currentScore === 2
                                  ? "bg-emerald-600 text-white shadow"
                                  : "bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                              }`}
                              title="2: Ada dan sesuai / Lengkap sesuai"
                            >
                              2
                            </button>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              {/* Catatan Supervisor & Tindak Lanjut */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Catatan Supervisor:
                  </label>
                  <textarea
                    rows={3}
                    value={formGeneralNotes}
                    onChange={(e) => setFormGeneralNotes(e.target.value)}
                    placeholder="Tuliskan catatan umum mengenai administrasi pembelajaran guru..."
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-teal-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Rencana Tindak Lanjut:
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
                    {printIsBlank
                      ? "Cetak Lembar Blanko Instrumen Kosong"
                      : `Cetak Dokumen Hasil Supervisi - ${printRecord?.teacher_name}`}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border border-teal-300">
                    Kop Resmi Sekolah
                  </span>
                </h2>
                <p className="text-[11px] text-slate-500">
                  Dokumen siap cetak format A4 portrait standar kedinasan dengan lembar pengesahan tanda tangan.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const docType = printIsBlank ? blankInstrumentType : printRecord?.instrument_type || "administrasi";
                    const targetName = printIsBlank ? "blanko" : printRecord?.teacher_name || "guru";
                    setDocumentPrintTitle(`supervisi_${docType}`, targetName);
                    window.print();
                  }}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-md shadow-teal-500/20 cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  <span>Cetak / Simpan PDF</span>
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
                className="w-full max-w-[210mm] mx-auto bg-white text-black shadow-2xl rounded-sm p-6 sm:p-10 print:p-0 print:m-0 print:shadow-none print:max-w-none print:w-full print:border-none"
              >
                <TeacherAdminSupervisionPrintDocument
                  record={printRecord}
                  instrumentType={printIsBlank ? blankInstrumentType : printRecord?.instrument_type}
                  appConfig={appConfig}
                  isBlank={printIsBlank}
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
            size: A4 portrait;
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
