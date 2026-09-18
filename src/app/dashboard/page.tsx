"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useProfile } from "@/providers/ProfileProvider";
import { supabase } from "@/lib/supabase";
import { getUsers } from "@/services/users/users";

function StatCard({ label, value, color = "indigo" }: { label: string; value: string | number; color?: string }) {
  const colorMap: Record<string, string> = {
    indigo: "border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-indigo-50/70 dark:bg-indigo-900/10",
    emerald: "border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-50/70 dark:bg-emerald-900/10",
    yellow: "border-yellow-500 text-yellow-600 dark:text-yellow-400 bg-yellow-50/70 dark:bg-yellow-900/10",
    rose: "border-rose-500 text-rose-600 dark:text-rose-400 bg-rose-50/70 dark:bg-rose-900/10",
    purple: "border-purple-500 text-purple-600 dark:text-purple-400 bg-purple-50/70 dark:bg-purple-900/10",
  };
  
  return (
    <div className={`glass-card p-3.5 sm:p-4 border-l-4 ${colorMap[color]} flex flex-col justify-center rounded-xl`}>
      <div className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">{label}</div>
      <div className="text-xl sm:text-2xl font-black tracking-tight">{value}</div>
    </div>
  );
}

type InstrumentStatusItem = {
  id: string;
  title: string;
  description: string;
  target_role: string;
  stages_count: number;
  is_active: boolean;
  is_completed: boolean;
  current_stage: number;
  progress_percent: number;
  action_url: string;
  action_label: string;
  badge_label: "Belum Aktif" | "Belum Mulai" | "Progres" | "Selesai" | "Sedang Ditelaah" | "Revisi";
  badge_color: string;
  is_disabled: boolean;
  specific_revision_notes?: string;
  file_name?: string;
};

