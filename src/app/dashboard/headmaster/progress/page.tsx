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

function StatCard({ label, value, color = "indigo" }: { label: string; value: string | number; color?: string }) {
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
    <div className={`glass-card p-3 sm:p-4 border-l-4 ${colorMap[color]} flex flex-col justify-center rounded-xl transition-all shadow-sm`}>
      <div className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider mb-0.5">{label}</div>
      <div className="text-xl sm:text-2xl font-black tracking-tight">{value}</div>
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
        const [usersData, progressResult, instResult] = await Promise.all([
          getUsers(),
          supabase.from("user_instrument_progress").select("*"),
          supabase.from("instruments").select("id, title").eq("is_active", true),
        ]);
        
        const instData = instResult.data || [];
        const polaPikirInsts = instData.filter(i =>
          i.title?.toLowerCase().includes("pola pikir") || i.title?.toLowerCase().includes("mindset")
        );
        const polaPikirInstIds = (polaPikirInsts.length > 0 ? polaPikirInsts : instData).map(i => i.id);

        const progressRaw = (progressResult.data || []).filter(p =>
          polaPikirInstIds.includes(p.instrument_id)
        );

        const progressMap = new Map<string, any>();
        progressRaw.forEach((p) => {
          const existing = progressMap.get(p.user_id);
          if (!existing || (p.is_completed && !existing.is_completed) || p.current_stage_number > existing.current_stage_number) {
            progressMap.set(p.user_id, p);
          }
        });

        let total = 0;
        let selesai = 0;
        let proses = 0;
        let belum = 0;

        const combinedList: any[] = [];

        usersData.forEach((u: any) => {
          const firstRole = Array.isArray(u.profile_roles) ? u.profile_roles[0]?.roles : u.profile_roles?.roles;
          const roleObj = Array.isArray(firstRole) ? firstRole[0] : firstRole;
          let roleCode = (roleObj?.code || "").toUpperCase();
          const roleName = roleObj?.name || "Belum Diatur";

          if (!roleCode || roleCode === "UNKNOWN") {
            const name = roleName.toLowerCase();
            if (name.includes("guru")) roleCode = "TEACHER";
            else if (name.includes("tendik") || name.includes("tenaga kependidikan")) roleCode = "STAFF";
            else if (name.includes("siswa")) roleCode = "STUDENT";
          }

          // Pola Pikir hanya untuk Guru, Tendik, dan Siswa (Komite, Wali Siswa, Masyarakat tidak termasuk)
          if (roleCode !== "TEACHER" && roleCode !== "STAFF" && roleCode !== "STUDENT") return;

          total++;

          const prog = progressMap.get(u.user_id);
          
          let status = "BELUM_MULAI";
          let statusText = "Belum Mulai";
          let completedAt = null;

          if (prog) {
            if (prog.is_completed) {
              status = "SELESAI";
              statusText = "Selesai";
              selesai++;
              completedAt = prog.completed_at || prog.updated_at;
            } else if (prog.current_stage_number > 1 || (prog.answers && Object.keys(prog.answers).length > 0)) {
              status = "PROSES";
              statusText = `Tahap ${prog.current_stage_number || 1}`;
              proses++;
            } else {
              belum++;
            }
          } else {
            belum++;
          }

          combinedList.push({
            id: u.id,
            user_id: u.user_id,
            full_name: u.full_name,
            roleCode,
            roleName,
            status,
            statusText,
            completedAt,
          });
        });

        setStats({ total, selesai, proses, belum });
        setDataList(combinedList);
      } catch (err) {
        console.error("Failed to load progress:", err);
      } finally {
        setLoading(false);
      }
    }

    if (isHeadmaster || isSuperAdmin) {
      loadData();
    }
  }, [isHeadmaster, isSuperAdmin]);

  const filteredData = dataList.filter((item) => {
    const matchSearch = item.full_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === "ALL" || item.status === statusFilter;
    const matchRole = roleFilter === "ALL" || item.roleCode === roleFilter;
    return matchSearch && matchStatus && matchRole;
  });

  const completionRate = stats.total > 0 ? Math.round((stats.selesai / stats.total) * 100) : 0;

  const pieData = [
    { name: "Selesai", value: stats.selesai, color: "#10b981" },
    { name: "Sedang Mengerjakan", value: stats.proses, color: "#f59e0b" },
    { name: "Belum Mulai", value: stats.belum, color: "#cbd5e1" },
  ].filter(d => d.value > 0);

  const roleBreakdown = [
    {
      name: "Guru",
      Selesai: dataList.filter(d => d.roleCode === "TEACHER" && d.status === "SELESAI").length,
      Belum: dataList.filter(d => d.roleCode === "TEACHER" && d.status !== "SELESAI").length,
    },
    {
      name: "Tendik",
      Selesai: dataList.filter(d => d.roleCode === "STAFF" && d.status === "SELESAI").length,
      Belum: dataList.filter(d => d.roleCode === "STAFF" && d.status !== "SELESAI").length,
    },
    {
      name: "Siswa",
      Selesai: dataList.filter(d => d.roleCode === "STUDENT" && d.status === "SELESAI").length,
      Belum: dataList.filter(d => d.roleCode === "STUDENT" && d.status !== "SELESAI").length,
    },
  ];

  if (!isHeadmaster && !isSuperAdmin) {
    return (
      <div className="p-8 text-center text-slate-500">
        Anda tidak memiliki akses ke halaman ini.
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Progres Pengisian Instrumen
          </h1>
        </div>
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent"></div>
        </div>
      ) : (
        <>
          {/* Summary Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            <StatCard label="Total Responden" value={stats.total} color="indigo" />
            <StatCard label="Tuntas Mengisi" value={stats.selesai} color="emerald" />
            <StatCard label="Sedang Proses" value={stats.proses} color="yellow" />
            <StatCard label="Tingkat Partisipasi" value={`${completionRate}%`} color="purple" />
          </div>

          {/* Visual Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
            {/* Pie Chart */}
            <div className="glass-card p-4 rounded-2xl">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Proporsi Partisipasi</h3>
              <div className="h-[220px] w-full">
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={75}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', fontSize: '11px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                      />
                      <Legend verticalAlign="bottom" height={28} iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                   <div className="h-full flex items-center justify-center text-slate-400 text-xs">Belum ada data progres.</div>
                )}
              </div>
            </div>

            {/* Bar Chart */}
            <div className="glass-card p-4 rounded-2xl">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Penyelesaian Berdasarkan Kategori</h3>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={roleBreakdown} margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                    <Tooltip 
                      cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                      contentStyle={{ borderRadius: '8px', border: 'none', fontSize: '11px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    />
                    <Legend verticalAlign="bottom" height={28} iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="Selesai" stackId="a" fill="#10b981" />
                    <Bar dataKey="Belum" stackId="a" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Table Data */}
          <div className="glass-card overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="p-3.5 sm:p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Rincian Progres Individu</h3>
              <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full sm:w-40 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="SELESAI">Selesai</option>
                  <option value="PROSES">Sedang Mengerjakan</option>
                  <option value="BELUM_MULAI">Belum Mulai</option>
                </select>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="w-full sm:w-40 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200"
                >
                  <option value="ALL">Semua Kategori</option>
                  <option value="TEACHER">Guru</option>
                  <option value="STAFF">Tendik</option>
                  <option value="STUDENT">Siswa</option>
                </select>
                <div className="relative w-full sm:w-56">
                  <input
                    type="text"
                    placeholder="Cari nama..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200"
                  />
                  <svg className="w-4 h-4 absolute left-2.5 top-2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
              </div>
            </div>
            
            <div className="responsive-table-container max-h-[360px] overflow-y-auto overflow-x-auto custom-scrollbar">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-800 shadow-xs">
                  <tr className="text-slate-600 dark:text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2.5 px-4 font-bold bg-slate-100 dark:bg-slate-800">Nama Lengkap</th>
                    <th className="py-2.5 px-4 font-bold bg-slate-100 dark:bg-slate-800">Peran</th>
                    <th className="py-2.5 px-4 font-bold bg-slate-100 dark:bg-slate-800">Status</th>
                    <th className="py-2.5 px-4 font-bold bg-slate-100 dark:bg-slate-800 text-right">Waktu Selesai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredData.map(u => (
                    <tr key={u.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-2.5 px-4 font-bold text-slate-900 dark:text-white">
                        {u.full_name}
                      </td>
                      <td className="py-2.5 px-4 text-slate-500">
                        {u.roleName}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          u.status === "SELESAI" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" :
                          u.status === "PROSES" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" :
                          "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                        }`}>
                          {u.status === "SELESAI" && <svg className="w-3 h-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                          {u.statusText}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-slate-500 text-right">
                        {u.completedAt ? new Date(u.completedAt).toLocaleDateString("id-ID", { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : "-"}
                      </td>
                    </tr>
                  ))}
                  
                  {filteredData.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400">
                        Tidak ada data yang cocok dengan filter pencarian.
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
