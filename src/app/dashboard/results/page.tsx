"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import { calculateStage1, Stage1Result, calculateStage2, Stage2Result, calculateStage3, Stage3Result, calculateCumulative, CumulativeResult } from "@/lib/scoring";
import Link from "next/link";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from "recharts";

export default function ResultsDashboardPage() {
  const { profile, isStudent, isStaff } = useProfile();
  const [loading, setLoading] = useState(true);
  const [themeColor, setThemeColor] = useState("#3b82f6");
  const [stage1Result, setStage1Result] = useState<Stage1Result>(null);
  const [stage2Result, setStage2Result] = useState<Stage2Result | null>(null);
  const [stage3Result, setStage3Result] = useState<Stage3Result>(null);
  const [cumulativeResult, setCumulativeResult] = useState<CumulativeResult | null>(null);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    if (!profile) return;

    const fetchResults = async () => {
      setLoading(true);

      // Ambil warna tema
      const { data: config } = await supabase.from("app_config").select("theme_color").eq("id", 1).single();
      if (config?.theme_color) setThemeColor(config.theme_color);

      // Cari instrumen aktif berdasarkan role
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

              if (stage1) {
                const stage1Answers = responses
                  .filter((r: any) => r.questions?.stage_id === stage1.id)
                  .map((r: any) => ({
                    order_number: r.questions.order_number,
                    score_value: r.score_value
                  }));
                s1Res = calculateStage1(stage1Answers);
                setStage1Result(s1Res);
              }

              if (stage2 && (progress.current_stage_number > 2 || progress.is_completed)) {
                const stage2Answers = responses
                  .filter((r: any) => r.questions?.stage_id === stage2.id)
                  .map((r: any) => ({
                    order_number: r.questions.order_number,
                    score_value: r.score_value
                  }));
                s2Res = calculateStage2(stage2Answers);
                setStage2Result(s2Res);
              }

              if (stage3 && progress.is_completed) {
                const stage3Answers = responses
                  .filter((r: any) => r.questions?.stage_id === stage3.id)
                  .map((r: any) => ({
                    order_number: r.questions.order_number,
                    score_value: r.score_value
                  }));
                s3Res = calculateStage3(stage3Answers);
                setStage3Result(s3Res);
              }

              // Kalkulasi Kumulatif jika semuanya sudah
              if (progress.is_completed) {
                // Determine user role string for specific cumulative text
                const userRoleArray = Array.isArray(profile.profile_roles[0]?.roles) ? profile.profile_roles[0].roles : [profile.profile_roles[0]?.roles];
                const primaryRole = userRoleArray?.[0]?.name || "";
                
                setCumulativeResult(calculateCumulative(s1Res, s2Res, s3Res, primaryRole));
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
    <div className="space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700 max-w-5xl mx-auto">
      
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Hasil Pemetaan Pola Pikir
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400 max-w-2xl">
          Visualisasi area kekuatan, tantangan, dan profil pola pikir Anda berdasarkan instrumen yang telah dikerjakan.
        </p>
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
        <div className="grid gap-6 grid-cols-1 w-full">
          
          {/* TAHAP 1 RESULT CARD */}
          <div className="glass-card p-6 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <svg className="w-32 h-32" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L2 22h20L12 2zm0 4.5l6.5 13h-13L12 6.5z"/></svg>
            </div>

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800/50 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                Pemetaan Awal (Tahap 1)
              </div>
              
              <h2 className="text-lg text-slate-600 dark:text-slate-400 mb-1">Indikasi Profil:</h2>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {stage1Result === "PPT" ? "Pola Pikir Tetap (Fixed Mindset)" : 
                 stage1Result === "PPB" ? "Pola Pikir Bertumbuh (Growth Mindset)" : 
                 "Pola Pikir Campuran (Mixed Mindset)"}
              </div>

              {/* Next Steps Prompt - Only if Stage 2 is not done */}
              {!stage2Result && (
                <div className="p-5 rounded-2xl bg-white/60 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 backdrop-blur-md max-w-2xl flex flex-col md:flex-row items-center justify-between gap-4 mt-6">
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white">Ingin diagnosis yang lebih mendalam?</h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Lanjutkan ke Tahap 2 untuk melihat profil spesifik Anda.</p>
                  </div>
                  <Link href="/dashboard/assessments" className="shrink-0 px-6 py-2.5 rounded-full text-white font-bold text-sm transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5" style={{ backgroundColor: themeColor }}>
                    Ke Tahap 2
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* TAHAP 2 RESULT CARD */}
          {stage2Result ? (
            <div className="glass-card p-6 relative overflow-hidden group animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300">
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800/50 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                    Pemetaan Mendalam (Tahap 2)
                  </div>
                  <h3 className="text-lg text-slate-600 dark:text-slate-400 mb-1">Skor Total & Kategori:</h3>
                  <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {stage2Result.categoryName}
                  </div>
                </div>
                
                <div className="shrink-0 flex items-center justify-center bg-blue-50 dark:bg-blue-900/20 px-6 py-4 rounded-2xl border border-blue-100 dark:border-blue-800/30">
                  <div className="text-4xl font-black text-blue-600 dark:text-blue-400">
                    {stage2Result.totalScore}
                  </div>
                  <div className="text-sm font-medium text-blue-400 dark:text-blue-500 ml-1 mt-3">/ 60</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-card p-12 text-center border-dashed border-2 border-slate-200 dark:border-slate-800 opacity-60">
              <svg className="w-12 h-12 mx-auto text-slate-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Pemetaan Mendalam Belum Tersedia</h3>
              <p className="text-slate-500 max-w-md mx-auto">
                Selesaikan kuesioner Tahap 2 untuk membuka skor detail dan klasifikasi Pola Pikir mendalam Anda.
              </p>
            </div>
          )}

          {/* TAHAP 3 RESULT CARD (Alternatif/Konsistensi) */}
          {stage3Result && (
            <div className="glass-card p-6 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-400">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800/50 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                Pemetaan Alternatif (Tahap 3)
              </div>
              <h2 className="text-lg text-slate-600 dark:text-slate-400 mb-1">Hasil Kuesioner Akhir:</h2>
              <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                {stage3Result === "PPT" ? "Pola Pikir Tetap (Fixed Mindset)" : 
                 stage3Result === "PPB" ? "Pola Pikir Bertumbuh (Growth Mindset)" : 
                 "Pola Pikir Campuran (Mixed Mindset)"}
              </div>
            </div>
          )}

          {/* RADAR CHART - 8 DIMENSI MINDASIH */}
          {stage2Result && (
            <div className="glass-card p-6 flex flex-col animate-in fade-in slide-in-from-bottom-8 duration-700 delay-500">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Profil 8 Dimensi MINDASIH</h3>
              <p className="text-sm text-slate-500 mb-4">Grafik Laba-Laba interaktif dengan terjemahan istilah. (Skala 0-100)</p>
              
              <div className="h-[320px] w-full">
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
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#475569', fontSize: 11, fontWeight: 'bold' }} />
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

              {/* Colorful Legend Tags */}
              <div className="mt-6 flex flex-wrap gap-2 justify-center">
                {stage2Result.radarData.map((d, idx) => {
                  const colors = [
                    "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400 border-rose-200 dark:border-rose-800",
                    "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border-orange-200 dark:border-orange-800",
                    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800",
                    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
                    "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400 border-teal-200 dark:border-teal-800",
                    "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400 border-cyan-200 dark:border-cyan-800",
                    "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800",
                    "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 border-purple-200 dark:border-purple-800",
                  ];
                  const label = d.subject.split('(')[0].trim();
                  return (
                    <div key={idx} className={`px-2.5 py-1.5 rounded-md text-xs font-bold border ${colors[idx % colors.length]} flex items-center gap-2`}>
                      <span>{label}</span>
                      <span className="bg-white dark:bg-black/20 px-2 py-0.5 rounded-sm">{d.A}</span>
                    </div>
                  );
                })}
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
                    <p className="leading-relaxed">
                      {cumulativeResult.scientificData}
                    </p>
                  </div>
                </div>

              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
}
