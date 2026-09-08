"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";

type SummaryStat = {
  totalTeachers: number;
  completedStage1: number;
  completedStage2: number;
  completedStage3: number;
};

export default function HeadmasterMonitoringPage() {
  const { isHeadmaster, isSuperAdmin } = useProfile();
  
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<SummaryStat>({
    totalTeachers: 0,
    completedStage1: 0,
    completedStage2: 0,
    completedStage3: 0,
  });
  const [usersProgress, setUsersProgress] = useState<any[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const { data: profilesRaw } = await supabase
          .from("profiles")
          .select("*, profile_roles(roles(code, name))");
          
        if (!profilesRaw) return;
        
        const profiles = profilesRaw.filter(p => {
          const roles = p.profile_roles as any[];
          if (!roles || roles.length === 0) return false;
          const roleCode = roles[0].roles.code;
          return roleCode === "TEACHER" || roleCode === "STAFF";
        }).map(p => ({
          ...p,
          roleName: (p.profile_roles as any[])[0].roles.name
        }));

        // Fetch instrument progress for all users
        const { data: allProgress } = await supabase
          .from("user_instrument_progress")
          .select("*");

        const progressMap = new Map();
        let s1 = 0; let s2 = 0; let s3 = 0;

        if (allProgress) {
          allProgress.forEach(p => {
            const existing = progressMap.get(p.user_id);
            if (!existing || (p.is_completed && !existing.is_completed) || p.current_stage_number > existing.current_stage_number) {
              progressMap.set(p.user_id, p);
            }
          });
        }

        const combined = profiles.map(user => {
          const p = progressMap.get(user.user_id);
          let statusText = "Belum Memulai";
          let prog = 0;
          if (p) {
            if (p.is_completed) {
              s1++; s2++; s3++;
              prog = 100;
              statusText = "Tuntas (100%)";
            } else if (p.current_stage_number > 2) {
              s1++; s2++;
              prog = 66;
              statusText = "Tahap 2 Selesai";
            } else if (p.current_stage_number > 1) {
              s1++;
              prog = 33;
              statusText = "Tahap 1 Selesai";
            }
          }
          return {
            ...user,
            progress: prog,
            statusText: statusText
          };
        });

        setStats({
          totalTeachers: profiles.length,
          completedStage1: s1,
          completedStage2: s2,
          completedStage3: s3,
        });
        
        setUsersProgress(combined);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600"></div>
      </div>
    );
  }

  if (!isHeadmaster && !isSuperAdmin) {
    return (
      <div className="p-12 text-center text-slate-500">
        Akses ditolak. Halaman ini khusus untuk Kepala Sekolah.
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Pemetaan Mindset Sekolah
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400 text-lg">
          Pantau progres pengisian instrumen dan peta kekuatan Growth Mindset seluruh Guru & Tenaga Kependidikan.
        </p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        <div className="glass-card p-6 border-l-4 border-indigo-500">
          <div className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Total Guru & Tendik</div>
          <div className="text-4xl font-black text-slate-900 dark:text-white">{stats.totalTeachers}</div>
        </div>
        <div className="glass-card p-6 border-l-4 border-emerald-500">
          <div className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Selesai Tahap 1</div>
          <div className="text-4xl font-black text-emerald-600 dark:text-emerald-400">{stats.completedStage1}</div>
        </div>
        <div className="glass-card p-6 border-l-4 border-amber-500">
          <div className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Selesai Tahap 2</div>
          <div className="text-4xl font-black text-amber-600 dark:text-amber-400">{stats.completedStage2}</div>
        </div>
        <div className="glass-card p-6 border-l-4 border-rose-500">
          <div className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Tuntas 100%</div>
          <div className="text-4xl font-black text-rose-600 dark:text-rose-400">{stats.completedStage3}</div>
        </div>
      </div>

      {/* List Progress per User */}
      <div className="glass-card p-6 md:p-8">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Detail Progres Individu</h2>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-200 dark:border-slate-800">
                <th className="pb-3 text-sm font-bold text-slate-500 uppercase tracking-wider">Nama Lengkap</th>
                <th className="pb-3 text-sm font-bold text-slate-500 uppercase tracking-wider">Peran</th>
                <th className="pb-3 text-sm font-bold text-slate-500 uppercase tracking-wider">Status Pemetaan</th>
                <th className="pb-3 text-sm font-bold text-slate-500 uppercase tracking-wider">Progres Bar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {usersProgress.map(u => (
                <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors">
                  <td className="py-4 font-bold text-slate-900 dark:text-white">
                    {u.full_name}
                  </td>
                  <td className="py-4 text-sm text-slate-600 dark:text-slate-400">
                    <span className="bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">{u.roleName || "Guru"}</span>
                  </td>
                  <td className="py-4 text-sm font-medium">
                    <span className={`px-3 py-1 rounded-full ${
                      u.progress === 100 ? "bg-rose-100 text-rose-700" :
                      u.progress >= 66 ? "bg-amber-100 text-amber-700" :
                      u.progress >= 33 ? "bg-emerald-100 text-emerald-700" :
                      "bg-slate-100 text-slate-600"
                    }`}>
                      {u.statusText}
                    </span>
                  </td>
                  <td className="py-4 w-1/3">
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                      <div 
                        className={`h-2.5 rounded-full transition-all duration-1000 ${
                          u.progress === 100 ? "bg-rose-500" :
                          u.progress >= 66 ? "bg-amber-500" :
                          u.progress >= 33 ? "bg-emerald-500" : "bg-transparent"
                        }`}
                        style={{ width: `${u.progress}%` }}
                      ></div>
                    </div>
                  </td>
                </tr>
              ))}
              
              {usersProgress.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500">
                    Belum ada data guru atau tenaga kependidikan terdaftar.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
