"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";

type ReflectionShared = {
  id: string;
  user_id: string;
  weakest_dimension: string;
  challenge_story: string;
  fixed_voice: string;
  growth_voice: string;
  created_at: string;
  profiles: { 
    full_name: string; 
    profile_roles: any[]; 
  };
  roleName?: string;
  roleCode?: string;
};

type ActionPlanShared = {
  id: string;
  user_id: string;
  target_dimension: string;
  specific_goal: string;
  success_indicator: string;
  timeframe: string;
  status: string;
  created_at: string;
  profiles: { 
    full_name: string; 
    profile_roles: any[]; 
  };
  roleName?: string;
  roleCode?: string;
};

export default function SupervisionPage() {
  const { profile, isHeadmaster, isTeacher, isSuperAdmin } = useProfile();
  
  const [loading, setLoading] = useState(true);
  const [reflections, setReflections] = useState<ReflectionShared[]>([]);
  const [actionPlans, setActionPlans] = useState<ActionPlanShared[]>([]);
  
  // Tab control
  const [activeTab, setActiveTab] = useState<"refleksi" | "aksi">("refleksi");

  useEffect(() => {
    async function loadData() {
      try {
        // Fetch Reflections
        const { data: refData } = await supabase
          .from("user_reflections")
          .select(`*, profiles(full_name, class_name, profile_roles(roles(code, name)))`)
          .eq("share_with_headmaster", true)
          .order("created_at", { ascending: false });

        // Fetch Action Plans
        const { data: actData } = await supabase
          .from("user_action_plans")
          .select(`*, profiles(full_name, class_name, profile_roles(roles(code, name)))`)
          .in("observer_role", ["Kepala Sekolah", "Wali Kelas"])
          .order("created_at", { ascending: false });

        if (refData && actData) {
          // Normalisasi dan Filter
          const mapData = (item: any) => {
            const roleItem = item.profiles?.profile_roles?.[0]?.roles;
            return {
              ...item,
              roleCode: roleItem?.code || "",
              roleName: roleItem?.name || "Pengguna"
            };
          };

          let filteredRef = refData.map(mapData) as ReflectionShared[];
          let filteredAct = actData.map(mapData) as ActionPlanShared[];
          
          if (isTeacher && !isHeadmaster && !isSuperAdmin) {
            // Check if Teacher is Wali Kelas
            const { data: posData } = await supabase.from("positions").select("id").eq("name", "Wali Kelas").single();
            const isWaliKelas = posData && profile?.position_id === posData.id;

            if (isWaliKelas && profile?.class_name) {
              filteredRef = filteredRef.filter(r => r.roleCode === "STUDENT" && (r.profiles as any).class_name === profile.class_name);
              filteredAct = filteredAct.filter(a => a.roleCode === "STUDENT" && (a.profiles as any).class_name === profile.class_name);
            } else {
              filteredRef = [];
              filteredAct = [];
            }
          } else if (isHeadmaster) {
            filteredRef = filteredRef.filter(r => r.roleCode !== "STUDENT");
            filteredAct = filteredAct.filter(a => a.roleCode !== "STUDENT");
          }
          
          setReflections(filteredRef);
          setActionPlans(filteredAct);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    
    loadData();
  }, [isHeadmaster, isTeacher, isSuperAdmin, profile]);

  if (!isHeadmaster && !isTeacher && !isSuperAdmin) {
    return (
      <div className="p-12 text-center text-slate-500">
        Akses ditolak. Anda tidak memiliki izin ke halaman Supervisi & Coaching.
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Kotak Masuk Supervisi & Coaching
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400 text-lg">
          Tinjau Jurnal Refleksi dan Rencana Aksi Nyata yang dibagikan oleh {isHeadmaster ? "Guru & Tendik" : "Siswa"} Anda.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        <button 
          onClick={() => setActiveTab("refleksi")}
          className={`px-6 py-4 font-bold text-sm transition-all border-b-2 ${
            activeTab === "refleksi" 
              ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400" 
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          Jurnal Refleksi ({reflections.length})
        </button>
        <button 
          onClick={() => setActiveTab("aksi")}
          className={`px-6 py-4 font-bold text-sm transition-all border-b-2 ${
            activeTab === "aksi" 
              ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400" 
              : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          Aksi Nyata ({actionPlans.length})
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600"></div>
        </div>
      )}

      {/* Content Refleksi */}
      {!loading && activeTab === "refleksi" && (
        <div className="space-y-6">
          {reflections.length === 0 ? (
            <div className="glass-card p-12 text-center border-dashed border-2">
              <h3 className="font-bold text-slate-400">Belum ada jurnal refleksi yang masuk.</h3>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {reflections.map((ref) => (
                <div key={ref.id} className="glass-card p-6 flex flex-col border-l-4 border-indigo-400">
                  <div className="flex justify-between items-start mb-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                    <div>
                      <h4 className="font-bold text-lg text-slate-900 dark:text-white">{ref.profiles?.full_name || "Pengguna"}</h4>
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">{ref.roleName}</p>
                    </div>
                    <span className="text-xs font-medium text-slate-400">
                      {new Date(ref.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                  
                  <div className="mb-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 mb-2">
                      Fokus Dimensi: {ref.weakest_dimension}
                    </span>
                    <p className="text-sm font-bold text-slate-900 dark:text-white mb-1 mt-2">Tantangan:</p>
                    <p className="text-sm text-slate-600 dark:text-slate-400 italic">"{ref.challenge_story}"</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-rose-50 dark:bg-rose-900/10 rounded-lg p-3">
                      <p className="text-xs font-bold text-rose-700 dark:text-rose-400 mb-1">Suara PPT:</p>
                      <p className="text-xs text-rose-600/80 dark:text-rose-300">"{ref.fixed_voice}"</p>
                    </div>
                    <div className="bg-emerald-50 dark:bg-emerald-900/10 rounded-lg p-3">
                      <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-1">Suara PPB:</p>
                      <p className="text-xs text-emerald-600/80 dark:text-emerald-300">"{ref.growth_voice}"</p>
                    </div>
                  </div>
                  
                  <div className="mt-auto pt-4 flex gap-2">
                    <button className="flex-1 py-2 text-xs font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-300 rounded-lg transition-colors">
                      Beri Komentar Coaching
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Content Aksi Nyata */}
      {!loading && activeTab === "aksi" && (
        <div className="space-y-6">
          {actionPlans.length === 0 ? (
            <div className="glass-card p-12 text-center border-dashed border-2">
              <h3 className="font-bold text-slate-400">Belum ada Aksi Nyata yang masuk.</h3>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {actionPlans.map((plan) => (
                <div key={plan.id} className="glass-card p-6 flex flex-col h-full hover:-translate-y-1 transition-transform">
                  
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white">{plan.profiles?.full_name}</h4>
                      <p className="text-xs text-slate-500">{plan.roleName}</p>
                    </div>
                    
                    {/* Status Badge */}
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                      plan.status === "Belum Dimulai" ? "bg-slate-100 text-slate-600" :
                      plan.status === "Sedang Berjalan" ? "bg-amber-100 text-amber-700" :
                      "bg-emerald-100 text-emerald-700"
                    }`}>
                      {plan.status}
                    </span>
                  </div>

                  {(() => {
                    const parseDetails = (str: string) => {
                      if (!str) return "-";
                      const trimmed = str.trim();
                      try {
                        if (trimmed.startsWith("{")) {
                          const obj = JSON.parse(trimmed);
                          return obj.coaching_note && obj.coaching_note !== "-" ? obj.coaching_note : "-";
                        }
                      } catch (e) {}
                      let clean = str;
                      if (clean.includes('{"fixed_voice"')) {
                        clean = clean.replace(/\{"fixed_voice":.*?"coaching_note":"/g, '').replace(/"\}$/g, '');
                      }
                      return clean || "-";
                    };
                    const coachingNote = parseDetails(plan.success_indicator);
                    return (
                      <>
                        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                          Rencana Aksi: {plan.specific_goal}
                        </h3>
                        
                        <div className="text-xs text-slate-600 dark:text-slate-400 mb-4 flex-1">
                          💬 Tanggapan Coaching: {coachingNote}
                        </div>

                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                          <span className="text-xs font-bold text-indigo-500 uppercase">
                            ⏱ Tenggat: {plan.timeframe}
                          </span>
                        </div>
                      </>
                    );
                  })()}
                  
                  <button className="mt-4 w-full py-2 text-xs font-bold bg-slate-50 text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 rounded-lg transition-colors border border-slate-200 dark:border-slate-700">
                    Beri Umpan Balik
                  </button>
                  
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
