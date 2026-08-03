"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useProfile } from "@/providers/ProfileProvider";
import { supabase } from "@/lib/supabase";
import { getUsers } from "@/services/users/users";

function StatCard({ label, value, color = "indigo" }: { label: string, value: string | number, color?: string }) {
  const colorMap: Record<string, string> = {
    indigo: "border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/10",
    emerald: "border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/10",
    yellow: "border-yellow-500 text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/10",
    rose: "border-rose-500 text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/10",
    purple: "border-purple-500 text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/10",
  };
  
  return (
    <div className={`glass-card p-6 border-l-4 ${colorMap[color]} flex flex-col justify-center`}>
      <div className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">{label}</div>
      <div className="text-4xl font-black">{value}</div>
    </div>
  );
}

export default function DashboardPage() {
  const { profile, isSuperAdmin, isHeadmaster, isTeacher, isStaff, isStudent } = useProfile();
  
  // State untuk progres guru/siswa
  const [progressData, setProgressData] = useState<any>(null);
  const [stagesCount, setStagesCount] = useState(3);
  const [loading, setLoading] = useState(true);

  // State untuk Headmaster Stats
  const [hmStats, setHmStats] = useState({ guru: 0, tendik: 0, siswa: 0 });

  useEffect(() => {
    async function fetchDashboardData() {
      if (!profile || isSuperAdmin) {
        setLoading(false);
        return;
      }
      
      try {
        if (isHeadmaster) {
          // Fetch macro stats for headmaster using admin API to bypass RLS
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
          // Fetch instrument progress for normal users
          let targetRole = "Guru";
          if (isStudent) targetRole = "Siswa";
          else if (isStaff) targetRole = "Tendik";

          const { data: instDataArr } = await supabase
            .from("instruments")
            .select("id")
            .eq("is_active", true)
            .eq("target_role", targetRole)
            .order("created_at", { ascending: true })
            .limit(1);
            
          const instData = instDataArr?.[0];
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
  const circumference = 2 * Math.PI * 60;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  return (
    <div className="text-slate-900 dark:text-white transition-colors duration-300">
      
      {/* ======================= */}
      {/* HERO / WELCOME SECTION  */}
      {/* ======================= */}
      <section className="relative mb-12 overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-purple-600 to-indigo-800 p-8 text-white shadow-2xl sm:p-10 lg:p-12">
        <div className="absolute -right-20 -top-20 h-64 w-64 animate-pulse-glow rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-20 right-20 h-48 w-48 animate-pulse-glow rounded-full bg-purple-400/20 blur-2xl" style={{ animationDelay: "1s" }} />
        
        <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/4 opacity-20 lg:translate-x-0 lg:opacity-100 xl:right-10 animate-float pointer-events-none hidden md:block">
          <svg width="250" height="250" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="text-white drop-shadow-2xl">
            <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z" />
            <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z" />
            <path d="M12 4.5c-1-1-2.5-2.5-2.5-2.5" />
            <path d="M12 4.5c1-1 2.5-2.5 2.5-2.5" />
          </svg>
        </div>

        <div className="relative z-10 max-w-2xl">

          <h2 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Selamat datang, <br className="hidden sm:block" />
            <span className="text-indigo-200">{profile.full_name}</span>
          </h2>
          <p className="mt-4 text-lg font-medium text-indigo-100 sm:text-xl leading-relaxed">
            Kelola pemetaan pola pikir, pengembangan kompetensi, supervisi, dan coaching dengan antarmuka yang lebih cerdas dan profesional.
          </p>
          
          <div className="mt-8 flex flex-wrap gap-2">
            {profile.profile_roles.map((item) => {
              const role = Array.isArray(item.roles) ? item.roles[0] : item.roles;
              if (!role) return null;
              return (
                <span
                  key={item.role_id}
                  className="rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-xs font-bold text-white shadow-sm backdrop-blur-md transition-colors hover:bg-white/20"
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
        <section className="mb-12 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
          <div className="glass-card p-8 md:p-12 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
              <svg className="w-64 h-64 text-indigo-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.31-8.86c-1.77-.45-2.34-.94-2.34-1.67 0-.84.79-1.43 2.1-1.43 1.38 0 1.9.66 1.94 1.64h1.71c-.05-1.97-1.3-3.15-3.61-3.15-2.13 0-3.74 1.15-3.74 3.02 0 2.01 1.87 2.67 3.51 3.03 1.95.42 2.53 1.14 2.53 1.92 0 .68-.69 1.51-2.26 1.51-1.7 0-2.32-.87-2.43-1.9H7.99c.14 2.15 1.59 3.25 3.82 3.25 2.22 0 3.96-1.15 3.96-3.21 0-2.38-2-2.91-3.46-3.26z"/></svg>
            </div>
            
            <div className="max-w-5xl">
              <div className="mb-8 border-b border-slate-200 dark:border-slate-800 pb-6">
                <h3 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 mb-2">
                  MINDASIH
                </h3>
                <p className="text-xl font-medium text-slate-600 dark:text-slate-300">
                  Aplikasi Pemetaan & Pengembangan Pola Pikir Sivitas Akademika
                </p>
              </div>
              
              <div className="prose dark:prose-invert prose-slate prose-lg max-w-none text-slate-600 dark:text-slate-400 leading-relaxed space-y-6">
                <p>
                  Sebagai <strong>Super Admin</strong>, Anda memiliki kendali penuh atas fondasi sistem <strong>MINDASIH</strong>. Aplikasi ini merupakan platform digital komprehensif yang dirancang untuk mendiagnosis, memetakan, dan mentransformasi pola pikir (<em>Fixed vs Growth Mindset</em>) para guru, tenaga kependidikan, dan siswa, sehingga tercipta ekosistem pendidikan yang adaptif dan berorientasi pada pengembangan.
                </p>

                <div className="my-10 not-prose">
                  <h4 className="font-bold text-slate-800 dark:text-white mb-6 text-xl">Kapabilitas & Fitur Utama Sistem</h4>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition">
                      <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center mb-4">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                      </div>
                      <h5 className="font-bold text-slate-800 dark:text-white mb-2">Manajemen Pengguna Terpusat</h5>
                      <p className="text-sm text-slate-500">Kelola akses, reset kata sandi, dan tetapkan peran hierarkis (Kepala Sekolah, Guru, Tendik, Siswa) dari satu panel terintegrasi.</p>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition">
                      <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center mb-4">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
                      </div>
                      <h5 className="font-bold text-slate-800 dark:text-white mb-2">Editor Instrumen Dinamis</h5>
                      <p className="text-sm text-slate-500">Susun dan modifikasi butir-butir asesmen pola pikir tanpa menyentuh kode. Buat versi draft, uji coba, lalu jadikan instrumen aktif.</p>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition">
                      <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400 rounded-xl flex items-center justify-center mb-4">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                      </div>
                      <h5 className="font-bold text-slate-800 dark:text-white mb-2">Konfigurasi Visual & Tanda Tangan</h5>
                      <p className="text-sm text-slate-500">Sesuaikan logo, background, warna aksen, dan simpan tanda tangan digital Kepala Sekolah secara aman untuk diinjeksi pada laporan PDF.</p>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition">
                      <div className="w-12 h-12 bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 rounded-xl flex items-center justify-center mb-4">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                      </div>
                      <h5 className="font-bold text-slate-800 dark:text-white mb-2">Laporan & Analitik Spesifik</h5>
                      <p className="text-sm text-slate-500">Sistem otomatis mencetak laporan PDF yang membedakan rekomendasi tindak lanjut secara cerdas berdasarkan tugas pokok (Guru, Tendik, Siswa).</p>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition">
                      <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 rounded-xl flex items-center justify-center mb-4">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" /></svg>
                      </div>
                      <h5 className="font-bold text-slate-800 dark:text-white mb-2">Modul Supervisi & Coaching</h5>
                      <p className="text-sm text-slate-500">Menjembatani Kepala Sekolah dan bawahan melalui Jurnal Refleksi dan Rencana Aksi Nyata yang dapat diberikan umpan balik (feedback) secara langsung.</p>
                    </div>

                    <div className="bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-900/20 dark:to-blue-900/20 rounded-2xl p-6 border border-indigo-100 dark:border-indigo-800 shadow-sm hover:shadow-md transition flex flex-col justify-center items-center text-center">
                      <div className="w-16 h-16 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center mb-4 shadow-sm text-indigo-600 dark:text-indigo-400">
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                      </div>
                      <h5 className="font-bold text-slate-800 dark:text-white mb-1">Siap Beroperasi</h5>
                      <p className="text-xs text-slate-500">Seluruh modul telah tervalidasi dan berjalan dengan baik.</p>
                    </div>

                  </div>
                </div>

              </div>
            </div>
          </div>
        </section>
      )}

      {/* ======================= */}
      {/* HEADMASTER DASHBOARD    */}
      {/* ======================= */}
      {isHeadmaster && !isSuperAdmin && (
        <section className="mb-12 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
          <div className="glass-card p-8 md:p-12 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
              <svg className="w-64 h-64 text-indigo-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.31-8.86c-1.77-.45-2.34-.94-2.34-1.67 0-.84.79-1.43 2.1-1.43 1.38 0 1.9.66 1.94 1.64h1.71c-.05-1.97-1.3-3.15-3.61-3.15-2.13 0-3.74 1.15-3.74 3.02 0 2.01 1.87 2.67 3.51 3.03 1.95.42 2.53 1.14 2.53 1.92 0 .68-.69 1.51-2.26 1.51-1.7 0-2.32-.87-2.43-1.9H7.99c.14 2.15 1.59 3.25 3.82 3.25 2.22 0 3.96-1.15 3.96-3.21 0-2.38-2-2.91-3.46-3.26z"/></svg>
            </div>
            
            <div className="max-w-4xl">
              <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-4">
                <span className="flex items-center justify-center w-12 h-12 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 shrink-0">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                </span>
                MINDASIH: Ekosistem Pengembangan Pola Pikir
              </h3>
              
              <div className="prose dark:prose-invert prose-slate prose-lg max-w-none text-slate-600 dark:text-slate-400 leading-relaxed space-y-6">
                <p>
                  Sebagai Kepala Sekolah, Anda memegang peran strategis sebagai nakhoda pengembangan sumber daya manusia di instansi pendidikan ini. Aplikasi <strong>MINDASIH</strong> dirancang secara khusus untuk memfasilitasi transformasi pola pikir (<em>Mindset</em>) seluruh warga sekolah secara sistematis, terukur, dan berkelanjutan.
                </p>

                <div className="my-8 grid md:grid-cols-2 gap-6 not-prose">
                  <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
                    <h4 className="font-bold text-indigo-600 dark:text-indigo-400 mb-2 flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                      1. Pemetaan Pola Pikir
                    </h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Sistem ini memetakan kecenderungan <em>Fixed Mindset</em> dan <em>Growth Mindset</em> dari seluruh guru dan tenaga kependidikan secara <em>real-time</em>, memberi Anda basis data demografis kekuatan SDM yang akurat.
                    </p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
                    <h4 className="font-bold text-emerald-600 dark:text-emerald-400 mb-2 flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      2. Peran Observer & Supervisor
                    </h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Anda memiliki akses penuh untuk memantau Jurnal Refleksi dan Aksi Nyata yang disusun oleh bawahan Anda. Ini memungkinkan pendekatan yang lebih empatik dan terarah.
                    </p>
                  </div>
                </div>

                <div className="bg-indigo-50 dark:bg-indigo-900/20 border-l-4 border-indigo-500 p-6 rounded-r-2xl not-prose mt-8">
                  <h4 className="font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                    <svg className="w-6 h-6 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                    Fungsi Utama Anda: Coaching & Tindak Lanjut
                  </h4>
                  <p className="text-slate-700 dark:text-slate-300">
                    Puncak dari aplikasi MINDASIH bukan sekadar melihat skor instrumen, melainkan proses <strong>Coaching</strong>. Melalui menu <strong className="text-indigo-600 dark:text-indigo-400">Pusat Kendali</strong> di navigasi kiri, Anda diundang untuk memberikan komentar balasan (<em>feedback</em>), menyetujui rencana pengembangan kompetensi, dan membimbing para guru agar terus menumbuhkan <em>Growth Mindset</em> mereka di lingkungan sekolah.
                  </p>
                </div>
                
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ======================= */}
      {/* TEACHER/STUDENT DASHBOARD */}
      {/* ======================= */}
      {!isHeadmaster && !isSuperAdmin && (isTeacher || isStaff || isStudent) && (
        <section className="mb-12 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            <div className="lg:col-span-8 space-y-6">
              <div className="glass-card p-8 md:p-10 relative overflow-hidden h-full">
                <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                  <svg className="w-48 h-48 text-indigo-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.31-8.86c-1.77-.45-2.34-.94-2.34-1.67 0-.84.79-1.43 2.1-1.43 1.38 0 1.9.66 1.94 1.64h1.71c-.05-1.97-1.3-3.15-3.61-3.15-2.13 0-3.74 1.15-3.74 3.02 0 2.01 1.87 2.67 3.51 3.03 1.95.42 2.53 1.14 2.53 1.92 0 .68-.69 1.51-2.26 1.51-1.7 0-2.32-.87-2.43-1.9H7.99c.14 2.15 1.59 3.25 3.82 3.25 2.22 0 3.96-1.15 3.96-3.21 0-2.38-2-2.91-3.46-3.26z"/></svg>
                </div>
                
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                  <span className="flex items-center justify-center w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </span>
                  Mengapa Pemetaan Pola Pikir?
                </h3>
                
                <div className="prose dark:prose-invert prose-slate prose-lg max-w-none text-slate-600 dark:text-slate-400 leading-relaxed">
                  <p>
                    <strong>Pola Pikir (Mindset)</strong> adalah lensa kognitif yang memandu bagaimana kita merespons tantangan, kegagalan, dan usaha.
                  </p>
                  <ul className="space-y-4 mt-6">
                    <li className="flex items-start gap-3">
                      <svg className="w-6 h-6 text-emerald-500 mt-1 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                      <div>
                        <strong className="text-slate-900 dark:text-white block">Pola Pikir Bertumbuh (Growth Mindset)</strong>
                        Keyakinan bahwa kapasitas otak, kecerdasan, dan keterampilan dapat terus dikembangkan melalui dedikasi dan kerja keras.
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <svg className="w-6 h-6 text-rose-500 mt-1 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                      <div>
                        <strong className="text-slate-900 dark:text-white block">Pola Pikir Tetap (Fixed Mindset)</strong>
                        Keyakinan bahwa bakat adalah sifat permanen yang tak dapat diubah.
                      </div>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="glass-card p-8 h-full flex flex-col items-center justify-center text-center relative overflow-hidden group">
                
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Progres Instrumen Anda</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">Selesaikan seluruh tahapan untuk membuka Rapor Pemetaan</p>

                {loading ? (
                  <div className="w-48 h-48 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
                  </div>
                ) : (
                  <div className="relative flex items-center justify-center mb-8">
                    <svg className="w-48 h-48 transform -rotate-90">
                      <circle
                        cx="96"
                        cy="96"
                        r="60"
                        stroke="currentColor"
                        strokeWidth="12"
                        fill="transparent"
                        className="text-slate-100 dark:text-slate-800"
                      />
                      <circle
                        cx="96"
                        cy="96"
                        r="60"
                        stroke="currentColor"
                        strokeWidth="12"
                        fill="transparent"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        className="text-indigo-600 dark:text-indigo-400 transition-all duration-1500 ease-out"
                      />
                    </svg>
                    
                    <div className="absolute flex flex-col items-center justify-center">
                      <span className="text-4xl font-black text-slate-900 dark:text-white">
                        {progressPercent}%
                      </span>
                      <span className="text-xs font-semibold uppercase tracking-widest text-indigo-500 mt-1">
                        Selesai
                      </span>
                    </div>
                  </div>
                )}

                <div className="w-full">
                  {isCompleted ? (
                    <Link href="/dashboard/results" className="w-full inline-flex justify-center items-center gap-2 px-6 py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold transition-colors shadow-lg shadow-emerald-500/30">
                      Lihat Hasil Pemetaan
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                    </Link>
                  ) : (
                    <Link href="/dashboard/assessments" className="w-full inline-flex justify-center items-center gap-2 px-6 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-colors shadow-lg shadow-indigo-500/30">
                      {progressPercent === 0 ? "Mulai Pengisian" : "Lanjutkan Pengisian"}
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                    </Link>
                  )}
                </div>

              </div>
            </div>

          </div>
        </section>
      )}

      {/* ======================= */}
      {/* NO ROLE FALLBACK        */}
      {/* ======================= */}
      {!isSuperAdmin && !isHeadmaster && !isTeacher && !isStaff && !isStudent && (
        <section className="glass-card overflow-hidden rounded-3xl p-8 border-l-4 border-l-yellow-500">
          <div className="flex items-start gap-4">
            <div className="rounded-full bg-yellow-100 p-3 text-yellow-600 dark:bg-yellow-900/40 dark:text-yellow-400">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Akses Modul Belum Tersedia</h3>
              <p className="mt-2 text-slate-600 dark:text-slate-400">
                Akun ini sudah berhasil masuk ke ekosistem MINDASIH, tetapi belum ditetapkan hak akses (Role) modulnya. 
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
