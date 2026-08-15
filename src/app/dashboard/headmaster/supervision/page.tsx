"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import { fetchWithCache, invalidateCachePattern } from "@/lib/cache";
import Link from "next/link";

type Reflection = {
  id: string;
  user_id: string;
  full_name: string;
  roleName: string;
  weakest_dimension: string;
  challenge_story: string;
  fixed_voice: string;
  growth_voice: string;
  headmaster_feedback: string | null;
  feedback_at: string | null;
  created_at: string;
};

export default function SupervisionPage() {
  const { isHeadmaster, isSuperAdmin } = useProfile();
  
  const [reflections, setReflections] = useState<Reflection[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedReflection, setSelectedReflection] = useState<Reflection | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData?.session?.access_token;
        if (!token) return;

        const result = await fetchWithCache(
          `hm_reflections_${token.slice(-10)}`,
          async () => {
            const res = await fetch("/api/headmaster/reflections", {
              headers: { Authorization: `Bearer ${token}` }
            });
            return res.json();
          },
          30_000
        );

        if (result.success) {
          setReflections(result.data);
        } else {
          console.error(result.message);
          alert("Gagal memuat data: " + result.message);
        }
      } catch (err) {
        console.error(err);
        alert("Gagal memuat data (Jaringan / Server error).");
      } finally {
        setLoading(false);
      }
    }
    
    fetchData();
  }, []);

  const handleDeleteReflection = async (r: Reflection) => {
    if (!confirm(`Hapus pengajuan Jurnal Refleksi Diri dari "${r.full_name}"? Tindakan ini tidak dapat dibatalkan.`)) return;

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const res = await fetch(`/api/headmaster/reflections?id=${r.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const result = await res.json();
      if (result.success) {
        invalidateCachePattern("hm_reflections");
        invalidateCachePattern("hm_reports_bundle");
        setReflections(prev => prev.filter(item => item.id !== r.id));
      } else {
        alert(result.message || "Gagal menghapus data refleksi.");
      }
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan saat menghubungi server.");
    }
  };

  const handleSubmitFeedback = async () => {
    if (!selectedReflection || !feedbackText.trim()) return;
    setIsSubmitting(true);
    
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      
      const res = await fetch("/api/headmaster/reflections", {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          reflectionId: selectedReflection.id,
          feedback: feedbackText
        })
      });
      
      const result = await res.json();
      if (result.success) {
        invalidateCachePattern("hm_reflections");
        invalidateCachePattern("hm_reports_bundle");

        // Update local state
        setReflections(prev => prev.map(r => r.id === selectedReflection.id ? {
          ...r,
          headmaster_feedback: result.data.headmaster_feedback,
          feedback_at: result.data.feedback_at
        } : r));
        
        setSelectedReflection(null);
        setFeedbackText("");
      } else {
        alert("Gagal menyimpan umpan balik: " + result.message);
      }
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan saat menghubungi server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isHeadmaster && !isSuperAdmin) {
    return (
      <div className="p-12 text-center text-slate-500">
        Akses ditolak. Halaman ini khusus untuk Kepala Sekolah.
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
          <svg className="w-6 h-6 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" /></svg>
          Tindak Lanjut Coaching
        </h1>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {reflections.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Belum Ada Pengajuan</h3>
              <p className="text-slate-500">Saat ini belum ada guru atau tenaga kependidikan yang membagikan Jurnal Refleksinya kepada Anda.</p>
            </div>
          ) : (
            reflections.map(r => (
              <div key={r.id} className="glass-card overflow-hidden">
                <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-lg shadow-inner">
                      {r.full_name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white text-lg">{r.full_name}</h3>
                      <div className="flex items-center gap-3 text-xs mt-1">
                        <span className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-400 px-2 py-0.5 rounded-full font-bold">
                          {r.roleName}
                        </span>
                        <span className="text-slate-400">
                          {new Date(r.created_at).toLocaleDateString("id-ID", { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {r.headmaster_feedback ? (
                      <div className="px-3 py-1.5 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 rounded-full text-xs font-bold flex items-center gap-1.5">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                        Sudah Diberi Umpan Balik
                      </div>
                    ) : (
                      <div className="px-3 py-1.5 bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 rounded-full text-xs font-bold flex items-center gap-1.5">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        Menunggu Respons
                      </div>
                    )}
                    <button
                      onClick={() => handleDeleteReflection(r)}
                      className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 dark:text-rose-400 rounded-full text-xs font-bold transition-colors flex items-center gap-1"
                      title="Hapus Data Refleksi"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      <span>Hapus</span>
                    </button>

                    <Link
                      href={`/dashboard/headmaster/follow-up?user_id=${r.user_id}`}
                      className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-full text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm shadow-sky-500/20"
                      title={`Lihat Rencana Aksi / Supervisi dari ${r.full_name}`}
                    >
                      <span>Supervisi</span>
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
                    </Link>
                  </div>
                </div>
                
                <div className="p-6 md:p-8 space-y-6">
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Dimensi yang Dikembangkan</h4>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-300">{r.weakest_dimension}</p>
                  </div>
                  
                  <div className="bg-slate-50 dark:bg-slate-900/50 p-5 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Cerita Tantangan</h4>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-sm whitespace-pre-wrap">{r.challenge_story}</p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-rose-50/50 dark:bg-rose-900/10 p-5 rounded-2xl border border-rose-100 dark:border-rose-900/30">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-2 h-2 rounded-full bg-rose-500"></div>
                        <h4 className="text-xs font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider">Suara Fixed Mindset (Penghambat)</h4>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300 italic text-sm">"{r.fixed_voice}"</p>
                    </div>
                    
                    <div className="bg-emerald-50/50 dark:bg-emerald-900/10 p-5 rounded-2xl border border-emerald-100 dark:border-emerald-900/30">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                        <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">Suara Growth Mindset (Pendorong)</h4>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300 italic text-sm">"{r.growth_voice}"</p>
                    </div>
                  </div>
                  
                  <hr className="border-slate-200 dark:border-slate-800" />
                  
                  {r.headmaster_feedback ? (
                    <div className="bg-indigo-50 dark:bg-indigo-900/20 p-6 rounded-2xl border border-indigo-100 dark:border-indigo-900/30 relative">
                      <div className="absolute -top-3 left-6 px-3 py-1 bg-indigo-500 text-white text-xs font-bold rounded-full shadow-sm">
                        Umpan Balik Anda
                      </div>
                      <p className="text-slate-800 dark:text-slate-200 mt-2 text-sm leading-relaxed whitespace-pre-wrap">{r.headmaster_feedback}</p>
                      <div className="mt-4 flex justify-between items-center">
                        <span className="text-xs text-indigo-400 font-medium">
                          Diberikan pada: {new Date(r.feedback_at!).toLocaleDateString("id-ID", { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <button 
                          onClick={() => { setSelectedReflection(r); setFeedbackText(r.headmaster_feedback || ""); }}
                          className="text-xs font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
                        >
                          Edit Umpan Balik
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-end">
                      <button
                        onClick={() => { setSelectedReflection(r); setFeedbackText(""); }}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-indigo-200 dark:shadow-none flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                        Beri Umpan Balik (Coaching)
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modal Feedback */}
      {selectedReflection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => !isSubmitting && setSelectedReflection(null)}></div>
          <div className="relative bg-white dark:bg-[#0f172a] rounded-3xl w-full max-w-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Umpan Balik Coaching</h3>
                <p className="text-sm text-slate-500 mt-1">Untuk: <span className="font-bold text-slate-700 dark:text-slate-300">{selectedReflection.full_name}</span></p>
              </div>
              <button onClick={() => setSelectedReflection(null)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition-colors">
                <svg className="w-5 h-5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              <div className="mb-6 p-4 bg-indigo-50/50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-900/30 rounded-2xl">
                <p className="text-xs text-indigo-600 dark:text-indigo-400 font-bold uppercase tracking-wider mb-2">Panduan Coaching</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Gunakan pendekatan <strong>GROW</strong> (Goal, Reality, Options, Will). Berikan apresiasi atas keberaniannya menuliskan kelemahan, dan ajukan pertanyaan pemantik (bukan sekadar instruksi) agar guru tersebut dapat menemukan solusinya sendiri.
                </p>
              </div>
              
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                Pesan Umpan Balik Anda
              </label>
              <textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                className="w-full h-48 px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none text-sm leading-relaxed"
                placeholder="Ketikkan apresiasi dan pertanyaan pemantik Anda di sini..."
              />
            </div>
            
            <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex justify-end gap-3">
              <button
                onClick={() => setSelectedReflection(null)}
                className="px-5 py-2.5 rounded-xl font-bold text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                disabled={isSubmitting}
              >
                Batal
              </button>
              <button
                onClick={handleSubmitFeedback}
                disabled={isSubmitting || !feedbackText.trim()}
                className="px-5 py-2.5 rounded-xl font-bold text-sm bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-all flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    Kirim Umpan Balik
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
