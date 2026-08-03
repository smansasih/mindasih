"use client";

import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import dynamic from "next/dynamic";

const RadarChart = dynamic(() => import("recharts").then(mod => mod.RadarChart), { ssr: false });
const PolarGrid = dynamic(() => import("recharts").then(mod => mod.PolarGrid), { ssr: false });
const PolarAngleAxis = dynamic(() => import("recharts").then(mod => mod.PolarAngleAxis), { ssr: false });
const PolarRadiusAxis = dynamic(() => import("recharts").then(mod => mod.PolarRadiusAxis), { ssr: false });
const Radar = dynamic(() => import("recharts").then(mod => mod.Radar), { ssr: false });
const ResponsiveContainer = dynamic(() => import("recharts").then(mod => mod.ResponsiveContainer), { ssr: false });

type ReportRow = {
  user_id: string;
  name: string;
  nip: string;
  nis: string;
  jabatan: string;
  kelas: string;
  role: string;
  mindset: string;
  score: number;
  has_reflection: boolean;
  action_plan_status: string;
  stage1?: string;
  stage2?: any;
  stage3?: string;
  cumulative?: any;
};

type ReflectionRow = {
  id: string;
  user_id: string;
  full_name: string;
  roleName: string;
  weakest_dimension: string;
  challenge_story: string;
  fixed_voice: string;
  growth_voice: string;
  headmaster_feedback: string | null;
  created_at: string;
};

type ActionPlanRow = {
  id: string;
  user_id: string;
  full_name: string;
  roleName: string;
  target_dimension: string;
  specific_goal: string;
  success_indicator: string;
  timeframe: string;
  status: string;
  headmaster_feedback: string | null;
  created_at: string;
};

type ReportType = "pengguna" | "analisis" | "pemetaan" | "refleksi" | "aksi_nyata";
type UserCategory = "semua" | "guru" | "tendik" | "siswa";

