"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import Link from "next/link";

export default function AssessmentStagePage({ params }: { params: Promise<{ stage_number: string }> }) {
  const { profile, isStudent, isStaff, isCommittee, isSuperAdmin, isAdmin, isSchoolAdmin, isHeadmaster } = useProfile();
  const router = useRouter();
  const resolvedParams = use(params);
  const stageNum = parseInt(resolvedParams.stage_number, 10);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [stageInfo, setStageInfo] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [themeColor, setThemeColor] = useState("#3b82f6");
  const [progressId, setProgressId] = useState<string | null>(null);
  const [debugMsg, setDebugMsg] = useState<string>("");

  useEffect(() => {
    if (!profile) return;
    if (isHeadmaster) {
      router.replace("/dashboard/headmaster/progress");
      return;
    }
    if (isSuperAdmin || isAdmin || isSchoolAdmin) {
      router.replace("/dashboard/admin/users");
      return;
    }


    const fetchData = async () => {
      setLoading(true);

      // Fetch theme color
      const { data: config } = await supabase.from("app_config").select("theme_color").eq("id", 1).single();
      if (config?.theme_color) setThemeColor(config.theme_color);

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
        
      if (!instData) {
        router.push("/dashboard/assessments");
        return;
      }

      // Check User Progress to see if they are allowed
      const { data: progress } = await supabase
        .from("user_instrument_progress")
        .select("*")
        .eq("instrument_id", instData.id)
        .eq("user_id", profile.user_id)
        .single();

      if (!progress || (progress.current_stage_number < stageNum && !progress.is_completed) || (progress.is_completed && progress.current_stage_number !== stageNum)) {
        // Not allowed or already completed
        router.push("/dashboard/assessments");
        return;
      }

      setProgressId(progress.id);

      // Fetch Stage Info
      const { data: stageData } = await supabase
        .from("instrument_stages")
        .select("*")
        .eq("instrument_id", instData.id)
        .eq("stage_number", stageNum)
        .single();
      
      setStageInfo(stageData);

      if (stageData) {
        // Fetch Questions
        let { data: qData } = await supabase
          .from("questions")
          .select("*")
          .eq("stage_id", stageData.id)
          .order("order_number", { ascending: true });

        // SEED DUMMY QUESTIONS JIKA KOSONG (Hanya untuk Development/Preview)
        if (!qData || qData.length === 0) {
          const dummyQ = Array.from({ length: stageData.required_questions_count }).map((_, i) => ({
            stage_id: stageData.id,
            question_text: `Ini adalah contoh pernyataan nomor ${i + 1} untuk Tahap ${stageNum}. Menurut Anda, sejauh mana pernyataan ini sesuai dengan kondisi Anda?`,
            order_number: i + 1
          }));
          await supabase.from("questions").insert(dummyQ);
          const { data: refetchedQ } = await supabase
            .from("questions")
            .select("*")
            .eq("stage_id", stageData.id)
            .order("order_number", { ascending: true });
          qData = refetchedQ;
        }

        setQuestions(qData || []);
      }

      setLoading(false);
    };

    fetchData();
  }, [profile, stageNum, router]);

  const handleSelect = (questionId: string, value: number) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length < questions.length) return;
    if (!progressId) return;

    setSubmitting(true);

    try {
      // 1. Save answers
      const responsesToInsert = Object.entries(answers).map(([qId, val]) => ({
        progress_id: progressId,
        question_id: qId,
        score_value: val
      }));
      const { error: insertError } = await supabase.from("user_responses").insert(responsesToInsert);
      if (insertError) {
        console.error("Gagal insert user_responses:", insertError);
        throw insertError;
      }

      // 2. Update Progress
      const isFinalStage = stageNum === 3;
      const { error: updateError } = await supabase.from("user_instrument_progress").update({
        current_stage_number: isFinalStage ? stageNum : stageNum + 1,
        is_completed: isFinalStage,
        completed_at: isFinalStage ? new Date().toISOString() : null
      }).eq("id", progressId);

      if (updateError) {
        console.error("Gagal update user_instrument_progress:", updateError);
        throw updateError;
      }

      // Redirect back to overview
      router.push("/dashboard/assessments");
    } catch (error: any) {
      console.error(error);
      alert("Terjadi kesalahan saat menyimpan jawaban: " + (error?.message || ""));
      setSubmitting(false);
    }
  };

  if (loading || !stageInfo) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2" style={{ borderColor: themeColor }}></div>
      </div>
    );
  }

  const answeredCount = Object.keys(answers).length;
  const isComplete = answeredCount === questions.length;
  const progressPercent = Math.round((answeredCount / questions.length) * 100) || 0;

  // Options based on stage
  const optionsStage1and3 = [
    { label: "Setuju", value: 1 },
    { label: "Tidak Setuju", value: 0 }
  ];
  const optionsStage2 = [
    { label: "Sangat Setuju", value: 3 },
    { label: "Setuju", value: 2 },
    { label: "Tidak Setuju", value: 1 },
    { label: "Sangat Tidak Setuju", value: 0 }
  ];
  const currentOptions = stageNum === 2 ? optionsStage2 : optionsStage1and3;

  return (
    <div className="space-y-6 pb-24 animate-in fade-in zoom-in-95 duration-500 max-w-4xl mx-auto">
      
      {/* Sticky Header */}
      <div className="sticky top-0 z-40 -mx-4 px-4 py-4 md:-mx-8 md:px-8 bg-slate-50/80 dark:bg-[#0a0a0a]/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <Link href="/dashboard/assessments" className="p-2 -ml-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 transition-colors">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white leading-none">
                {stageInfo.title}
              </h1>
              {stageInfo.description && (
                <p className="text-xs text-slate-500 mt-1">{stageInfo.description}</p>
              )}

            </div>
          </div>
          <div className="text-sm font-bold text-slate-700 dark:text-slate-300">
            {answeredCount} / {questions.length} Terjawab
          </div>
        </div>
        {/* Progress Bar */}
        <div className="h-2 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div 
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%`, backgroundColor: themeColor }}
          />
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-6 mt-6">
        {questions.map((q, index) => (
          <div key={q.id} className={`glass-card p-6 md:p-8 transition-all duration-500 ${answers[q.id] !== undefined ? 'border-l-4' : 'border-l-4 border-l-transparent'}`} style={{ borderLeftColor: answers[q.id] !== undefined ? themeColor : undefined }}>
            <div className="flex gap-4">
              <div 
                className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 font-bold text-sm text-slate-600 dark:text-slate-400"
                style={{ backgroundColor: answers[q.id] !== undefined ? `${themeColor}20` : undefined, color: answers[q.id] !== undefined ? themeColor : undefined }}
              >
                {index + 1}
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-6 leading-relaxed">
                  {q.question_text}
                </h3>
                
                <div className={`grid gap-3 ${currentOptions.length === 2 ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'}`}>
                  {currentOptions.map(opt => {
                    const isSelected = answers[q.id] === opt.value;

                    // Color mapping before selected (interactive colors):
                    // 2-option: Setuju=Hijau, Tidak Setuju=Merah
                    // 4-option: Sangat Setuju=Hijau, Setuju=Biru, Tidak Setuju=Orange, Sangat Tidak Setuju=Merah
                    let unselectedColorClass = "bg-slate-200 text-slate-800 border-slate-300";
                    if (opt.label === "Sangat Setuju") {
                      unselectedColorClass = "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-sm";
                    } else if (opt.label === "Setuju") {
                      unselectedColorClass = stageNum === 2 
                        ? "bg-blue-600 hover:bg-blue-700 text-white border-blue-600 shadow-sm" 
                        : "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-sm";
                    } else if (opt.label === "Tidak Setuju") {
                      unselectedColorClass = stageNum === 2 
                        ? "bg-amber-500 hover:bg-amber-600 text-white border-amber-500 shadow-sm" 
                        : "bg-rose-600 hover:bg-rose-700 text-white border-rose-600 shadow-sm";
                    } else if (opt.label === "Sangat Tidak Setuju") {
                      unselectedColorClass = "bg-rose-600 hover:bg-rose-700 text-white border-rose-600 shadow-sm";
                    }

                    return (
                      <button
                        key={opt.value}
                        onClick={() => handleSelect(q.id, opt.value)}
                        className={`flex items-center justify-center gap-2 text-center p-3.5 sm:p-4 rounded-xl border-2 font-bold text-xs sm:text-sm transition-all duration-200 ${
                          isSelected 
                            ? "bg-white dark:bg-white text-slate-900 dark:text-slate-900 font-black border-4 border-slate-900 shadow-xl scale-[1.03] ring-4 ring-indigo-500/20" 
                            : unselectedColorClass
                        }`}
                      >
                        {isSelected && (
                          <svg className="w-4 h-4 text-emerald-600 shrink-0 stroke-[3]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Submit Button Floating Bar */}
      <div className="fixed bottom-0 left-0 right-0 md:left-64 p-4 bg-white/80 dark:bg-[#0a0a0a]/80 backdrop-blur-xl border-t border-slate-200 dark:border-slate-800 flex justify-center z-50">
        <button
          onClick={handleSubmit}
          disabled={!isComplete || submitting}
          className={`px-8 py-3 rounded-full font-bold text-white shadow-lg transition-all ${
            isComplete && !submitting ? "hover:-translate-y-1 hover:shadow-xl" : "opacity-50 cursor-not-allowed grayscale"
          }`}
          style={{ backgroundColor: themeColor }}
        >
          {submitting ? "Menyimpan..." : isComplete ? "Simpan Jawaban & Lanjutkan" : `Lengkapi ${questions.length - answeredCount} Jawaban Lagi`}
        </button>
      </div>

    </div>
  );
}
