"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import { calculateStage2 } from "@/lib/scoring";
import Link from "next/link";

type ActionPlan = {
  id: string;
  target_dimension: string;
  specific_goal: string;
  success_indicator: string;
  timeframe: string;
  observer_role: string;
  status: "Belum Dimulai" | "Sedang Berjalan" | "Selesai";
  headmaster_feedback?: string | null;
  feedback_at?: string | null;
};

export default function ActionPlanPage() {
  const { profile, isStudent, isTeacher, isStaff } = useProfile();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [plans, setPlans] = useState<ActionPlan[]>([]);
  const [weakestDim, setWeakestDim] = useState<string | null>(null);
  
  // Mode UI
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Form State
  const [specificGoal, setSpecificGoal] = useState("");
  const [successIndicator, setSuccessIndicator] = useState("");
  const [timeframe, setTimeframe] = useState("Minggu Ini");
  
  // Custom Variables based on Role
  const pageTitle = "Pengembangan Diri";
  const observerRoleName = isStudent ? "Wali Kelas" : "Kepala Sekolah";

  useEffect(() => {
    async function loadData() {
      if (!profile) return;
      
      try {
        // 1. Fetch Existing Action Plans
        const { data: existingPlans } = await supabase
          .from("user_action_plans")
          .select("*")
          .eq("user_id", profile.user_id)
          .order("created_at", { ascending: false });
          
        if (existingPlans) {
          setPlans(existingPlans);
        }

        // 2. Fetch Weakest Dimension for suggestions
        let targetRole = "Guru";
        if (isStudent) targetRole = "Siswa";
        else if (isStaff) targetRole = "Tendik";

        const { data: instDataArr } = await supabase
          .from("instruments")
          .select("*")
          .eq("is_active", true)
          .eq("target_role", targetRole)
          .order("created_at", { ascending: true })
          .limit(1);
          
        const instData = instDataArr?.[0];
        if (instData) {
          const { data: stagesData } = await supabase.from("instrument_stages").select("*").eq("instrument_id", instData.id);
          const stage2 = stagesData?.find(s => s.stage_number === 2);
          
          if (stage2) {
            const { data: progress } = await supabase
              .from("user_instrument_progress")
              .select("*")
              .eq("user_id", profile.user_id)
              .eq("instrument_id", instData.id)
              .maybeSingle();

            if (progress && (progress.current_stage_number > 2 || progress.is_completed)) {
              const { data: responses } = await supabase
                .from("user_responses")
                .select("score_value, questions!inner(order_number, stage_id)")
                .eq("progress_id", progress.id);

              if (responses) {
                const stage2Answers = responses
                  .filter((r: any) => r.questions?.stage_id === stage2.id)
                  .map((r: any) => ({
                    order_number: r.questions.order_number,
                    score_value: r.score_value
                  }));
                
                const s2Res = calculateStage2(stage2Answers);
                
                if (s2Res?.radarData && s2Res.radarData.length > 0) {
                  let minScore = 101;
                  let minDim = "";
                  s2Res.radarData.forEach(d => {
                    if (d.A < minScore) {
                      minScore = d.A;
                      minDim = d.subject;
                    }
                  });
                  setWeakestDim(minDim);
                }
              }
            }
          }
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    
    loadData();
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    
    setSaving(true);
    try {
      const newPlan = {
        user_id: profile.user_id,
        target_dimension: weakestDim || "Umum",
        specific_goal: specificGoal,
        success_indicator: successIndicator,
        timeframe: timeframe,
        observer_role: observerRoleName,
        status: "Belum Dimulai"
      };

      const { data, error } = await supabase.from("user_action_plans").insert(newPlan).select().single();
      
      if (error) throw error;
      
      // Send notification to Headmaster or Wali Kelas
      try {
        let observerUserIds: string[] = [];

        if (isStudent) {
          // Send to Wali Kelas
          const { data: posData } = await supabase.from("positions").select("id").eq("name", "Wali Kelas").single();
          if (posData && profile?.class_name) {
            const { data: waliProfiles } = await supabase.from("profiles")
              .select("user_id")
              .eq("position_id", posData.id)
              .eq("class_name", profile.class_name);
            
            if (waliProfiles && waliProfiles.length > 0) {
              observerUserIds = waliProfiles.map(p => p.user_id);
            }
          }
        } else {
          // Send to Headmaster
          const { data: roleData } = await supabase.from("roles").select("id").eq("code", "HEADMASTER").single();
          if (roleData) {
            const { data: hmProfiles } = await supabase.from("profile_roles").select("profiles(user_id)").eq("role_id", roleData.id);
            if (hmProfiles && hmProfiles.length > 0) {
              observerUserIds = hmProfiles.map((p: any) => p.profiles.user_id);
            }
          }
        }

        if (observerUserIds.length > 0) {
          const notifications = observerUserIds.map(uid => ({
            user_id: uid,
            title: "Rencana Aksi Baru",
            message: `${profile.full_name} membuat Jurnal Rencana Aksi baru.`,
            link: "/dashboard/supervision"
          }));
          await supabase.from("notifications").insert(notifications);
        }
      } catch (notifErr) {
        console.error("Failed to send notification:", notifErr);
      }
      
      setPlans([data, ...plans]);
      setIsFormOpen(false);
      
      // Reset form
      setSpecificGoal("");
      setSuccessIndicator("");
      setTimeframe("Minggu Ini");
      
    } catch (err) {
      console.error(err);
      alert("Belum bisa menyimpan. Pastikan tabel SQL sudah dibuat.");
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      setPlans(plans.map(p => p.id === id ? { ...p, status: newStatus as any } : p));
      await supabase.from("user_action_plans").update({ status: newStatus }).eq("id", id);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {pageTitle}
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400 text-lg max-w-2xl">
            Wujudkan komitmen pengembangan diri Anda sesuai target dan terukur.
          </p>
        </div>
        
        {!isFormOpen && (
          <button 
            onClick={() => setIsFormOpen(true)}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-indigo-500/30 whitespace-nowrap"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            Buat Rencana Baru
          </button>
        )}
      </div>

      {/* Tampilan FORM (Jika tombol Buat ditekan) */}
      {isFormOpen && (
        <form onSubmit={handleSubmit} className="glass-card p-6 md:p-8 relative overflow-hidden border-t-4 border-indigo-500 animate-in fade-in slide-in-from-top-4">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Formulir SMART Target</h2>
            <button type="button" onClick={() => setIsFormOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          <div className="space-y-6">
            
            {/* Auto Dimensi */}
            {weakestDim && (
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex items-start gap-4">
                <div className="text-amber-500 mt-1">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <div>
                  <h4 className="font-bold text-amber-800 dark:text-amber-300">Rekomendasi Fokus: {weakestDim}</h4>
                  <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                    Berdasarkan pemetaan Anda, dimensi ini membutuhkan perhatian khusus. Sangat disarankan untuk memprioritaskan tindakan di area ini.
                  </p>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Tindakan Spesifik (Specific Goal)</label>
              <textarea 
                required
                rows={3}
                value={specificGoal}
                onChange={e => setSpecificGoal(e.target.value)}
                placeholder={isStudent ? "Contoh: Saya akan bertanya minimal 1 kali setiap pelajaran Matematika..." : "Contoh: Saya akan meminta umpan balik dari rekan guru setelah mengajar..."}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-4 outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Indikator Keberhasilan (Measurable)</label>
                <input 
                  type="text"
                  required
                  value={successIndicator}
                  onChange={e => setSuccessIndicator(e.target.value)}
                  placeholder="Contoh: Tercatat 4 kali bertanya dalam seminggu."
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-4 outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Tenggat Waktu (Time-bound)</label>
                <select 
                  value={timeframe}
                  onChange={e => setTimeframe(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-4 outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Minggu Ini">Minggu Ini</option>
                  <option value="Bulan Ini">Bulan Ini</option>
                  <option value="Semester Ini">Semester Ini</option>
                </select>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 flex items-center gap-3">
              <svg className="w-5 h-5 text-indigo-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
              <div className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Observer (Saksi Akuntabilitas): <strong className="text-slate-900 dark:text-white ml-1">{observerRoleName}</strong>
              </div>
            </div>

            <div className="pt-4 flex justify-end gap-3">
              <button 
                type="button" 
                onClick={() => setIsFormOpen(false)}
                className="px-6 py-3 font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
              >
                Batal
              </button>
              <button 
                type="submit"
                disabled={saving}
                className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/30 flex items-center gap-2"
              >
                {saving ? "Menyimpan..." : "Simpan Rencana"}
              </button>
            </div>

          </div>
        </form>
      )}

      {/* Tampilan KANBAN / LIST (Jika tidak ada rencana atau setelah buat) */}
      {!isFormOpen && (
        <>
          {plans.length === 0 ? (
            <div className="glass-card p-12 text-center border-dashed border-2 border-slate-200 dark:border-slate-800">
              <div className="mx-auto w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Belum Ada Rencana Aksi</h3>
              <p className="text-slate-500 max-w-md mx-auto">
                Silakan buat {pageTitle} pertama Anda untuk memulai langkah nyata menuju Growth Mindset.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {plans.map((plan) => (
                <div key={plan.id} className="glass-card p-4 sm:p-5 flex flex-col gap-3 hover:-translate-y-0.5 transition-transform border-l-4 border-l-indigo-500">
                  
                  {/* Landscape Layout Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                    
                    {/* Column 1: Target Dimension & Specific Goal (5 cols) */}
                    <div className="md:col-span-5 space-y-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 uppercase tracking-wider">
                          Dimensi: {plan.target_dimension}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          {plan.timeframe}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                        {plan.specific_goal}
                      </h3>
                    </div>

                    {/* Column 2: Indikator Keberhasilan (5 cols) */}
                    <div className="md:col-span-5 bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800/80">
                      <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1">
                        🎯 Indikator Keberhasilan
                      </p>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {plan.success_indicator}
                      </p>
                    </div>

                    {/* Column 3: Status Changer Dropdown (2 cols) */}
                    <div className="md:col-span-2 flex md:justify-end items-center">
                      <div className="relative group">
                        <button className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                          plan.status === "Belum Dimulai" ? "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300" :
                          plan.status === "Sedang Berjalan" ? "bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-900/30 dark:text-amber-400" :
                          "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400"
                        }`}>
                          {plan.status === "Belum Dimulai" && <span className="w-2 h-2 rounded-full bg-slate-400"></span>}
                          {plan.status === "Sedang Berjalan" && <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>}
                          {plan.status === "Selesai" && <span className="w-2 h-2 rounded-full bg-emerald-500"></span>}
                          <span>{plan.status}</span>
                        </button>
                        
                        {/* Hover Dropdown for status change */}
                        <div className="absolute right-0 bottom-full mb-2 w-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10 overflow-hidden">
                          <button onClick={() => updateStatus(plan.id, "Belum Dimulai")} className="block w-full text-left px-4 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300">Belum Dimulai</button>
                          <button onClick={() => updateStatus(plan.id, "Sedang Berjalan")} className="block w-full text-left px-4 py-2 text-xs font-medium hover:bg-amber-50 dark:hover:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-y border-slate-100 dark:border-slate-800">Sedang Berjalan</button>
                          <button onClick={() => updateStatus(plan.id, "Selesai")} className="block w-full text-left px-4 py-2 text-xs font-medium hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400">Selesai</button>
                        </div>
                      </div>
                    </div>

                  </div>
                  
                  {/* Feedback Bar */}
                  {plan.headmaster_feedback && (
                    <div className="p-3 rounded-xl bg-sky-50/80 dark:bg-sky-900/20 border border-sky-100 dark:border-sky-900/30">
                      <div className="flex items-center gap-1.5 mb-1">
                        <svg className="w-3.5 h-3.5 text-sky-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
                        <h4 className="text-xs font-bold text-sky-700 dark:text-sky-400">Catatan Pemantauan {observerRoleName}:</h4>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 italic">"{plan.headmaster_feedback}"</p>
                      {plan.feedback_at && (
                        <p className="text-[10px] text-sky-500 font-medium mt-1">
                          Diperbarui: {new Date(plan.feedback_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

    </div>
  );
}
