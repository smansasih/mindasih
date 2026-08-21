"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import AddInstrumentModal, { TARGET_ROLE_OPTIONS } from "@/components/instruments/AddInstrumentModal";
import { LESSON_PLAN_PPB_ASPECTS } from "@/types/lesson-plan-analysis";
import { setDocumentPrintTitle } from "@/lib/print-helpers";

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

export default function AdminInstrumentsPage() {
  const { profile, isSuperAdmin, loading: profileLoading } = useProfile();
  const [instruments, setInstruments] = useState<Instrument[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  
  // Selected Instrument Detail
  const [selectedInst, setSelectedInst] = useState<Instrument | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  
  // Edit state
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editingInst, setEditingInst] = useState<boolean>(false);
  const [instForm, setInstForm] = useState({ title: "", description: "", target_role: "Warga Sekolah" });

  async function loadInstruments() {
    setLoading(true);
    const { data } = await supabase.from("instruments").select("*");
    if (data) {
      const roleOrder: Record<string, number> = { "Warga Sekolah": 1, "Guru": 2, "Tendik": 3, "Siswa": 4 };
      const sorted = data.sort((a, b) => {
        const orderA = roleOrder[a.target_role || ""] || 99;
        const orderB = roleOrder[b.target_role || ""] || 99;
        if (orderA !== orderB) return orderA - orderB;
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      });
      setInstruments(sorted);
    } else {
      setInstruments([]);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (isSuperAdmin) loadInstruments();
  }, [isSuperAdmin]);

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

  const handleSaveQuestion = async () => {
    if (!editingQuestion) return;
    setEditLoading(true);
    
    try {
      const { error } = await supabase
        .from("questions")
        .update({ question_text: editingQuestion.question_text })
        .eq("id", editingQuestion.id);
        
      if (error) throw error;
      
      setQuestions(questions.map(q => q.id === editingQuestion.id ? editingQuestion : q));
      setEditingQuestion(null);
    } catch (err: any) {
      alert("Gagal menyimpan: " + err.message);
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!confirm("Hapus soal ini?")) return;
    try {
      const { error } = await supabase.from("questions").delete().eq("id", id);
      if (error) throw error;
      setQuestions(questions.filter(q => q.id !== id));
    } catch (err: any) {
      alert("Gagal menghapus: " + err.message);
    }
  };

  const handleAddQuestion = async (stageId: string) => {
    const stageQs = questions.filter(q => q.stage_id === stageId);
    const newOrder = stageQs.length > 0 ? Math.max(...stageQs.map(q => q.order_number)) + 1 : 1;
    
    try {
      const { data, error } = await supabase
        .from("questions")
        .insert({
          stage_id: stageId,
          question_text: "Soal baru",
          order_number: newOrder
        })
        .select()
        .single();
        
      if (error) throw error;
      setQuestions([...questions, data]);
      setEditingQuestion(data);
    } catch (err: any) {
      alert("Gagal menambah soal: " + err.message);
    }
  };

  const handleSaveInst = async () => {
    if (!selectedInst) return;
    try {
      const { error } = await supabase
        .from("instruments")
        .update({
          title: instForm.title,
          description: instForm.description,
          target_role: instForm.target_role,
        })
        .eq("id", selectedInst.id);
      if (error) throw error;
      
      setSelectedInst({
        ...selectedInst,
        title: instForm.title,
        description: instForm.description,
        target_role: instForm.target_role,
      });
      setInstruments(instruments.map(i => i.id === selectedInst.id ? {
        ...i,
        title: instForm.title,
        description: instForm.description,
        target_role: instForm.target_role,
      } : i));
      setEditingInst(false);
      alert("Informasi instrumen berhasil diperbarui!");
    } catch (err: any) {
      alert("Gagal menyimpan: " + err.message);
    }
  };

  const handleActivateInstrument = async (instId: string) => {
    const targetInst = instruments.find(i => i.id === instId);
    const roleToActivate = targetInst?.target_role || "Warga Sekolah";

    const confirmMsg = roleToActivate === "Warga Sekolah"
      ? `Aktifkan instrumen umum ini? Instrumen umum untuk [Warga Sekolah] akan aktif bagi seluruh Guru, Tendik, dan Siswa.`
      : `Aktifkan instrumen ini? Instrumen lain untuk target peran [${roleToActivate}] akan otomatis dinonaktifkan.`;

    if (!confirm(confirmMsg)) return;
    
    setLoading(true);
    try {
      if (roleToActivate) {
        await supabase.from("instruments").update({ is_active: false }).eq("target_role", roleToActivate).neq("id", instId);
      } else {
        await supabase.from("instruments").update({ is_active: false }).is("target_role", null).neq("id", instId);
      }
      
      const { error } = await supabase.from("instruments").update({ is_active: true }).eq("id", instId);
      if (error) throw error;
      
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
      const { error } = await supabase.from("instruments").delete().eq("id", id);
      if (error) throw error;
      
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
      // 1. Insert Instrument
      const { data: instData, error: instErr } = await supabase
        .from("instruments")
        .insert({
          title: "Instrumen Analisis Perencanaan Pembelajaran Terintegrasi PPB",
          description:
            "Instrumen telaah rencana pembelajaran (Modul Ajar/RPP) terintegrasi Pola Pikir Bertumbuh (PPB) dengan 10 butir aspek kritis, bukti teks/kalimat dalam dokumen, dan catatan supervisi Kepala Sekolah.",
          is_active: true,
          target_role: "Guru",
        })
        .select()
        .single();

      if (instErr) throw instErr;

      // 2. Insert Stage
      const { data: stageData, error: stageErr } = await supabase
        .from("instrument_stages")
        .insert({
          instrument_id: instData.id,
          stage_number: 1,
          title: "10 Aspek Telaah Perencanaan Pembelajaran Terintegrasi PPB",
          description:
            "Guru menjawab Ya/Tidak dan mencantumkan bukti kalimat dalam RPP. Kepala Sekolah memberikan catatan kritis dan saran perbaikan.",
          required_questions_count: 10,
        })
        .select()
        .single();

      if (stageErr) throw stageErr;

      // 3. Insert 10 Questions
      const questionsToInsert = LESSON_PLAN_PPB_ASPECTS.map((aspect) => ({
        stage_id: stageData.id,
        question_text: aspect.aspect,
        order_number: aspect.number,
      }));

      const { error: qErr } = await supabase.from("questions").insert(questionsToInsert);
      if (qErr) throw qErr;

      await loadInstruments();
      loadInstrumentDetails(instData);
      alert("Instrumen Analisis Perencanaan Pembelajaran Terintegrasi PPB berhasil ditambahkan!");
    } catch (err: any) {
      alert("Gagal menambahkan instrumen: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExportInstrument = () => {
    const instTitle = selectedInst?.title || "instrumen";
    setDocumentPrintTitle(`bank_soal_${instTitle}`, profile?.full_name || "admin");
    window.print();
  };

  const filteredInstruments = instruments.filter((inst) => {
    if (roleFilter === "ALL") return true;
    return inst.target_role === roleFilter;
  });

  const getRoleBadge = (role?: string) => {
    const matched = TARGET_ROLE_OPTIONS.find((o) => o.id === role);
    if (matched) {
      return (
        <span className={`px-2.5 py-0.5 text-[11px] font-bold rounded-lg border ${matched.badgeColor}`}>
          Target: {matched.label}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-lg border bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-300">
        Target: {role || "Umum"}
      </span>
    );
  };

  if (profileLoading) return <div className="p-8 text-center">Memuat...</div>;
  if (!isSuperAdmin) return <div className="p-8 text-center">Akses Ditolak.</div>;

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-12 print:pb-0 print:space-y-4">
      {/* Header Banner */}
      <div className="glass-card p-8 rounded-3xl print:hidden">
        <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white uppercase mb-2">
          Manajemen Instrumen
        </h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium">
          Kelola master data instrumen, target responden (Guru, Tendik, Siswa, Warga Sekolah), dan butir-butir pertanyaan dengan dukungan unggah file Word, PDF, dan Excel.
        </p>
      </div>

      {!selectedInst ? (
        <div className="glass-card p-8 rounded-3xl space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-800 dark:text-white">Daftar Instrumen</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Total {instruments.length} instrumen terdaftar di dalam sistem.
              </p>
            </div>
            
            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs sm:text-sm shadow-lg shadow-indigo-500/30 transition-all flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Tambah Instrumen Baru
              </button>
            </div>
          </div>

          {/* Filter Tabs by Target Responden */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-500 mr-2">Filter Responden:</span>
            <button
              onClick={() => setRoleFilter("ALL")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                roleFilter === "ALL"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              Semua ({instruments.length})
            </button>
            {TARGET_ROLE_OPTIONS.map((opt) => {
              const count = instruments.filter((i) => i.target_role === opt.id).length;
              const active = roleFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => setRoleFilter(opt.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    active
                      ? "bg-indigo-600 text-white shadow"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${active ? "bg-white/20 text-white" : "bg-slate-200 dark:bg-slate-700"}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          
          {loading ? (
            <div className="text-center py-12 flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-sm font-medium text-slate-500">Memuat data instrumen...</span>
            </div>
          ) : filteredInstruments.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
              <p className="text-sm font-bold text-slate-600 dark:text-slate-400">
                Tidak ada instrumen untuk filter ini.
              </p>
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="mt-3 px-4 py-2 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-xl text-xs font-bold transition"
              >
                + Buat Instrumen Baru
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredInstruments.map(inst => {
                const hasAttachment = inst.description?.includes("[Lampiran Dokumen:");
                return (
                  <div
                    key={inst.id}
                    className="border border-slate-200 dark:border-slate-800 p-6 rounded-2xl bg-white dark:bg-slate-900 shadow-sm hover:shadow-md hover:border-indigo-300 dark:hover:border-indigo-700 transition cursor-pointer flex flex-col justify-between"
                    onClick={() => loadInstrumentDetails(inst)}
                  >
                    <div>
                      <div className="flex justify-between items-start mb-3 gap-2">
                        <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100 leading-snug">
                          {inst.title}
                        </h3>
                        <div className="flex flex-col gap-1.5 items-end flex-shrink-0">
                          <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${inst.is_active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'}`}>
                            {inst.is_active ? "● Aktif" : "Draft"}
                          </span>
                        </div>
                      </div>

                      <div className="mb-3">
                        {getRoleBadge(inst.target_role)}
                      </div>

                      <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2">
                        {inst.description?.split("[Lampiran Dokumen:")[0] || inst.description}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      {hasAttachment ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-md">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                          </svg>
                          Dokumen Terlampir
                        </span>
                      ) : (
                        <span></span>
                      )}
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1 group-hover:translate-x-1 transition">
                        Kelola Tahapan & Soal &rarr;
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6 print:space-y-2">
          {/* Back and Action Toolbar */}
          <div className="flex flex-wrap justify-between items-center gap-3 print:hidden">
            <button
              onClick={() => setSelectedInst(null)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold text-sm flex items-center gap-2 transition"
            >
              &larr; Kembali ke Daftar
            </button>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleExportInstrument}
                disabled={loading}
                className="px-4 py-2 bg-indigo-100 text-indigo-700 hover:bg-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 rounded-xl font-bold text-sm transition flex items-center gap-2 disabled:opacity-50"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Export PDF
              </button>
              <button
                onClick={() => handleDeleteInstrument(selectedInst.id)}
                disabled={loading}
                className="px-4 py-2 bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-950/60 dark:text-rose-300 rounded-xl font-bold text-sm transition flex items-center gap-2 disabled:opacity-50"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Hapus
              </button>
              {!selectedInst.is_active && (
                <button
                  onClick={() => handleActivateInstrument(selectedInst.id)}
                  disabled={loading}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition shadow-md shadow-emerald-500/20 disabled:opacity-50"
                >
                  Jadikan Aktif
                </button>
              )}
            </div>
          </div>
          
          {/* Instrument Metadata Card */}
          <div className="glass-card p-8 rounded-3xl relative print:shadow-none print:border-none print:p-0 print:bg-transparent">
            {!editingInst ? (
              <>
                <button
                  onClick={() => setEditingInst(true)}
                  className="absolute top-6 right-6 px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold print:hidden transition"
                >
                  Edit Info
                </button>
                <div className="mb-3 flex items-center gap-3">
                  <h2 className="text-2xl font-bold text-slate-800 dark:text-white print:text-black">
                    {selectedInst.title}
                  </h2>
                  <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${selectedInst.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {selectedInst.is_active ? "Aktif" : "Draft"}
                  </span>
                </div>
                <div className="mb-3">
                  {getRoleBadge(selectedInst.target_role)}
                </div>
                <p className="text-slate-600 dark:text-slate-400 text-sm whitespace-pre-line">
                  {selectedInst.description}
                </p>
              </>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Judul Instrumen:
                  </label>
                  <input 
                    type="text" 
                    value={instForm.title} 
                    onChange={e => setInstForm({...instForm, title: e.target.value})}
                    className="w-full p-3 rounded-xl border border-indigo-200 focus:border-indigo-500 outline-none dark:bg-slate-900 font-bold text-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Target Responden:
                  </label>
                  <select
                    value={instForm.target_role}
                    onChange={(e) => setInstForm({ ...instForm, target_role: e.target.value })}
                    className="w-full p-3 rounded-xl border border-indigo-200 focus:border-indigo-500 outline-none dark:bg-slate-900 font-semibold text-sm"
                  >
                    {TARGET_ROLE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label} - {opt.subtitle}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Deskripsi / Catatan:
                  </label>
                  <textarea 
                    value={instForm.description} 
                    onChange={e => setInstForm({...instForm, description: e.target.value})}
                    className="w-full p-3 rounded-xl border border-indigo-200 focus:border-indigo-500 outline-none dark:bg-slate-900 min-h-[100px] text-sm"
                  />
                </div>

                <div className="flex gap-2">
                  <button onClick={handleSaveInst} className="px-5 py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm">
                    Simpan Perubahan
                  </button>
                  <button
                    onClick={() => {
                      setEditingInst(false);
                      setInstForm({
                        title: selectedInst.title,
                        description: selectedInst.description,
                        target_role: selectedInst.target_role || "Warga Sekolah",
                      });
                    }}
                    className="px-5 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold text-sm"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>

          {loading ? (
            <div className="text-center p-8">Memuat tahapan dan pertanyaan...</div>
          ) : (
            <div className="space-y-8">
              {stages.map(stage => {
                const stageQuestions = questions.filter(q => q.stage_id === stage.id);
                
                return (
                  <div key={stage.id} className="glass-card p-6 md:p-8 rounded-3xl print:break-inside-avoid print:shadow-none print:border print:border-slate-300 print:bg-transparent print:p-4 print:mb-4">
                    <div className="mb-6 border-b border-slate-200 dark:border-slate-800 pb-4 flex justify-between items-start print:mb-4 print:pb-2">
                      <div>
                        <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 print:text-black">{stage.title}</h3>
                        {stage.description && (
                          <p className="text-slate-500 text-sm mt-1 print:text-gray-700">{stage.description}</p>
                        )}
                      </div>
                      <button onClick={() => handleAddQuestion(stage.id)} className="px-3 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 rounded-lg text-sm font-bold flex items-center gap-1 print:hidden">
                        + Tambah Soal
                      </button>
                    </div>
                    
                    <div className="space-y-3">
                      {stageQuestions.map((q) => (
                        <div key={q.id} className="flex flex-col md:flex-row md:items-start gap-4 p-4 rounded-2xl bg-white/50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 print:bg-transparent print:border-none print:p-2 print:gap-3">
                          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 flex items-center justify-center font-bold text-sm print:bg-gray-200 print:text-black">
                            {q.order_number}
                          </div>
                          <div className="flex-1">
                            {editingQuestion?.id === q.id ? (
                              <div className="space-y-3">
                                <textarea 
                                  className="w-full p-3 rounded-xl border border-indigo-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none dark:bg-slate-950 dark:border-slate-700 min-h-[100px]"
                                  value={editingQuestion.question_text}
                                  onChange={e => setEditingQuestion({...editingQuestion, question_text: e.target.value})}
                                />
                                <div className="flex gap-2">
                                  <button onClick={handleSaveQuestion} disabled={editLoading} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-sm transition">
                                    {editLoading ? "Menyimpan..." : "Simpan"}
                                  </button>
                                  <button onClick={() => setEditingQuestion(null)} disabled={editLoading} className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-bold text-sm transition">
                                    Batal
                                  </button>
                                </div>
                              </div>
                            ) : (
                                <div className="flex justify-between items-start gap-4">
                                  <p className="text-slate-700 dark:text-slate-300 text-sm md:text-base leading-relaxed print:text-black">{q.question_text}</p>
                                  <div className="flex gap-2 flex-shrink-0 print:hidden">
                                    <button onClick={() => setEditingQuestion(q)} className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 text-sm font-bold">
                                      Edit
                                    </button>
                                    <button onClick={() => handleDeleteQuestion(q.id)} className="text-rose-500 hover:text-rose-700 text-sm font-bold">
                                      Hapus
                                    </button>
                                  </div>
                                </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add Instrument Modal */}
      <AddInstrumentModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onCreated={loadInstruments}
      />
    </div>
  );
}