export default function DashboardPage() {
  const { profile, isSuperAdmin, isAdmin, isHeadmaster, isTeacher, isStaff, isStudent, isCommittee } = useProfile();
  
  // State untuk progres guru/siswa
  const [progressData, setProgressData] = useState<any>(null);
  const [stagesCount, setStagesCount] = useState(3);
  const [loading, setLoading] = useState(true);

  // State untuk Admin / Headmaster Stats
  const [hmStats, setHmStats] = useState({ guru: 0, tendik: 0, siswa: 0, komite: 0 });

  // State untuk Daftar Instrumen & Notifikasi Arahan
  const [availableInstruments, setAvailableInstruments] = useState<InstrumentStatusItem[]>([]);
  const [rppData, setRppData] = useState<any>(null);
  const [reflectionFeedback, setReflectionFeedback] = useState<any>(null);
  const [actionPlanFeedback, setActionPlanFeedback] = useState<any>(null);
  const [supervisionSchedule, setSupervisionSchedule] = useState<any>(null);

  useEffect(() => {
    async function fetchDashboardData() {
      if (!profile || isSuperAdmin) {
        setLoading(false);
        return;
      }
      
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData?.session?.access_token;
        if (!token) {
          setLoading(false);
          return;
        }

        const summaryRes = await fetch("/api/dashboard/summary", {
          headers: { Authorization: `Bearer ${token}` }
        });
        const result = await summaryRes.json();

        if (!result.success || !result.data) {
          throw new Error(result.message || "Gagal memuat ringkasan dashboard.");
        }

        const data = result.data;

        if (isHeadmaster || isAdmin) {
          if (data.hmStats) {
            setHmStats(data.hmStats);
          }
        } else {
          let targetRole = "Guru";
          if (isStudent) targetRole = "Siswa";
          else if (isStaff) targetRole = "Tendik";
          else if (isCommittee) targetRole = "Komite";

          const instDataArr = data.instruments || [];
          const userProgressArr = data.userProgress || [];
          const currentRppData = data.rppData || null;

          setRppData(currentRppData);
          setSupervisionSchedule(data.supervisionSchedule || null);
          setReflectionFeedback(data.reflectionFeedback || null);
          setActionPlanFeedback(data.actionPlanFeedback || null);

          const progressMap = new Map();
          if (userProgressArr) {
            userProgressArr.forEach((p: any) => progressMap.set(p.instrument_id, p));
          }

          // Map instruments into standardized status items
          const instList: InstrumentStatusItem[] = (instDataArr || []).map((inst: any) => {
            const stages = inst.instrument_stages || [];
            const numStages = stages.length || 1;
            const prog = progressMap.get(inst.id);

            const isComp = Boolean(prog?.is_completed);
            const curStage = prog?.current_stage_number || 1;
            const pct = isComp ? 100 : Math.round(((curStage - 1) / numStages) * 100);

            let actionUrl = `/dashboard/assessments`;
            let actionLabel = "Mulai Pengisian";
            let badgeLabel: InstrumentStatusItem["badge_label"] = "Belum Mulai";
            let badgeColor = "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700";
            let isDisabled = false;
            let specificRevisionNotes = undefined;
            let fileName = undefined;

            // A. Instrumen Belum Aktif (Belum dirilis oleh admin)
            if (!inst.is_active) {
              badgeLabel = "Belum Aktif";
              badgeColor = "bg-slate-100 text-slate-500 border border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700";
              actionLabel = "Belum Dibuka Admin";
              actionUrl = "#";
              isDisabled = true;
            }
            // B. Instrumen Analisis Perencanaan RPP (Khusus Guru)
            else if (inst.title?.toLowerCase().includes("perencanaan") || inst.title?.toLowerCase().includes("rpp")) {
              actionUrl = `/dashboard/lesson-plan-analysis`;
              const rppStatus = (currentRppData?.status || "").toLowerCase();
              if (rppStatus === "revision" || rppStatus === "revision_requested" || rppStatus === "needs_revision") {
                badgeLabel = "Revisi";
                badgeColor = "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-300 dark:border-rose-700";
                actionLabel = "Tindak Lanjuti Revisi";
                let noteText = currentRppData.headmaster_notes || "";
                if (noteText.startsWith("{")) {
                  try {
                    const parsed = JSON.parse(noteText);
                    noteText = parsed.general_notes || "";
                  } catch (e) {}
                }
                specificRevisionNotes = noteText.trim() || "Silakan periksa kembali kelengkapan dokumen RPP/Modul Ajar dan bukti kalimat telaah aspek PPB.";
                fileName = currentRppData.pdf_file_name;
              } else if (rppStatus === "reviewed" || rppStatus === "approved") {
                badgeLabel = "Selesai";
                badgeColor = "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700";
                actionLabel = "Lihat Dokumen Supervisi";
              } else if (currentRppData) {
                badgeLabel = "Sedang Ditelaah";
                badgeColor = "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-700";
                actionLabel = "Lihat Dokumen";
              } else {
                badgeLabel = "Belum Mulai";
                badgeColor = "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700";
                actionLabel = "Unggah RPP & Isi Telaah";
              }
            }
            // C. Instrumen Pemetaan Pola Pikir & Asesmen Aktif Lainnya
            else {
              const isAspirasi = inst.title?.toLowerCase().includes("aspirasi");
              if (isComp) {
                badgeLabel = "Selesai";
                badgeColor = "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700";
                if (isAspirasi) {
                  actionUrl = `/dashboard/assessments?id=${inst.id}`;
                  actionLabel = "Kuesioner Selesai";
                } else if (isCommittee) {
                  actionUrl = `/dashboard/assessments?id=${inst.id}`;
                  actionLabel = "Kuesioner Selesai";
                } else {
                  actionUrl = inst.target_role === "Warga Sekolah" ? `/dashboard/results/print` : `/dashboard/results`;
                  actionLabel = "Lihat Hasil & Rapor";
                }
              } else if (curStage > 1 || pct > 0) {
                badgeLabel = "Progres";
                badgeColor = "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-700";
                actionUrl = `/dashboard/assessments?id=${inst.id}`;
                actionLabel = "Lanjutkan Pengisian";
              } else {
                badgeLabel = "Belum Mulai";
                badgeColor = "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700";
                actionUrl = `/dashboard/assessments?id=${inst.id}`;
                actionLabel = "Mulai Pengisian";
              }
            }

            return {
              id: inst.id,
              title: inst.title,
              description: inst.description,
              target_role: inst.target_role,
              stages_count: numStages,
              is_active: Boolean(inst.is_active),
              is_completed: isComp,
              current_stage: curStage,
              progress_percent: isComp ? 100 : pct,
              action_url: actionUrl,
              action_label: actionLabel,
              badge_label: badgeLabel,
              badge_color: badgeColor,
              is_disabled: isDisabled,
              specific_revision_notes: specificRevisionNotes,
              file_name: fileName,
            };
          });

          setAvailableInstruments(instList);

          // Find primary active instrument progress for dial widget
          const primaryInst = instDataArr?.find(
            (i: any) =>
              i.is_active &&
              i.target_role === targetRole &&
              (i.title?.toLowerCase().includes("pola pikir") || !i.title?.toLowerCase().includes("ppb"))
          ) || instDataArr?.[0];

          if (primaryInst) {
            const numStages = primaryInst.instrument_stages?.length || 3;
            setStagesCount(numStages);
            const prog = progressMap.get(primaryInst.id);
            setProgressData(prog || null);
          }
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchDashboardData();
  }, [profile, isSuperAdmin, isHeadmaster, isAdmin, isTeacher, isStaff, isStudent]);

  if (!profile) return null;

  // Hitung persentase untuk user biasa
  const currentStage = progressData?.current_stage_number || 1;
  const isCompleted = progressData?.is_completed || false;
  const progressPercent = isCompleted ? 100 : Math.round(((currentStage - 1) / stagesCount) * 100);
  const circumference = 2 * Math.PI * 48;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  return (
    <div className="space-y-4 text-slate-900 dark:text-white transition-colors duration-300">
      
      {/* ======================= */}
      {/* HERO / WELCOME SECTION  */}
      {/* ======================= */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-purple-600 to-indigo-800 p-4 sm:p-5 text-white shadow-md">
        <div className="absolute -right-20 -top-20 h-56 w-56 animate-pulse-glow rounded-full bg-white/10 blur-2xl" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-200">
                Portal Mindset & Supervisi
              </span>
              {(profile.schools as any)?.name && (
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold">
                  {(profile.schools as any)?.name}
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Selamat datang, {profile.full_name}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-indigo-100 max-w-2xl">
              Kelola pemetaan pola pikir, pengembangan kompetensi, supervisi, dan pembimbingan secara terintegrasi.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 self-start md:self-center">
            {profile.profile_roles.map((item) => {
              const role = Array.isArray(item.roles) ? item.roles[0] : item.roles;
              if (!role) return null;
              return (
                <span
                  key={item.role_id}
                  className="rounded-lg border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm backdrop-blur-sm"
                >
                  {role.name}
                </span>
              );
            })}
          </div>
        </div>
      </section>

      {/* ======================= */}
      {/* SUPER ADMIN DASHBOARD   */}
      {/* ======================= */}
      {isSuperAdmin && (
        <section className="space-y-4 animate-in fade-in duration-300">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">


            <Link href="/dashboard/admin/users" className="glass-card p-3.5 sm:p-4 rounded-xl hover:border-indigo-500 transition group flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400">Manajemen Pengguna</div>
                <div className="text-[10px] text-slate-400">Kelola akun seluruh role</div>
              </div>
            </Link>

            <Link href="/dashboard/admin/instruments" className="glass-card p-3.5 sm:p-4 rounded-xl hover:border-indigo-500 transition group flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400">Manajemen Instrumen</div>
                <div className="text-[10px] text-slate-400">Bank instrumen & target sekolah</div>
              </div>
            </Link>

            <Link href="/dashboard/admin/config" className="glass-card p-3.5 sm:p-4 rounded-xl hover:border-indigo-500 transition group flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400">Pengaturan Sistem</div>
                <div className="text-[10px] text-slate-400">Delegasi hak akses</div>
              </div>
            </Link>
          </div>

          <div className="glass-card p-4 sm:p-5 rounded-2xl">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
              Sistem Terintegrasi & Siap Beroperasi
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Anda masuk sebagai <strong>Super Admin</strong>. Seluruh modul konfigurasi, sinkronisasi dua arah dengan Admin Sekolah, dan pembagian hak akses instrumen aktif dan dapat dikelola secara menyeluruh.
            </p>
          </div>
        </section>
      )}

      {/* ======================= */}
      {/* ADMIN SEKOLAH DASHBOARD */}
      {/* ======================= */}
      {isAdmin && !isSuperAdmin && (
        <section className="space-y-4 animate-in fade-in duration-300">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label="Guru Terdaftar" value={hmStats.guru} color="indigo" />
            <StatCard label="Tendik Terdaftar" value={hmStats.tendik} color="emerald" />
            <StatCard label="Siswa Terdaftar" value={hmStats.siswa} color="yellow" />
            <StatCard label="Komite / Masyarakat" value={hmStats.komite || 0} color="purple" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Link href="/dashboard/admin/users" className="glass-card p-3.5 sm:p-4 rounded-xl hover:border-indigo-500 transition group flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400">Manajemen Pengguna</div>
                <div className="text-[10px] text-slate-400">Kelola akun guru, tendik, siswa, dan komite</div>
              </div>
            </Link>

            <Link href="/dashboard/admin/instruments" className="glass-card p-3.5 sm:p-4 rounded-xl hover:border-indigo-500 transition group flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400">Manajemen Instrumen</div>
                <div className="text-[10px] text-slate-400">Target & kustomisasi instrumen sekolah</div>
              </div>
            </Link>

            <Link href="/dashboard/admin/config" className="glass-card p-3.5 sm:p-4 rounded-xl hover:border-indigo-500 transition group flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400">Pengaturan Sekolah</div>
                <div className="text-[10px] text-slate-400">Identitas, logo, & delegasi hak akses</div>
              </div>
            </Link>
          </div>

          <div className="glass-card p-4 sm:p-5 rounded-2xl">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
              Panel Kendali Admin Sekolah
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Anda masuk sebagai <strong>Admin Sekolah</strong>. Anda memiliki otoritas penuh untuk mengelola akun pengguna, ketersediaan instrumen, dan konfigurasi profil sekolah.
            </p>
          </div>
        </section>
      )}

      {/* ======================= */}
      {/* HEADMASTER DASHBOARD    */}
      {/* ======================= */}
      {isHeadmaster && !isSuperAdmin && (
        <section className="space-y-4 animate-in fade-in duration-300">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label="Guru Terdaftar" value={hmStats.guru} color="indigo" />
            <StatCard label="Tendik Terdaftar" value={hmStats.tendik} color="emerald" />
            <StatCard label="Siswa Terdaftar" value={hmStats.siswa} color="yellow" />
            <StatCard label="Komite / Masyarakat" value={hmStats.komite || 0} color="purple" />
          </div>

          {/* Quick Actions Utama Kepala Sekolah */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Link href="/dashboard/headmaster/progress" className="glass-card p-3 rounded-xl hover:border-indigo-500 transition text-center group">
              <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">Progres Pemetaan</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Status pengisian asesmen</div>
            </Link>
            <Link href="/dashboard/headmaster/analysis" className="glass-card p-3 rounded-xl hover:border-indigo-500 transition text-center group">
              <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">Analisa Pola Pikir</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Indeks Growth Mindset</div>
            </Link>
            <Link href="/dashboard/headmaster/supervision" className="glass-card p-3 rounded-xl hover:border-indigo-500 transition text-center group">
              <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">Coaching Pola Pikir</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Refleksi & feedback</div>
            </Link>
            <Link href="/dashboard/headmaster/lesson-plan-supervision" className="glass-card p-3 rounded-xl hover:border-indigo-500 transition text-center group">
              <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">Supervisi Akademik</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Telaah RPP & Observasi</div>
            </Link>
          </div>

          {/* Sesi Khusus: Visi, Misi & Tujuan Satuan Pendidikan */}
          <div className="glass-card p-4 sm:p-5 rounded-2xl space-y-3 border-l-4 border-l-indigo-600">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>🎯</span>
                  <span>Penyelarasan Visi, Misi & Tujuan Satuan Pendidikan</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rangkaian lembar kerja (LK 05, LK 06, LK 07) untuk merumuskan dan mengintegrasikan aspirasi warga serta praktik pembelajaran ke dalam RKS & RKAS.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <Link
                href="/dashboard/headmaster/vision-mission?tab=aspirasi"
                className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 transition group flex flex-col justify-between"
              >
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                    LK 05
                  </span>
                  <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 mt-1.5">
                    Pemetaan Aspirasi
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    Penjaringan masukan dari Guru, Siswa, Orang Tua, Komite & Tendik.
                  </div>
                </div>
                <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 mt-3 flex items-center gap-1">
                  <span>Buka Lembar Kerja</span>
                  <span>→</span>
                </div>
              </Link>

              <Link
                href="/dashboard/headmaster/vision-mission?tab=perumusan"
                className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 transition group flex flex-col justify-between"
              >
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300">
                    LK 06
                  </span>
                  <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400 mt-1.5">
                    Perumusan Visi Misi Tujuan
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    Penyelarasan visi misi berbasis kesimpulan telaah RPP guru.
                  </div>
                </div>
                <div className="text-[11px] font-bold text-sky-600 dark:text-sky-400 mt-3 flex items-center gap-1">
                  <span>Buka Lembar Kerja</span>
                  <span>→</span>
                </div>
              </Link>

              <Link
                href="/dashboard/headmaster/vision-mission?tab=integrasi"
                className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 transition group flex flex-col justify-between"
              >
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                    LK 07
                  </span>
                  <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 mt-1.5">
                    Integrasi Visi Misi Tujuan
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    Finalisasi perpaduan LK 05 & LK 06 ke rencana kerja anggaran (RKS & RKAS).
                  </div>
                </div>
                <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-3 flex items-center gap-1">
                  <span>Buka Lembar Kerja</span>
                  <span>→</span>
                </div>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ======================= */}
      {/* TEACHER/STAFF/STUDENT/COMMITTEE DASHBOARD */}
      {/* ======================= */}
      {!isHeadmaster && !isSuperAdmin && (isTeacher || isStaff || isStudent || isCommittee) && (
        <section className="space-y-5 animate-in fade-in duration-300">
          
          {/* ========================================================= */}
          {/* 1. PUSAT NOTIFIKASI & ARAHAN KEPALA SEKOLAH / ADMIN       */}
          {/* ========================================================= */}

          {/* Alert Notifikasi: REVISI RPP DARI KEPALA SEKOLAH (Khusus Guru) */}
          {isTeacher && (rppData?.status?.toLowerCase() === "revision" || rppData?.status?.toLowerCase() === "revision_requested" || rppData?.status?.toLowerCase() === "needs_revision") && (
            <div className="rounded-2xl border-2 border-rose-400 bg-rose-50/95 dark:bg-rose-950/40 p-4 sm:p-5 shadow-lg shadow-rose-500/10 animate-in slide-in-from-top-2 duration-300">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-rose-600/30">
                    <svg className="w-6 h-6 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
                        Perlu Revisi Dokumen
                      </span>
                      <h4 className="text-sm font-bold text-rose-950 dark:text-rose-100">
                        Instruksi Revisi Perencanaan Pembelajaran (RPP / Modul Ajar)
                      </h4>
                    </div>
                    <div className="mt-1.5 p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-900 dark:text-rose-200 leading-relaxed">
                      <strong className="text-rose-700 dark:text-rose-400 block mb-0.5">💬 Catatan Kepala Sekolah:</strong>
                      {(() => {
                        let text = rppData.headmaster_notes || "";
                        if (text.startsWith("{")) {
                          try {
                            const parsed = JSON.parse(text);
                            text = parsed.general_notes || "";
                          } catch (e) {}
                        }
                        return text.trim() || "Dokumen yang diunggah perlu disesuaikan kembali dengan standar instrumen telaah perencanaan pembelajaran terintegrasi PPB.";
                      })()}
                    </div>
                    {rppData.pdf_file_name && (
                      <div className="mt-1.5 text-[11px] text-rose-700 dark:text-rose-300 font-medium">
                        📄 File yang diajukan sebelumnya: <strong>{rppData.pdf_file_name}</strong>
                      </div>
                    )}
                  </div>
                </div>
                <Link
                  href="/dashboard/lesson-plan-analysis"
                  className="w-full sm:w-auto shrink-0 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-md flex items-center justify-center gap-2"
                >
                  <span>Revisi & Unggah Ulang</span>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </Link>
              </div>
            </div>
          )}

          {/* Alert Notifikasi: RPP DITERIMA & JADWAL OBSERVASI KELAS (Khusus Guru) */}
          {isTeacher && (rppData?.status?.toLowerCase() === "reviewed" || rppData?.status?.toLowerCase() === "approved") && (
            <div className="rounded-2xl border border-emerald-300/90 bg-emerald-50/80 dark:bg-emerald-950/30 p-4 sm:p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
                        Supervisi RPP Diterima
                      </span>
                      <h4 className="text-sm font-bold text-emerald-950 dark:text-emerald-100">
                        Dokumen Perencanaan Pembelajaran Telah Disetujui
                      </h4>
                    </div>
                    <p className="text-xs text-emerald-900 dark:text-emerald-200 mt-1">
                      {supervisionSchedule ? (
                        <>
                          Jadwal Observasi Kelas Anda: <strong>{new Date(supervisionSchedule.observation_date).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</strong> pada <strong>{supervisionSchedule.observation_time_slot}</strong> di Kelas {supervisionSchedule.class_name}.
                        </>
                      ) : (
                        "Dokumen RPP Anda telah disetujui Kepala Sekolah dan memenuhi seluruh aspek telaah perencanaan terintegrasi PPB."
                      )}
                    </p>
                  </div>
                </div>
                <Link
                  href="/dashboard/lesson-plan-analysis"
                  className="w-full sm:w-auto shrink-0 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center justify-center gap-1.5"
                >
                  <span>Lihat Dokumen Supervisi</span>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </Link>
              </div>
            </div>
          )}

          {/* Notifikasi Umpan Balik Coaching Refleksi (Guru & Tendik) */}
          {reflectionFeedback?.headmaster_feedback && (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 dark:bg-indigo-950/30 p-3.5 sm:p-4 shadow-sm">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-900/60 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-indigo-950 dark:text-indigo-100 flex items-center gap-2">
                      <span>💬 Umpan Balik Coaching dari Kepala Sekolah</span>
                    </h4>
                    <p className="text-xs text-indigo-900 dark:text-indigo-200 italic mt-0.5 line-clamp-2">
                      "{reflectionFeedback.headmaster_feedback}"
                    </p>
                  </div>
                </div>
                <Link
                  href="/dashboard/reflection"
                  className="shrink-0 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition shadow-sm"
                >
                  Buka Refleksi
                </Link>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* 2. DAFTAR & STATUS INSTRUMEN YANG TERSEDIA                */}
          {/* ========================================================= */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="flex items-center justify-center w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                    </svg>
                  </span>
                  Daftar & Status Instrumen Asesmen
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Daftar seluruh instrumen aktif yang dapat diakses oleh akun Anda beserta status pengerjaannya.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {availableInstruments.map((inst) => (
                <div
                  key={inst.id}
                  className="glass-card p-4 rounded-2xl flex flex-col justify-between hover:border-indigo-500/50 transition duration-200 group"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        {inst.target_role}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${inst.badge_color}`}>
                        {inst.badge_label}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 line-clamp-2">
                      {inst.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug line-clamp-2">
                      {inst.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between text-[11px] mb-2 text-slate-500">
                      <span>Tahapan: <strong>{inst.stages_count} Tahap</strong></span>
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        {inst.is_disabled ? "Nonaktif" : `${inst.progress_percent}%`}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden mb-3">
                      <div
                        className={`h-full transition-all duration-500 ${
                          inst.is_disabled
                            ? "bg-slate-300 dark:bg-slate-700"
                            : inst.badge_label === "Revisi"
                            ? "bg-rose-500"
                            : inst.is_completed
                            ? "bg-emerald-500"
                            : "bg-indigo-600"
                        }`}
                        style={{ width: inst.is_disabled ? "0%" : `${inst.progress_percent}%` }}
                      ></div>
                    </div>

                    {inst.is_disabled ? (
                      <button
                        disabled
                        className="w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500 cursor-not-allowed border border-slate-200 dark:border-slate-700"
                      >
                        <span>Belum Dibuka Admin</span>
                      </button>
                    ) : (
                      <Link
                        href={inst.action_url}
                        className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm ${
                          inst.badge_label === "Revisi"
                            ? "bg-rose-600 hover:bg-rose-700 text-white shadow-rose-500/20"
                            : inst.is_completed
                            ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800"
                            : "bg-indigo-600 hover:bg-indigo-700 text-white"
                        }`}
                      >
                        <span>{inst.action_label}</span>
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                        </svg>
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ========================================================= */}
          {/* 3. EDUKASI MINDSET & PROGRES UTAMA                         */}
          {/* ========================================================= */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
            
            {/* Left Info Box */}
            {isCommittee ? (
              <div className="md:col-span-8 glass-card p-4 sm:p-5 rounded-2xl flex flex-col justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                    <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-400">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </span>
                    Kemitraan & Partisipasi Sekolah
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                    Terima kasih atas partisipasi aktif Anda dalam mengisi kuesioner instrumen sekolah. Aspirasi dan tanggapan yang Anda berikan menjadi landasan penting bagi perbaikan dan peningkatan mutu layanan pendidikan di sekolah.
                  </p>
                  <div className="p-3 rounded-xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-200/60 dark:border-purple-800/40 text-xs text-purple-900 dark:text-purple-200">
                    📌 <strong>Petunjuk:</strong> Silakan lengkapi instrumen yang telah ditugaskan oleh admin sekolah melalui menu <strong>Kuesioner Instrumen</strong>.
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
                  <Link href="/dashboard/assessments" className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1">
                    <span>📋 Buka Kuesioner Instrumen</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="md:col-span-8 glass-card p-4 sm:p-5 rounded-2xl flex flex-col justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                    <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    </span>
                    Tentang Pemetaan Pola Pikir (Mindset)
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                    Pola pikir memandu bagaimana Anda merespons tantangan dan pengembangan kapasitas diri:
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-800/40">
                      <strong className="text-emerald-700 dark:text-emerald-400 block mb-0.5">🌱 Growth Mindset</strong>
                      <span className="text-slate-600 dark:text-slate-400">Keterampilan dapat terus berkembang melalui usaha dan dedikasi.</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/50 dark:border-rose-800/40">
                      <strong className="text-rose-700 dark:text-rose-400 block mb-0.5">🔒 Fixed Mindset</strong>
                      <span className="text-slate-600 dark:text-slate-400">Kecerdasan dan bakat dipandang sebagai hal permanen.</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
                  <Link href="/dashboard/results" className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
                    📊 Rapor Hasil
                  </Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/dashboard/reflection" className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
                    💡 Jurnal Refleksi
                  </Link>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <Link href="/dashboard/action-plan" className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
                    🚀 Rencana Aksi
                  </Link>
                  {isTeacher && (
                    <>
                      <span className="text-slate-300 dark:text-slate-700">•</span>
                      <Link href="/dashboard/lesson-plan-analysis" className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
                        📑 Supervisi RPP & Observasi
                      </Link>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Progress Dial Widget */}
            <div className="md:col-span-4 glass-card p-4 sm:p-5 rounded-2xl flex flex-col items-center justify-center text-center">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                {isCommittee ? "Status Pengisian Kuesioner" : "Progres Pengisian Utama"}
              </h3>

              {loading ? (
                <div className="w-28 h-28 flex items-center justify-center my-2">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent"></div>
                </div>
              ) : (
                <div className="relative flex items-center justify-center my-2">
                  <svg className="w-28 h-28 transform -rotate-90">
                    <circle
                      cx="56"
                      cy="56"
                      r="48"
                      stroke="currentColor"
                      strokeWidth="9"
                      fill="transparent"
                      className="text-slate-100 dark:text-slate-800"
                    />
                    <circle
                      cx="56"
                      cy="56"
                      r="48"
                      stroke="currentColor"
                      strokeWidth="9"
                      fill="transparent"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      className="text-indigo-600 dark:text-indigo-400 transition-all duration-1000 ease-out"
                    />
                  </svg>
                  
                  <div className="absolute flex flex-col items-center justify-center">
                    <span className="text-2xl font-black text-slate-900 dark:text-white">
                      {progressPercent}%
                    </span>
                    <span className="text-[9px] font-bold uppercase tracking-widest text-indigo-500">
                      {isCompleted ? "Selesai" : "Progres"}
                    </span>
                  </div>
                </div>
              )}

              <div className="w-full mt-2">
                {isCompleted ? (
                  isCommittee ? (
                    <div className="w-full inline-flex justify-center items-center gap-1.5 px-4 py-2 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-xl text-xs font-bold border border-emerald-200 dark:border-emerald-800">
                      <span>✓ Kuesioner Selesai Diisi</span>
                    </div>
                  ) : (
                    <Link href="/dashboard/results" className="w-full inline-flex justify-center items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shadow-sm">
                      <span>Lihat Hasil Pemetaan</span>
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                    </Link>
                  )
                ) : (
                  <Link href="/dashboard/assessments" className="w-full inline-flex justify-center items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition shadow-sm">
                    <span>{progressPercent === 0 ? "Mulai Pengisian" : "Lanjutkan Pengisian"}</span>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                  </Link>
                )}
              </div>
            </div>

          </div>
        </section>
      )}

      {/* ======================= */}
      {/* NO ROLE FALLBACK        */}
      {/* ======================= */}
      {!isSuperAdmin && !isAdmin && !isHeadmaster && !isTeacher && !isStaff && !isStudent && !isCommittee && (
        <section className="glass-card rounded-2xl p-4 sm:p-5 border-l-4 border-l-amber-500">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-amber-100 p-2 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Akses Modul Belum Ditetapkan</h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Akun ini telah aktif di sistem MINDASIH. Silakan hubungi Admin Sekolah untuk penetapan peran jabatan.
              </p>
            </div>
          </div>
        </section>
      )}

    </div>
  );
}
