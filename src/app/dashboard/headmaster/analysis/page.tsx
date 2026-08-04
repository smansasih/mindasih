"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import { getUsers } from "@/services/users/users";
import { fetchWithCache } from "@/lib/cache";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

function StatCard({ label, value, color = "indigo" }: { label: string, value: string | number, color?: string }) {
  const colorMap: Record<string, string> = {
    indigo: "border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/10",
    emerald: "border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/10",
    yellow: "border-yellow-500 text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/10",
    rose: "border-rose-500 text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/10",
    purple: "border-purple-500 text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/10",
    sky: "border-sky-500 text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-900/10",
    slate: "border-slate-500 text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/10",
  };
  
  return (
    <div className={`glass-card p-6 border-l-4 ${colorMap[color]} flex flex-col justify-center transition-transform hover:scale-105 duration-300`}>
      <div className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">{label}</div>
      <div className="text-4xl font-black">{value}</div>
    </div>
  );
}

export default function HeadmasterAnalysisPage() {
  const { isHeadmaster, isSuperAdmin } = useProfile();
  
  const [loading, setLoading] = useState(true);
  const [dataList, setDataList] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalCompleted: 0, growth: 0, growthFixed: 0, fixedGrowth: 0, fixed: 0 });
  const [radarData, setRadarData] = useState<any[]>([]);
  const [schoolIndex, setSchoolIndex] = useState(0);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");

  useEffect(() => {
    async function loadData() {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData?.session?.access_token;
        if (!token) return;

        // Fetch users
        const usersData = await getUsers();
        
        // Fetch calculated analysis from API with caching
        const result = await fetchWithCache(
          `hm_analysis_${token.slice(-10)}`,
          async () => {
            const response = await fetch("/api/headmaster/analysis", {
              headers: { Authorization: `Bearer ${token}` }
            });
            return response.json();
          },
          30_000
        );

        
        if (usersData && result.success) {
          const analysisMap = new Map();
          result.data.forEach((r: any) => analysisMap.set(r.user_id, r));

          let growth = 0; let growthFixed = 0; let fixedGrowth = 0; let fixed = 0; let totalCompleted = 0;

          const mappedList = usersData
            .filter((u: any) => {
              const code = u.profile_roles?.[0]?.roles?.code;
              return code !== "SUPER_ADMIN" && code !== "HEADMASTER";
            })
            .map((u: any) => {
              const roleCode = u.profile_roles?.[0]?.roles?.code || "UNKNOWN";
              const roleName = u.profile_roles?.[0]?.roles?.name || "Belum Diatur";
              const analysis = analysisMap.get(u.user_id);
              
              let mindsetType = "Belum Ada Data";
              let mindsetCode = "NA";

              if (analysis && analysis.cumulative) {
                totalCompleted++;
                const finalStr = analysis.cumulative.finalMindset || "Belum Ada Data";
                mindsetType = finalStr;
                
                if (finalStr === "Growth Mindset") {
                  mindsetCode = "G";
                  growth++;
                } else if (finalStr === "Growth Fixed Mindset") {
                  mindsetCode = "GF";
                  growthFixed++;
                } else if (finalStr === "Fixed Growth Mindset") {
                  mindsetCode = "FG";
                  fixedGrowth++;
                } else if (finalStr === "Fixed Mindset") {
                  mindsetCode = "F";
                  fixed++;
                } else {
                  mindsetCode = "GF";
                  growthFixed++;
                }
              }

              return {
                ...u,
                roleCode,
                roleName,
                mindsetCode,
                mindsetType,
                stage2: analysis?.stage2
              };
            })
            .filter((u: any) => u.mindsetCode !== "NA"); // Only show completed users in this table

          setStats({ totalCompleted, growth, growthFixed, fixedGrowth, fixed });
          setDataList(mappedList);

          // Calculate Average Radar Data across all completed users
          if (result.data.length > 0) {
            const avgRadar = [
              { subject: "Spiritual (Keimanan dan Ketakwaan)", shortSubject: "Spiritual", A: 0, fullMark: 100 },
              { subject: "Kebangsaan (Kewargaan)", shortSubject: "Kebangsaan", A: 0, fullMark: 100 },
              { subject: "Kritis (Penalaran Kritis)", shortSubject: "Kritis", A: 0, fullMark: 100 },
              { subject: "Kreatif (Kreativitas)", shortSubject: "Kreatif", A: 0, fullMark: 100 },
              { subject: "Kolaboratif (Kolaborasi)", shortSubject: "Kolaboratif", A: 0, fullMark: 100 },
              { subject: "Komunikatif (Komunikasi)", shortSubject: "Komunikatif", A: 0, fullMark: 100 },
              { subject: "Mandiri (Kemandirian)", shortSubject: "Mandiri", A: 0, fullMark: 100 },
              { subject: "Sehat (Kesehatan)", shortSubject: "Sehat", A: 0, fullMark: 100 }
            ];

            let count = 0;
            let sumStage2Scores = 0;
            result.data.forEach((r: any) => {
              if (r.stage2 && r.stage2.radarData) {
                count++;
                sumStage2Scores += r.stage2.totalScore;
                for (let i = 0; i < 8; i++) {
                  avgRadar[i].A += r.stage2.radarData[i].A;
                }
              }
            });

            if (count > 0) {
              avgRadar.forEach(item => { item.A = Math.round(item.A / count); });
              setRadarData(avgRadar);
              
              // Calculate School Index (Stage 2 Total Score average converted to 100 scale)
              // max score is 60, divided by total target population to be objective
              const targetUsersCount = usersData.filter((u: any) => {
                const code = u.profile_roles?.[0]?.roles?.code;
                return code !== "SUPER_ADMIN" && code !== "HEADMASTER";
              }).length;
              const averageScore = targetUsersCount > 0 ? (sumStage2Scores / targetUsersCount) : 0;
              const index100 = (averageScore / 60) * 100;
              setSchoolIndex(index100);
            }
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    
    loadData();
  }, []);

  if (!isHeadmaster && !isSuperAdmin) {
    return (
      <div className="p-12 text-center text-slate-500">
        Akses ditolak. Halaman ini khusus untuk Kepala Sekolah.
      </div>
    );
  }

  // Filter Data
  const filteredData = dataList.filter(u => {
    const matchesSearch = u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          u.roleName?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === "ALL" || u.roleCode === roleFilter;
    return matchesSearch && matchesRole;
  });

  // Pie Chart Data
  const pieData = [
    { name: 'Growth Mindset', value: stats.growth, color: '#10b981' }, // emerald
    { name: 'Growth Fixed Mindset', value: stats.growthFixed, color: '#6366f1' }, // indigo
    { name: 'Fixed Growth Mindset', value: stats.fixedGrowth, color: '#f59e0b' }, // amber
    { name: 'Fixed Mindset', value: stats.fixed, color: '#ef4444' }, // rose
  ].filter(d => d.value > 0);

  // Helper for Index Label
  const getIndexStatus = (index: number) => {
    if (index >= 90) return { label: "Sangat Baik", color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400" };
    if (index >= 80) return { label: "Baik", color: "text-indigo-600 bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-400" };
    if (index >= 70) return { label: "Cukup", color: "text-amber-600 bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400" };
    return { label: "Perlu Pembinaan", color: "text-rose-600 bg-rose-100 dark:bg-rose-900/30 dark:text-rose-400" };
  };
  const indexStatus = getIndexStatus(schoolIndex);

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
          <svg className="w-6 h-6 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
          Analisa Pemetaan Mindset
        </h1>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600"></div>
        </div>
      ) : (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <StatCard label="Growth Mindset" value={stats.growth} color="emerald" />
            <StatCard label="Growth Fixed Mindset" value={stats.growthFixed} color="indigo" />
            <StatCard label="Fixed Growth Mindset" value={stats.fixedGrowth} color="yellow" />
            <StatCard label="Fixed Mindset" value={stats.fixed} color="rose" />
          </div>
          
          {/* Indeks Growth Mindset Sekolah */}
          <div className="glass-card p-8 flex flex-col md:flex-row items-center justify-between border-l-4 border-indigo-500 overflow-hidden relative">
            <div className="absolute -right-10 -top-10 opacity-5 pointer-events-none">
              <svg className="w-64 h-64 text-indigo-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.31-8.86c-1.77-.45-2.34-.94-2.34-1.67 0-.84.79-1.43 2.1-1.43 1.38 0 1.9.66 1.94 1.64h1.71c-.05-1.97-1.3-3.15-3.61-3.15-2.13 0-3.74 1.15-3.74 3.02 0 2.01 1.87 2.67 3.51 3.03 1.95.42 2.53 1.14 2.53 1.92 0 .68-.69 1.51-2.26 1.51-1.7 0-2.32-.87-2.43-1.9H7.99c.14 2.15 1.59 3.25 3.82 3.25 2.22 0 3.96-1.15 3.96-3.21 0-2.38-2-2.91-3.46-3.26z"/></svg>
            </div>
            
            <div className="z-10 w-full md:w-1/2 mb-6 md:mb-0">
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Indeks Growth Mindset Sekolah</h3>
              <div className="flex items-end gap-4">
                <span className="text-5xl font-black text-slate-900 dark:text-white">
                  {schoolIndex.toFixed(1)}%
                </span>
                <span className={`px-4 py-1.5 rounded-full text-sm font-bold mb-1 ${indexStatus.color}`}>
                  {indexStatus.label}
                </span>
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-400">
                <svg className="w-4 h-4 text-sky-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                <span>Total Responden: <strong className="text-slate-900 dark:text-white">{stats.totalCompleted} Orang</strong></span>
              </div>
            </div>

            
            <div className="z-10 w-full md:w-1/2 md:pl-8 md:border-l border-slate-200 dark:border-slate-800">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Skala Penilaian:</h4>
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-emerald-600 font-medium">90 - 100</span>
                  <span className="text-slate-600 dark:text-slate-400">Sangat Baik</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-indigo-600 font-medium">80 - 89</span>
                  <span className="text-slate-600 dark:text-slate-400">Baik</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-amber-600 font-medium">70 - 79</span>
                  <span className="text-slate-600 dark:text-slate-400">Cukup</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-rose-600 font-medium">&lt; 70</span>
                  <span className="text-slate-600 dark:text-slate-400">Perlu Pembinaan</span>
                </div>
              </div>
            </div>
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pie Chart */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Mindset Warga Sekolah</h3>
              <div className="h-[350px] w-full">
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={70}
                        outerRadius={120}
                        paddingAngle={5}
                        dataKey="value"
                        animationDuration={1500}
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        itemStyle={{ fontWeight: 'bold' }}
                      />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                   <div className="h-full flex items-center justify-center text-slate-400 text-sm">Belum ada responden.</div>
                )}
              </div>
            </div>

            {/* Radar Chart */}
            <div className="glass-card p-6 flex flex-col">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Dimensi Profil Warga Sekolah</h3>
              
              <div className="h-[320px] w-full">
                {radarData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="65%" data={radarData}>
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
                        name="Rata-Rata Skor" 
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
                ) : (
                   <div className="h-full flex items-center justify-center text-slate-400 text-sm">Belum ada data dimensi.</div>
                )}
              </div>

              {/* Colorful Legend Tags */}
              <div className="mt-4 flex flex-wrap gap-2 justify-center">
                {radarData.map((d, idx) => {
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
                    <div key={idx} className={`px-2 py-1 rounded-md text-[10px] font-bold border ${colors[idx % colors.length]} flex items-center gap-1`}>
                      <span>{label}</span>
                      <span className="bg-white dark:bg-black/20 px-1.5 rounded-sm">{d.A}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Table Data */}
          <div className="glass-card overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Hasil Analisa Pengguna</h3>
              <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="w-full sm:w-48 px-4 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition-all"
                >
                  <option value="ALL">Semua Kategori</option>
                  <option value="TEACHER">Guru</option>
                  <option value="STAFF">Tenaga Kependidikan</option>
                  <option value="STUDENT">Siswa</option>
                </select>
                <div className="relative w-full sm:w-64">
                  <input
                    type="text"
                    placeholder="Cari nama..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition-all"
                  />
                  <svg className="w-5 h-5 absolute left-3 top-2.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 dark:bg-slate-800/50">
                    <th className="py-4 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">Nama Lengkap</th>
                    <th className="py-4 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">Peran</th>
                    <th className="py-4 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">Kategori Pola Pikir (Mindset)</th>
                    <th className="py-4 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800 text-right">Skor Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {filteredData.map(u => (
                    <tr key={u.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-4 px-6 font-bold text-slate-900 dark:text-white">
                        {u.full_name}
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-sm text-slate-500">
                          {u.roleName}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                          u.mindsetCode === "G" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" :
                          u.mindsetCode === "F" ? "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400" :
                          "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                        }`}>
                          {u.mindsetType}
                        </span>
                      </td>
                      <td className="py-4 px-6 font-bold text-indigo-600 dark:text-indigo-400 text-right">
                        {u.stage2?.totalScore || 0} / 60
                      </td>
                    </tr>
                  ))}
                  
                  {filteredData.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-12 text-center">
                        <div className="flex flex-col items-center justify-center text-slate-400">
                          <svg className="w-12 h-12 mb-3 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
                          <p className="font-medium">Belum ada individu yang cocok dengan kriteria atau telah menyelesaikan pengisian.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