export default function ReportsPage() {
  const { isHeadmaster, isSuperAdmin } = useProfile();
  
  const [loading, setLoading] = useState(true);
  const [reportType, setReportType] = useState<ReportType>("pengguna");
  const [userCategory, setUserCategory] = useState<UserCategory>("semua");
  const [selectedUserId, setSelectedUserId] = useState<string>("semua");
  
  // Data States
  const [schoolIndex, setSchoolIndex] = useState(0);
  const [rawReportData, setRawReportData] = useState<ReportRow[]>([]);
  const [reflectionsData, setReflectionsData] = useState<ReflectionRow[]>([]);
  const [actionPlansData, setActionPlansData] = useState<ActionPlanRow[]>([]);
  const [headmasterSignature, setHeadmasterSignature] = useState<string | null>(null);
  
  // For Analisis View
  const [analysisStats, setAnalysisStats] = useState<any>({
    total: 0, selesai: 0, belum: 0, growth: 0, mixed: 0, fixed: 0
  });

  const [exporting, setExporting] = useState(false);
  const [appConfig, setAppConfig] = useState<any>(null);

  useEffect(() => {
    async function fetchAllData() {
      setLoading(true);
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData?.session?.access_token;
        if (!token) return;

        const headers = { Authorization: `Bearer ${token}` };

        // Fetch All Endpoints Concurrently
        const [resReports, resReflections, resPlans, resAnalysis, resSignature, resConfig] = await Promise.all([
          fetch("/api/headmaster/reports", { headers }),
          fetch("/api/headmaster/reflections", { headers }),
          fetch("/api/headmaster/action-plans", { headers }),
          fetch("/api/headmaster/analysis", { headers }), // For detailed stage2 data
          supabase.from("app_settings").select("value").eq("key", "headmaster_signature").single(),
          supabase.from("app_config").select("*").eq("id", 1).single()
        ]);

        const [reportResult, reflectionResult, planResult, analysisResult] = await Promise.all([
          resReports.json(),
          resReflections.json(),
          resPlans.json(),
          resAnalysis.json()
        ]);

        if (resSignature && resSignature.data && resSignature.data.value?.base64) {
          setHeadmasterSignature(resSignature.data.value.base64);
        }

        if (resConfig && resConfig.data) {
          setAppConfig(resConfig.data);
        }

        let combinedReportData: ReportRow[] = [];

        if (reportResult.success) {
          setSchoolIndex(reportResult.data.schoolIndex || 0);
          combinedReportData = reportResult.data.users || [];
        }

        if (analysisResult.success) {
          // Merge detailed stage2 data into reportData (analysisResult.data is an array)
          const analysisUsers = analysisResult.data || [];
          
          combinedReportData = combinedReportData.map(u => {
            const an = analysisUsers.find((a: any) => a.user_id === u.user_id);
            return {
              ...u,
              stage1: an?.stage1,
              stage2: an?.stage2,
              stage3: an?.stage3,
              cumulative: an?.cumulative
            };
          });
        }

        setRawReportData(combinedReportData);
        
        if (reflectionResult.success) {
          setReflectionsData(reflectionResult.data || []);
        }

        if (planResult.success) {
          setActionPlansData(planResult.data || []);
        }

      } catch (error) {
        console.error("Gagal mengambil data laporan:", error);
      } finally {
        setLoading(false);
      }
    }
    
    fetchAllData();
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    setExporting(true);
    try {
      if (!rawReportData) return;
      
      // Buat Header CSV
      let csvContent = "data:text/csv;charset=utf-8,";
      csvContent += "Nama Lengkap,Peran,Kategori Mindset,Total Skor,Dimensi Kekuatan,Skor Kekuatan,Dimensi Tantangan,Skor Tantangan\n";
      
      // Isi Data CSV
      rawReportData.forEach(item => {
        const name = `"${item.name}"`;
        const role = `"${item.role}"`;
        const cat = `"${item.mindset || '-'}"`;
        const score = item.score || 0;
        
        let strength = "-", sScore = 0;
        let challenge = "-", cScore = 0;
        
        if (item.stage2?.radarData && item.stage2.radarData.length > 0) {
          const sorted = [...item.stage2.radarData].sort((a: any, b: any) => b.A - a.A);
          strength = `"${sorted[0].subject}"`;
          sScore = sorted[0].A;
          challenge = `"${sorted[sorted.length - 1].subject}"`;
          cScore = sorted[sorted.length - 1].A;
        }
        
        csvContent += `${name},${role},${cat},${score},${strength},${sScore},${challenge},${cScore}\n`;
      });
      
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `Rekap_MINDASIH_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error(e);
      alert("Gagal mengekspor data ke Excel/CSV.");
    } finally {
      setExporting(false);
    }
  };

  // Reset selected user if type changes to something that requires 'semua'
  useEffect(() => {
    if (reportType === "pengguna" || reportType === "analisis") {
      setSelectedUserId("semua");
    } else if (reportType === "pemetaan" && selectedUserId === "semua" && rawReportData.length > 0) {
      // Auto select first user for Pemetaan
      const firstValidUser = rawReportData.find(u => u.stage2);
      if (firstValidUser) setSelectedUserId(firstValidUser.user_id);
    }
  }, [reportType, rawReportData]);

  if (!isHeadmaster && !isSuperAdmin) {
    return (
      <div className="p-12 text-center text-slate-500">
        Akses ditolak. Halaman ini khusus untuk Kepala Sekolah.
      </div>
    );
  }

  // Filter Data
  const reportData = useMemo(() => {
    let filtered = rawReportData;
    if (userCategory === "guru") {
      filtered = rawReportData.filter(r => r.role === "Guru");
    } else if (userCategory === "tendik") {
      filtered = rawReportData.filter(r => r.role === "Tenaga Kependidikan");
    } else if (userCategory === "siswa") {
      filtered = rawReportData.filter(r => r.role === "Siswa");
    }
    // Salin array sebelum di-sort agar tidak memutasi state asli
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  }, [rawReportData, userCategory]);
  
  // Hitung ulang statistik jika filter berubah
  useEffect(() => {
    let total = reportData.length;
    let selesai = 0;
    let growth = 0;
    let mixed = 0;
    let fixed = 0;
    let tScore = 0;

    reportData.forEach(u => {
      if (u.mindset !== "Belum Tes") {
        selesai++;
        tScore += u.score;
        if (u.mindset === "Growth Mindset") growth++;
        if (u.mindset === "Mixed Mindset") mixed++;
        if (u.mindset === "Fixed Mindset") fixed++;
      }
    });

    setSchoolIndex(total > 0 ? (tScore / total) : 0);
    setAnalysisStats({
      total, selesai, belum: total - selesai, growth, mixed, fixed
    });
  }, [reportData]);

  // Helper functions
  const getFilteredReflections = () => {
    if (selectedUserId === "semua") return reflectionsData;
    return reflectionsData.filter(r => r.user_id === selectedUserId);
  };

  const getFilteredActionPlans = () => {
    if (selectedUserId === "semua") return actionPlansData;
    return actionPlansData.filter(p => p.user_id === selectedUserId);
  };

  const selectedUser = rawReportData.find(u => u.user_id === selectedUserId);

  // Helper
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Header Print Control */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 print:hidden">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <svg className="w-8 h-8 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            Cetak Laporan Lengkap
          </h1>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
          
          <select 
            value={userCategory} 
            onChange={(e) => {
              setUserCategory(e.target.value as UserCategory);
              if (reportType === "pemetaan") setSelectedUserId("semua");
            }}
            className="w-full md:w-auto bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-3 outline-none focus:ring-2 focus:ring-rose-500 font-medium"
          >
            <option value="semua">Semua Warga Sekolah</option>
            <option value="guru">Khusus Guru</option>
            <option value="tendik">Khusus Tendik</option>
            <option value="siswa">Khusus Siswa</option>
          </select>
          
          <select 
            value={reportType} 
            onChange={(e) => setReportType(e.target.value as ReportType)}
            className="flex-1 md:w-56 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-3 outline-none focus:ring-2 focus:ring-rose-500 font-medium"
          >
            <option value="pengguna">Data Pengguna</option>
            <option value="analisis">Data Analisis (Sekolah)</option>
            <option value="pemetaan">Hasil Pemetaan (Individu)</option>
            <option value="refleksi">Data Refleksi Diri</option>
            <option value="aksi_nyata">Data Pengembangan</option>
          </select>

          {(reportType === "pemetaan" || reportType === "refleksi" || reportType === "aksi_nyata") && (
            <select 
              value={selectedUserId} 
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="flex-1 md:w-64 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-3 outline-none focus:ring-2 focus:ring-rose-500 font-medium"
            >
              {reportType !== "pemetaan" && <option value="semua">Seluruh {userCategory === "guru" ? "Guru" : userCategory === "tendik" ? "Tendik" : userCategory === "siswa" ? "Siswa" : "Warga Sekolah"}</option>}
              
              {(userCategory === "semua" || userCategory === "guru") && (
                <optgroup label="Guru">
                  {rawReportData.filter(r => r.role === "Guru").sort((a,b)=>a.name.localeCompare(b.name)).map(u => (
                    <option key={u.user_id} value={u.user_id}>{u.name} (Guru)</option>
                  ))}
                </optgroup>
              )}
              {(userCategory === "semua" || userCategory === "tendik") && (
                <optgroup label="Tenaga Kependidikan">
                  {rawReportData.filter(r => r.role === "Tenaga Kependidikan").sort((a,b)=>a.name.localeCompare(b.name)).map(u => (
                    <option key={u.user_id} value={u.user_id}>{u.name} (Tendik)</option>
                  ))}
                </optgroup>
              )}
              {(userCategory === "semua" || userCategory === "siswa") && (
                <optgroup label="Siswa">
                  {rawReportData.filter(r => r.role === "Siswa").sort((a,b)=>a.name.localeCompare(b.name)).map(u => (
                    <option key={u.user_id} value={u.user_id}>{u.name} (Siswa)</option>
                  ))}
                </optgroup>
              )}
            </select>
          )}

          <button 
            onClick={handleExportCSV}
            disabled={exporting || loading}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-400 font-bold flex items-center justify-center gap-2 transition"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            Excel
          </button>
          
          <button 
            onClick={handlePrint}
            disabled={loading}
            className="w-full sm:w-auto px-8 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-lg shadow-rose-500/30 transition-all flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            <span>Cetak PDF</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-rose-200 border-t-rose-600"></div>
        </div>
      ) : (
        <div className="glass-card overflow-hidden print:overflow-visible print:border-none print:shadow-none print:bg-transparent" id="printable-area">
          
          {/* KOP SURAT (Tampil di UI dan saat Print) */}
          <div className="flex flex-col items-center justify-center border-b-[3px] border-slate-900 dark:border-white print:border-black pb-2 mb-2 relative print:pt-0 pt-4">
            <div className="absolute left-0 top-0 bottom-2 flex items-center justify-center pl-4 print:pl-0">
               {appConfig?.school_logo_url && (
                <img src={appConfig.school_logo_url} alt="Logo Sekolah" className="h-16 md:h-20 print:h-14 w-auto object-contain" />
               )}
            </div>
            
            <h1 className="text-sm md:text-base print:text-[11px] font-bold uppercase text-slate-900 dark:text-white print:text-black mt-2 md:mt-0 text-center">
              SISTEM PEMETAAN POLA PIKIR DAN PENGEMBANGAN KOMPETENSI
            </h1>
            <h2 className="text-xl md:text-3xl print:text-lg font-black uppercase text-slate-900 dark:text-white print:text-black mt-1 text-center">
              {appConfig?.school_name || "SMA NEGERI 1 SUMBERASIH"}
            </h2>
            <p className="text-xs md:text-sm print:text-[10px] text-slate-900 dark:text-white print:text-black mt-1 text-center">Jl. Raya Probolinggo - Surabaya KM. 08</p>
          </div>

          
          {/* ========================================================= */}
          {/* VIEW 1: DATA PENGGUNA */}
          {/* ========================================================= */}
          {reportType === "pengguna" && (
            <div>
              <div className="px-8 py-4 print:py-2 print:px-4 border-b border-slate-200 dark:border-slate-800 print:border-black bg-white dark:bg-slate-900 print:bg-white text-center">
                <h2 className="text-2xl font-black text-slate-900 dark:text-white print:text-black uppercase tracking-wider">
                  DATA PENGGUNA
                </h2>
              </div>
              <div className="p-6 print:p-4 bg-white dark:bg-transparent print:bg-white overflow-x-auto print:overflow-visible">
                <table className="w-full text-left border-collapse print:text-[11px] text-sm">
                  <thead>
                    <tr className="bg-indigo-50 dark:bg-indigo-900/20 print:bg-slate-200/50 border-b-2 border-indigo-200 dark:border-indigo-800 print:border-black">
                      <th className="p-3 font-bold text-slate-900 dark:text-slate-200 print:text-black">No</th>
                      <th className="p-3 font-bold text-slate-900 dark:text-slate-200 print:text-black">Nama</th>
                      {(userCategory === "semua" || userCategory === "guru" || userCategory === "tendik") && <th className="p-3 font-bold text-slate-900 dark:text-slate-200 print:text-black">NIP</th>}
                      {(userCategory === "semua" || userCategory === "siswa") && <th className="p-3 font-bold text-slate-900 dark:text-slate-200 print:text-black">NIS</th>}
                      {(userCategory === "semua" || userCategory === "guru" || userCategory === "tendik") && <th className="p-3 font-bold text-slate-900 dark:text-slate-200 print:text-black">Jabatan</th>}
                      {(userCategory === "semua" || userCategory === "siswa") && <th className="p-3 font-bold text-slate-900 dark:text-slate-200 print:text-black">Kelas</th>}
                      {userCategory === "semua" && <th className="p-3 font-bold text-slate-900 dark:text-slate-200 print:text-black">Role</th>}
                      <th className="p-3 font-bold text-slate-900 dark:text-slate-200 print:text-black">Status Ujian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 print:divide-slate-300">
                    {reportData.map((row, idx) => (
                      <tr key={row.user_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 print:hover:bg-transparent">
                        <td className="p-3 text-slate-600 print:text-black">{idx + 1}</td>
                        <td className="p-3 font-bold text-slate-900 dark:text-white print:text-black">{row.name}</td>
                        {(userCategory === "semua" || userCategory === "guru" || userCategory === "tendik") && <td className="p-3 text-slate-600 print:text-black">{row.nip !== "-" ? row.nip : "-"}</td>}
                        {(userCategory === "semua" || userCategory === "siswa") && <td className="p-3 text-slate-600 print:text-black">{row.nis !== "-" ? row.nis : "-"}</td>}
                        {(userCategory === "semua" || userCategory === "guru" || userCategory === "tendik") && <td className="p-3 text-slate-600 print:text-black">{row.jabatan !== "-" ? row.jabatan : "-"}</td>}
                        {(userCategory === "semua" || userCategory === "siswa") && <td className="p-3 text-slate-600 print:text-black">{row.kelas !== "-" ? row.kelas : "-"}</td>}
                        {userCategory === "semua" && (
                          <td className="p-3 text-slate-600 print:text-black">
                            <span className="px-2 py-1 bg-slate-100 print:bg-transparent print:border print:border-black rounded text-[10px] uppercase font-bold">{row.role}</span>
                          </td>
                        )}
                        <td className="p-3 text-slate-600 print:text-black font-medium">{row.mindset !== "Belum Tes" ? "Selesai" : "Belum"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 2: DATA ANALISIS */}
          {/* ========================================================= */}
          {reportType === "analisis" && (
            <div>
              <div className="px-8 py-4 print:py-2 print:px-4 border-b border-slate-200 dark:border-slate-800 print:border-black bg-white dark:bg-slate-900 print:bg-white text-center">
                <h2 className="text-2xl font-black text-slate-900 dark:text-white print:text-black uppercase tracking-wider">
                  ANALISA PEMETAAN POLA PIKIR
                </h2>
              </div>
              <div className="p-8 print:p-4 bg-white dark:bg-transparent print:bg-white">
                
                <div className="grid grid-cols-2 gap-8 mb-8 border-b border-slate-200 pb-8 print:border-black">
                  <div className="space-y-4">
                    <div className="flex justify-between border-b border-dashed border-slate-200 print:border-slate-400 pb-2">
                      <span className="font-bold text-slate-700 print:text-black">Total Responden</span>
                      <span className="font-black text-indigo-600 print:text-black">{analysisStats.total} orang</span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-slate-200 print:border-slate-400 pb-2">
                      <span className="font-bold text-slate-700 print:text-black">Selesai (3 Paket)</span>
                      <span className="font-black text-emerald-600 print:text-black">{analysisStats.selesai} orang</span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-slate-200 print:border-slate-400 pb-2">
                      <span className="font-bold text-slate-700 print:text-black">Belum Mengerjakan</span>
                      <span className="font-black text-rose-600 print:text-black">{analysisStats.belum} orang</span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between border-b border-dashed border-slate-200 print:border-slate-400 pb-2">
                      <span className="font-bold text-slate-700 print:text-black">Growth Mindset</span>
                      <span className="font-black text-emerald-600 print:text-black">{analysisStats.growth} ({analysisStats.selesai ? ((analysisStats.growth/analysisStats.selesai)*100).toFixed(1) : 0}%)</span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-slate-200 print:border-slate-400 pb-2">
                      <span className="font-bold text-slate-700 print:text-black">Mixed Mindset</span>
                      <span className="font-black text-amber-600 print:text-black">{analysisStats.mixed} ({analysisStats.selesai ? ((analysisStats.mixed/analysisStats.selesai)*100).toFixed(1) : 0}%)</span>
                    </div>
                    <div className="flex justify-between border-b border-dashed border-slate-200 print:border-slate-400 pb-2">
                      <span className="font-bold text-slate-700 print:text-black">Fixed Mindset</span>
                      <span className="font-black text-rose-600 print:text-black">{analysisStats.fixed} ({analysisStats.selesai ? ((analysisStats.fixed/analysisStats.selesai)*100).toFixed(1) : 0}%)</span>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 print:bg-slate-100 p-8 rounded-2xl print:border print:border-black text-center mb-8">
                  <h3 className="text-lg font-bold text-slate-700 print:text-black mb-2">Indeks Growth Mindset Sekolah</h3>
                  <p className={`text-6xl font-black ${
                    schoolIndex >= 90 ? "text-emerald-500 print:text-black" :
                    schoolIndex >= 80 ? "text-blue-500 print:text-black" :
                    schoolIndex >= 70 ? "text-amber-500 print:text-black" : "text-rose-500 print:text-black"
                  }`}>
                    {schoolIndex.toFixed(1)}%
                  </p>
                  <p className="text-xl font-bold mt-4 text-slate-600 print:text-black uppercase tracking-widest">
                    {schoolIndex >= 80 ? "Sangat Baik" : schoolIndex >= 60 ? "Perlu Pembinaan" : "Kritis"}
                  </p>
                </div>

                <h3 className="text-xl font-bold text-slate-900 dark:text-white print:text-black mb-4">Detail Status Pengisian</h3>
                <table className="w-full text-left border-collapse print:text-[11px] text-sm">
                  <thead>
                    <tr className="bg-indigo-50 dark:bg-indigo-900/20 print:bg-slate-200/50 border-b-2 border-indigo-200 dark:border-indigo-800 print:border-black">
                      <th className="p-3 font-bold text-slate-900 dark:text-slate-200 print:text-black">No</th>
                      <th className="p-3 font-bold text-slate-900 dark:text-slate-200 print:text-black">Nama</th>
                      {userCategory === "semua" && <th className="p-3 font-bold text-slate-900 dark:text-slate-200 print:text-black">Role</th>}
                      <th className="p-3 font-bold text-slate-900 dark:text-slate-200 print:text-black">Hasil Analisis</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 print:divide-slate-300">
                    {reportData.map((row, idx) => (
                      <tr key={row.user_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 print:hover:bg-transparent break-inside-avoid">
                        <td className="p-3 text-slate-600 print:text-black">{idx + 1}</td>
                        <td className="p-3 font-bold text-slate-900 dark:text-white print:text-black">{row.name}</td>
                        {userCategory === "semua" && <td className="p-3 text-slate-600 print:text-black">{row.role}</td>}
                        <td className="p-3 text-slate-600 print:text-black">
                          {row.mindset !== "Belum Tes" ? (
                            <span className="font-bold text-emerald-600 print:text-black">{row.mindset} ({row.score.toFixed(1)}%)</span>
                          ) : (
                            <span className="text-slate-400 print:text-black">Belum Tes</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 3: HASIL PEMETAAN (INDIVIDU) */}
          {/* ========================================================= */}
          {reportType === "pemetaan" && selectedUser && (
            <div>
              <div className="px-8 py-4 print:py-1 print:px-4 border-b border-slate-200 dark:border-slate-800 print:border-black bg-white dark:bg-slate-900 print:bg-white text-center">
                <h2 className="text-2xl print:text-base font-black text-slate-900 dark:text-white print:text-black uppercase tracking-wider">
                  HASIL PEMETAAN PROFIL POLA PIKIR
                </h2>
              </div>
              <div className="p-8 print:p-0 print:pt-2 bg-white dark:bg-transparent print:bg-white">
                
                <table className="w-full mb-8 print:mb-6 text-sm print:text-sm border border-slate-200 print:border-black">
                  <tbody>
                    <tr className="border-b border-slate-200 print:border-black">
                      <td className="p-3 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">Nama Lengkap</td>
                      <td className="p-3 font-medium print:text-black">{selectedUser.name}</td>
                    </tr>
                    {selectedUser.role === "Siswa" ? (
                      <>
                        <tr className="border-b border-slate-200 print:border-black">
                          <td className="p-3 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">NIS</td>
                          <td className="p-3 font-medium print:text-black">{selectedUser.nis !== "-" ? selectedUser.nis : "-"}</td>
                        </tr>
                        <tr className="border-b border-slate-200 print:border-black">
                          <td className="p-3 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">Kelas</td>
                          <td className="p-3 font-medium print:text-black">{selectedUser.kelas !== "-" ? selectedUser.kelas : "-"}</td>
                        </tr>
                      </>
                    ) : (
                      <>
                        <tr className="border-b border-slate-200 print:border-black">
                          <td className="p-3 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">NIP</td>
                          <td className="p-3 font-medium print:text-black">{selectedUser.nip !== "-" ? selectedUser.nip : "-"}</td>
                        </tr>
                        <tr className="border-b border-slate-200 print:border-black">
                          <td className="p-3 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">Jabatan</td>
                          <td className="p-3 font-medium print:text-black">{selectedUser.jabatan !== "-" ? selectedUser.jabatan : "-"}</td>
                        </tr>
                      </>
                    )}
                    <tr>
                      <td className="p-3 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black align-top">Pemetaan Tahap 1</td>
                      <td className="p-3 font-medium print:text-black">
                        {selectedUser.stage1 === "PPB" ? "Pola Pikir Bertumbuh (PPB)" : selectedUser.stage1 === "PPT" ? "Pola Pikir Tetap (PPT)" : "Campuran"}
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black align-top">Pemetaan Tahap 2</td>
                      <td className="p-3 font-medium print:text-black">
                        {selectedUser.stage2?.categoryName || "Belum Selesai"} <br/>
                        <span className="text-sm text-slate-500 print:text-slate-600">Skor: {selectedUser.stage2?.totalScore || 0} / 60</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black align-top">Pemetaan Tahap 3</td>
                      <td className="p-3 font-medium print:text-black">
                        {selectedUser.stage3 === "PPB" ? "Pola Pikir Bertumbuh (PPB)" : selectedUser.stage3 === "PPT" ? "Pola Pikir Tetap (PPT)" : "Campuran"}
                      </td>
                    </tr>
                    <tr className="border-t border-slate-200 print:border-black">
                      <td className="p-3 bg-indigo-50 print:bg-slate-200 font-bold w-1/4 print:text-black">Kesimpulan Pola Pikir</td>
                      <td className="p-3 font-black text-indigo-700 print:text-black text-lg bg-indigo-50 print:bg-slate-200">
                        {selectedUser.mindset} ({selectedUser.score.toFixed(1)}%)
                      </td>
                    </tr>
                  </tbody>
                </table>

                {selectedUser.stage2 ? (
                  <div className="grid grid-cols-1 lg:grid-cols-2 print:grid-cols-1 gap-8 print:gap-8 items-start mb-8 print:mb-6">
                    <div className="bg-slate-50 print:bg-transparent print:border print:border-black rounded-2xl p-6 flex flex-col items-center justify-center h-full break-inside-avoid">
                      <h3 className="font-bold text-slate-700 print:text-black mb-4 print:text-lg">Grafik 8 Dimensi MINDASIH</h3>
                      <div className="w-full h-[300px] print:h-[250px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart cx="50%" cy="50%" outerRadius="60%" data={selectedUser.stage2.radarData}>
                            <PolarGrid stroke="#cbd5e1" />
                            <PolarAngleAxis dataKey="subject" tick={{ fill: '#475569', fontSize: 11, fontWeight: 'bold' }} />
                            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                            <Radar name="Skor" dataKey="A" stroke="#4f46e5" fill="#6366f1" fillOpacity={0.5} />
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                    
                    {/* Pembatas Halaman Cetak (Page Break) untuk memisahkan ke Halaman 2 */}
                    <div className="print:break-before-page"></div>
                    
                    <div className="space-y-4 h-full flex flex-col justify-center">
                      <h3 className="font-bold text-slate-700 print:text-black text-lg border-b border-slate-200 print:border-black pb-2">Rincian per Dimensi</h3>
                      <div className="grid grid-cols-2 gap-3 text-sm print:text-base">
                        {selectedUser.stage2.radarData.map((d: any) => (
                          <div key={d.subject} className="flex justify-between items-center bg-slate-50 print:bg-transparent print:border print:border-slate-300 p-2 print:p-3 rounded">
                            <span className="font-medium text-slate-600 print:text-black truncate" title={d.subject}>{d.subject}</span>
                            <span className={`font-bold ml-1 ${d.A >= 80 ? 'text-emerald-600 print:text-black' : d.A <= 40 ? 'text-rose-600 print:text-black' : 'text-amber-600 print:text-black'}`}>
                              {d.A}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-12 text-center text-slate-500 print:text-black border border-dashed border-slate-300 print:border-black rounded-xl mb-8">
                    Pengguna belum menyelesaikan tes Tahap 2 (Pemetaan 8 Dimensi).
                  </div>
                )}

                {selectedUser.cumulative?.scientificData && (
                  <div className="bg-indigo-50 dark:bg-indigo-900/20 print:bg-transparent print:border print:border-black rounded-2xl p-6 break-inside-avoid mb-6 print:mb-0">
                    <h3 className="font-bold text-indigo-900 dark:text-indigo-200 print:text-black text-lg mb-3 flex items-center gap-2">
                      <svg className="w-5 h-5 print:hidden" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      Analisis Mendalam & Kesimpulan (Rekomendasi)
                    </h3>
                    <p className="text-slate-700 dark:text-slate-300 print:text-black leading-relaxed text-justify text-sm print:text-base">
                      {selectedUser.cumulative.scientificData}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 4: REFLEKSI */}
          {/* ========================================================= */}
          {reportType === "refleksi" && (
            <div>
              <div className="px-8 py-4 print:py-1 print:px-4 border-b border-slate-200 dark:border-slate-800 print:border-black bg-white dark:bg-slate-900 print:bg-white text-center">
                <h2 className="text-2xl print:text-base font-black text-slate-900 dark:text-white print:text-black uppercase tracking-wider">
                  DATA REFLEKSI DIRI
                </h2>
              </div>
              <div className="p-6 print:p-0 print:pt-2 bg-white dark:bg-transparent print:bg-white">
                {selectedUserId !== "semua" && selectedUser && (
                  <table className="w-full mb-6 print:mb-2 text-sm print:text-[10px] border border-slate-200 print:border-black">
                    <tbody>
                      <tr className="border-b border-slate-200 print:border-black">
                        <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">Nama Lengkap</td>
                        <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.name}</td>
                      </tr>
                      {selectedUser.role === "Siswa" ? (
                        <>
                          <tr className="border-b border-slate-200 print:border-black">
                            <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">NIS</td>
                            <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.nis !== "-" ? selectedUser.nis : "-"}</td>
                          </tr>
                          <tr className="border-b border-slate-200 print:border-black">
                            <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">Kelas</td>
                            <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.kelas !== "-" ? selectedUser.kelas : "-"}</td>
                          </tr>
                        </>
                      ) : (
                        <>
                          <tr className="border-b border-slate-200 print:border-black">
                            <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">NIP</td>
                            <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.nip !== "-" ? selectedUser.nip : "-"}</td>
                          </tr>
                          <tr className="border-b border-slate-200 print:border-black">
                            <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">Jabatan</td>
                            <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.jabatan !== "-" ? selectedUser.jabatan : "-"}</td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                )}
                <div className="space-y-6 print:space-y-2">
                  {getFilteredReflections().length === 0 ? (
                    <div className="p-8 text-center text-slate-500 print:text-black">Belum ada jurnal refleksi.</div>
                  ) : (
                    getFilteredReflections().map((ref, idx) => (
                      <div key={ref.id} className="border border-slate-300 dark:border-slate-700 print:border-slate-400 rounded-lg p-5 print:p-2 mb-4 print:mb-1 break-inside-avoid print:bg-white">
                        {selectedUserId === "semua" && (
                          <div className="flex justify-between items-start border-b border-slate-200 pb-3 print:pb-1 mb-3 print:mb-1">
                            <div>
                              <h3 className="font-bold text-lg print:text-[10px] text-slate-900 dark:text-white print:text-black">{idx + 1}. {ref.full_name}</h3>
                              <p className="text-sm print:text-[9px] text-slate-600 print:text-black">{ref.roleName} • Dimensi: {ref.weakest_dimension}</p>
                            </div>
                            <span className="text-xs print:text-[8px] text-slate-500 print:text-black font-medium">{formatDate(ref.created_at)}</span>
                          </div>
                        )}
                        {selectedUserId !== "semua" && (
                          <div className="flex justify-between items-start border-b border-slate-200 pb-3 print:pb-1 mb-3 print:mb-1">
                            <span className="font-bold text-indigo-700 print:text-black print:text-[9px]">Dimensi Fokus: {ref.weakest_dimension}</span>
                            <span className="text-xs print:text-[8px] text-slate-500 print:text-black font-medium">{formatDate(ref.created_at)}</span>
                          </div>
                        )}
                        
                        <div className="space-y-3 print:space-y-1">
                          <div>
                            <p className="text-xs print:text-[8px] font-bold text-slate-500 print:text-black uppercase tracking-wider mb-1 print:mb-0">Cerita Tantangan:</p>
                            <p className="text-sm print:text-[9px] text-slate-800 dark:text-slate-200 print:text-black print:leading-tight">{ref.challenge_story}</p>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 print:gap-2">
                            <div className="bg-rose-50/50 print:bg-transparent print:border print:border-slate-300 p-3 print:p-1 rounded">
                              <p className="text-xs print:text-[8px] font-bold text-rose-700 print:text-black uppercase mb-1 print:mb-0">Suara Fixed Mindset:</p>
                              <p className="text-sm print:text-[9px] text-slate-800 print:text-black italic print:leading-tight">"{ref.fixed_voice}"</p>
                            </div>
                            <div className="bg-emerald-50/50 print:bg-transparent print:border print:border-slate-300 p-3 print:p-1 rounded">
                              <p className="text-xs print:text-[8px] font-bold text-emerald-700 print:text-black uppercase mb-1 print:mb-0">Suara Growth Mindset:</p>
                              <p className="text-sm print:text-[9px] text-slate-800 print:text-black font-medium print:leading-tight">"{ref.growth_voice}"</p>
                            </div>
                          </div>
                          
                          {ref.headmaster_feedback && (
                            <div className="mt-3 print:mt-1 p-3 print:p-1 bg-indigo-50/50 print:bg-transparent print:border-l-4 print:border-black rounded border border-indigo-100">
                              <p className="text-xs print:text-[8px] font-bold text-indigo-800 print:text-black uppercase mb-1 print:mb-0">Umpan Balik Kepala Sekolah:</p>
                              <p className="text-sm print:text-[9px] text-slate-800 print:text-black print:leading-tight">"{ref.headmaster_feedback}"</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 5: AKSI NYATA */}
          {/* ========================================================= */}
          {reportType === "aksi_nyata" && (
            <div>
              <div className="px-8 py-4 print:py-1 print:px-4 border-b border-slate-200 dark:border-slate-800 print:border-black bg-white dark:bg-slate-900 print:bg-white text-center">
                <h2 className="text-2xl print:text-base font-black text-slate-900 dark:text-white print:text-black uppercase tracking-wider">
                  DATA PENGEMBANGAN DIRI
                </h2>
              </div>
              <div className="p-6 print:p-0 print:pt-2 bg-white dark:bg-transparent print:bg-white overflow-x-auto print:overflow-visible">
                {selectedUserId !== "semua" && selectedUser && (
                  <table className="w-full mb-6 print:mb-2 text-sm print:text-[10px] border border-slate-200 print:border-black">
                    <tbody>
                      <tr className="border-b border-slate-200 print:border-black">
                        <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">Nama Lengkap</td>
                        <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.name}</td>
                      </tr>
                      {selectedUser.role === "Siswa" ? (
                        <>
                          <tr className="border-b border-slate-200 print:border-black">
                            <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">NIS</td>
                            <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.nis !== "-" ? selectedUser.nis : "-"}</td>
                          </tr>
                          <tr className="border-b border-slate-200 print:border-black">
                            <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">Kelas</td>
                            <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.kelas !== "-" ? selectedUser.kelas : "-"}</td>
                          </tr>
                        </>
                      ) : (
                        <>
                          <tr className="border-b border-slate-200 print:border-black">
                            <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">NIP</td>
                            <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.nip !== "-" ? selectedUser.nip : "-"}</td>
                          </tr>
                          <tr className="border-b border-slate-200 print:border-black">
                            <td className="p-3 print:py-1 print:px-2 bg-slate-50 print:bg-slate-100 font-bold w-1/4 print:text-black">Jabatan</td>
                            <td className="p-3 print:py-1 print:px-2 font-medium print:text-black">{selectedUser.jabatan !== "-" ? selectedUser.jabatan : "-"}</td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                )}
                <div className="space-y-6 print:space-y-2">
                  {getFilteredActionPlans().length === 0 ? (
                    <div className="p-8 text-center text-slate-500 print:text-black">Belum ada rencana aksi nyata.</div>
                  ) : (
                    <table className="w-full text-left border-collapse print:text-[9px] text-sm">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/50 print:bg-slate-200/50 border-b-2 border-slate-300 dark:border-slate-700 print:border-black">
                          {selectedUserId === "semua" && <th className="p-3 print:py-1 print:px-2 font-bold text-slate-900 dark:text-slate-200 print:text-black">Nama Guru</th>}
                          <th className="p-3 print:py-1 print:px-2 font-bold text-slate-900 dark:text-slate-200 print:text-black">Dimensi Fokus</th>
                          <th className="p-3 print:py-1 print:px-2 font-bold text-slate-900 dark:text-slate-200 print:text-black">Target Tindakan Spesifik</th>
                          <th className="p-3 print:py-1 print:px-2 font-bold text-slate-900 dark:text-slate-200 print:text-black">Status</th>
                          <th className="p-3 print:py-1 print:px-2 font-bold text-slate-900 dark:text-slate-200 print:text-black">Catatan Kepala Sekolah</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800 print:divide-slate-300">
                        {getFilteredActionPlans().map((plan) => (
                          <tr key={plan.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 print:hover:bg-transparent break-inside-avoid">
                            {selectedUserId === "semua" && (
                              <td className="p-3 print:py-1 print:px-2 font-bold text-slate-900 dark:text-white print:text-black align-top min-w-[120px] print:min-w-0">
                                {plan.full_name}<br/>
                                <span className="text-[10px] print:text-[8px] font-normal text-slate-500 print:text-black">{formatDate(plan.created_at)}</span>
                              </td>
                            )}
                            <td className="p-3 print:py-1 print:px-2 text-slate-700 dark:text-slate-300 print:text-black align-top font-medium max-w-[150px] print:max-w-none">
                              {plan.target_dimension}
                              {selectedUserId !== "semua" && (
                                <span className="block text-[10px] print:text-[8px] font-normal text-slate-500 print:text-black mt-1">{formatDate(plan.created_at)}</span>
                              )}
                            </td>
                            <td className="p-3 print:py-1 print:px-2 text-slate-700 dark:text-slate-300 print:text-black align-top">
                              <span className="font-bold block mb-1 print:mb-0">Tujuan:</span> {plan.specific_goal}
                              <span className="font-bold block mt-2 print:mt-1 mb-1 print:mb-0">Indikator Sukses:</span> {plan.success_indicator}
                              <span className="text-[10px] print:text-[8px] bg-slate-100 print:bg-transparent print:border print:border-black inline-block px-2 py-1 rounded mt-2 print:mt-1 font-bold">Waktu: {plan.timeframe}</span>
                            </td>
                            <td className="p-3 print:py-1 print:px-2 font-bold text-slate-700 print:text-black align-top min-w-[100px] print:min-w-0">
                              {plan.status}
                            </td>
                            <td className="p-3 print:py-1 print:px-2 text-slate-700 dark:text-slate-300 print:text-black align-top min-w-[150px] print:min-w-0 italic">
                              {plan.headmaster_feedback ? `"${plan.headmaster_feedback}"` : "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}
          
          {/* Footer Tanda Tangan (Hanya terlihat saat print) */}
          <div className="hidden print:flex justify-end pt-16 pb-8 pr-16 break-inside-avoid">
            <div className="text-left print:text-black relative">
              <p className={headmasterSignature ? "mb-2" : "mb-24"}>Mengetahui,<br/>Kepala Sekolah</p>
              
              {headmasterSignature && (
                <div className="my-2 h-[80px] w-[160px] relative flex items-center justify-start">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img 
                    src={headmasterSignature} 
                    alt="Tanda Tangan Kepala Sekolah" 
                    className="max-h-full max-w-full object-contain mix-blend-multiply" 
                  />
                </div>
              )}
              <p className="font-bold underline">MUHLAS FAUZI, S.Pd., M.Pd</p>
              <p className="font-bold mt-1">NIP. 19770214 201001 1 013</p>
            </div>
          </div>

        </div>
      )}

      {/* Global Print Styles untuk A4 Portrait */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          @page {
            size: A4 portrait;
            margin: 2px 15mm 15mm 15mm;
          }
          body * {
            visibility: hidden;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #printable-area, #printable-area * {
            visibility: visible;
          }
          #printable-area {
            position: static;
            width: 100%;
            margin: 0;
            padding: 0;
          }
          aside, nav { display: none !important; }
          .break-inside-avoid {
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }
      `}} />
    </div>
  );
}
