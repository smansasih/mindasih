"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import { getInstrumentSchoolsMapping, isInstrumentAccessibleBySchool } from "@/services/instruments/instrumentScope";

function AssessmentDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [allAccessibleInstruments, setAllAccessibleInstruments] = useState<any[]>([]);
  const [instrument, setInstrument] = useState<any>(null);
  const [stages, setStages] = useState<any[]>([]);
  const [currentStageNumber, setCurrentStageNumber] = useState(1);
  const [isFullyCompleted, setIsFullyCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [themeColor, setThemeColor] = useState("#3b82f6");
  const { profile, isStudent, isStaff, isCommittee, isTeacher, isSuperAdmin, isAdmin, isSchoolAdmin, isHeadmaster } = useProfile();
  const [debugMsg, setDebugMsg] = useState<string>("");

  const urlInstId = searchParams.get("id") || searchParams.get("instrument_id");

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
      try {
        setLoading(true);
        const msgs = [];

        // Fetch theme color
        const { data: config } = await supabase.from("app_config").select("theme_color").eq("id", 1).single();
        if (config?.theme_color) setThemeColor(config.theme_color);

        // Determine all allowed target roles
        const allowedTargetRoles = ["Warga Sekolah"];
        if (isTeacher) allowedTargetRoles.push("Guru");
        if (isStudent) allowedTargetRoles.push("Siswa");
        if (isStaff) allowedTargetRoles.push("Tendik");
        if (isCommittee) allowedTargetRoles.push("Komite", "Wali Siswa", "Masyarakat");
        const posName = Array.isArray(profile?.positions) ? profile.positions[0]?.name : (profile?.positions as any)?.name;
        if (posName?.toLowerCase().includes("wali") || posName?.toLowerCase().includes("orang tua") || posName?.toLowerCase().includes("masyarakat")) {
          allowedTargetRoles.push("Wali Siswa", "Komite", "Masyarakat");
        }

        const [instRes, scopeMap] = await Promise.all([
          supabase
            .from("instruments")
            .select("id, title, description, target_role, is_active, created_at")
            .eq("is_active", true)
            .in("target_role", Array.from(new Set(allowedTargetRoles)))
            .order("created_at", { ascending: true }),
          getInstrumentSchoolsMapping(),
        ]);

        if (instRes.error) msgs.push(`InstErr: ${instRes.error.message}`);

        const accessibleInsts = (instRes.data || []).filter((i: any) =>
          isInstrumentAccessibleBySchool(i.id, profile?.school_id, scopeMap)
        );

        setAllAccessibleInstruments(accessibleInsts);

        let targetRole = "Guru";
        if (isStudent) targetRole = "Siswa";
        else if (isStaff) targetRole = "Tendik";
        else if (isCommittee) targetRole = "Komite";

        // Find selected instrument by ID from URL, or fallback
        let instData = null;
        if (urlInstId) {
          instData = accessibleInsts.find((i: any) => i.id === urlInstId) || null;
        }

        if (!instData) {
          instData =
            accessibleInsts.find(
              (i: any) =>
                i.target_role === targetRole &&
                (i.title?.toLowerCase().includes("pola pikir") || !i.title?.toLowerCase().includes("ppb"))
            ) ||
            accessibleInsts.find((i: any) => i.target_role === targetRole) ||
            accessibleInsts.find((i: any) => i.target_role === "Warga Sekolah") ||
            accessibleInsts[0] ||
            null;
        }

        setInstrument(instData);

        if (instData) {
          // Fetch stages and user progress in parallel
          const [
            { data: stagesData, error: stagesErr },
            { data: progress, error: progErr },
          ] = await Promise.all([
            supabase
              .from("instrument_stages")
              .select("id, instrument_id, stage_number, title, description, required_questions_count")
              .eq("instrument_id", instData.id)
              .order("stage_number", { ascending: true }),
            supabase
              .from("user_instrument_progress")
              .select("id, current_stage_number, is_completed")
              .eq("instrument_id", instData.id)
              .eq("user_id", profile.user_id)
              .maybeSingle(),
          ]);

          if (stagesErr) msgs.push(`StagesErr: ${stagesErr.message}`);

          setStages(stagesData || []);

          if (progErr) msgs.push(`ProgErr: ${progErr.message}`);

          if (progress) {
            setCurrentStageNumber(progress.current_stage_number);
            setIsFullyCompleted(progress.is_completed);
          } else {
            const { error: insErr } = await supabase.from("user_instrument_progress").insert({
              user_id: profile.user_id,
              instrument_id: instData.id,
              current_stage_number: 1,
              is_completed: false,
            });
            if (insErr && !insErr.message.includes("duplicate key")) msgs.push(`InsProgErr: ${insErr.message}`);
            setCurrentStageNumber(1);
            setIsFullyCompleted(false);
          }
        } else {
          msgs.push("Instrumen tidak ditemukan atau belum dirilis untuk peran Anda.");
        }

        if (msgs.length > 0) setDebugMsg(msgs.join(" | "));
      } catch (err: any) {
        setDebugMsg(`Crash: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [profile, urlInstId, isHeadmaster, isSuperAdmin, isAdmin, isSchoolAdmin, isStudent, isStaff, isCommittee, isTeacher, router]);

  if (!profile) return null;

  // BLOKIR AKSES: Super Admin dan Kepsek TIDAK perlu mengisi instrumen (Kecuali mereka juga merangkap Guru)
  if ((isSuperAdmin || isHeadmaster) && !profile.position_id) {
    const roleLabel = isSuperAdmin ? "Super Admin" : "Kepala Sekolah";
    return (
      <div className="flex flex-col justify-center items-center h-[70vh] text-center animate-in fade-in zoom-in-95 duration-500">
        <div className="rounded-full bg-yellow-100 p-6 text-yellow-600 dark:bg-yellow-900/40 dark:text-yellow-400 mb-6">
          <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
          Anda Tidak Perlu Mengisi Instrumen
        </h2>
        <p className="text-slate-600 dark:text-slate-400 max-w-lg mb-8">
          Sebagai <strong>{roleLabel}</strong>, tugas Anda adalah memonitoring, mengelola sistem, dan melakukan supervisi. Pengisian instrumen ini hanya ditujukan untuk <strong>seluruh warga sekolah (Guru, Tendik, Siswa, Komite, Wali Murid)</strong>.
        </p>
        <Link
          href="/dashboard"
          className="rounded-full bg-slate-900 px-8 py-3 text-sm font-bold text-white transition-all hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  if (loading || !profile) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600"></div>
      </div>
    );
  }

  const overallProgress = isFullyCompleted ? 100 : Math.round(((currentStageNumber - 1) / (stages.length || 1)) * 100);

  return (
    <div className="space-y-4 pb-8 animate-in fade-in duration-300">
      {/* Sticky Header Section */}
      <div className="sticky top-0 z-20 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md pb-3 pt-1 border-b border-slate-200/60 dark:border-slate-800/60 space-y-3">
        
        {/* Instrument Switcher Tabs if user has multiple instruments */}
        {allAccessibleInstruments.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
            <span className="text-[11px] font-bold text-slate-400 mr-1 shrink-0">Pilih Instrumen:</span>
            {allAccessibleInstruments.map((inst) => {
              const isSelected = inst.id === instrument?.id;
              return (
                <Link
                  key={inst.id}
                  href={`/dashboard/assessments?id=${inst.id}`}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5 ${
                    isSelected
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                      : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
                  }`}
                >
                  <span>{inst.title?.toLowerCase().includes("aspirasi") ? "🎯" : "🧠"}</span>
                  <span>{inst.title}</span>
                </Link>
              );
            })}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                Target: {instrument?.target_role || "Warga Sekolah"}
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white">
              {instrument?.title || "Pelaksanaan Instrumen Asesmen"}
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
              {instrument?.description || "Instrumen kuesioner asesmen dan penjaringan aspirasi satuan pendidikan."}
            </p>
          </div>
          {isFullyCompleted && (
            <div className="rounded-full bg-emerald-100 dark:bg-emerald-950/50 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1.5 shrink-0 self-start sm:self-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
              <span>Selesai Sepenuhnya</span>
            </div>
          )}
        </div>

        {debugMsg && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded-xl text-xs">
            <strong className="font-bold">System Debug: </strong>
            <span>{debugMsg}</span>
          </div>
        )}

        {/* Progress Bar Keseluruhan */}
        <div className="glass-card p-3 rounded-xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
            <span>Progres Keseluruhan</span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {overallProgress}% Selesai
            </span>
          </div>
          <div className="h-2 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden relative">
            <div className="absolute top-0 left-0 h-full w-full bg-gradient-to-r from-rose-500 via-amber-500 to-emerald-500 rounded-full" />
            <div
              className="absolute top-0 right-0 h-full bg-slate-200 dark:bg-slate-800 transition-all duration-1000 ease-out"
              style={{ width: `${100 - overallProgress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Tahapan Berjenjang (Stepper Cards) */}
      <div className={`grid gap-4 relative ${stages.length === 1 ? "grid-cols-1 max-w-xl mx-auto" : "grid-cols-1 md:grid-cols-3"}`}>
        {/* Connector Line (Desktop Only when multiple stages) */}
        {stages.length > 1 && (
          <div className="hidden md:block absolute top-1/2 left-0 right-0 h-1 bg-slate-200 dark:bg-slate-800 -translate-y-1/2 z-0 rounded-full" />
        )}

        {stages.map((stage: any) => {
          const isCompleted = currentStageNumber > stage.stage_number || isFullyCompleted;
          const isCurrent = currentStageNumber === stage.stage_number && !isFullyCompleted;
          const isLocked = currentStageNumber < stage.stage_number && !isFullyCompleted;

          return (
            <div key={stage.id} className="relative z-10 flex flex-col h-full">
              <div
                className={`flex-1 rounded-xl p-4 sm:p-5 transition-all duration-300 border-2 flex flex-col justify-between ${
                  isCurrent
                    ? "bg-white dark:bg-slate-900 shadow-lg scale-102"
                    : isCompleted
                    ? "bg-slate-50 dark:bg-slate-900/50 border-emerald-500/30 shadow-sm"
                    : "bg-slate-50/50 dark:bg-slate-900/30 border-transparent opacity-75 grayscale-[30%]"
                }`}
                style={{
                  borderColor: isCurrent ? themeColor : undefined,
                  boxShadow: isCurrent ? `0 8px 24px -8px ${themeColor}40` : undefined,
                }}
              >
                {/* Header Card (Icon + Title) */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-full font-bold text-base transition-colors ${
                        isCompleted
                          ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400"
                          : isCurrent
                          ? "text-white"
                          : "bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                      style={{ backgroundColor: isCurrent ? themeColor : undefined }}
                    >
                      {isCompleted ? (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                      ) : (
                        stage.stage_number
                      )}
                    </div>

                    {isLocked && (
                      <div className="text-slate-400 dark:text-slate-500" title="Terkunci">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                      </div>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                    {stage.title}
                  </h3>
                  {stage.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 leading-relaxed">
                      {stage.description}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 mb-4">
                    <span className="flex items-center gap-1">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                      {stage.required_questions_count} Butir Pertanyaan
                    </span>
                    {isCompleted && <span className="text-emerald-500 font-bold">Tuntas</span>}
                  </div>

                  {/* Button */}
                  <Link
                    href={
                      isLocked || isCompleted
                        ? "#"
                        : `/dashboard/assessments/stage/${stage.stage_number}?instrument_id=${instrument?.id}`
                    }
                    className={`block w-full py-2.5 rounded-xl font-bold text-xs sm:text-sm text-center transition-all ${
                      isCurrent
                        ? "text-white shadow-md hover:-translate-y-0.5"
                        : isCompleted
                        ? "bg-slate-100 text-slate-500 cursor-not-allowed dark:bg-slate-800 dark:text-slate-400"
                        : "bg-slate-100 text-slate-400 cursor-not-allowed dark:bg-slate-800 dark:text-slate-600"
                    }`}
                    style={{ backgroundColor: isCurrent ? themeColor : undefined }}
                    onClick={(e) => {
                      if (isLocked || isCompleted) e.preventDefault();
                    }}
                  >
                    {isCompleted ? "Telah Diselesaikan" : isCurrent ? "Mulai Kerjakan" : "Terkunci"}
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AssessmentDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600"></div>
        </div>
      }
    >
      <AssessmentDashboardContent />
    </Suspense>
  );
}
