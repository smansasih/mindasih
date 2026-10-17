"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useProfile } from "@/providers/ProfileProvider";
import { useRouter } from "next/navigation";
import {
  TEACHER_14_CORE_COMPETENCIES,
  TeacherSelfReflectionRecord,
} from "@/types/peer-observation-and-reflection";
import {
  OFFICIAL_TEACHERS_REFERENCE,
  OfficialTeacherReference,
} from "@/types/teacher-administration-supervision";
import { generateTeacherSelfReflectionRecord } from "@/lib/peer-reflection-generator";
import { supabase } from "@/lib/supabase";
import TeacherSelfReflectionPrintDocument from "@/components/instruments/TeacherSelfReflectionPrintDocument";

export default function TeacherSelfReflectionPage() {
  const { profile } = useProfile();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [appConfig, setAppConfig] = useState<any>(null);
  const [teachers, setTeachers] = useState<OfficialTeacherReference[]>(OFFICIAL_TEACHERS_REFERENCE);

  // Active reflection record
  const [activeRecord, setActiveRecord] = useState<TeacherSelfReflectionRecord | null>(null);

  // UI States
  const [showPrint, setShowPrint] = useState(false);
  const [alertMsg, setAlertMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Teacher Info
  const currentTeacherName = profile?.full_name || "Sri Yunati, S.Pd";
  const currentTeacherNip = profile?.employee_number || "197601012007012043";

  const matchedTeacherRef = useMemo(() => {
    const norm = currentTeacherName.toLowerCase().trim();
    return (
      teachers.find((t) => t.full_name.toLowerCase().trim().includes(norm)) ||
      teachers[0]
    );
  }, [teachers, currentTeacherName]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [resData, configRes] = await Promise.all([
        fetch(`/api/headmaster/peer-observation-reflection?action=reflections&teacher_name=${encodeURIComponent(currentTeacherName)}`).then((r) => r.json()),
        supabase.from("app_config").select("*").eq("id", 1).maybeSingle(),
      ]);

      if (configRes.data) setAppConfig(configRes.data);
      if (resData.teachers?.length) setTeachers(resData.teachers);

      const existing = resData.data?.[0];
      if (existing) {
        setActiveRecord(existing);
      } else {
        const initial = generateTeacherSelfReflectionRecord(
          matchedTeacherRef,
          configRes.data?.school_name || "SMA NEGERI 1 SUMBERASIH",
          "2026-07-28"
        );
        setActiveRecord(initial);
      }
    } catch (err) {
      console.error("Failed to load reflection data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentTeacherName]);

  const showAlert = (type: "success" | "error", text: string) => {
    setAlertMsg({ type, text });
    setTimeout(() => setAlertMsg(null), 5000);
  };

  const handleSaveReflection = async () => {
    if (!activeRecord) return;
    try {
      setSubmitting(true);
      const res = await fetch("/api/headmaster/peer-observation-reflection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_reflection",
          record: {
            ...activeRecord,
            status: "submitted",
            submitted_at: new Date().toISOString(),
          },
        }),
      }).then((r) => r.json());

      if (res.success) {
        showAlert("success", "Laporan refleksi diri berhasil disimpan & terkirim ke Kepala Sekolah!");
        await loadData();
      } else {
        showAlert("error", res.message || "Gagal menyimpan refleksi");
      }
    } catch (err: any) {
      showAlert("error", err.message || "Terjadi kesalahan koneksi");
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplySmartRecommendation = () => {
    const generated = generateTeacherSelfReflectionRecord(
      matchedTeacherRef,
      appConfig?.school_name || "SMA NEGERI 1 SUMBERASIH",
      activeRecord?.execution_date || "2026-07-28"
    );
    setActiveRecord(generated);
    showAlert("success", "Rekomendasi telaah refleksi diri pedagogis berhasil dimuat!");
  };

  if (loading || !activeRecord) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-teal-600 border-t-transparent"></div>
          <p className="text-sm font-semibold text-slate-600">Memuat Dokumen Refleksi Diri Guru...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-6 pb-20 print:p-0 print:m-0">
      {/* PRINT MODAL PREVIEW */}
      {showPrint && activeRecord && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 p-4 backdrop-blur-sm print:static print:p-0 print:bg-white print:overflow-visible">
          <div className="relative mx-auto my-6 max-w-4xl rounded-2xl bg-white p-6 shadow-2xl print:my-0 print:max-w-none print:p-0 print:shadow-none print:border-none">
            <div className="mb-4 flex items-center justify-between border-b pb-4 print:hidden">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Cetak Dokumen Refleksi Diri Guru
                </h3>
                <p className="text-xs text-slate-500">
                  Kop Surat Resmi &bull; Evaluasi 14 Kompetensi Inti &amp; Pengesahan Kepala Sekolah
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 shadow-md shadow-teal-600/20"
                >
                  Cetak / Save as PDF
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrint(false)}
                  className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200"
                >
                  Tutup
                </button>
              </div>
            </div>

            <div id="teacher-self-ref-printable-area" className="w-full">
              <TeacherSelfReflectionPrintDocument record={activeRecord} appConfig={appConfig} />
            </div>
          </div>
        </div>
      )}

      {/* DASHBOARD CONTENT (COMPLETELY HIDDEN ON PRINT) */}
      <div className={showPrint ? "print:hidden" : "space-y-6"}>
        {/* HEADER SECTION */}
        <div className="rounded-3xl border border-slate-200/80 bg-gradient-to-br from-teal-950 via-teal-900 to-slate-900 p-6 sm:p-8 text-white shadow-xl">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-200 backdrop-blur-md">
              <span>💡</span>
              <span>Instrumen Guru &bull; Evaluasi Diri 14 Kompetensi Inti</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Refleksi Diri Guru
            </h1>
            <p className="text-sm text-teal-100/80 max-w-2xl leading-relaxed">
              Instrumen evaluasi diri pendidik meliputi 14 Kompetensi Inti (Pedagogik, Kepribadian, Sosial, dan Profesional) serta program Pengembangan Keprofesian Berkelanjutan (PKB).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleApplySmartRecommendation}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-300 transition shadow-lg shadow-amber-400/20"
            >
              <span>🌟 Rekomendasi Cerdas</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPrint(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md hover:bg-white/20 transition border border-white/20 shadow-sm"
            >
              <span>🖨️ Cetak / Save As PDF</span>
            </button>
          </div>
        </div>

        {alertMsg && (
          <div
            className={`mt-4 rounded-xl p-3 text-xs font-bold transition flex items-center justify-between ${
              alertMsg.type === "success"
                ? "bg-emerald-500/20 text-emerald-200 border border-emerald-500/30"
                : "bg-rose-500/20 text-rose-200 border border-rose-500/30"
            }`}
          >
            <span>{alertMsg.text}</span>
            <button type="button" onClick={() => setAlertMsg(null)}>
              ✕
            </button>
          </div>
        )}
      </div>

      {/* IDENTITAS GURU BOX */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 border-b pb-2">
          Identitas Refleksi Pendidik
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="text-slate-400 font-semibold block mb-1">Nama Lengkap Guru</label>
            <div className="font-bold text-slate-900 dark:text-white">{activeRecord.teacher_name}</div>
            <div className="text-[10px] text-slate-500 font-mono">NIP. {activeRecord.teacher_nip || "-"}</div>
          </div>
          <div>
            <label className="text-slate-400 font-semibold block mb-1">Mata Pelajaran / Materi</label>
            <div className="font-bold text-slate-900 dark:text-white">{activeRecord.subject}</div>
          </div>
          <div>
            <label className="text-slate-400 font-semibold block mb-1">Satuan Pendidikan</label>
            <div className="font-bold text-slate-900 dark:text-white">{activeRecord.school_name}</div>
          </div>
          <div>
            <label className="text-slate-400 font-semibold block mb-1">Tanggal Pelaksanaan</label>
            <input
              type="date"
              value={activeRecord.execution_date}
              onChange={(e) =>
                setActiveRecord({
                  ...activeRecord,
                  execution_date: e.target.value,
                  execution_date_formatted: e.target.value,
                })
              }
              className="w-full rounded-xl border border-slate-200 p-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>
      </div>

      {/* BAGIAN I: 14 BUTIR KOMPETENSI INTI */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              I. Evaluasi Diri Terhadap 14 Kompetensi Inti
            </h3>
            <p className="text-xs text-slate-500">
              Uraikan evaluasi diri terkait implementasi kompetensi di ruang kelas dan satuan pendidikan.
            </p>
          </div>
          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700 dark:bg-teal-950/60 dark:text-teal-400">
            14 Butir Kompetensi
          </span>
        </div>

        <div className="space-y-4">
          {activeRecord.competencies.map((comp, idx) => (
            <div
              key={comp.item_no}
              className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800 bg-slate-50/50 hover:bg-slate-50 transition"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-teal-600 text-white font-bold text-xs">
                    {comp.item_no}
                  </span>
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">
                    {comp.competency}
                  </h4>
                </div>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300 w-fit">
                  {comp.domain}
                </span>
              </div>

              <textarea
                rows={2}
                value={comp.self_evaluation}
                onChange={(e) => {
                  const updated = [...activeRecord.competencies];
                  updated[idx].self_evaluation = e.target.value;
                  setActiveRecord({ ...activeRecord, competencies: updated });
                }}
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 font-medium leading-relaxed"
                placeholder="Tuliskan evaluasi diri terkait kompetensi ini..."
              />
            </div>
          ))}
        </div>
      </div>

      {/* BAGIAN II s/d V: PENGEMBANGAN MUTU & KARYA */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-5">
        <h3 className="text-sm font-black text-slate-900 dark:text-white border-b pb-2">
          II s/d V. Program Pengembangan Keprofesian Berkelanjutan (PKB) &amp; Karya Inovasi
        </h3>

        {/* Bagian II: Peningkatan 14 Kompetensi */}
        <div className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-800 bg-slate-50/40">
          <h4 className="font-bold text-xs uppercase text-teal-800 dark:text-teal-300">
            II. Pemenuhan dan Peningkatan 14 Kompetensi Inti
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                1. Usaha-usaha yang telah dilakukan:
              </label>
              <textarea
                rows={2}
                value={activeRecord.core_competency_development?.efforts || ""}
                onChange={(e) =>
                  setActiveRecord({
                    ...activeRecord,
                    core_competency_development: {
                      ...activeRecord.core_competency_development,
                      efforts: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border p-2 text-xs dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                2. Kendala yang dihadapi:
              </label>
              <textarea
                rows={2}
                value={activeRecord.core_competency_development?.challenges || ""}
                onChange={(e) =>
                  setActiveRecord({
                    ...activeRecord,
                    core_competency_development: {
                      ...activeRecord.core_competency_development,
                      challenges: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border p-2 text-xs dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                3. Keberhasilan yang dicapai:
              </label>
              <textarea
                rows={2}
                value={activeRecord.core_competency_development?.achievements || ""}
                onChange={(e) =>
                  setActiveRecord({
                    ...activeRecord,
                    core_competency_development: {
                      ...activeRecord.core_competency_development,
                      achievements: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border p-2 text-xs dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                4. Pengembangan yang masih dibutuhkan:
              </label>
              <textarea
                rows={2}
                value={activeRecord.core_competency_development?.future_needs || ""}
                onChange={(e) =>
                  setActiveRecord({
                    ...activeRecord,
                    core_competency_development: {
                      ...activeRecord.core_competency_development,
                      future_needs: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border p-2 text-xs dark:bg-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Bagian III: Publikasi Ilmiah */}
        <div className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-800 bg-slate-50/40">
          <h4 className="font-bold text-xs uppercase text-teal-800 dark:text-teal-300">
            III. Kompetensi Menghasilkan Publikasi Ilmiah
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                1. Usaha yang dilakukan:
              </label>
              <textarea
                rows={2}
                value={activeRecord.scientific_publication?.efforts || ""}
                onChange={(e) =>
                  setActiveRecord({
                    ...activeRecord,
                    scientific_publication: {
                      ...activeRecord.scientific_publication,
                      efforts: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border p-2 text-xs dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                2. Kendala yang dihadapi:
              </label>
              <textarea
                rows={2}
                value={activeRecord.scientific_publication?.challenges || ""}
                onChange={(e) =>
                  setActiveRecord({
                    ...activeRecord,
                    scientific_publication: {
                      ...activeRecord.scientific_publication,
                      challenges: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border p-2 text-xs dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                3. Keberhasilan yang dicapai:
              </label>
              <textarea
                rows={2}
                value={activeRecord.scientific_publication?.achievements || ""}
                onChange={(e) =>
                  setActiveRecord({
                    ...activeRecord,
                    scientific_publication: {
                      ...activeRecord.scientific_publication,
                      achievements: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border p-2 text-xs dark:bg-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Bagian IV: Karya Inovatif */}
        <div className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-800 bg-slate-50/40">
          <h4 className="font-bold text-xs uppercase text-teal-800 dark:text-teal-300">
            IV. Kompetensi Menghasilkan Karya Inovatif
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                1. Usaha yang dilakukan:
              </label>
              <textarea
                rows={2}
                value={activeRecord.innovative_work?.efforts || ""}
                onChange={(e) =>
                  setActiveRecord({
                    ...activeRecord,
                    innovative_work: {
                      ...activeRecord.innovative_work,
                      efforts: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border p-2 text-xs dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                2. Kendala yang dihadapi:
              </label>
              <textarea
                rows={2}
                value={activeRecord.innovative_work?.challenges || ""}
                onChange={(e) =>
                  setActiveRecord({
                    ...activeRecord,
                    innovative_work: {
                      ...activeRecord.innovative_work,
                      challenges: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border p-2 text-xs dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                3. Keberhasilan yang dicapai:
              </label>
              <textarea
                rows={2}
                value={activeRecord.innovative_work?.achievements || ""}
                onChange={(e) =>
                  setActiveRecord({
                    ...activeRecord,
                    innovative_work: {
                      ...activeRecord.innovative_work,
                      achievements: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border p-2 text-xs dark:bg-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Bagian V: Penunjang TIK / Bahasa */}
        <div className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-800 bg-slate-50/40">
          <h4 className="font-bold text-xs uppercase text-teal-800 dark:text-teal-300">
            V. Penunjang Pembelajaran Berkualitas (TIK, Bahasa Asing, dsb)
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                1. Usaha yang dilakukan:
              </label>
              <textarea
                rows={2}
                value={activeRecord.quality_learning_support?.efforts || ""}
                onChange={(e) =>
                  setActiveRecord({
                    ...activeRecord,
                    quality_learning_support: {
                      ...activeRecord.quality_learning_support,
                      efforts: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border p-2 text-xs dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                2. Kendala yang dihadapi:
              </label>
              <textarea
                rows={2}
                value={activeRecord.quality_learning_support?.challenges || ""}
                onChange={(e) =>
                  setActiveRecord({
                    ...activeRecord,
                    quality_learning_support: {
                      ...activeRecord.quality_learning_support,
                      challenges: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border p-2 text-xs dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                3. Keberhasilan yang dicapai:
              </label>
              <textarea
                rows={2}
                value={activeRecord.quality_learning_support?.achievements || ""}
                onChange={(e) =>
                  setActiveRecord({
                    ...activeRecord,
                    quality_learning_support: {
                      ...activeRecord.quality_learning_support,
                      achievements: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border p-2 text-xs dark:bg-slate-800"
              />
            </div>
          </div>
        </div>

        {/* FEEDBACK KEPALA SEKOLAH */}
        {activeRecord.headmaster_feedback && (
          <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-1">
            <p className="text-xs font-bold text-indigo-900 dark:text-indigo-300">
              Umpan Balik &amp; Validasi Kepala Sekolah:
            </p>
            <p className="text-xs italic text-indigo-800 dark:text-indigo-200 leading-relaxed">
              "{activeRecord.headmaster_feedback}"
            </p>
          </div>
        )}

        {/* SUBMIT BUTTON BAR */}
        <div className="pt-4 border-t flex items-center justify-between">
          <div className="text-xs text-slate-500">
            Setelah disimpan, dokumen akan otomatis masuk ke menu <strong>Observasi Sejawat dan Refleksi Guru</strong> di akun Kepala Sekolah.
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPrint(true)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition"
            >
              🖨️ Cetak Dokumen
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSaveReflection}
              className="rounded-xl bg-teal-600 px-6 py-2.5 text-xs font-black text-white hover:bg-teal-700 shadow-md shadow-teal-600/30 transition disabled:opacity-50"
            >
              {submitting ? "Menyimpan..." : "💾 Simpan & Kirim ke Kepala Sekolah"}
            </button>
          </div>
        </div>
      </div>
      </div>

      {/* Global Print Isolation Styles */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          @page {
            size: A4 portrait;
            margin: 12mm 15mm 15mm 15mm;
          }
          *, *::before, *::after {
            box-sizing: border-box !important;
          }
          html, body {
            background: white !important;
            color: black !important;
            overflow: visible !important;
            height: auto !important;
            min-height: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            position: static !important;
            font-family: 'Times New Roman', Times, serif !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body * {
            visibility: hidden;
          }
          #teacher-self-ref-printable-area, #teacher-self-ref-printable-area * {
            visibility: visible;
          }
          #teacher-self-ref-printable-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            background: white !important;
            color: black !important;
            display: block !important;
          }
          main, div {
            overflow: visible !important;
          }
          aside, nav, header, button {
            display: none !important;
          }
        }
      `,
        }}
      />
    </div>
  );
}
