"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import { calculateStage1, calculateStage2, calculateStage3, calculateCumulative } from "@/lib/scoring";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Reflection = {
  id: string;
  weakest_dimension: string;
  challenge_story: string;
  fixed_voice: string;
  growth_voice: string;
  share_with_headmaster: boolean;
  headmaster_feedback?: string | null;
  feedback_at?: string | null;
  created_at: string;
};

export default function ReflectionPage() {
  const { profile, isStudent, isStaff, isTeacher } = useProfile();
  const router = useRouter();
  
  // Custom Variables based on Role
  const observerRoleName = isStudent ? "Wali Kelas" : "Kepala Sekolah";
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [reflections, setReflections] = useState<Reflection[]>([]);
  const [weakestDim, setWeakestDim] = useState<string | null>(null);
  const [weakestAspects, setWeakestAspects] = useState<{ name: string; score: number }[]>([]);
  const [recommendations, setRecommendations] = useState<string[]>([]);
  
  // UI Mode
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Form State
  const [challengeStory, setChallengeStory] = useState("");
  const [fixedVoice, setFixedVoice] = useState("");
  const [growthVoice, setGrowthVoice] = useState("");
  const [shareWithHeadmaster, setShareWithHeadmaster] = useState(false);

  useEffect(() => {
    async function initReflection() {
      if (!profile) return;
      
      try {
        // Ambil riwayat refleksi sebelumnya
        const { data: existingRefs } = await supabase
          .from("user_reflections")
          .select("*")
          .eq("user_id", profile.user_id)
          .order("created_at", { ascending: false });
          
        if (existingRefs) {
          setReflections(existingRefs);
        }

        // Ambil data instrumen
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
          const stage1 = stagesData?.find(s => s.stage_number === 1);
          const stage2 = stagesData?.find(s => s.stage_number === 2);
          const stage3 = stagesData?.find(s => s.stage_number === 3);
          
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
                let s1A: any[] = [];
                let s2A: any[] = [];
                let s3A: any[] = [];

                if (stage1) {
                  s1A = responses.filter((r: any) => r.questions?.stage_id === stage1.id)
                    .map((r: any) => ({ order_number: r.questions.order_number, score_value: r.score_value }));
                }
                if (stage2) {
                  s2A = responses.filter((r: any) => r.questions?.stage_id === stage2.id)
                    .map((r: any) => ({ order_number: r.questions.order_number, score_value: r.score_value }));
                }
                if (stage3) {
                  s3A = responses.filter((r: any) => r.questions?.stage_id === stage3.id)
                    .map((r: any) => ({ order_number: r.questions.order_number, score_value: r.score_value }));
                }

                const s1Res = s1A.length > 0 ? calculateStage1(s1A) : null;
                const s2Res = s2A.length > 0 ? calculateStage2(s2A) : null;
                const s3Res = s3A.length > 0 ? calculateStage3(s3A) : null;

                const cumulative = calculateCumulative(s1Res, s2Res, s3Res || "PPB", targetRole, s1A, s2A);

                if (cumulative && cumulative.weakestDimensions && cumulative.weakestDimensions.length > 0) {
                  setWeakestAspects(cumulative.weakestDimensions);
                  setRecommendations(cumulative.recommendations || []);
                  setWeakestDim(cumulative.weakestDimensions[0]?.name || "");
                } else if (s2Res?.radarData && s2Res.radarData.length > 0) {
                  let minScore = 101;
                  let minDim = "";
                  s2Res.radarData.forEach(d => {
                    if (d.A < minScore) {
                      minScore = d.A;
                      minDim = d.subject.split("(")[0].trim();
                    }
                  });
                  setWeakestDim(minDim);
                  setWeakestAspects([{ name: minDim, score: minScore }]);
                }
              }
            } else {
              setWeakestDim(null);
            }
          }
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    
    initReflection();
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !weakestDim) return;
    
    setSaving(true);
    try {
      const newReflection = {
        user_id: profile.user_id,
        weakest_dimension: weakestDim,
        challenge_story: challengeStory,
        fixed_voice: fixedVoice,
        growth_voice: growthVoice,
        share_with_headmaster: shareWithHeadmaster
      };

      const { data, error } = await supabase.from("user_reflections").insert(newReflection).select().single();
      
      if (error) throw error;
      
      // Send notification to Headmaster or Wali Kelas if shared
      if (shareWithHeadmaster) {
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
              title: "Refleksi Baru",
              message: `${profile.full_name} membagikan Jurnal Refleksi baru.`,
              link: "/dashboard/supervision"
            }));
            await supabase.from("notifications").insert(notifications);
          }
        } catch (notifErr) {
          console.error("Failed to send notification:", notifErr);
        }
      }
      
      setReflections([data, ...reflections]);
      setIsFormOpen(false);
      
      // Reset Form
      setChallengeStory("");
      setFixedVoice("");
      setGrowthVoice("");
      
    } catch (err: any) {
      console.error(err);
      alert(`Gagal menyimpan: ${err?.message || "Terjadi kesalahan yang tidak diketahui."}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600"></div>
      </div>
    );
  }

  if (!weakestDim) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <div className="glass-card p-12 text-center border-dashed border-2 border-slate-200 dark:border-slate-800">
          <div className="mx-auto w-16 h-16 bg-rose-100 dark:bg-rose-900/30 rounded-full flex items-center justify-center mb-6">
            <svg className="w-8 h-8 text-rose-600 dark:text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Pemetaan Belum Tuntas</h2>
          <p className="text-slate-500 mb-8 leading-relaxed">
            Modul Refleksi Diri hanya terbuka setelah Anda menyelesaikan pengisian instrumen minimal hingga <strong>Tahap 2</strong>.<br/><br/>
            Sistem membutuhkan data pemetaan mendalam Anda untuk dapat mendeteksi area/dimensi mana yang paling membutuhkan pertumbuhan.
          </p>
          <Link href="/dashboard/assessments" className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/30 transition-all inline-block">
            Lanjutkan Pengisian Instrumen
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Jurnal Refleksi Diri
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400 text-lg max-w-2xl">
            Transformasikan kelemahan menjadi kekuatan melalui restrukturisasi kognitif.
          </p>
        </div>

        {!isFormOpen && (
          <button 
            onClick={() => setIsFormOpen(true)}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-indigo-500/30 whitespace-nowrap"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
            Tulis Refleksi Baru
          </button>
        )}
      </div>

      {isFormOpen && (
        <div className="animate-in fade-in slide-in-from-top-4 space-y-8">
          
          {/* Auto Insight Card */}
          <div className="glass-card p-6 md:p-8 border-l-4 border-l-rose-500 relative overflow-hidden group space-y-5">
            <div className="flex justify-between items-start gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-500 mb-2 bg-rose-50 dark:bg-rose-500/10 px-3 py-1.5 rounded-full w-max">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  Deteksi Sistem Otomatis
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                  Restrukturisasi Kognitif: Transformasikan Kelemahan Menjadi Kekuatan
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Sistem mendeteksi area tantangan spesifik serta rekomendasi tindakan yang terintegrasi dari Pemetaan Tahap 1 dan Tahap 2 Anda.
                </p>
              </div>
              <button type="button" onClick={() => setIsFormOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white shrink-0">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs sm:text-sm">
              {/* Box Area Pengembangan Prioritas (Tantangan) */}
              <div className="bg-rose-50/70 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-200/60 dark:border-rose-900/40">
                <h4 className="font-bold text-rose-800 dark:text-rose-300 mb-2.5 flex items-center gap-2">
                  <svg className="w-4 h-4 text-rose-600 dark:text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  <span>🎯 Area Pengembangan Prioritas (Tantangan)</span>
                </h4>
                <div className="space-y-2">
                  {weakestAspects.map((aspect, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setWeakestDim(aspect.name)}
                      className={`w-full text-left p-2.5 rounded-lg border transition-all flex items-center justify-between font-semibold ${
                        weakestDim === aspect.name
                          ? "bg-rose-600 text-white border-rose-600 shadow-md"
                          : "bg-white/80 dark:bg-slate-900/80 text-slate-800 dark:text-slate-200 border-rose-100 dark:border-rose-900/50 hover:bg-rose-100/50"
                      }`}
                    >
                      <span>{aspect.name}</span>
                      {weakestDim === aspect.name && (
                        <span className="text-[10px] uppercase font-bold bg-white/20 px-2 py-0.5 rounded-full">Fokus Refleksi</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Box Rekomendasi Tindak Lanjut */}
              <div className="bg-indigo-50/70 dark:bg-indigo-950/20 p-4 rounded-xl border border-indigo-200/60 dark:border-indigo-900/40">
                <h4 className="font-bold text-indigo-800 dark:text-indigo-300 mb-2.5 flex items-center gap-2">
                  <svg className="w-4 h-4 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <span>💡 Rekomendasi Tindak Lanjut</span>
                </h4>
                <ul className="space-y-2 text-slate-700 dark:text-slate-300">
                  {recommendations.length > 0 ? (
                    recommendations.map((rec, idx) => (
                      <li key={idx} className="flex items-start gap-2 bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-lg border border-indigo-100 dark:border-indigo-900/50 leading-snug text-xs">
                        <span className="font-bold text-indigo-600 dark:text-indigo-400 shrink-0">{idx + 1}.</span>
                        <span>{rec}</span>
                      </li>
                    ))
                  ) : (
                    <li className="text-slate-500 italic text-xs">Selesaikan instrumen untuk melihat rekomendasi tindak lanjut.</li>
                  )}
                </ul>
              </div>
            </div>
          </div>

          {/* Form Refleksi */}
          <form onSubmit={handleSave} className="space-y-6">
            
            <div className="glass-card p-6 md:p-8 relative overflow-hidden">
              <label className="block text-lg font-bold text-slate-900 dark:text-white mb-2">
                1. Hadapi Realitas (Face the Reality)
              </label>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 max-w-3xl">
                Ceritakan secara singkat satu tantangan spesifik atau kegagalan yang Anda alami terkait dengan aspek <strong className="text-slate-700 dark:text-slate-200">{weakestDim}</strong> ini di sekolah.
              </p>
              <textarea 
                required
                rows={4}
                value={challengeStory}
                onChange={e => setChallengeStory(e.target.value)}
                className="w-full bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none shadow-inner"
                placeholder="Contoh: Saya merasa sangat tertekan dan hampir menyerah ketika teknologi baru diperkenalkan..."
              />
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="glass-card p-6 md:p-8 bg-gradient-to-br from-rose-50/50 to-white dark:from-rose-950/20 dark:to-slate-900 border border-rose-100 dark:border-rose-900/30">
                <label className="text-lg font-bold text-rose-700 dark:text-rose-400 mb-2 flex items-center gap-2">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 shrink-0">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </span>
                  2. Suara PPT (Fixed Mindset)
                </label>
                <p className="text-sm text-rose-600/70 dark:text-rose-400/70 mb-4 h-12 md:h-16">
                  Apa bisikan negatif atau keputusasaan yang muncul di kepala Anda saat itu?
                </p>
                <textarea 
                  required
                  rows={3}
                  value={fixedVoice}
                  onChange={e => setFixedVoice(e.target.value)}
                  className="w-full bg-white/50 dark:bg-slate-900/50 border border-rose-200 dark:border-rose-900/50 rounded-xl p-4 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none transition-all resize-none shadow-inner"
                  placeholder='"Saya memang gaptek dan tidak berbakat dalam hal ini..."'
                />
              </div>

              <div className="glass-card p-6 md:p-8 bg-gradient-to-br from-emerald-50/50 to-white dark:from-emerald-950/20 dark:to-slate-900 border border-emerald-100 dark:border-emerald-900/30 relative">
                <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-white dark:bg-slate-900 rounded-full border border-slate-200 dark:border-slate-800 hidden md:flex items-center justify-center shadow-sm z-10">
                  <svg className="w-3 h-3 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                </div>
                <label className="text-lg font-bold text-emerald-700 dark:text-emerald-400 mb-2 flex items-center gap-2">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 shrink-0">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  </span>
                  3. Suara PPB (Growth Mindset)
                </label>
                <p className="text-sm text-emerald-600/70 dark:text-emerald-400/70 mb-4 h-12 md:h-16">
                  Tulis ulang suara negatif tersebut menjadi kalimat pemberdayaan (empowering).
                </p>
                <textarea 
                  required
                  rows={3}
                  value={growthVoice}
                  onChange={e => setGrowthVoice(e.target.value)}
                  className="w-full bg-white/50 dark:bg-slate-900/50 border border-emerald-200 dark:border-emerald-900/50 rounded-xl p-4 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all resize-none shadow-inner"
                  placeholder='"Saya belum menguasainya sekarang, tapi..."'
                />
              </div>
            </div>

            <div className="glass-card p-6 flex flex-col sm:flex-row items-center justify-between gap-6 border-t border-slate-200 dark:border-slate-800">
              <label className="flex items-center gap-3 cursor-pointer group flex-1">
                <input 
                  type="checkbox" 
                  checked={shareWithHeadmaster}
                  onChange={e => setShareWithHeadmaster(e.target.checked)}
                  className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 transition-all peer"
                />
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  Kirim Jurnal ini ke {observerRoleName}
                </span>
              </label>
              
              <div className="flex gap-3">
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
                  className="w-full sm:w-auto px-8 py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold rounded-xl transition-all shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-2 shrink-0"
                >
                  {saving ? "Menyimpan..." : "Simpan Jurnal"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* List Riwayat Refleksi */}
      {!isFormOpen && (
        <div className="space-y-6">
          {reflections.length === 0 ? (
            <div className="glass-card p-12 text-center border-dashed border-2 border-slate-200 dark:border-slate-800">
              <div className="mx-auto w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Belum Ada Refleksi</h3>
              <p className="text-slate-500 max-w-md mx-auto">
                Silakan mulai tulis jurnal refleksi pertama Anda untuk melacak perkembangan pola pikir Anda.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {reflections.map((ref) => (
                <div key={ref.id} className="glass-card p-4 sm:p-5 flex flex-col gap-3 hover:-translate-y-0.5 transition-transform border-l-4 border-l-indigo-500">
                  {/* Top Bar */}
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                        Dimensi: {ref.weakest_dimension}
                      </span>
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        {ref.share_with_headmaster 
                          ? <span className="text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-1"><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg> Terkirim ke {observerRoleName}</span> 
                          : <span className="text-slate-400">Privat</span>}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-400">
                      {new Date(ref.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                  
                  {/* Main Content - Landscape Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                    {/* Column 1: Tantangan (4 cols) */}
                    <div className="md:col-span-4 bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800/80">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Tantangan Spesifik</p>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{ref.challenge_story}</p>
                    </div>

                    {/* Column 2: Suara PPT & Suara PPB (8 cols) */}
                    <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="bg-rose-50/70 dark:bg-rose-900/10 rounded-xl p-3 border border-rose-100 dark:border-rose-900/30">
                        <p className="text-xs font-bold text-rose-700 dark:text-rose-400 mb-1">Suara PPT:</p>
                        <p className="text-xs text-rose-600/90 dark:text-rose-300 leading-relaxed">"{ref.fixed_voice}"</p>
                      </div>
                      <div className="bg-emerald-50/70 dark:bg-emerald-900/10 rounded-xl p-3 border border-emerald-100 dark:border-emerald-900/30">
                        <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-1">Suara PPB:</p>
                        <p className="text-xs text-emerald-600/90 dark:text-emerald-300 leading-relaxed">"{ref.growth_voice}"</p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Feedback Bar */}
                  {ref.headmaster_feedback && (
                    <div className="p-3 rounded-xl bg-indigo-50/80 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-900/30">
                      <div className="flex items-center gap-1.5 mb-1">
                        <svg className="w-3.5 h-3.5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
                        <h4 className="text-xs font-bold text-indigo-700 dark:text-indigo-400">Umpan Balik {observerRoleName}:</h4>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 italic">"{ref.headmaster_feedback}"</p>
                      {ref.feedback_at && (
                        <p className="text-[10px] text-indigo-400 font-medium mt-1">
                          Diberikan: {new Date(ref.feedback_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
