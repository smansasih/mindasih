"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";

type Instrument = {
  id: string;
  title: string;
  description: string;
  is_active: boolean;
  target_role?: string;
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
  const { isSuperAdmin, loading: profileLoading } = useProfile();
  const [instruments, setInstruments] = useState<Instrument[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Selected Instrument Detail
  const [selectedInst, setSelectedInst] = useState<Instrument | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  
  // Edit state
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editingInst, setEditingInst] = useState<boolean>(false);
  const [instForm, setInstForm] = useState({ title: "", description: "" });

  useEffect(() => {
    async function loadInstruments() {
      const { data } = await supabase.from("instruments").select("*");
      if (data) {
        const roleOrder: Record<string, number> = { "Guru": 1, "Tendik": 2, "Siswa": 3 };
        const sorted = data.sort((a, b) => {
          const orderA = roleOrder[a.target_role || ""] || 99;
          const orderB = roleOrder[b.target_role || ""] || 99;
          if (orderA !== orderB) return orderA - orderB;
          // fallback ke created_at jika ada
          return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        });
        setInstruments(sorted);
      } else {
        setInstruments([]);
      }
      setLoading(false);
    }
    if (isSuperAdmin) loadInstruments();
  }, [isSuperAdmin]);

  const loadInstrumentDetails = async (inst: Instrument) => {
    setSelectedInst(inst);
    setInstForm({ title: inst.title, description: inst.description });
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
        .update({ title: instForm.title, description: instForm.description })
        .eq("id", selectedInst.id);
      if (error) throw error;
      
      setSelectedInst({ ...selectedInst, title: instForm.title, description: instForm.description });
      setInstruments(instruments.map(i => i.id === selectedInst.id ? { ...i, title: instForm.title, description: instForm.description } : i));
      setEditingInst(false);
    } catch (err: any) {
      alert("Gagal menyimpan: " + err.message);
    }
  };

  const handleCreateInstrument = async () => {
    if (!confirm("Buat instrumen baru? Sistem akan menyiapkan kerangka dengan 3 tahapan (total 38 butir soal) kosong yang dapat Anda isi nanti.")) return;
    
    setLoading(true);
    try {
      // 1. Create Instrument
      const { data: newInst, error: errInst } = await supabase
        .from("instruments")
        .insert({
          title: "Instrumen Baru (Draft)",
          description: "Silakan edit deskripsi dan lengkapi butir pertanyaannya.",
          is_active: false
        })
        .select()
        .single();
        
      if (errInst) throw errInst;

      // 2. Create 3 Stages
      const stagesToInsert = [
        { instrument_id: newInst.id, stage_number: 1, title: 'Tahap 1: Pemetaan Awal', description: 'Pernyataan biner untuk mendeteksi Fixed Mindset / Growth Mindset.', required_questions_count: 10 },
        { instrument_id: newInst.id, stage_number: 2, title: 'Tahap 2: Pemetaan Mendalam', description: 'Kuesioner skala Likert untuk pemetaan ke 8 Dimensi.', required_questions_count: 20 },
        { instrument_id: newInst.id, stage_number: 3, title: 'Tahap 3: Pemetaan Alternatif', description: 'Pernyataan validasi akhir.', required_questions_count: 8 }
      ];

      const { data: newStages, error: errStages } = await supabase
        .from("instrument_stages")
        .insert(stagesToInsert)
        .select();

      if (errStages) throw errStages;

      // 3. Create Questions for each stage
      const questionsToInsert: Partial<Question>[] = [];
      newStages.forEach(stage => {
        for (let i = 1; i <= stage.required_questions_count; i++) {
          questionsToInsert.push({
            stage_id: stage.id,
            question_text: `[Kosong] Tuliskan pertanyaan untuk Tahap ${stage.stage_number} - Soal ${i}`,
            order_number: i
          });
        }
      });

      const { error: errQ } = await supabase
        .from("questions")
        .insert(questionsToInsert);

      if (errQ) throw errQ;

      // Reload
      const { data: allInst } = await supabase.from("instruments").select("*");
      if (allInst) {
        const roleOrder: Record<string, number> = { "Guru": 1, "Tendik": 2, "Siswa": 3 };
        allInst.sort((a, b) => {
          const orderA = roleOrder[a.target_role || ""] || 99;
          const orderB = roleOrder[b.target_role || ""] || 99;
          return orderA !== orderB ? orderA - orderB : new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        });
        setInstruments(allInst);
      } else {
        setInstruments([]);
      }
      
      alert("Instrumen baru berhasil dibuat!");
    } catch (err: any) {
      alert("Gagal membuat instrumen: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleActivateInstrument = async (instId: string) => {
    // Find the target role of the instrument being activated
    const targetInst = instruments.find(i => i.id === instId);
    const roleToActivate = targetInst?.target_role || "";

    if (!confirm(`Aktifkan instrumen ini? Instrumen lain untuk target peran [${roleToActivate || 'Umum'}] akan otomatis dinonaktifkan.`)) return;
    
    setLoading(true);
    try {
      // Deactivate all others for the SAME target_role
      if (roleToActivate) {
        await supabase.from("instruments").update({ is_active: false }).eq("target_role", roleToActivate).neq("id", instId);
      } else {
        // Fallback for older data without target_role
        await supabase.from("instruments").update({ is_active: false }).is("target_role", null).neq("id", instId);
      }
      
      // Activate selected
      const { error } = await supabase.from("instruments").update({ is_active: true }).eq("id", instId);
      if (error) throw error;
      
      // Reload
      const { data: allInst } = await supabase.from("instruments").select("*");
      if (allInst) {
        const roleOrder: Record<string, number> = { "Guru": 1, "Tendik": 2, "Siswa": 3 };
        allInst.sort((a, b) => {
          const orderA = roleOrder[a.target_role || ""] || 99;
          const orderB = roleOrder[b.target_role || ""] || 99;
          return orderA !== orderB ? orderA - orderB : new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        });
        setInstruments(allInst);
      } else {
        setInstruments([]);
      }
      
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

  const handleExportInstrument = () => {
    // Membuka native print dialog browser yang akan otomatis dikonversi ke PDF
    // karena sudah ada setting CSS @media print di layout
    window.print();
  };

  if (profileLoading) return <div className="p-8 text-center">Memuat...</div>;
  if (!isSuperAdmin) return <div className="p-8 text-center">Akses Ditolak.</div>;

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-12 print:pb-0 print:space-y-4">
      <div className="glass-card p-8 rounded-3xl print:hidden">
        <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white uppercase mb-2">
          Manajemen Instrumen
        </h1>
        <p className="text-slate-500 dark:text-slate-400 font-medium">
          Kelola master data instrumen, tahapan, dan butir-butir pertanyaan.
        </p>
      </div>

      {!selectedInst ? (
        <div className="glass-card p-8 rounded-3xl space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">Daftar Instrumen</h2>
            <button onClick={handleCreateInstrument} disabled={loading} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm shadow-lg shadow-blue-500/30 transition-all disabled:opacity-50 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              Tambah Instrumen Baru
            </button>
          </div>
          
          {loading ? (
            <div className="text-center py-8">Memuat data...</div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {instruments.map(inst => (
                <div key={inst.id} className="border border-slate-200 dark:border-slate-700 p-6 rounded-2xl bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition cursor-pointer" onClick={() => loadInstrumentDetails(inst)}>
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">{inst.title}</h3>
                    <div className="flex flex-col gap-1 items-end">
                      <span className={`px-2 py-1 text-xs font-bold rounded-full ${inst.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {inst.is_active ? "Aktif" : "Draft"}
                      </span>
                      {inst.target_role && (
                        <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-800">
                          Target: {inst.target_role}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-slate-500">{inst.description}</p>
                  <div className="mt-4 text-sm font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                    Kelola Pertanyaan &rarr;
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6 print:space-y-2">
          <div className="flex justify-between items-start print:hidden">
            <button onClick={() => setSelectedInst(null)} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold text-sm flex items-center gap-2 transition">
              &larr; Kembali ke Daftar
            </button>
            <div className="flex flex-wrap gap-2">
              <button onClick={handleExportInstrument} disabled={loading} className="px-4 py-2 bg-indigo-100 text-indigo-700 hover:bg-indigo-200 rounded-xl font-bold text-sm transition flex items-center gap-2 disabled:opacity-50">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
                Export PDF
              </button>
              <button onClick={() => handleDeleteInstrument(selectedInst.id)} disabled={loading} className="px-4 py-2 bg-rose-100 text-rose-700 hover:bg-rose-200 rounded-xl font-bold text-sm transition flex items-center gap-2 disabled:opacity-50">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                Hapus
              </button>
              {!selectedInst.is_active && (
                <button onClick={() => handleActivateInstrument(selectedInst.id)} disabled={loading} className="px-4 py-2 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded-xl font-bold text-sm transition disabled:opacity-50">
                  Jadikan Aktif
                </button>
              )}
            </div>
          </div>
          
          <div className="glass-card p-8 rounded-3xl relative print:shadow-none print:border-none print:p-0 print:bg-transparent">
            {!editingInst ? (
              <>
                <button onClick={() => setEditingInst(true)} className="absolute top-6 right-6 px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-sm font-bold print:hidden">Edit Info</button>
                <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-2 print:text-black">{selectedInst.title}</h2>
                <p className="text-slate-500">{selectedInst.description}</p>
              </>
            ) : (
              <div className="space-y-4">
                <input 
                  type="text" 
                  value={instForm.title} 
                  onChange={e => setInstForm({...instForm, title: e.target.value})}
                  className="w-full p-3 rounded-xl border border-indigo-200 focus:border-indigo-500 outline-none dark:bg-slate-900 font-bold text-xl"
                />
                <textarea 
                  value={instForm.description} 
                  onChange={e => setInstForm({...instForm, description: e.target.value})}
                  className="w-full p-3 rounded-xl border border-indigo-200 focus:border-indigo-500 outline-none dark:bg-slate-900 min-h-[100px]"
                />
                <div className="flex gap-2">
                  <button onClick={handleSaveInst} className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-bold">Simpan</button>
                  <button onClick={() => { setEditingInst(false); setInstForm({title: selectedInst.title, description: selectedInst.description})}} className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg font-bold">Batal</button>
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
                        <p className="text-slate-500 text-sm mt-1 print:text-gray-700">{stage.description}</p>
                      </div>
                      <button onClick={() => handleAddQuestion(stage.id)} className="px-3 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 rounded-lg text-sm font-bold flex items-center gap-1 print:hidden">
                        + Tambah Soal
                      </button>
                    </div>
                    
                    <div className="space-y-3">
                      {stageQuestions.map((q, idx) => (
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
    </div>
  );
}
