"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import {
  calculateStage1,
  calculateStage1Details,
  Stage1Result,
  Stage1Details,
  calculateStage2,
  Stage2Result,
  calculateStage3,
  calculateStage3Details,
  Stage3Result,
  Stage3Details,
  calculateCumulative,
  CumulativeResult
} from "@/lib/scoring";
import Link from "next/link";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from "recharts";

export default function ResultsDashboardPage() {
  const router = useRouter();
  const { profile, isStudent, isStaff, isHeadmaster, isSuperAdmin } = useProfile();
  const [loading, setLoading] = useState(true);
  const [themeColor, setThemeColor] = useState("#3b82f6");
  const [stage1Result, setStage1Result] = useState<Stage1Result>(null);
  const [stage1Details, setStage1Details] = useState<Stage1Details | null>(null);
  const [stage2Result, setStage2Result] = useState<Stage2Result | null>(null);
  const [stage3Result, setStage3Result] = useState<Stage3Result>(null);
  const [stage3Details, setStage3Details] = useState<Stage3Details | null>(null);
  const [cumulativeResult, setCumulativeResult] = useState<CumulativeResult | null>(null);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    if (!profile) return;
    if (isHeadmaster) {
      router.replace("/dashboard/headmaster/reports");
      return;
    }
    if (isSuperAdmin) {
      router.replace("/dashboard/admin/users");
      return;
    }

    const fetchResults = async () => {
      setLoading(true);

      // Ambil warna tema
      const { data: config } = await supabase.from("app_config").select("theme_color").eq("id", 1).single();
      if (config?.theme_color) setThemeColor(config.theme_color);

      // Cari instrumen aktif berdasarkan role atau Warga Sekolah
      let targetRole = "Guru";
      if (isStudent) targetRole = "Siswa";
      else if (isStaff) targetRole = "Tendik";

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
        // Ambil tahap 1, 2, 3 ID
        const { data: stagesData } = await supabase.from("instrument_stages").select("*").eq("instrument_id", instData.id);
        const stage1 = stagesData?.find(s => s.stage_number === 1);
        const stage2 = stagesData?.find(s => s.stage_number === 2);
        const stage3 = stagesData?.find(s => s.stage_number === 3);

        // Ambil progress
        const { data: progress } = await supabase
          .from("user_instrument_progress")
          .select("*")
          .eq("instrument_id", instData.id)
          .eq("user_id", profile.user_id)
          .maybeSingle();

        if (progress) {
          setHasStarted(true);
          
          if (progress.current_stage_number > 1 || progress.is_completed) {
            // Berarti Tahap 1 sudah selesai, ambil jawabannya
            const { data: responses } = await supabase
              .from("user_responses")
              .select("score_value, questions(order_number, stage_id)")
              .eq("progress_id", progress.id);

            if (responses) {
              let s1Res = null;
              let s2Res = null;
              let s3Res = null;

              let s1AnswersArray: any[] = [];
              let s2AnswersArray: any[] = [];

              if (stage1) {
                s1AnswersArray = responses
                  .filter((r: any) => r.questions?.stage_id === stage1.id)
                  .map((r: any) => ({
                    order_number: r.questions.order_number,
                    score_value: r.score_value
                  }));
                const s1Det = calculateStage1Details(s1AnswersArray);
                setStage1Details(s1Det);
                s1Res = s1Det?.result || null;
                setStage1Result(s1Res);
              }

              if (stage2 && (progress.current_stage_number > 2 || progress.is_completed)) {
                s2AnswersArray = responses
                  .filter((r: any) => r.questions?.stage_id === stage2.id)
                  .map((r: any) => ({
                    order_number: r.questions.order_number,
                    score_value: r.score_value
                  }));
                s2Res = calculateStage2(s2AnswersArray);
                setStage2Result(s2Res);
              }

              if (stage3 && progress.is_completed) {
                const stage3Answers = responses
                  .filter((r: any) => r.questions?.stage_id === stage3.id)
                  .map((r: any) => ({
                    order_number: r.questions.order_number,
                    score_value: r.score_value
                  }));
                const s3Det = calculateStage3Details(stage3Answers);
                setStage3Details(s3Det);
                s3Res = s3Det?.result || null;
                setStage3Result(s3Res);
              }

              // Kalkulasi Kumulatif jika semuanya sudah
              if (progress.is_completed) {
                // Determine user role string for specific cumulative text
                const userRoleArray = Array.isArray(profile.profile_roles[0]?.roles) ? profile.profile_roles[0].roles : [profile.profile_roles[0]?.roles];
                const primaryRole = userRoleArray?.[0]?.name || "";
                
                setCumulativeResult(calculateCumulative(s1Res, s2Res, s3Res, primaryRole, s1AnswersArray, s2AnswersArray));
              }
            }
          }
        }
      }

      setLoading(false);
    };

    fetchResults();
  }, [profile]);

  if (!profile) return null;

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2" style={{ borderColor: themeColor }}></div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-8 animate-in fade-in slide-in-from-bottom-4 duration-700 max-w-5xl mx-auto">
      
      {/* Header */}
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md pb-3 pt-1 border-b border-slate-200/60 dark:border-slate-800/60 mb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white">
            Hasil Pemetaan Pola Pikir
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
            Area kekuatan, tantangan, dan profil pola pikir Anda berdasarkan instrumen yang telah dikerjakan.
          </p>
        </div>
        {hasStarted && (
          <Link
            href="/dashboard/results/print"
            className="shrink-0 px-3.5 py-1.5 rounded-xl text-white font-bold text-xs transition-all shadow-sm flex items-center gap-1.5 self-start sm:self-center"
            style={{ backgroundColor: themeColor }}
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            <span>Cetak Hasil Pemetaan</span>
          </Link>
        )}
      </div>

      {!hasStarted ? (
        <div className="glass-card p-12 text-center flex flex-col items-center justify-center">
          <div className="rounded-full bg-slate-100 p-6 text-slate-400 dark:bg-slate-800 dark:text-slate-500 mb-4">
            <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Belum Ada Data</h3>
          <p className="text-slate-500 max-w-md mb-6">
            Anda belum mulai mengerjakan instrumen. Silakan masuk ke menu Isi Instrumen terlebih dahulu.
          </p>
          <Link href="/dashboard/assessments" className="px-6 py-3 rounded-full text-white font-bold transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5" style={{ backgroundColor: themeColor }}>
            Mulai Isi Instrumen
          </Link>
        </div>
      ) : !stage1Result ? (
        <div className="glass-card p-12 text-center flex flex-col items-center justify-center">
          <div className="rounded-full bg-blue-50 p-6 text-blue-500 dark:bg-blue-900/20 dark:text-blue-400 mb-4">
            <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Tahap 1 Belum Selesai</h3>
          <p className="text-slate-500 max-w-md mb-6">
            Selesaikan minimal Tahap 1 untuk mendapatkan indikasi awal profil pola pikir Anda.
          </p>
          <Link href="/dashboard/assessments" className="px-6 py-3 rounded-full text-white font-bold transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5" style={{ backgroundColor: themeColor }}>
            Lanjutkan Pengisian
          </Link>
        </div>
      ) : (
        <div className="space-y-6 w-full">
          
          {/* GRID 3 CARD STAGE TAHAP 1, 2, 3 (1 BARIS HORIZONTAL) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 w-full items-stretch">
            
            {/* TAHAP 1 RESULT CARD */}
            <div className="glass-card p-4 sm:p-5 relative overflow-hidden group flex flex-col justify-between">
              <div className="relative z-10 flex flex-col justify-between h-full">

                <div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800/50 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    Pemetaan Awal (Tahap 1)
                  </div>
                  
                  <div className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                    {stage1Result === "PPT" ? "Fixed Mindset" : 
                     stage1Result === "PPB" ? "Growth Mindset" : 
                     "Mixed Mindset"}
                  </div>
                </div>

                {/* Score Breakdown Box Tahap 1 */}
                {stage1Details && (
                  <div className="mt-4 flex items-center justify-between bg-emerald-50 dark:bg-emerald-900/20 px-3 py-2 rounded-xl border border-emerald-100 dark:border-emerald-800/30">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Skor Setuju</span>
                    <div className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                      A: {stage1Details.sumA} | B: {stage1Details.sumB}
                    </div>
                  </div>
                )}

                {/* Next Steps Prompt - Only if Stage 2 is not done */}
                {!stage2Result && (
                  <div className="p-3 rounded-xl bg-white/60 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 backdrop-blur-md flex flex-col gap-2 mt-4">
                    <div>
                      <h4 className="font-bold text-xs text-slate-900 dark:text-white">Ingin diagnosis lebih mendalam?</h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">Lanjutkan ke Tahap 2.</p>
                    </div>
                    <Link href="/dashboard/assessments" className="w-full text-center px-3 py-1.5 rounded-full text-white font-bold text-xs transition-all shadow-md hover:shadow-lg" style={{ backgroundColor: themeColor }}>
                      Ke Tahap 2
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* TAHAP 2 RESULT CARD */}
            {stage2Result ? (
              <div className="glass-card p-4 sm:p-5 relative overflow-hidden group flex flex-col justify-between animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300">
                <div className="relative z-10 flex flex-col justify-between h-full">
                  <div>
                    <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800/50 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                      Pemetaan Mendalam (Tahap 2)
                    </div>
                    <div className="text-lg sm:text-xl font-black text-blue-600 dark:text-blue-400 mt-1">
                      {stage2Result.categoryName}
                    </div>
                  </div>
                  
                  <div className="mt-4 flex items-center justify-between bg-blue-50 dark:bg-blue-900/20 px-3 py-2 rounded-xl border border-blue-100 dark:border-blue-800/30">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Total Skor</span>
                    <div className="flex items-baseline">
                      <span className="text-xl font-black text-blue-600 dark:text-blue-400">
                        {stage2Result.totalScore}
                      </span>
                      <span className="text-xs font-semibold text-blue-400 dark:text-blue-500 ml-1">/ 60</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="glass-card p-5 text-center border-dashed border-2 border-slate-200 dark:border-slate-800 opacity-60 flex flex-col justify-center items-center h-full">
                <svg className="w-6 h-6 mx-auto text-slate-400 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-1">Tahap 2 Belum Ada</h3>
                <p className="text-[11px] text-slate-500">
                  Selesaikan Tahap 2 untuk membuka skor detail.
                </p>
              </div>
            )}

            {/* TAHAP 3 RESULT CARD (Alternatif/Konsistensi) */}
            {stage3Result ? (
              <div className="glass-card p-4 sm:p-5 flex flex-col justify-between animate-in fade-in slide-in-from-bottom-8 duration-700 delay-400">
                <div className="relative z-10 flex flex-col justify-between h-full">
                  <div>
                    <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800/50 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                      Pemetaan Alternatif (Tahap 3)
                    </div>
                    <div className="text-lg sm:text-xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
                      {stage3Result === "PPT" ? "Fixed Mindset" : 
                       stage3Result === "PPB" ? "Growth Mindset" : 
                       "Mixed Mindset"}
                    </div>
                  </div>

                  {/* Score Breakdown Box Tahap 3 */}
                  {stage3Details && (
                    <div className="mt-4 flex items-center justify-between bg-indigo-50 dark:bg-indigo-900/20 px-3 py-2 rounded-xl border border-indigo-100 dark:border-indigo-800/30">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Skor Setuju</span>
                      <div className="text-xs font-black text-indigo-600 dark:text-indigo-400">
                        Growth: {stage3Details.sumGrowth} | Fixed: {stage3Details.sumFixed}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="glass-card p-5 text-center border-dashed border-2 border-slate-200 dark:border-slate-800 opacity-60 flex flex-col justify-center items-center h-full">
                <svg className="w-6 h-6 mx-auto text-slate-400 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-1">Tahap 3 Belum Ada</h3>
                <p className="text-[11px] text-slate-500">
                  Selesaikan Tahap 3 untuk pemetaan konsistensi.
                </p>
              </div>
            )}

          </div>



          {/* RADAR CHART - DIMENSI PROFIL LULUSAN */}
          {stage2Result && (
            <div className="glass-card p-6 flex flex-col animate-in fade-in slide-in-from-bottom-8 duration-700 delay-500">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Dimensi Profil Lulusan</h3>
              <p className="text-sm text-slate-500 mb-6">Grafik Pemetaan 8 Dimensi Profil Lulusan & Skor Rincian. (Skala 0-100%)</p>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
                {/* KIRI: GRAFIK RADAR */}
                <div className="h-[300px] w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="65%" data={stage2Result.radarData}>
                      <defs>
                        <linearGradient id="colorRadar" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#ec4899" stopOpacity={0.8}/>
                          <stop offset="50%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                          <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.8}/>
                        </linearGradient>
                      </defs>
                      <PolarGrid strokeDasharray="3 3" stroke="#94a3b8" />
                      <PolarAngleAxis dataKey="shortSubject" tick={{ fill: '#475569', fontSize: 11, fontWeight: 'bold' }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar 
                        name="Profil Anda" 
                        dataKey="A" 
                        stroke="#8b5cf6" 
                        strokeWidth={3}
                        fill="url(#colorRadar)" 
                        fillOpacity={0.6} 
                        animationDuration={1500} 
                        dot={{ r: 4, fill: '#ec4899', strokeWidth: 2, stroke: '#fff' }}
                        activeDot={{ r: 6, fill: '#06b6d4', strokeWidth: 0 }}
                      />
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.2)' }}
                        itemStyle={{ fontWeight: 'black', color: '#8b5cf6' }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>

                {/* KANAN: TABEL RINCIAN PER DIMENSI */}
                <div className="space-y-3">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white uppercase tracking-wider border-b border-slate-200 dark:border-slate-800 pb-2">
                    Skor Rincian per Dimensi
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border-collapse border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                          <th className="p-2.5">Dimensi Profil Lulusan</th>
                          <th className="p-2.5 text-center w-24">Skor (%)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {stage2Result.radarData.map((d, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                            <td className="p-2.5 font-medium text-slate-800 dark:text-slate-200">{d.subject}</td>
                            <td className="p-2.5 text-center font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30">
                              {d.A}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* KESIMPULAN KUMULATIF & DATA ILMIAH */}
          {cumulativeResult && (
            <div className="rounded-2xl p-1 bg-gradient-to-r from-emerald-500 via-blue-500 to-indigo-500 shadow-xl shadow-blue-500/10 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-700 mt-4">
              <div className="bg-white dark:bg-[#0a0a0a] rounded-[20px] p-6 md:p-8 h-full flex flex-col gap-6">
                
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800/50 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-4">
                    <svg className="w-3.5 h-3.5 text-amber-500" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>
                    Kesimpulan Kumulatif Akhir
                  </div>
                  
                  <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white mb-4 leading-tight">
                    {cumulativeResult.finalMindset}
                  </h2>
                  
                  <div className="prose dark:prose-invert prose-sm md:prose-base max-w-none text-slate-600 dark:text-slate-400">
                    <p className="leading-relaxed text-justify">
                      {cumulativeResult.scientificData}
                    </p>
                  </div>

                  {/* BLOK KEKUATAN & AREA PENGEMBANGAN (SELF-AWARENESS & GROWTH MINDSET) */}
                  {cumulativeResult.strongestDimensions && cumulativeResult.weakestDimensions && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 pt-6 border-t border-slate-200 dark:border-slate-800">
                      
                      {/* CARD KEKUATAN */}
                      <div className="bg-emerald-50/70 dark:bg-emerald-950/30 p-4 rounded-xl border border-emerald-200/60 dark:border-emerald-800/40 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs uppercase tracking-wider mb-2">
                            <svg className="w-4 h-4 text-emerald-600 dark:text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                            <span>💪 Kekuatan Utama Anda (Area Keunggulan)</span>
                          </div>
                          <ul className="space-y-1.5 mb-3">
                            {cumulativeResult.strongestDimensions.map((d, idx) => (
                              <li key={idx} className="text-xs font-bold text-slate-800 dark:text-slate-200 bg-white/70 dark:bg-slate-900/60 px-3 py-1.5 rounded-lg border border-emerald-100 dark:border-emerald-900">
                                {d.name}
                              </li>
                            ))}
                          </ul>
                        </div>
                        {cumulativeResult.selfAwarenessPrompt?.strengthReflection && (
                          <p className="text-[11px] text-emerald-900 dark:text-emerald-200 leading-snug italic bg-emerald-100/50 dark:bg-emerald-900/30 p-2.5 rounded-lg border border-emerald-200/40 dark:border-emerald-800/30">
                            💡 <strong>Growth Booster:</strong> {cumulativeResult.selfAwarenessPrompt.strengthReflection}
                          </p>
                        )}
                      </div>

                      {/* CARD AREA PENGEMBANGAN */}
                      <div className="bg-amber-50/70 dark:bg-amber-950/30 p-4 rounded-xl border border-amber-200/60 dark:border-amber-800/40 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold text-xs uppercase tracking-wider mb-2">
                            <svg className="w-4 h-4 text-amber-600 dark:text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                            <span>🎯 Area Pengembangan Prioritas (Tantangan)</span>
                          </div>
                          <ul className="space-y-1.5 mb-3">
                            {cumulativeResult.weakestDimensions.map((d, idx) => (
                              <li key={idx} className="text-xs font-bold text-slate-800 dark:text-slate-200 bg-white/70 dark:bg-slate-900/60 px-3 py-1.5 rounded-lg border border-amber-100 dark:border-amber-900">
                                {d.name}
                              </li>
                            ))}
                          </ul>
                        </div>
                        {cumulativeResult.selfAwarenessPrompt?.growthReflection && (
                          <p className="text-[11px] text-amber-900 dark:text-amber-200 leading-snug italic bg-amber-100/50 dark:bg-amber-900/30 p-2.5 rounded-lg border border-amber-200/40 dark:border-amber-800/30">
                            🌱 <strong>Kesadaran Diri (Growth Mindset):</strong> {cumulativeResult.selfAwarenessPrompt.growthReflection}
                          </p>
                        )}
                      </div>

                    </div>
                  )}

                  {/* Rekomendasi Tindak Lanjut Konkret */}
                  {cumulativeResult.recommendations && cumulativeResult.recommendations.length > 0 && (
                    <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800">

                      <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                        <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        <span>Rekomendasi Tindak Lanjut</span>
                      </h4>
                      <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                        {cumulativeResult.recommendations.map((rec, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800/80">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 font-bold text-xs">
                              {idx + 1}
                            </span>
                            <span className="leading-snug">{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

              </div>
            </div>
          )}


        </div>
      )}

    </div>
  );
}
