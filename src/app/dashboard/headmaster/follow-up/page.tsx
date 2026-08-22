"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import { fetchWithCache, invalidateCachePattern } from "@/lib/cache";
import Link from "next/link";

type ActionPlan = {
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
  feedback_at: string | null;
  created_at: string;
};

function FollowUpContent() {
  const searchParams = useSearchParams();
  const userIdParam = searchParams ? searchParams.get("user_id") : null;

  const { isHeadmaster, isSuperAdmin } = useProfile();
  
  const [plans, setPlans] = useState<ActionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedPlan, setSelectedPlan] = useState<ActionPlan | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [statusVal, setStatusVal] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData?.session?.access_token;
        if (!token) return;

        const result = await fetchWithCache(
          `hm_action_plans_${token.slice(-10)}`,
          async () => {
            const res = await fetch("/api/headmaster/action-plans", {
              headers: { Authorization: `Bearer ${token}` }
            });
            return res.json();
          },
          30_000
        );

        if (result.success) {
          setPlans(result.data);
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

  const handleDeletePlan = async (p: ActionPlan) => {
    if (!confirm(`Hapus pengajuan Rencana Aksi Pengembangan Diri dari "${p.full_name}"? Tindakan ini tidak dapat dibatalkan.`)) return;

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const res = await fetch(`/api/headmaster/action-plans?id=${p.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const result = await res.json();
      if (result.success) {
        invalidateCachePattern("hm_action_plans");
        invalidateCachePattern("hm_reports_bundle");
        setPlans(prev => prev.filter(item => item.id !== p.id));
      } else {
        alert(result.message || "Gagal menghapus data aksi nyata.");
      }
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan saat menghubungi server.");
    }
  };

  const handleSubmitFeedback = async () => {
    if (!selectedPlan) return;
    setIsSubmitting(true);
    
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      
      const res = await fetch("/api/headmaster/action-plans", {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          planId: selectedPlan.id,
          feedback: feedbackText,
          status: statusVal
        })
      });
      
      const result = await res.json();
      if (result.success) {
        invalidateCachePattern("hm_action_plans");
        invalidateCachePattern("hm_reports_bundle");
        
        setPlans(prev => prev.map(p => p.id === selectedPlan.id ? {
          ...p,
          headmaster_feedback: result.data.headmaster_feedback,
          feedback_at: result.data.feedback_at,
          status: result.data.status
        } : p));
        
        setSelectedPlan(null);
        setFeedbackText("");
      } else {
        alert(result.message || "Gagal menyimpan ulasan.");
      }
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan jaringan.");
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

  const parseIndicatorDetails = (indicatorStr: string) => {
    if (!indicatorStr) {
      return { fixed_voice: "-", growth_voice: "-", coaching_note: "-" };
    }
    const trimmed = indicatorStr.trim();
    try {
      if (trimmed.startsWith("{")) {
        const obj = JSON.parse(trimmed);
        return {
          fixed_voice: obj.fixed_voice && obj.fixed_voice !== "-" ? obj.fixed_voice : "-",
          growth_voice: obj.growth_voice && obj.growth_voice !== "-" ? obj.growth_voice : "-",
          coaching_note: obj.coaching_note && obj.coaching_note !== "-" ? obj.coaching_note : "-"
        };
      }
    } catch (e) {}
    
    if (trimmed.includes("fixed_voice") || trimmed.includes("coaching_note")) {
      try {
        const cleanJson = trimmed.replace(/^["']|["']$/g, '');
        const obj = JSON.parse(cleanJson);
        return {
          fixed_voice: obj.fixed_voice && obj.fixed_voice !== "-" ? obj.fixed_voice : "-",
          growth_voice: obj.growth_voice && obj.growth_voice !== "-" ? obj.growth_voice : "-",
          coaching_note: obj.coaching_note && obj.coaching_note !== "-" ? obj.coaching_note : "-"
        };
      } catch (e) {}
    }

    let cleanNote = indicatorStr;
    if (cleanNote.includes('{"fixed_voice"')) {
      cleanNote = cleanNote.replace(/\{"fixed_voice":.*?"coaching_note":"/g, '').replace(/"\}$/g, '');
    }

    return {
      fixed_voice: "-",
      growth_voice: "-",
      coaching_note: cleanNote || "-"
    };
  };

  const displayedPlans = userIdParam 
    ? plans.filter(p => p.user_id === userIdParam) 
    : plans;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md pb-3 pt-1 border-b border-slate-200/60 dark:border-slate-800/60 mb-3">
        <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
          <svg className="w-5 h-5 text-sky-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          <span>Mentoring Pengembangan Diri Guru dan Tendik</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Pantau dan verifikasi implementasi rencana aksi tindak lanjut hasil restrukturisasi kognitif.
        </p>
      </div>

      {/* User Filter Banner if filtered by coaching link */}
      {userIdParam && (
        <div className="bg-sky-50 dark:bg-sky-950/40 p-4 rounded-2xl border border-sky-200 dark:border-sky-900/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm font-medium text-sky-900 dark:text-sky-200">
            <svg className="w-5 h-5 text-sky-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
            <span>Menampilkan Mentoring Pengembangan Diri Khusus Pengguna Terpilih</span>
          </div>
          <Link href="/dashboard/headmaster/follow-up" className="px-3.5 py-1.5 bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 font-bold text-xs rounded-xl border border-sky-200 dark:border-slate-700 hover:bg-sky-50 transition-all">
            Tampilkan Semua
          </Link>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-sky-200 border-t-sky-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {displayedPlans.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Belum Ada Aksi Nyata</h3>
              <p className="text-slate-500">Saat ini belum ada guru atau tenaga kependidikan yang mengajukan Rencana Aksi Nyata.</p>
            </div>
          ) : (
            displayedPlans.map(p => {
              const details = parseIndicatorDetails(p.success_indicator);
              return (
                <div key={p.id} className="glass-card overflow-hidden">
                  <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white font-bold text-lg shadow-inner">
                        {p.full_name.charAt(0)}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 dark:text-white text-lg">{p.full_name}</h3>
                        <div className="flex items-center gap-3 text-xs mt-1">
                          <span className="bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-400 px-2 py-0.5 rounded-full font-bold">
                            {p.roleName}
                          </span>
                          <span className="text-slate-400">
                            Diajukan: {new Date(p.created_at).toLocaleDateString("id-ID", { day: 'numeric', month: 'long', year: 'numeric' })}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                        p.status === 'Selesai' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                        p.status === 'Sedang Berjalan' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                        'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}>
                        {p.status === 'Selesai' && <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                        Status: {p.status}
                      </span>
                      <button
                        onClick={() => handleDeletePlan(p)}
                        className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 dark:text-rose-400 rounded-full text-xs font-bold transition-colors flex items-center gap-1"
                        title="Hapus Rencana Aksi"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                  
                  <div className="p-6 md:p-8 space-y-6">
                    {/* Section Restrukturisasi Suara jika ada */}
                    {(details.fixed_voice !== "-" || details.growth_voice !== "-") && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-rose-50/50 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-100 dark:border-rose-900/30">
                          <p className="text-xs font-bold text-rose-700 dark:text-rose-400 mb-1">Suara Fixed Mindset (Suara PPT):</p>
                          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 italic">"{details.fixed_voice}"</p>
                        </div>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                          <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-1">Suara Growth Mindset (Suara PPB):</p>
                          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 italic">"{details.growth_voice}"</p>
                        </div>
                      </div>
                    )}
                    
                    {/* Format 3 Kolom Utama Tindak Lanjut */}
                    <div className="space-y-4">
                      <div className="bg-slate-50 dark:bg-slate-900/50 p-5 rounded-2xl border border-slate-100 dark:border-slate-800">
                        <h4 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-2">1. Tanggapan Umpan Balik Coaching</h4>
                        <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed whitespace-pre-wrap">{details.coaching_note}</p>
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-900/50 p-5 rounded-2xl border border-slate-100 dark:border-slate-800">
                        <h4 className="text-xs font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider mb-2">2. Rencana Aksi Nyata</h4>
                        <p className="text-slate-800 dark:text-slate-200 font-semibold text-sm leading-relaxed whitespace-pre-wrap">{p.specific_goal}</p>
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">3. Tenggat Waktu Pelaksanaan:</span>
                        <span className="text-xs font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 px-3 py-1 rounded-md">{p.timeframe}</span>
                      </div>
                    </div>
                    
                    <hr className="border-slate-200 dark:border-slate-800" />
                    
                    {p.headmaster_feedback ? (
                      <div className="bg-sky-50 dark:bg-sky-900/20 p-6 rounded-2xl border border-sky-100 dark:border-sky-900/30 relative">
                        <div className="absolute -top-3 left-6 px-3 py-1 bg-sky-500 text-white text-xs font-bold rounded-full shadow-sm">
                          Catatan Pemantauan Kepala Sekolah
                        </div>
                        <p className="text-slate-800 dark:text-slate-200 mt-2 text-sm leading-relaxed whitespace-pre-wrap">{p.headmaster_feedback}</p>
                        <div className="mt-4 flex justify-between items-center">
                          <span className="text-xs text-sky-500 font-medium">
                            Diulas pada: {new Date(p.feedback_at!).toLocaleDateString("id-ID", { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <button 
                            onClick={() => { setSelectedPlan(p); setFeedbackText(p.headmaster_feedback || ""); setStatusVal(p.status); }}
                            className="px-3 py-1.5 bg-sky-100 hover:bg-sky-200 text-sky-700 dark:bg-sky-900/50 dark:hover:bg-sky-900/80 dark:text-sky-300 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                            <span>Edit Status & Catatan</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex justify-end">
                        <button
                          onClick={() => { setSelectedPlan(p); setFeedbackText(""); setStatusVal(p.status); }}
                          className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-sky-200 dark:shadow-none flex items-center gap-2"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                          Tinjau & Beri Catatan
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Modal Feedback & Status */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => !isSubmitting && setSelectedPlan(null)}></div>
          <div className="relative bg-white dark:bg-[#0f172a] rounded-3xl w-full max-w-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Ulasan Tindak Lanjut</h3>
                <p className="text-sm text-slate-500 mt-1">Aksi Nyata: <span className="font-bold text-slate-700 dark:text-slate-300">{selectedPlan.full_name}</span></p>
              </div>
              <button onClick={() => setSelectedPlan(null)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition-colors">
                <svg className="w-5 h-5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Status Pelaksanaan
                </label>
                <select
                  value={statusVal}
                  onChange={(e) => setStatusVal(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all font-medium"
                >
                  <option value="Belum Dimulai">Belum Dimulai</option>
                  <option value="Sedang Berjalan">Sedang Berjalan</option>
                  <option value="Selesai">Selesai (Sudah Terlaksana)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Catatan / Penguatan Kepala Sekolah
                </label>
                <textarea
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  className="w-full h-32 px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all resize-none text-sm leading-relaxed"
                  placeholder="Ketikkan apresiasi, saran, atau catatan pemantauan Anda di sini..."
                />
              </div>
            </div>
            
            <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex justify-end gap-3">
              <button
                onClick={() => setSelectedPlan(null)}
                className="px-5 py-2.5 rounded-xl font-bold text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                disabled={isSubmitting}
              >
                Batal
              </button>
              <button
                onClick={handleSubmitFeedback}
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl font-bold text-sm bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-50 transition-all flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    Simpan Ulasan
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

export default function FollowUpPage() {
  return (
    <Suspense fallback={
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-sky-200 border-t-sky-600"></div>
      </div>
    }>
      <FollowUpContent />
    </Suspense>
  );
}
