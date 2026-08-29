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

export default function DashboardPage() {
  const { profile, isSuperAdmin, isAdmin, isHeadmaster, isTeacher, isStaff, isStudent } = useProfile();
  
  // State untuk progres guru/siswa
  const [progressData, setProgressData] = useState<any>(null);
  const [stagesCount, setStagesCount] = useState(3);
  const [loading, setLoading] = useState(true);

  // State untuk Admin / Headmaster Stats
  const [hmStats, setHmStats] = useState({ guru: 0, tendik: 0, siswa: 0 });

  useEffect(() => {
    async function fetchDashboardData() {
      if (!profile || isSuperAdmin) {
        setLoading(false);
        return;
      }
      
      try {
        if (isHeadmaster || isAdmin) {
          const usersData = await getUsers();
            
          if (usersData) {
            let guru = 0; let tendik = 0; let siswa = 0;
            usersData.forEach((u: any) => {
              const r = u.profile_roles as any[];
              if (r && r.length > 0) {
                const code = r[0].roles.code;
                if (code === "TEACHER") guru++;
                if (code === "STAFF") tendik++;
                if (code === "STUDENT") siswa++;
              }
            });
            setHmStats({ guru, tendik, siswa });
          }
        } else {
          let targetRole = "Guru";
          if (isStudent) targetRole = "Siswa";
          else if (isStaff) targetRole = "Tendik";

          const { data: instDataArr } = await supabase
            .from("instruments")
            .select("id, target_role")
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
            const { count } = await supabase.from("instrument_stages").select("*", { count: "exact" }).eq("instrument_id", instData.id);
            setStagesCount(count || 3);

            const { data: progData } = await supabase
              .from("user_instrument_progress")
              .select("*")
              .eq("user_id", profile.user_id)
              .eq("instrument_id", instData.id)
              .maybeSingle();
            
            setProgressData(progData);
          }
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchDashboardData();
  }, [profile, isSuperAdmin, isHeadmaster]);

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
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Link href="/dashboard/admin/schools" className="glass-card p-3.5 sm:p-4 rounded-xl hover:border-indigo-500 transition group flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">Manajemen Sekolah</div>
                <div className="text-[10px] text-slate-400">Kelola multi-instansi</div>
              </div>
            </Link>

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
          <div className="grid grid-cols-3 gap-3">
            <StatCard label="Guru Terdaftar" value={hmStats.guru} color="indigo" />
            <StatCard label="Tendik Terdaftar" value={hmStats.tendik} color="emerald" />
            <StatCard label="Siswa Terdaftar" value={hmStats.siswa} color="yellow" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Link href="/dashboard/admin/users" className="glass-card p-3.5 sm:p-4 rounded-xl hover:border-indigo-500 transition group flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400">Manajemen Pengguna</div>
                <div className="text-[10px] text-slate-400">Kelola akun guru, tendik, dan siswa</div>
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
          <div className="grid grid-cols-3 gap-3">
            <StatCard label="Guru Terdaftar" value={hmStats.guru} color="indigo" />
            <StatCard label="Tendik Terdaftar" value={hmStats.tendik} color="emerald" />
            <StatCard label="Siswa Terdaftar" value={hmStats.siswa} color="yellow" />
          </div>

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
            <Link href="/dashboard/headmaster/reports" className="glass-card p-3 rounded-xl hover:border-indigo-500 transition text-center group">
              <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">Cetak Laporan</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Rapor resmi & TTD</div>
            </Link>
          </div>
        </section>
      )}

      {/* ======================= */}
      {/* TEACHER/STUDENT DASHBOARD */}
      {/* ======================= */}
      {!isHeadmaster && !isSuperAdmin && (isTeacher || isStaff || isStudent) && (
        <section className="animate-in fade-in duration-300">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
            
            {/* Info Box */}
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
              </div>
            </div>

            {/* Progress Dial Widget */}
            <div className="md:col-span-4 glass-card p-4 sm:p-5 rounded-2xl flex flex-col items-center justify-center text-center">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Progres Pengisian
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
                  <Link href="/dashboard/results" className="w-full inline-flex justify-center items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shadow-sm">
                    <span>Lihat Hasil Pemetaan</span>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                  </Link>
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
      {!isSuperAdmin && !isAdmin && !isHeadmaster && !isTeacher && !isStaff && !isStudent && (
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
