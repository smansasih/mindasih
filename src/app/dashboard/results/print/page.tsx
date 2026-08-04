"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import { calculateStage1, Stage1Result, calculateStage2, Stage2Result, calculateStage3, Stage3Result, calculateCumulative, CumulativeResult } from "@/lib/scoring";
import dynamic from "next/dynamic";
import Link from "next/link";

const RadarChart = dynamic(() => import("recharts").then(mod => mod.RadarChart), { ssr: false });
const PolarGrid = dynamic(() => import("recharts").then(mod => mod.PolarGrid), { ssr: false });
const PolarAngleAxis = dynamic(() => import("recharts").then(mod => mod.PolarAngleAxis), { ssr: false });
const PolarRadiusAxis = dynamic(() => import("recharts").then(mod => mod.PolarRadiusAxis), { ssr: false });
const Radar = dynamic(() => import("recharts").then(mod => mod.Radar), { ssr: false });
const ResponsiveContainer = dynamic(() => import("recharts").then(mod => mod.ResponsiveContainer), { ssr: false });

type QuestionItem = {
  id: string;
  order_number: number;
  question_text: string;
};

type AnswerMap = Record<number, number>; // order_number -> score_value

function UserPrintResultsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramUserId = searchParams?.get("userId");

  const { profile, isStudent, isStaff, isHeadmaster, isSuperAdmin } = useProfile();
  const [loading, setLoading] = useState(true);
  const [appConfig, setAppConfig] = useState<any>(null);
  const [headmasterSignature, setHeadmasterSignature] = useState<string | null>(null);

  // Scoring Results
  const [stage1Result, setStage1Result] = useState<Stage1Result>(null);
  const [stage2Result, setStage2Result] = useState<Stage2Result | null>(null);
  const [stage3Result, setStage3Result] = useState<Stage3Result>(null);
  const [cumulativeResult, setCumulativeResult] = useState<CumulativeResult | null>(null);

  // Questions & User Answers
  const [stage1Questions, setStage1Questions] = useState<QuestionItem[]>([]);
  const [stage1Answers, setStage1Answers] = useState<AnswerMap>({});
  const [stage1OddCount, setStage1OddCount] = useState(0);
  const [stage1EvenCount, setStage1EvenCount] = useState(0);

  const [stage2Questions, setStage2Questions] = useState<QuestionItem[]>([]);
  const [stage2Answers, setStage2Answers] = useState<AnswerMap>({});

  const [stage3Questions, setStage3Questions] = useState<QuestionItem[]>([]);
  const [stage3Answers, setStage3Answers] = useState<AnswerMap>({});

  const [hasData, setHasData] = useState(false);
  const [fullProfile, setFullProfile] = useState<any>(null);

  const targetUserId = paramUserId || profile?.user_id;

  useEffect(() => {
    if (!targetUserId) return;

    async function loadAllData() {
      setLoading(true);
      try {
        // 1. Fetch Config, Signature & Fresh User Profile
        const [resConfig, resSig, resProfile] = await Promise.all([
          supabase.from("app_config").select("*").eq("id", 1).single(),
          supabase.from("app_settings").select("value").eq("key", "headmaster_signature").single(),
          supabase.from("profiles").select(`
            id,
            user_id,
            full_name,
            employee_number,
            student_number,
            class_name,
            positions!profiles_position_id_fkey (
              id,
              name
            ),
            profile_roles (
              role_id,
              roles (
                code,
                name
              )
            )
          `).eq("user_id", targetUserId).maybeSingle()
        ]);

        if (resConfig?.data) setAppConfig(resConfig.data);
        if (resSig?.data?.value?.base64) setHeadmasterSignature(resSig.data.value.base64);
        if (resProfile?.data) setFullProfile(resProfile.data);

        // 2. Determine target role
        let targetRole = "Guru";
        const firstRole = resProfile?.data?.profile_roles?.[0]?.roles as any;
        const roleCode = (Array.isArray(firstRole) ? firstRole[0]?.code : firstRole?.code) || "";
        const roleName = (Array.isArray(firstRole) ? firstRole[0]?.name : firstRole?.name) || "";

        if (roleCode === "STUDENT" || roleName === "Siswa" || (!paramUserId && isStudent)) targetRole = "Siswa";
        else if (roleCode === "STAFF" || roleName === "Tenaga Kependidikan" || roleName === "Tendik" || (!paramUserId && isStaff)) targetRole = "Tendik";

        // 3. Find active instrument
        const { data: instDataArr } = await supabase
          .from("instruments")
          .select("*")
          .eq("is_active", true)
          .eq("target_role", targetRole)
          .order("created_at", { ascending: true })
          .limit(1);

        const instData = instDataArr?.[0];
        if (!instData) {
          setLoading(false);
          return;
        }

        // 4. Fetch stages
        const { data: stagesData } = await supabase
          .from("instrument_stages")
          .select("*")
          .eq("instrument_id", instData.id);

        const stage1 = stagesData?.find(s => s.stage_number === 1);
        const stage2 = stagesData?.find(s => s.stage_number === 2);
        const stage3 = stagesData?.find(s => s.stage_number === 3);

        // 5. Fetch questions for all stages
        const stageIds = stagesData?.map(s => s.id) || [];
        const { data: questionsData } = await supabase
          .from("questions")
          .select("id, stage_id, order_number, question_text")
          .in("stage_id", stageIds)
          .order("order_number", { ascending: true });

        if (stage1 && questionsData) {
          setStage1Questions(questionsData.filter(q => q.stage_id === stage1.id));
        }
        if (stage2 && questionsData) {
          setStage2Questions(questionsData.filter(q => q.stage_id === stage2.id));
        }
        if (stage3 && questionsData) {
          setStage3Questions(questionsData.filter(q => q.stage_id === stage3.id));
        }

        // 6. Fetch user progress
        const { data: progress } = await supabase
          .from("user_instrument_progress")
          .select("*")
          .eq("instrument_id", instData.id)
          .eq("user_id", targetUserId || "")
          .maybeSingle();

        if (progress) {
          setHasData(true);

          // Fetch all responses
          const { data: responses } = await supabase
            .from("user_responses")
            .select("score_value, question_id, questions(order_number, stage_id)")
            .eq("progress_id", progress.id);

          if (responses) {
            let s1Res = null;
            let s2Res = null;
            let s3Res = null;

            // Map answers per stage
            if (stage1) {
              const s1Resp = responses.filter((r: any) => r.questions?.stage_id === stage1.id);
              const s1AnsMap: AnswerMap = {};
              let odd = 0, even = 0;

              const s1AnswersArray = s1Resp.map((r: any) => {
                const ord = r.questions.order_number;
                s1AnsMap[ord] = r.score_value;
                if (r.score_value === 1) {
                  if (ord % 2 !== 0) odd++;
                  else even++;
                }
                return { order_number: ord, score_value: r.score_value };
              });

              setStage1Answers(s1AnsMap);
              setStage1OddCount(odd);
              setStage1EvenCount(even);
              s1Res = calculateStage1(s1AnswersArray);
              setStage1Result(s1Res);
            }

            if (stage2) {
              const s2Resp = responses.filter((r: any) => r.questions?.stage_id === stage2.id);
              const s2AnsMap: AnswerMap = {};

              const s2AnswersArray = s2Resp.map((r: any) => {
                const ord = r.questions.order_number;
                s2AnsMap[ord] = r.score_value;
                return { order_number: ord, score_value: r.score_value };
              });

              setStage2Answers(s2AnsMap);
              s2Res = calculateStage2(s2AnswersArray);
              setStage2Result(s2Res);
            }

            if (stage3) {
              const s3Resp = responses.filter((r: any) => r.questions?.stage_id === stage3.id);
              const s3AnsMap: AnswerMap = {};

              const s3AnswersArray = s3Resp.map((r: any) => {
                const ord = r.questions.order_number;
                s3AnsMap[ord] = r.score_value;
                return { order_number: ord, score_value: r.score_value };
              });

              setStage3Answers(s3AnsMap);
              s3Res = calculateStage3(s3AnswersArray);
              setStage3Result(s3Res);
            }

            // Cumulative
            if (progress.is_completed || s2Res) {
              const firstRoleObj = (profile as any)?.profile_roles?.[0]?.roles;
              const primaryRole = (Array.isArray(firstRoleObj) ? firstRoleObj[0]?.name : firstRoleObj?.name) || "";
              setCumulativeResult(calculateCumulative(s1Res, s2Res, s3Res, primaryRole));
            }
          }
        }
      } catch (err) {
        console.error("Gagal memuat data cetak hasil:", err);
      } finally {
        setLoading(false);
      }
    }

    loadAllData();
  }, [profile, isStudent, isStaff]);

  const p = fullProfile || (profile as any);
  const nipOrNis = p?.employee_number || p?.student_number || "-";
  const posObj = Array.isArray(p?.positions) ? p?.positions[0] : p?.positions;
  const positionOrClass = posObj?.name || p?.class_name || "-";

  const userName = p?.full_name || profile?.full_name || "Pengguna";
  const printFileName = `${userName}_pola pikir`;

  useEffect(() => {
    if (userName && typeof document !== "undefined") {
      document.title = printFileName;
    }
  }, [userName, printFileName]);

  const handlePrint = () => {
    if (typeof document !== "undefined") {
      document.title = printFileName;
    }
    window.print();
  };

  if (!profile) return null;

  if (loading) {
    return (
      <div className="flex justify-center items-center py-24">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 print:pb-0">
      
      {/* Header Print Control (Hidden in Print) */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 print:hidden">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <svg className="w-6 h-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            Cetak Dokumen Hasil Pemetaan Pola Pikir
          </h1>
          <p className="text-xs text-slate-500">Format resmi gabungan Paket 10 Soal, Paket 20 Soal, Grafik 8 Dimensi, dan Paket Alternatif.</p>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => {
              if (isHeadmaster) {
                router.push("/dashboard/headmaster/reports");
              } else if (isSuperAdmin) {
                router.push("/dashboard/admin/users");
              } else {
                router.push("/dashboard/results");
              }
            }}
            className="px-4 py-2 text-sm font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            Kembali
          </button>
          <button
            onClick={handlePrint}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-md transition flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            <span>Cetak PDF</span>
          </button>
        </div>
      </div>

      {!hasData ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <p className="text-slate-500 font-medium">Anda belum menginputkan instrumen. Silakan isi instrumen terlebih dahulu.</p>
        </div>
      ) : (
        /* PRINTABLE AREA */
        <div className="bg-white dark:bg-slate-900 print:bg-white text-slate-900 print:text-black p-8 print:p-0 rounded-2xl shadow-sm print:shadow-none border border-slate-200 dark:border-slate-800 print:border-none space-y-5 print:space-y-3" id="printable-area">
          
          {/* KOP SURAT */}
          <div className="flex flex-col items-center justify-center border-b-[3px] border-black pb-2 relative">
            {appConfig?.school_logo_url && (
              <div className="absolute left-0 top-0 bottom-1 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={appConfig.school_logo_url} alt="Logo Sekolah" className="h-14 print:h-12 w-auto object-contain" />
              </div>
            )}
            <h1 className="text-xs print:text-[10px] font-bold uppercase tracking-wider text-center">
              SISTEM PEMETAAN PROFIL POLA PIKIR (MINDASIH)
            </h1>
            <h2 className="text-xl print:text-base font-black uppercase text-center mt-0.5">
              {appConfig?.school_name || "SMA NEGERI 1 SUMBERASIH"}
            </h2>
            <p className="text-xs print:text-[9.5px] text-center mt-0.5">Jl. Raya Probolinggo - Surabaya KM. 08</p>
          </div>

          {/* DOKUMEN HEADER & IDENTITAS */}
          <div className="text-center my-2 print:my-1.5">
            <h2 className="text-lg print:text-sm font-black uppercase tracking-wide underline">
              DOKUMEN HASIL PEMETAAN PROFIL POLA PIKIR INDIVIDU
            </h2>
          </div>

          <table className="w-full text-xs print:text-[10px] border border-black border-collapse">
            <tbody>
              <tr className="border-b border-black">
                <td className="p-2 print:p-1 font-bold bg-slate-100 print:bg-slate-100 w-1/4 border-r border-black">Nama Lengkap</td>
                <td className="p-2 print:p-1 font-bold">{profile.full_name}</td>
              </tr>
              <tr className="border-b border-black">
                <td className="p-2 print:p-1 font-bold bg-slate-100 print:bg-slate-100 border-r border-black">{isStudent ? "NIS" : "NIP"}</td>
                <td className="p-2 print:p-1 font-medium">{nipOrNis}</td>
              </tr>
              <tr>
                <td className="p-2 print:p-1 font-bold bg-slate-100 print:bg-slate-100 border-r border-black">{isStudent ? "Kelas" : "Jabatan"}</td>
                <td className="p-2 print:p-1 font-medium">{positionOrClass}</td>
              </tr>
            </tbody>
          </table>

          {/* ========================================================= */}
          {/* FORMAT 1: TAHAP 1 (PAKET 10 SOAL) */}
          {/* ========================================================= */}
          <div className="space-y-2">
            <div className="bg-slate-100 print:bg-slate-200 p-1.5 print:p-1 border border-black font-bold text-xs print:text-[10.5px]">
              Hasil Pemetaan Pola Pikir Tahap 1
            </div>

            <table className="w-full text-left border-collapse border border-black text-xs print:text-[9.5px]">
              <thead>
                <tr className="bg-slate-50 print:bg-slate-100 border-b border-black text-center font-bold">
                  <th className="p-1 border-r border-black w-6">No.</th>
                  <th className="p-1 border-r border-black">Pernyataan</th>
                  <th className="p-1 border-r border-black w-14">Setuju</th>
                  <th className="p-1 w-16">Tidak Setuju</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black">
                {stage1Questions.map((q) => {
                  const ans = stage1Answers[q.order_number];
                  const isSetuju = ans === 1;
                  const isTidakSetuju = ans === 0;

                  return (
                    <tr key={q.id} className="border-b border-black">
                      <td className="p-0.5 text-center border-r border-black font-bold">{q.order_number}.</td>
                      <td className="p-0.5 border-r border-black">{q.question_text}</td>
                      <td className="p-0.5 text-center border-r border-black font-black text-xs">{isSetuju ? "✓" : ""}</td>
                      <td className="p-0.5 text-center font-black text-xs">{isTidakSetuju ? "✓" : ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Hasil Indikasi Tahap 1 */}
            <div className="border border-black p-2 print:p-1.5 text-xs print:text-[10px] bg-slate-50/50 print:bg-transparent">
              <div className="flex flex-wrap justify-between items-center font-bold">
                <span>Skor Setuju Ganjil (A): <span className="underline">{stage1OddCount}</span> | Skor Setuju Genap (B): <span className="underline">{stage1EvenCount}</span></span>
                <span>
                  Hasil Indikasi Tahap 1:{" "}
                  <span className="font-black underline uppercase">
                    {stage1Result === "PPT" ? "Fixed Mindset" : stage1Result === "PPB" ? "Growth Mindset" : "Campuran"}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* FORMAT 2: TAHAP 2 (PAKET 20 SOAL) */}
          {/* ========================================================= */}
          <div className="space-y-2">
            <div className="bg-slate-100 print:bg-slate-200 p-1.5 print:p-1 border border-black font-bold text-xs print:text-[10.5px]">
              Hasil Pemetaan Pola Pikir Tahap 2
            </div>

            <table className="w-full text-left border-collapse border border-black text-xs print:text-[8.5px]">
              <thead>
                <tr className="bg-slate-50 print:bg-slate-100 border-b border-black text-center font-bold">
                  <th className="p-0.5 border-r border-black w-5">No.</th>
                  <th className="p-0.5 border-r border-black">Pernyataan</th>
                  <th className="p-0.5 border-r border-black w-12">Sangat Setuju</th>
                  <th className="p-0.5 border-r border-black w-12">Setuju</th>
                  <th className="p-0.5 border-r border-black w-12">Tidak Setuju</th>
                  <th className="p-0.5 w-12">Sangat Tidak Setuju</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black">
                {stage2Questions.map((q) => {
                  const score = stage2Answers[q.order_number];

                  return (
                    <tr key={q.id} className="border-b border-black">
                      <td className="p-0.5 text-center border-r border-black font-bold">{q.order_number}.</td>
                      <td className="p-0.5 border-r border-black">{q.question_text}</td>
                      <td className="p-0.5 text-center border-r border-black font-bold">{score === 3 ? "✓" : ""}</td>
                      <td className="p-0.5 text-center border-r border-black font-bold">{score === 2 ? "✓" : ""}</td>
                      <td className="p-0.5 text-center border-r border-black font-bold">{score === 1 ? "✓" : ""}</td>
                      <td className="p-0.5 text-center font-bold">{score === 0 ? "✓" : ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Kategori Mindset Tahap 2 */}
            <div className="border border-black p-2 print:p-1.5 text-xs print:text-[9.5px] space-y-1 bg-slate-50/50 print:bg-transparent">
              <div className="flex justify-between items-center border-b border-black pb-1 font-bold">
                <span>Total Skor Tahap 2: <span className="text-sm print:text-xs">{stage2Result?.totalScore || 0} / 60</span></span>
                <span>Kategori Profil: <span className="font-black text-xs uppercase underline">{stage2Result?.categoryName || "-"}</span></span>
              </div>

              <div className="space-y-0.5">
                <p className="font-bold underline">Tabel Acuan Kategori Mindset:</p>
                <table className="w-full text-center border border-black border-collapse text-xs print:text-[8.5px]">
                  <thead>
                    <tr className="bg-slate-100 border-b border-black font-bold">
                      <th className="p-0.5 border-r border-black">Kategori Mindset</th>
                      <th className="p-0.5 border-r border-black">Fixed Mindset (F)</th>
                      <th className="p-0.5 border-r border-black">Fixed Growth Mindset (FG)</th>
                      <th className="p-0.5 border-r border-black">Growth Fixed Mindset (GF)</th>
                      <th className="p-0.5">Growth Mindset (G)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="p-0.5 font-bold border-r border-black bg-slate-50">Rentang Skor</td>
                      <td className={`p-0.5 border-r border-black ${stage2Result?.category === "F" ? "font-black bg-slate-200" : ""}`}>0 - 20</td>
                      <td className={`p-0.5 border-r border-black ${stage2Result?.category === "FG" ? "font-black bg-slate-200" : ""}`}>21 - 33</td>
                      <td className={`p-0.5 border-r border-black ${stage2Result?.category === "GF" ? "font-black bg-slate-200" : ""}`}>34 - 44</td>
                      <td className={`p-0.5 ${stage2Result?.category === "G" ? "font-black bg-slate-200" : ""}`}>45 - 60</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* FORMAT 3: ALTERNATIF INSTRUMEN TAHAP 3 (8 SOAL) */}
          {/* ========================================================= */}
          <div className="space-y-2">
            <div className="bg-slate-100 print:bg-slate-200 p-1.5 print:p-1 border border-black font-bold text-xs print:text-[10.5px]">
              Hasil Pemetaan Pola Pikir Alternatif Tahap 3
            </div>

            <table className="w-full text-left border-collapse border border-black text-xs print:text-[9.5px]">
              <thead>
                <tr className="bg-slate-50 print:bg-slate-100 border-b border-black text-center font-bold">
                  <th className="p-1 border-r border-black w-6">No.</th>
                  <th className="p-1 border-r border-black">Pernyataan</th>
                  <th className="p-1 border-r border-black w-14">Setuju</th>
                  <th className="p-1 w-16">Tidak Setuju</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black">
                {stage3Questions.map((q) => {
                  const ans = stage3Answers[q.order_number];

                  return (
                    <tr key={q.id} className="border-b border-black">
                      <td className="p-0.5 text-center border-r border-black font-bold">{q.order_number}.</td>
                      <td className="p-0.5 border-r border-black">{q.question_text}</td>
                      <td className="p-0.5 text-center border-r border-black font-bold">{ans === 1 ? "✓" : ""}</td>
                      <td className="p-0.5 text-center font-bold">{ans === 0 ? "✓" : ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="border border-black p-2 print:p-1.5 text-xs print:text-[10px] font-bold bg-slate-50/50 print:bg-transparent flex justify-between items-center">
              <span>Hasil Kuesioner Akhir (Tahap 3):</span>
              <span className="font-black uppercase underline">
                {stage3Result === "PPT" ? "Fixed Mindset" : stage3Result === "PPB" ? "Growth Mindset" : "Campuran"}
              </span>
            </div>
          </div>

          {/* ========================================================= */}
          {/* FORMAT 4: PROFIL 8 DIMENSI RADAR CHART */}
          {/* ========================================================= */}
          {stage2Result && (
            <div className="space-y-1.5">
              <div className="bg-slate-100 print:bg-slate-200 p-1.5 print:p-1 border border-black font-bold text-xs print:text-[10.5px]">
                Hasil Pemetaan Pola Pikir Dimensi Profil Pembelajaran Mendalam
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-2 items-center border border-black p-2 print:p-1.5">
                <div className="h-[180px] print:h-[150px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="45%" data={stage2Result.radarData}>
                      <PolarGrid stroke="#64748b" />
                      <PolarAngleAxis dataKey="shortSubject" tick={{ fill: '#000', fontSize: 8, fontWeight: 'bold' }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar name="Skor Dimensi" dataKey="A" stroke="#000" fill="#4f46e5" fillOpacity={0.4} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-0.5">
                  <h4 className="font-bold text-xs print:text-[9px] uppercase border-b border-black pb-0.5">Skor Rincian per Dimensi:</h4>
                  <table className="w-full text-xs print:text-[8.5px] border border-black border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-black font-bold">
                        <th className="p-0.5 text-left border-r border-black">Dimensi</th>
                        <th className="p-0.5 text-center w-12">Skor (%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black">
                      {stage2Result.radarData.map((d: any) => (
                        <tr key={d.subject}>
                          <td className="p-0.5 border-r border-black font-medium">{d.subject}</td>
                          <td className="p-0.5 text-center font-bold">{d.A}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* FORMAT 5: KESIMPULAN POLA PIKIR */}
          {/* ========================================================= */}
          {cumulativeResult && (
            <div className="border border-black p-2 text-xs print:text-[9px] space-y-0.5 bg-slate-50/50 print:bg-transparent">
              <h3 className="font-black text-xs print:text-[9.5px] uppercase border-b border-black pb-0.5">
                KESIMPULAN POLA PIKIR
              </h3>
              <p className="font-black text-xs print:text-[10px] text-indigo-900 print:text-black">
                {cumulativeResult.finalMindset}
              </p>
              <p className="text-justify leading-snug text-slate-800 print:text-black">
                {cumulativeResult.scientificData}
              </p>
              {cumulativeResult.strongestDimensions && cumulativeResult.weakestDimensions && (
                <div className="pt-1 mt-1 border-t border-black grid grid-cols-2 gap-2 text-[8.5px]">
                  <div>
                    <p className="font-bold">💪 Kekuatan Utama:</p>
                    <p>{cumulativeResult.strongestDimensions.map((d: any) => `${d.name} (${d.score}%)`).join(", ")}</p>
                  </div>
                  <div>
                    <p className="font-bold">🎯 Area Pengembangan Prioritas:</p>
                    <p>{cumulativeResult.weakestDimensions.map((d: any) => `${d.name} (${d.score}%)`).join(", ")}</p>
                  </div>
                </div>
              )}
              {cumulativeResult.recommendations && cumulativeResult.recommendations.length > 0 && (
                <div className="pt-1 mt-1 border-t border-black">
                  <p className="font-bold print:text-[9px]">Rekomendasi Tindak Lanjut:</p>
                  <ol className="list-decimal list-inside space-y-0.5 print:text-[8.5px]">
                    {cumulativeResult.recommendations.map((rec, idx) => (
                      <li key={idx}>{rec}</li>
                    ))}
                  </ol>
                </div>
              )}

            </div>

          )}

          {/* ========================================================= */}
          {/* FOOTER TANDA TANGAN KEPALA SEKOLAH */}
          {/* ========================================================= */}
          <div className="flex justify-end pt-1 pr-4">
            <div className="text-left text-xs print:text-[9.5px]">
              <p className="mb-0.5">Sumberasih, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <p className={headmasterSignature ? "mb-0.5 font-bold" : "mb-10 font-bold"}>Mengetahui,<br/>Kepala Sekolah</p>
              
              {headmasterSignature && (
                <div className="my-0.5 h-[45px] w-[100px] relative flex items-center justify-start">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img 
                    src={headmasterSignature} 
                    alt="Tanda Tangan Kepala Sekolah" 
                    className="max-h-full max-w-full object-contain mix-blend-multiply" 
                  />
                </div>
              )}
              
              <p className="font-bold underline">MUHLAS FAUZI, S.Pd., M.Pd</p>
              <p className="font-bold">NIP. 19770214 201001 1 013</p>
            </div>
          </div>

        </div>
      )}

      {/* Global Print Styles untuk A4 Portrait */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm 12mm 12mm 12mm;
          }
          body * {
            visibility: hidden;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #printable-area, #printable-area * {
            visibility: visible;
            word-break: break-word;
            overflow: visible !important;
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

export default function UserPrintResultsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center items-center py-24">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600"></div>
        </div>
      }
    >
      <UserPrintResultsContent />
    </Suspense>
  );
}
