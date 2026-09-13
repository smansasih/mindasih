"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import AddInstrumentModal, { TARGET_ROLE_OPTIONS } from "@/components/instruments/AddInstrumentModal";
import { LESSON_PLAN_PPB_ASPECTS } from "@/types/lesson-plan-analysis";
import { setDocumentPrintTitle } from "@/lib/print-helpers";
import { getSchools, type SchoolItem } from "@/services/schools/schools";
import {
  getInstrumentSchoolsMapping,
  updateInstrumentSchoolScope,
  type InstrumentScopeMap,
  isInstrumentAccessibleBySchool,
} from "@/services/instruments/instrumentScope";
import {
  createAdminInstrument,
  updateAdminInstrument,
  deleteAdminInstrument,
  addAdminQuestion,
  updateAdminQuestion,
  deleteAdminQuestion,
} from "@/services/instruments/instrumentsAdmin";
import {
  parseQuestionInfo,
  formatQuestionText,
  type QuestionType,
  type StatementFormat,
} from "@/lib/question-types";

type Instrument = {
  id: string;
  title: string;
  description: string;
  is_active: boolean;
  target_role?: string;
  created_at?: string;
};

type Stage = {
  id: string;
  stage_number: number;
  title: string;
  description: string;
};

type Question = {
  id: string;
  stage_id: string;
  question_text: string;
  order_number: number;
};

type QuestionModalData = {
  isOpen: boolean;
  isEditing: boolean;
  questionId?: string;
  stageId: string;
  stageNumber: number;
  stageTitle: string;
  cleanText: string;
  type: QuestionType;
  statementFormat: StatementFormat;
  orderNumber: number;
};

