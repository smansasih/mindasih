"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import { getUsers } from "@/services/users/users";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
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

export default function HeadmasterProgressPage() {
  const { isHeadmaster, isSuperAdmin } = useProfile();
  
  const [loading, setLoading] = useState(true);
  const [dataList, setDataList] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, selesai: 0, proses: 0, belum: 0 });
  
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [roleFilter, setRoleFilter] = useState("ALL");

  useEffect(() => {
    async function loadData() {
      try {
        // Fetch all users
        const usersData = await getUsers();
        
        // Fetch all progress data
        const { data: progressRaw } = await supabase
          .from("user_instrument_progress")
          .select("*");

        if (usersData) {
          const progressMap = new Map();
          if (progressRaw) {
            progressRaw.forEach(p => {
              progressMap.set(p.user_id, p);
            });
          }

          let selesai = 0; let proses = 0; let belum = 0; let total = 0;

          const mappedList = usersData
            .filter((u: any) => u.profile_roles?.[0]?.roles?.code !== "SUPER_ADMIN")
            .map((u: any) => {
              total++;
              const roleCode = u.profile_roles?.[0]?.roles?.code || "UNKNOWN";
              const roleName = u.profile_roles?.[0]?.roles?.name || "Belum Diatur";
              
              const prog = progressMap.get(u.user_id);
              let status = "BELUM_MULAI";
              let statusText = "Belum Mulai";
              let percentage = 0;

              if (prog) {
                if (prog.is_completed) {
                  status = "SELESAI";
                  statusText = "Selesai";
                  percentage = 100;
                  selesai++;
                } else if (prog.stage1_completed || prog.stage2_completed || prog.stage3_completed) {
                  status = "PROSES";
                  statusText = "Sedang Mengerjakan";
                  percentage = 50; // Simple abstraction for processing
                  proses++;
                } else {
                  belum++;
                }
              } else {
                belum++;
              }

              return {
                ...u,
                roleCode,
                roleName,
                status,
                statusText,
                percentage,
                completedAt: prog?.completed_at
              };
            });

          setStats({ total, selesai, proses, belum });
          setDataList(mappedList);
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
    const matchesStatus = statusFilter === "ALL" || u.status === statusFilter;
    const matchesRole = roleFilter === "ALL" || u.roleCode === roleFilter;
    return matchesSearch && matchesStatus && matchesRole;
  });

  // Chart Data
  const pieData = [
    { name: 'Selesai', value: stats.selesai, color: '#10b981' }, // emerald
    { name: 'Sedang Mengerjakan', value: stats.proses, color: '#f59e0b' }, // amber
    { name: 'Belum Mulai', value: stats.belum, color: '#64748b' }, // slate
  ].filter(d => d.value > 0);

  // Role Breakdown Chart Data
  const roleBreakdown = [
    { name: 'Guru', Selesai: dataList.filter(d => d.roleCode === 'TEACHER' && d.status === 'SELESAI').length, Belum: dataList.filter(d => d.roleCode === 'TEACHER' && d.status !== 'SELESAI').length },
    { name: 'Tendik', Selesai: dataList.filter(d => d.roleCode === 'STAFF' && d.status === 'SELESAI').length, Belum: dataList.filter(d => d.roleCode === 'STAFF' && d.status !== 'SELESAI').length },
    { name: 'Siswa', Selesai: dataList.filter(d => d.roleCode === 'STUDENT' && d.status === 'SELESAI').length, Belum: dataList.filter(d => d.roleCode === 'STUDENT' && d.status !== 'SELESAI').length },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
          <svg className="w-8 h-8 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
          Progres Pemetaan
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400 text-lg">
          Pantau pelaksanaan pengisian instrumen oleh seluruh warga sekolah.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600"></div>
        </div>
      ) : (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <StatCard label="Sudah Selesai" value={stats.selesai} color="emerald" />
            <StatCard label="Sedang Proses" value={stats.proses} color="yellow" />
            <StatCard label="Belum Mulai" value={stats.belum} color="slate" />
            <StatCard label="Target Warga" value={stats.total} color="sky" />
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pie Chart */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Status Pelaksanaan (Keseluruhan)</h3>
              <div className="h-[300px] w-full">
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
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
                   <div className="h-full flex items-center justify-center text-slate-400 text-sm">Belum ada data progres.</div>
                )}
              </div>
            </div>

            {/* Bar Chart */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Penyelesaian Berdasarkan Kategori</h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={roleBreakdown} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b' }} />
                    <Tooltip 
                      cursor={{ fill: 'rgba(99, 102, 241, 0.1)' }}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    <Bar dataKey="Selesai" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} animationDuration={1500} />
                    <Bar dataKey="Belum" stackId="a" fill="#cbd5e1" radius={[6, 6, 0, 0]} animationDuration={1500} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Table Data */}
          <div className="glass-card overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Rincian Progres Individu</h3>
              <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full sm:w-48 px-4 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition-all"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="SELESAI">Selesai</option>
                  <option value="PROSES">Sedang Mengerjakan</option>
                  <option value="BELUM_MULAI">Belum Mulai</option>
                </select>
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
                    <th className="py-4 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">Status</th>
                    <th className="py-4 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800 text-right">Waktu Selesai</th>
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
                          u.status === "SELESAI" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" :
                          u.status === "PROSES" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" :
                          "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                        }`}>
                          {u.status === "SELESAI" && <svg className="w-3 h-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                          {u.statusText}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-sm text-slate-500 text-right">
                        {u.completedAt ? new Date(u.completedAt).toLocaleDateString("id-ID", { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : "-"}
                      </td>
                    </tr>
                  ))}
                  
                  {filteredData.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-12 text-center">
                        <div className="flex flex-col items-center justify-center text-slate-400">
                          <svg className="w-12 h-12 mb-3 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
                          <p className="font-medium">Tidak ada data yang cocok dengan filter pencarian.</p>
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
