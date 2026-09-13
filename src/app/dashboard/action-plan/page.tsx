"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import { calculateStage1, calculateStage2, calculateStage3, calculateCumulative } from "@/lib/scoring";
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

function ActionPlanContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const refId = searchParams ? searchParams.get("ref_id") : null;

  const { profile, isStudent, isTeacher, isStaff, isCommittee } = useProfile();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [plans, setPlans] = useState<ActionPlan[]>([]);
  const [weakestDim, setWeakestDim] = useState<string | null>(null);
  const [linkedRefTitle, setLinkedRefTitle] = useState<string | null>(null);
  
  // Mode UI
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [fixedVoice, setFixedVoice] = useState("");
  const [growthVoice, setGrowthVoice] = useState("");
  const [coachingNote, setCoachingNote] = useState("");
  const [specificGoal, setSpecificGoal] = useState("");
  const [timeframe, setTimeframe] = useState("Minggu Ini");
  
  // Custom Variables based on Role
  const pageTitle = "Pengembangan Diri";
  const observerRoleName = isStudent ? "Wali Kelas" : "Kepala Sekolah";

  useEffect(() => {
    async function loadData() {
      if (!profile) return;
      if (isCommittee) {
        router.replace("/dashboard");
        return;
      }
      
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

        // 2. If ref_id query parameter exists, fetch linked reflection topic
        if (refId) {
          const { data: targetRef } = await supabase
            .from("user_reflections")
            .select("*")
            .eq("id", refId)
            .maybeSingle();

          if (targetRef) {
            setLinkedRefTitle(targetRef.weakest_dimension);
            setWeakestDim(targetRef.weakest_dimension);
            setIsFormOpen(true);
          }
        }

        // 3. Fetch Weakest Dimension for suggestions if not set
        let targetRole = "Guru";
        if (isStudent) targetRole = "Siswa";
        else if (isStaff) targetRole = "Tendik";
        else if (isCommittee) targetRole = "Komite";

        const { data: instDataArr } = await supabase
          .from("instruments")
          .select("*")
          .eq("is_active", true)
          .in("target_role", [targetRole, "Warga Sekolah"])
          .order("created_at", { ascending: true });
          
        const instData =
          instDataArr?.find(
            (i: any) =>
              i.target_role === targetRole &&
              (i.title?.toLowerCase().includes("pola pikir") || !i.title?.toLowerCase().includes("ppb"))
          ) ||
          instDataArr?.find((i: any) => i.target_role === targetRole) ||
          instDataArr?.find((i: any) => i.target_role === "Warga Sekolah") ||
          instDataArr?.[0];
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
                const s1A = stage1 ? responses
                  .filter((r: any) => r.questions?.stage_id === stage1.id)
                  .map((r: any) => ({ order_number: r.questions.order_number, score_value: r.score_value })) : [];

                const s2A = responses
                  .filter((r: any) => r.questions?.stage_id === stage2.id)
                  .map((r: any) => ({ order_number: r.questions.order_number, score_value: r.score_value }));

                const s3A = stage3 ? responses
                  .filter((r: any) => r.questions?.stage_id === stage3.id)
                  .map((r: any) => ({ order_number: r.questions.order_number, score_value: r.score_value })) : [];
                
                const s1Res = s1A.length > 0 ? calculateStage1(s1A) : null;
                const s2Res = calculateStage2(s2A);
                const s3Res = s3A.length > 0 ? calculateStage3(s3A) : null;

                const cum = calculateCumulative(s1Res, s2Res, s3Res || "PPB", targetRole, s1A, s2A);

                if (!refId && cum?.weakestDimensions && cum.weakestDimensions.length > 0) {
                  setWeakestDim(cum.weakestDimensions[0]?.name || "Pengembangan Pola Pikir");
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
  }, [profile, refId]);

  const handleEdit = (plan: ActionPlan) => {
    const details = parseIndicatorDetails(plan.success_indicator);
    setEditingId(plan.id);
    setFixedVoice(details.fixed_voice !== "-" ? details.fixed_voice : "");
    setGrowthVoice(details.growth_voice !== "-" ? details.growth_voice : "");
    setCoachingNote(details.coaching_note !== "-" ? details.coaching_note : "");
    setSpecificGoal(plan.specific_goal);
    setTimeframe(plan.timeframe);
    setWeakestDim(plan.target_dimension);
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    
    setSaving(true);
    try {
      const payloadDetails = JSON.stringify({
        fixed_voice: fixedVoice,
        growth_voice: growthVoice,
        coaching_note: coachingNote
      });

      if (editingId) {
        // UPDATE EXISTING ACTION PLAN
        const { error } = await supabase
          .from("user_action_plans")
          .update({
            target_dimension: weakestDim || "Umum",
            specific_goal: specificGoal,
            success_indicator: payloadDetails,
            timeframe: timeframe
          })
          .eq("id", editingId);

        if (error) throw error;

        setPlans(prev => prev.map(p => p.id === editingId ? {
          ...p,
          target_dimension: weakestDim || "Umum",
          specific_goal: specificGoal,
          success_indicator: payloadDetails,
          timeframe: timeframe
        } : p));
      } else {
        // CREATE NEW ACTION PLAN
        const newPlan = {
          user_id: profile.user_id,
          target_dimension: weakestDim || "Umum",
          specific_goal: specificGoal,
          success_indicator: payloadDetails,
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
              message: `${profile.full_name} membuat Jurnal Rencana Aksi Pengembangan Diri baru.`,
              link: "/dashboard/supervision"
            }));
            await supabase.from("notifications").insert(notifications);
          }
        } catch (notifErr) {
          console.error("Failed to send notification:", notifErr);
        }
        
        setPlans([data, ...plans]);
      }

      setIsFormOpen(false);
      setEditingId(null);
      
      // Reset form
      setFixedVoice("");
      setGrowthVoice("");
      setCoachingNote("");
      setSpecificGoal("");
      setTimeframe("Minggu Ini");
      
    } catch (err: any) {
      console.error(err);
      alert(`Gagal menyimpan: ${err?.message || "Terjadi kesalahan sistem."}`);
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

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-12 animate-in fade-in duration-300">
      
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md pb-3 pt-1 border-b border-slate-200/60 dark:border-slate-800/60 mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white">
            {pageTitle}
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
            Tindak lanjuti hasil coaching melalui restrukturisasi kognitif dan rencana aksi nyata.
          </p>
        </div>
        
        {!isFormOpen && (
          <button 
            onClick={() => setIsFormOpen(true)}
            className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition shadow-sm whitespace-nowrap self-start sm:self-center"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            <span>Buat Rencana Baru</span>
          </button>
        )}
      </div>

      {/* FORM INPUT PENGEMBANGAN DIRI */}
      {isFormOpen && (
        <form onSubmit={handleSubmit} className="glass-card p-6 md:p-8 relative overflow-hidden border-t-4 border-indigo-500 animate-in fade-in slide-in-from-top-4 space-y-6">
          <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Formulir Rencana Pengembangan Diri</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Menindaklanjuti umpan balik dari coaching {observerRoleName} secara terstruktur.
              </p>
            </div>
            <button type="button" onClick={() => setIsFormOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          <div className="space-y-6">
            
            {/* 1. PROSES KESADARAN KOGNITIF (2 KOLOM: SUARA PPT & SUARA PPB) */}
            <div className="bg-slate-50/70 dark:bg-slate-900/50 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
                Proses Kesadaran Kognitif (Restrukturisasi Suara)
              </h3>
              
              <div className="grid md:grid-cols-2 gap-6">
                {/* Kolom 1: Suara PPT */}
                <div className="bg-rose-50/60 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-200/70 dark:border-rose-900/40">
                  <label className="text-sm font-bold text-rose-700 dark:text-rose-400 mb-1 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    Suara PPT (Fixed Mindset)
                  </label>
                  <p className="text-xs text-rose-600/70 dark:text-rose-400/70 mb-2">
                    Bisikan keputusasaan atau keminderan saat menindaklanjuti tantangan ini.
                  </p>
                  <textarea 
                    required
                    rows={3}
                    value={fixedVoice}
                    onChange={e => setFixedVoice(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/50 rounded-xl p-3 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-rose-500"
                    placeholder='"Saya merasa tantangan coaching ini terlalu berat bagi saya..."'
                  />
                </div>

                {/* Kolom 2: Suara PPB */}
                <div className="bg-emerald-50/60 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200/70 dark:border-emerald-900/40">
                  <label className="text-sm font-bold text-emerald-700 dark:text-emerald-400 mb-1 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    Suara PPB (Growth Mindset)
                  </label>
                  <p className="text-xs text-emerald-600/70 dark:text-emerald-400/70 mb-2">
                    Kalimat restrukturisasi kognitif yang memberdayakan.
                  </p>
                  <textarea 
                    required
                    rows={3}
                    value={growthVoice}
                    onChange={e => setGrowthVoice(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900/50 rounded-xl p-3 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder='"Ini kesempatan saya untuk tumbuh dengan bimbingan umpan balik ini..."'
                  />
                </div>
              </div>
            </div>

            {/* 2. TINDAK LANJUT AKSI NYATA (TAMPILAN LAPANG & MEMANJANG) */}
            <div className="space-y-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <svg className="w-4 h-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 012-2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                Tindak Lanjut & Rencana Aksi Nyata
              </h3>

              {/* Kolom 1: Umpan balik dari coaching Kepala Sekolah / Wali Kelas */}
              <div className="bg-slate-50/50 dark:bg-slate-900/50 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                <label className="block text-base font-bold text-slate-900 dark:text-white">
                  1. Umpan balik dari coaching {observerRoleName}
                </label>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tanggapi dengan jawaban/pemahaman Anda mengenai poin umpan balik yang diberikan oleh {observerRoleName} saat sesi coaching.
                </p>
                <textarea 
                  required
                  rows={4}
                  value={coachingNote}
                  onChange={e => setCoachingNote(e.target.value)}
                  placeholder={`Tanggapan Anda mengenai arahan/umpan balik dari coaching ${observerRoleName}...`}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-4 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner leading-relaxed"
                />
              </div>

              {/* Kolom 2: Rencana Aksi Nyata (Memanjang & Lapang) */}
              <div className="bg-slate-50/50 dark:bg-slate-900/50 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                <label className="block text-base font-bold text-slate-900 dark:text-white">
                  2. Rencana Aksi Nyata
                </label>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Jabarkan secara spesifik dan lapang langkah-langkah nyata yang akan Anda laksanakan untuk menindaklanjuti umpan balik tersebut.
                </p>
                <textarea 
                  required
                  rows={4}
                  value={specificGoal}
                  onChange={e => setSpecificGoal(e.target.value)}
                  placeholder="Contoh: 1. Menyusun rancangan modul ajar berbasis proyek.\n2. Melakukan koordinasi dengan tim sejawat..."
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-4 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner leading-relaxed"
                />
              </div>

              {/* Kolom 3: Tenggat Waktu Pelaksanaan */}
              <div className="bg-slate-50/50 dark:bg-slate-900/50 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                <label className="block text-base font-bold text-slate-900 dark:text-white">
                  3. Tenggat Waktu Pelaksanaan
                </label>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pilih estimasi target waktu penyelesaian rencana aksi nyata ini.
                </p>
                <select 
                  value={timeframe}
                  onChange={e => setTimeframe(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-3.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
                >
                  <option value="Minggu Ini">Minggu Ini</option>
                  <option value="Bulan Ini">Bulan Ini</option>
                  <option value="Semester Ini">Semester Ini</option>
                  <option value="1 Bulan Ke Depan">1 Bulan Ke Depan</option>
                  <option value="3 Bulan Ke Depan">3 Bulan Ke Depan</option>
                </select>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 flex items-center gap-3">
              <svg className="w-5 h-5 text-indigo-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
              <div className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Observer (Saksi Pemantauan): <strong className="text-slate-900 dark:text-white ml-1">{observerRoleName}</strong>
              </div>
            </div>

            <div className="pt-4 flex justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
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
                {saving ? "Menyimpan..." : "Simpan Rencana Pengembangan Diri"}
              </button>
            </div>

          </div>
        </form>
      )}

      {/* RIWAYAT PENGEMBANGAN DIRI */}
      {!isFormOpen && (
        <>
          {plans.length === 0 ? (
            <div className="glass-card p-12 text-center border-dashed border-2 border-slate-200 dark:border-slate-800">
              <div className="mx-auto w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Belum Ada Rencana Pengembangan Diri</h3>
              <p className="text-slate-500 max-w-md mx-auto">
                Silakan buat rencana tindak lanjut coaching pertama Anda untuk terus berkembang.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5">
              {plans.map((plan) => {
                const details = parseIndicatorDetails(plan.success_indicator);
                return (
                  <div key={plan.id} className="glass-card p-5 sm:p-6 flex flex-col gap-4 hover:-translate-y-0.5 transition-transform border-l-4 border-l-indigo-500 space-y-2">
                    
                    {/* Top Bar */}
                    <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          Tenggat: {plan.timeframe}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Status Dropdown */}
                        <div className="relative group">
                          <button className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                            plan.status === "Belum Dimulai" ? "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300" :
                            plan.status === "Sedang Berjalan" ? "bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-900/30 dark:text-amber-400" :
                            "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400"
                          }`}>
                            {plan.status === "Belum Dimulai" && <span className="w-2 h-2 rounded-full bg-slate-400"></span>}
                            {plan.status === "Sedang Berjalan" && <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>}
                            {plan.status === "Selesai" && <span className="w-2 h-2 rounded-full bg-emerald-500"></span>}
                            <span>Status: {plan.status}</span>
                          </button>
                          
                          <div className="absolute right-0 top-full mt-1 w-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-20 overflow-hidden">
                            <button onClick={() => updateStatus(plan.id, "Belum Dimulai")} className="block w-full text-left px-4 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300">Belum Dimulai</button>
                            <button onClick={() => updateStatus(plan.id, "Sedang Berjalan")} className="block w-full text-left px-4 py-2 text-xs font-medium hover:bg-amber-50 dark:hover:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-y border-slate-100 dark:border-slate-800">Sedang Berjalan</button>
                            <button onClick={() => updateStatus(plan.id, "Selesai")} className="block w-full text-left px-4 py-2 text-xs font-medium hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400">Selesai</button>
                          </div>
                        </div>

                        {/* Edit Button */}
                        <button
                          onClick={() => handleEdit(plan)}
                          className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/60 dark:text-indigo-400 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                          <span>Edit</span>
                        </button>
                      </div>
                    </div>

                    {/* Section 1: Proses Kesadaran Kognitif (Suara PPT & PPB) */}
                    {(details.fixed_voice !== "-" || details.growth_voice !== "-") && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-rose-50/70 dark:bg-rose-950/20 p-3 rounded-xl border border-rose-100 dark:border-rose-900/30">
                          <p className="text-xs font-bold text-rose-700 dark:text-rose-400 mb-1">Suara PPT (Fixed Mindset):</p>
                          <p className="text-xs text-rose-600/90 dark:text-rose-300 leading-relaxed italic">"{details.fixed_voice}"</p>
                        </div>
                        <div className="bg-emerald-50/70 dark:bg-emerald-950/20 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                          <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-1">Suara PPB (Growth Mindset):</p>
                          <p className="text-xs text-emerald-600/90 dark:text-emerald-300 leading-relaxed italic">"{details.growth_voice}"</p>
                        </div>
                      </div>
                    )}

                    {/* Section 2: Tindak Lanjut Aksi Nyata */}
                    <div className="space-y-3">
                      {/* Kolom 1: Umpan balik dari coaching Kepala Sekolah */}
                      <div className="bg-slate-50 dark:bg-slate-900/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80">
                        <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 mb-1">1. Umpan balik dari coaching {observerRoleName}:</p>
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{details.coaching_note}</p>
                      </div>

                      {/* Kolom 2: Rencana Aksi Nyata */}
                      <div className="bg-slate-50 dark:bg-slate-900/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80">
                        <p className="text-xs font-bold text-sky-600 dark:text-sky-400 mb-1">2. Rencana Aksi Nyata:</p>
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-semibold leading-relaxed whitespace-pre-wrap">{plan.specific_goal}</p>
                      </div>

                      {/* Kolom 3: Tenggat Waktu */}
                      <div className="bg-slate-50 dark:bg-slate-900/40 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                        <p className="text-xs font-bold text-amber-600 dark:text-amber-400">3. Tenggat Waktu Pelaksanaan:</p>
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 bg-amber-100 dark:bg-amber-900/40 px-3 py-1 rounded-md">{plan.timeframe}</span>
                      </div>
                    </div>

                    {/* Feedback Bar dari Pemantauan Kepala Sekolah */}
                    {plan.headmaster_feedback && (
                      <div className="p-3.5 rounded-xl bg-sky-50/80 dark:bg-sky-900/20 border border-sky-100 dark:border-sky-900/30">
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
                );
              })}
            </div>
          )}
        </>
      )}

    </div>
  );
}

export default function ActionPlanPage() {
  return (
    <Suspense fallback={
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600"></div>
      </div>
    }>
      <ActionPlanContent />
    </Suspense>
  );
}