export default function AdminInstrumentsPage() {
  const { profile, isSuperAdmin, isHeadmaster, isAdmin, loading: profileLoading } = useProfile();
  const [instruments, setInstruments] = useState<Instrument[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [schoolFilter, setSchoolFilter] = useState<string>("ALL");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Multi-school data
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [scopeMap, setScopeMap] = useState<InstrumentScopeMap>({});
  const [scopeModalInst, setScopeModalInst] = useState<Instrument | null>(null);
  const [modalSchoolType, setModalSchoolType] = useState<"ALL" | "SPECIFIC">("ALL");
  const [modalSelectedSchoolIds, setModalSelectedSchoolIds] = useState<string[]>([]);
  const [savingScope, setSavingScope] = useState(false);
  
  // Selected Instrument Detail
  const [selectedInst, setSelectedInst] = useState<Instrument | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  
  // Question Modal & Edit state
  const [questionModal, setQuestionModal] = useState<QuestionModalData | null>(null);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [editingInst, setEditingInst] = useState<boolean>(false);
  const [instForm, setInstForm] = useState({ title: "", description: "", target_role: "Warga Sekolah" });
  const [savingInst, setSavingInst] = useState(false);

  async function loadInstruments() {
    setLoading(true);
    try {
      // 1. Ambil seluruh data instrumen
      const { data: instData, error: instError } = await supabase.from("instruments").select("*");
      if (instError) throw instError;

      // 2. Ambil pemetaan cakupan sekolah
      const mapping = await getInstrumentSchoolsMapping();
      setScopeMap(mapping || {});

      // 3. Ambil daftar sekolah secara aman
      const { data: schoolsData } = await supabase
        .from("schools")
        .select("id, name, code, is_active")
        .eq("is_active", true)
        .order("name", { ascending: true });

      setSchools((schoolsData as any) || []);

      if (instData) {
        const roleOrder: Record<string, number> = { "Warga Sekolah": 1, "Guru": 2, "Tendik": 3, "Siswa": 4, "Komite": 5 };
        const sorted = instData.sort((a, b) => {
          const orderA = roleOrder[a.target_role || ""] || 99;
          const orderB = roleOrder[b.target_role || ""] || 99;
          if (orderA !== orderB) return orderA - orderB;
          return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        });
        setInstruments(sorted);
      } else {
        setInstruments([]);
      }
    } catch (err) {
      console.error("Gagal memuat instrumen:", err);
      setInstruments([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isSuperAdmin || isHeadmaster || isAdmin) {
      loadInstruments();
    }
  }, [isSuperAdmin, isHeadmaster, isAdmin]);

  const loadInstrumentDetails = async (inst: Instrument) => {
    setSelectedInst(inst);
    setInstForm({
      title: inst.title,
      description: inst.description || "",
      target_role: inst.target_role || "Warga Sekolah",
    });
    setEditingInst(false);
    setLoading(true);
    
    // Load stages
    const { data: stgData } = await supabase
      .from("instrument_stages")
      .select("*")
      .eq("instrument_id", inst.id)
      .order("stage_number", { ascending: true });
      
    setStages(stgData || []);
    
    // Load questions
    if (stgData && stgData.length > 0) {
      const stageIds = stgData.map(s => s.id);
      const { data: qData } = await supabase
        .from("questions")
        .select("*")
        .in("stage_id", stageIds)
        .order("order_number", { ascending: true });
      setQuestions(qData || []);
    } else {
      setQuestions([]);
    }
    
    setLoading(false);
  };

  const openScopeModal = (inst: Instrument) => {
    setScopeModalInst(inst);
    const assigned = scopeMap[inst.id] || ["ALL"];
    if (assigned.includes("ALL")) {
      setModalSchoolType("ALL");
      setModalSelectedSchoolIds([]);
    } else {
      setModalSchoolType("SPECIFIC");
      setModalSelectedSchoolIds(assigned);
    }
  };

  const handleSaveScope = async () => {
    if (!scopeModalInst) return;
    setSavingScope(true);
    try {
      const targetIds = modalSchoolType === "ALL" ? ["ALL"] : modalSelectedSchoolIds;
      await updateInstrumentSchoolScope(scopeModalInst.id, targetIds);
      setScopeMap(prev => ({
        ...prev,
        [scopeModalInst.id]: targetIds,
      }));
      setScopeModalInst(null);
      alert("Cakupan akses sekolah untuk instrumen ini berhasil diperbarui!");
    } catch (err: any) {
      alert("Gagal memperbarui cakupan sekolah: " + err.message);
    } finally {
      setSavingScope(false);
    }
  };

  const toggleModalSchool = (schoolId: string) => {
    setModalSelectedSchoolIds(prev =>
      prev.includes(schoolId) ? prev.filter(id => id !== schoolId) : [...prev, schoolId]
    );
  };

  const handleOpenAddQuestion = (stage: Stage) => {
    const stageQs = questions.filter(q => q.stage_id === stage.id);
    const nextOrder = stageQs.length > 0 ? Math.max(...stageQs.map(q => q.order_number)) + 1 : 1;
    setQuestionModal({
      isOpen: true,
      isEditing: false,
      stageId: stage.id,
      stageNumber: stage.stage_number,
      stageTitle: stage.title,
      cleanText: "",
      type: "statement",
      statementFormat: stage.stage_number === 2 ? "skala_4" : "ya_tidak",
      orderNumber: nextOrder,
    });
  };

  const handleOpenEditQuestion = (q: Question, stage: Stage) => {
    const parsed = parseQuestionInfo(q.question_text, stage.stage_number);
    setQuestionModal({
      isOpen: true,
      isEditing: true,
      questionId: q.id,
      stageId: stage.id,
      stageNumber: stage.stage_number,
      stageTitle: stage.title,
      cleanText: parsed.cleanText,
      type: parsed.type,
      statementFormat: parsed.statementFormat,
      orderNumber: q.order_number,
    });
  };

  const handleSaveQuestionModal = async () => {
    if (!questionModal || !selectedInst) return;
    if (!questionModal.cleanText.trim()) {
      alert("Teks butir pertanyaan / pernyataan tidak boleh kosong.");
      return;
    }
    setSavingQuestion(true);
    try {
      const formattedText = formatQuestionText(
        questionModal.cleanText,
        questionModal.type,
        questionModal.statementFormat
      );

      if (questionModal.isEditing && questionModal.questionId) {
        const updated = await updateAdminQuestion(selectedInst.id, {
          question_id: questionModal.questionId,
          question_text: formattedText,
          order_number: Number(questionModal.orderNumber) || 1,
        });
        setQuestions(
          questions.map(q =>
            q.id === questionModal.questionId
              ? { ...q, ...updated, question_text: formattedText, order_number: Number(questionModal.orderNumber) || 1 }
              : q
          )
        );
      } else {
        const created = await addAdminQuestion(selectedInst.id, {
          stage_id: questionModal.stageId,
          question_text: formattedText,
          order_number: Number(questionModal.orderNumber) || 1,
        });
        setQuestions([...questions, created]);
      }
      setQuestionModal(null);
    } catch (err: any) {
      alert("Gagal menyimpan butir: " + err.message);
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!confirm("Hapus butir instrumen ini?") || !selectedInst) return;
    try {
      await deleteAdminQuestion(selectedInst.id, id);
      setQuestions(questions.filter(q => q.id !== id));
    } catch (err: any) {
      alert("Gagal menghapus: " + err.message);
    }
  };

  const handleSaveInst = async () => {
    if (!selectedInst) return;
    if (!instForm.title.trim()) {
      alert("Judul instrumen tidak boleh kosong.");
      return;
    }
    setSavingInst(true);
    try {
      const updated = await updateAdminInstrument(selectedInst.id, {
        title: instForm.title.trim(),
        description: instForm.description.trim(),
        target_role: instForm.target_role,
      });
      
      setInstruments(instruments.map(i => i.id === selectedInst.id ? { ...i, ...updated } : i));
      setSelectedInst(prev => prev ? { ...prev, ...updated } : updated);
      setEditingInst(false);
      alert("Instrumen berhasil diperbarui!");
    } catch (err: any) {
      alert("Gagal menyimpan: " + err.message);
    } finally {
      setSavingInst(false);
    }
  };

  const handleToggleActive = async (instId: string, currentStatus: boolean, roleToActivate?: string) => {
    if (currentStatus) {
      if (!confirm("Nonaktifkan instrumen ini? Pengguna tidak akan dapat mengisi instrumen ini.")) return;
      setLoading(true);
      try {
        await updateAdminInstrument(instId, { is_active: false, target_role: roleToActivate });
        await loadInstruments();
        if (selectedInst && selectedInst.id === instId) {
          setSelectedInst({ ...selectedInst, is_active: false });
        }
      } catch (err: any) {
        alert("Gagal menonaktifkan: " + err.message);
      } finally {
        setLoading(false);
      }
      return;
    }

    const confirmMsg = roleToActivate === "Warga Sekolah"
      ? `Aktifkan instrumen umum ini? Instrumen umum untuk [Warga Sekolah] akan aktif bagi seluruh Guru, Tendik, dan Siswa.`
      : `Aktifkan instrumen ini untuk target peran [${roleToActivate}]?`;

    if (!confirm(confirmMsg)) return;
    
    setLoading(true);
    try {
      await updateAdminInstrument(instId, { is_active: true, target_role: roleToActivate });
      await loadInstruments();
      
      if (selectedInst && selectedInst.id === instId) {
        setSelectedInst({ ...selectedInst, is_active: true });
      }
      
      alert("Instrumen berhasil diaktifkan!");
    } catch (err: any) {
      alert("Gagal mengaktifkan: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteInstrument = async (id: string) => {
    if (!confirm("Hapus instrumen ini? PERINGATAN: Semua data tahapan dan pertanyaan terkait instrumen ini juga akan terhapus. Tindakan ini tidak dapat dibatalkan!")) return;
    
    setLoading(true);
    try {
      await deleteAdminInstrument(id);
      
      setInstruments(instruments.filter(i => i.id !== id));
      if (selectedInst?.id === id) {
        setSelectedInst(null);
      }
      alert("Instrumen berhasil dihapus!");
    } catch (err: any) {
      alert("Gagal menghapus instrumen: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSeedPPBInstrument = async () => {
    const existing = instruments.find(
      (i) => i.title === "Instrumen Analisis Perencanaan Pembelajaran Terintegrasi PPB"
    );
    if (existing) {
      loadInstrumentDetails(existing);
      alert("Instrumen Analisis Perencanaan Pembelajaran Terintegrasi PPB sudah ada dan kini terbuka.");
      return;
    }

    if (!confirm("Tambahkan 'Instrumen Analisis Perencanaan Pembelajaran Terintegrasi PPB' khusus Guru dengan 10 butir aspek ke dalam sistem?")) {
      return;
    }

    setLoading(true);
    try {
      const createdInst = await createAdminInstrument({
        title: "Instrumen Analisis Perencanaan Pembelajaran Terintegrasi PPB",
        description:
          "Telaah Rencana Pembelajaran Guru terintegrasi Pola Pikir Bertumbuh untuk di supervisi oleh Kepala Sekolah.",
        is_active: true,
        target_role: "Guru",
        school_ids: ["ALL"],
        stages: [
          {
            stage_number: 1,
            title: "10 Aspek Telaah Perencanaan Pembelajaran Terintegrasi PPB",
            description:
              "Guru menjawab Ya/Tidak dan mencantumkan bukti kalimat dalam RPP. Kepala Sekolah memberikan catatan kritis dan saran perbaikan.",
            required_questions_count: 10,
            questions: LESSON_PLAN_PPB_ASPECTS.map((aspect) => ({
              order_number: aspect.number,
              question_text: aspect.aspect,
            })),
          },
        ],
      });

      await loadInstruments();
      loadInstrumentDetails(createdInst as any);
      alert("Instrumen Analisis Perencanaan Pembelajaran Terintegrasi PPB berhasil ditambahkan!");
    } catch (err: any) {
      alert("Gagal menambahkan instrumen: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExportInstrument = () => {
    const instTitle = selectedInst?.title || "instrumen";
    setDocumentPrintTitle(`instrumen_${instTitle}`, profile?.full_name || "admin");
    window.print();
  };

  // Helper to render school badge for each instrument
  const renderSchoolBadge = (instId: string) => {
    const targets = scopeMap[instId] || ["ALL"];
    if (targets.includes("ALL")) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
          <span>🌐</span>
          <span>Semua Sekolah (Global)</span>
        </span>
      );
    }

    const matchedSchools = schools.filter(s => targets.includes(s.id));
    if (matchedSchools.length === 1) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
          <span>🏫</span>
          <span className="truncate max-w-[130px]">{matchedSchools[0].name}</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
        <span>🏫</span>
        <span>{matchedSchools.length} Sekolah Khusus</span>
      </span>
    );
  };

  // Filter instruments by Role & School
  const filteredInstruments = instruments.filter(inst => {
    // 1. Role Filter
    const matchesRole = roleFilter === "ALL" || (inst.target_role || "Warga Sekolah") === roleFilter;

    // 2. School Filter (For Super Admin view)
    let matchesSchool = true;
    if (schoolFilter !== "ALL") {
      const targets = scopeMap[inst.id] || ["ALL"];
      if (schoolFilter === "GLOBAL_ONLY") {
        matchesSchool = targets.includes("ALL");
      } else {
        matchesSchool = targets.includes("ALL") || targets.includes(schoolFilter);
      }
    }

    // 3. Multi-tenant Scoping for Admin Sekolah
    if (!isSuperAdmin && profile?.school_id) {
      matchesSchool = isInstrumentAccessibleBySchool(inst.id, profile.school_id, scopeMap);
    }

    return matchesRole && matchesSchool;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="sticky top-0 z-20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm print:hidden">
        <div>
          <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <span>📋</span>
            <span>{isSuperAdmin ? "Manajemen Instrumen Pola Pikir & Akses Sekolah" : "Manajemen Instrumen Sekolah"}</span>
          </h1>
          {isSuperAdmin && (
            <p className="text-slate-500 text-xs mt-0.5">
              Kelola bank instrumen dan atur opsi pembagian sekolah yang berhak mengakses setiap instrumen.
            </p>
          )}
        </div>
        
        <div className="flex flex-wrap gap-2.5">
          {isSuperAdmin && (
            <button
              onClick={handleSeedPPBInstrument}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-xs sm:text-sm flex items-center gap-2 transition border border-slate-300 dark:border-slate-700"
            >
              <span>📥</span>
              <span>Template PPB Guru</span>
            </button>
          )}

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-xs sm:text-sm flex items-center gap-2 transition shadow-md shadow-indigo-500/20"
          >
            <span>+</span>
            <span>Buat Instrumen Baru</span>
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Instruments List */}
        <div className="lg:col-span-1 space-y-4 print:hidden lg:h-[calc(100vh-230px)] lg:flex lg:flex-col">
          
          {/* Filters Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 flex-shrink-0">
            
            {/* Filter by Role */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Filter Target Responden:
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {["ALL", "Warga Sekolah", "Guru", "Tendik", "Siswa", "Komite", "Wali Siswa", "Masyarakat"].map((r) => (
                  <button
                    key={r}
                    onClick={() => setRoleFilter(r)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                      roleFilter === r
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                    }`}
                  >
                    {r === "ALL" ? "Semua Target" : r}
                  </button>
                ))}
              </div>
            </div>


          </div>

          {/* Cards List */}
          {loading && instruments.length === 0 ? (
            <div className="flex items-center justify-center p-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 lg:flex-1">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
          ) : filteredInstruments.length === 0 ? (
            <div className="flex items-center justify-center p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-500 text-xs lg:flex-1">
              Tidak ada instrumen yang sesuai dengan filter.
            </div>
          ) : (
            <div className="space-y-2.5 lg:flex-1 lg:overflow-y-auto lg:pr-1 custom-scrollbar">
              {filteredInstruments.map((inst) => {
                const isSelected = selectedInst?.id === inst.id;
                return (
                  <div
                    key={inst.id}
                    onClick={() => loadInstrumentDetails(inst)}
                    className={`p-3 rounded-xl border transition cursor-pointer relative overflow-hidden ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/30 dark:border-indigo-500 shadow-sm"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    {/* Status Indicator Bar */}
                    <div className={`absolute top-0 left-0 bottom-0 w-1.5 ${inst.is_active ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'}`} />

                    <div className="pl-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
                          Target: {inst.target_role || "Warga Sekolah"}
                        </span>
                        
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          inst.is_active 
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' 
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        }`}>
                          {inst.is_active ? "Aktif" : "Nonaktif"}
                        </span>
                      </div>

                      <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white leading-snug break-words">
                        {inst.title}
                      </h3>

                      {inst.description && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {inst.description}
                        </p>
                      )}


                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Instrument Details, Stages & Questions */}
        <div className="lg:col-span-2">
          {selectedInst ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-sm lg:h-[calc(100vh-230px)] lg:flex lg:flex-col">
              
              {/* Detail Header */}
              {editingInst ? (
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3 flex-shrink-0 space-y-2.5 bg-indigo-50/40 dark:bg-indigo-950/20 p-3.5 rounded-xl border border-indigo-200 dark:border-indigo-900/50">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                      <span>✏️</span>
                      <span>Edit Judul & Deskripsi Instrumen</span>
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      selectedInst.is_active 
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' 
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}>
                      Status: {selectedInst.is_active ? "Aktif / Rilis" : "Nonaktif"}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                        Judul Instrumen:
                      </label>
                      <input
                        type="text"
                        value={instForm.title}
                        onChange={(e) => setInstForm({ ...instForm, title: e.target.value })}
                        placeholder="Masukkan judul instrumen..."
                        className="w-full px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                          Target Responden:
                        </label>
                        <select
                          value={instForm.target_role}
                          onChange={(e) => setInstForm({ ...instForm, target_role: e.target.value })}
                          className="w-full px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                        >
                          {["Warga Sekolah", "Guru", "Tendik", "Siswa", "Komite", "Wali Siswa", "Masyarakat"].map((role) => (
                            <option key={role} value={role}>{role}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                        Deskripsi Instrumen:
                      </label>
                      <textarea
                        rows={2}
                        value={instForm.description}
                        onChange={(e) => setInstForm({ ...instForm, description: e.target.value })}
                        placeholder="Tuliskan deskripsi atau tujuan instrumen..."
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setEditingInst(false)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveInst}
                        disabled={savingInst}
                        className="px-4 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow transition disabled:opacity-50 flex items-center gap-1.5"
                      >
                        {savingInst ? (
                          <span>Menyimpan...</span>
                        ) : (
                          <>
                            <span>💾</span>
                            <span>Simpan Perubahan</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="border-b border-slate-200 dark:border-slate-800 pb-3 flex-shrink-0 space-y-2.5">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950 px-2.5 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
                        Target: {selectedInst.target_role || "Warga Sekolah"}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        selectedInst.is_active 
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' 
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}>
                        {selectedInst.is_active ? "● Aktif / Rilis" : "○ Nonaktif"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                      <button
                        onClick={() => {
                          setInstForm({
                            title: selectedInst.title,
                            description: selectedInst.description || "",
                            target_role: selectedInst.target_role || "Warga Sekolah",
                          });
                          setEditingInst(true);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition flex items-center gap-1 border border-indigo-200 dark:border-indigo-800"
                        title="Edit Judul, Deskripsi, dan Target Responden"
                      >
                        <span>✏️</span>
                        <span>Edit Instrumen</span>
                      </button>

                      <button
                        onClick={handleExportInstrument}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold transition flex items-center gap-1"
                      >
                        <span>🖨️</span>
                        <span>Cetak / PDF</span>
                      </button>

                      <button
                        onClick={() => handleToggleActive(selectedInst.id, selectedInst.is_active, selectedInst.target_role)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                          selectedInst.is_active
                            ? "bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100"
                            : "bg-emerald-600 text-white hover:bg-emerald-500 shadow-md shadow-emerald-500/20"
                        }`}
                      >
                        {selectedInst.is_active ? "Nonaktifkan" : "Aktifkan"}
                      </button>

                      {isSuperAdmin && (
                        <button
                          onClick={() => handleDeleteInstrument(selectedInst.id)}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Hapus Instrumen"
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug break-words">
                      {selectedInst.title}
                    </h2>
                    {selectedInst.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed break-words bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800/80">
                        {selectedInst.description}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Stages and Questions List */}
              <div className="space-y-4 lg:flex-1 lg:overflow-y-auto lg:pr-2 custom-scrollbar">
                {stages.map((stage) => {
                  const stageQuestions = questions.filter(q => q.stage_id === stage.id);
                  return (
                    <div key={stage.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                            {stage.title}
                          </h4>
                          <span className="text-[11px] text-slate-400">
                            {stageQuestions.length} Butir Pertanyaan / Pernyataan
                          </span>
                        </div>
                        <button
                          onClick={() => handleOpenAddQuestion(stage)}
                          className="px-3 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition flex items-center gap-1 border border-indigo-200 dark:border-indigo-800 shadow-sm"
                        >
                          <span>+</span>
                          <span>Tambah Butir</span>
                        </button>
                      </div>

                      <div className="space-y-2">
                        {stageQuestions.length === 0 ? (
                          <div className="p-4 text-center text-xs text-slate-400 bg-white dark:bg-slate-900 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                            Belum ada butir pertanyaan pada tahapan ini. Klik "+ Tambah Butir" untuk menambahkan.
                          </div>
                        ) : (
                          stageQuestions.map((q) => {
                            const parsed = parseQuestionInfo(q.question_text, stage.stage_number);
                            const isEssay = parsed.type === "essay";

                            return (
                              <div
                                key={q.id}
                                className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3 text-xs hover:border-slate-300 dark:hover:border-slate-700 transition"
                              >
                                <div className="flex items-start gap-2.5 flex-1">
                                  <span className="font-bold text-slate-400 w-5 pt-0.5">{q.order_number}.</span>
                                  <div className="space-y-1.5 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      {isEssay ? (
                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                                          <span>📝</span>
                                          <span>Uraian (Isian Mengetik)</span>
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                          <span>🔘</span>
                                          <span>
                                            Pernyataan (
                                            {parsed.statementFormat === "ya_tidak"
                                              ? "Ya / Tidak"
                                              : parsed.statementFormat === "setuju_tidak"
                                              ? "Setuju / Tidak Setuju"
                                              : parsed.statementFormat === "skala_4"
                                              ? "Skala 4 Tingkat"
                                              : "Pilihan"}
                                            )
                                          </span>
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                                      {parsed.cleanText}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                                  <button
                                    onClick={() => handleOpenEditQuestion(q, stage)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 transition"
                                    title="Edit Butir"
                                  >
                                    ✏️
                                  </button>
                                  <button
                                    onClick={() => handleDeleteQuestion(q.id)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition"
                                    title="Hapus Butir"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-12 text-center text-slate-400 text-sm lg:h-[calc(100vh-230px)] lg:flex lg:items-center lg:justify-center">
              Pilih salah satu instrumen di panel sebelah kiri untuk melihat dan menyesuaikan butir instrumen.
            </div>
          )}
        </div>

      </div>

      {/* Modal Add / Edit Question */}
      {questionModal && questionModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">
                  {questionModal.isEditing ? "✏️" : "➕"}
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {questionModal.isEditing ? "Edit Butir Pertanyaan / Pernyataan" : "Tambah Butir Pertanyaan Baru"}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-1">
                    {questionModal.stageTitle} (Nomor Urut: {questionModal.orderNumber})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setQuestionModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 overflow-y-auto custom-scrollbar flex-1">
              
              {/* Pilihan 1: Tipe Soal (Pernyataan vs Uraian) */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  1. Pilih Format / Tipe Jawaban:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  
                  {/* Opsi 1: Pernyataan (Pilihan Terstruktur) */}
                  <div
                    onClick={() => setQuestionModal({ ...questionModal, type: "statement" })}
                    className={`p-3.5 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between ${
                      questionModal.type === "statement"
                        ? "border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 shadow-sm"
                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-950"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                        questionModal.type === "statement" ? "border-indigo-600 bg-indigo-600" : "border-slate-300 dark:border-slate-600"
                      }`}>
                        {questionModal.type === "statement" && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                      <div>
                        <h5 className="font-bold text-xs text-slate-900 dark:text-white">
                          1. Pernyataan (Pilihan)
                        </h5>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                          Responden memilih opsi yang tersedia (Ya/Tidak, Setuju, atau Skala).
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Opsi 2: Uraian (Mengisi dengan Mengetik) */}
                  <div
                    onClick={() => setQuestionModal({ ...questionModal, type: "essay" })}
                    className={`p-3.5 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between ${
                      questionModal.type === "essay"
                        ? "border-purple-600 bg-purple-50/50 dark:bg-purple-950/40 shadow-sm"
                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-950"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                        questionModal.type === "essay" ? "border-purple-600 bg-purple-600" : "border-slate-300 dark:border-slate-600"
                      }`}>
                        {questionModal.type === "essay" && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                      <div>
                        <h5 className="font-bold text-xs text-slate-900 dark:text-white">
                          2. Uraian (Mengetik)
                        </h5>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                          Responden mengetikkan jawaban atau penjelasan bebas pada kotak isian.
                        </p>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              {/* Sub-Opsi jika memilih Pernyataan */}
              {questionModal.type === "statement" && (
                <div className="p-3.5 rounded-2xl bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900/40 space-y-2">
                  <label className="text-[11px] font-bold text-indigo-900 dark:text-indigo-300 block">
                    Format Opsi Pilihan Responden:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { id: "ya_tidak", label: "Ya / Tidak", desc: "2 Pilihan (Ya & Tidak)" },
                      { id: "setuju_tidak", label: "Setuju / Tidak Setuju", desc: "2 Pilihan (Setuju & Tidak)" },
                      { id: "skala_4", label: "Skala 4 Tingkat", desc: "Sangat Setuju s/d Sangat Tidak Setuju" },
                    ].map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setQuestionModal({ ...questionModal, statementFormat: fmt.id as any })}
                        className={`p-2 rounded-xl text-left border text-xs transition ${
                          questionModal.statementFormat === fmt.id
                            ? "bg-indigo-600 text-white border-indigo-600 font-bold shadow-sm"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-300"
                        }`}
                      >
                        <div className="font-bold">{fmt.label}</div>
                        <div className={`text-[10px] mt-0.5 ${questionModal.statementFormat === fmt.id ? "text-indigo-100" : "text-slate-400"}`}>
                          {fmt.desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Input Nomor Urut & Teks Butir */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      No. Urut:
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={questionModal.orderNumber}
                      onChange={(e) => setQuestionModal({ ...questionModal, orderNumber: parseInt(e.target.value, 10) || 1 })}
                      className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {questionModal.type === "essay" ? "Pertanyaan / Instruksi Uraian:" : "Teks Pernyataan / Indikator:"}
                    </label>
                    <textarea
                      rows={3}
                      value={questionModal.cleanText}
                      onChange={(e) => setQuestionModal({ ...questionModal, cleanText: e.target.value })}
                      placeholder={
                        questionModal.type === "essay"
                          ? "Tuliskan pertanyaan atau instruksi uraian yang harus dijawab responden..."
                          : "Tuliskan pernyataan pola pikir atau indikator yang akan dinilai..."
                      }
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Live Preview Card */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  👁️ Simulasi Tampilan Butir pada Responden:
                </label>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <span className="font-bold text-xs text-indigo-600 bg-indigo-50 dark:bg-indigo-950 w-6 h-6 rounded-full flex items-center justify-center shrink-0">
                      {questionModal.orderNumber}
                    </span>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white leading-relaxed">
                      {questionModal.cleanText.trim() || "(Belum ada teks pertanyaan)"}
                    </p>
                  </div>

                  {questionModal.type === "essay" ? (
                    <div className="space-y-1">
                      <div className="w-full p-2.5 text-xs text-slate-400 bg-white dark:bg-slate-900 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 italic">
                        [Kotak isian teks responden untuk mengetik uraian jawaban...]
                      </div>
                      <span className="text-[10px] text-purple-600 dark:text-purple-400 font-bold">
                        * Tipe: Uraian Bebas (Mengetik)
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex gap-2 flex-wrap">
                        {questionModal.statementFormat === "ya_tidak" && (
                          <>
                            <span className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold text-xs shadow-sm">Ya</span>
                            <span className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold text-xs shadow-sm">Tidak</span>
                          </>
                        )}
                        {questionModal.statementFormat === "setuju_tidak" && (
                          <>
                            <span className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold text-xs shadow-sm">Setuju</span>
                            <span className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold text-xs shadow-sm">Tidak Setuju</span>
                          </>
                        )}
                        {questionModal.statementFormat === "skala_4" && (
                          <>
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px]">Sangat Setuju</span>
                            <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-[11px]">Setuju</span>
                            <span className="px-2.5 py-1 rounded-lg bg-amber-500 text-white font-bold text-[11px]">Tidak Setuju</span>
                            <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px]">Sangat Tidak Setuju</span>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50 dark:bg-slate-950/40 shrink-0">
              <button
                type="button"
                onClick={() => setQuestionModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveQuestionModal}
                disabled={savingQuestion}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/20 transition disabled:opacity-50 flex items-center gap-1.5"
              >
                {savingQuestion ? (
                  <span>Menyimpan...</span>
                ) : (
                  <>
                    <span>💾</span>
                    <span>{questionModal.isEditing ? "Simpan Perubahan" : "Tambahkan Butir"}</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Modal Add Instrument */}
      <AddInstrumentModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onCreated={() => loadInstruments()}
      />

      {/* Modal Quick Edit School Scope */}
      {scopeModalInst && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">🏫</span>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Atur Cakupan Akses Sekolah
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-1">
                    {scopeModalInst.title}
                  </p>
                </div>
              </div>
              <button onClick={() => setScopeModalInst(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setModalSchoolType("ALL")}
                  className={`p-3 rounded-xl border text-left text-xs font-bold transition flex items-center gap-2 ${
                    modalSchoolType === "ALL"
                      ? "border-indigo-600 bg-indigo-50 text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200"
                      : "border-slate-200 dark:border-slate-800 text-slate-600"
                  }`}
                >
                  <span>🌐 Semua Sekolah</span>
                </button>

                <button
                  type="button"
                  onClick={() => setModalSchoolType("SPECIFIC")}
                  className={`p-3 rounded-xl border text-left text-xs font-bold transition flex items-center gap-2 ${
                    modalSchoolType === "SPECIFIC"
                      ? "border-indigo-600 bg-indigo-50 text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200"
                      : "border-slate-200 dark:border-slate-800 text-slate-600"
                  }`}
                >
                  <span>🏫 Khusus Pilihan</span>
                </button>
              </div>

              {modalSchoolType === "SPECIFIC" && (
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Pilih sekolah yang diizinkan mengakses instrumen ini:
                  </span>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {schools.map((sch) => {
                      const isChecked = modalSelectedSchoolIds.includes(sch.id);
                      return (
                        <label
                          key={sch.id}
                          onClick={() => toggleModalSchool(sch.id)}
                          className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                            isChecked
                              ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 font-bold text-indigo-900 dark:text-indigo-200"
                              : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}}
                            className="rounded text-indigo-600 focus:ring-indigo-500"
                          />
                          <span className="truncate">{sch.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2 bg-slate-50 dark:bg-slate-950/40">
              <button
                onClick={() => setScopeModalInst(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200"
              >
                Batal
              </button>
              <button
                onClick={handleSaveScope}
                disabled={savingScope}
                className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow hover:bg-indigo-500 disabled:opacity-50"
              >
                {savingScope ? "Menyimpan..." : "Simpan Cakupan"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
