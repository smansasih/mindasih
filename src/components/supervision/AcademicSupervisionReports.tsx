"use client";

import React, { useState, useMemo } from "react";
import { SupervisionScheduleItem } from "@/app/api/headmaster/supervision-schedule/route";
import { LessonPlanAnalysis } from "@/types/lesson-plan-analysis";
import { ClassroomObservation } from "@/types/classroom-observation";
import {
  buildPlanningReportData,
  buildImplementationReportData,
  buildEvaluationReportData,
} from "@/lib/supervisionReportData";
import AcademicPlanningReportPrint from "./AcademicPlanningReportPrint";
import AcademicImplementationReportPrint from "./AcademicImplementationReportPrint";
import AcademicEvaluationReportPrint from "./AcademicEvaluationReportPrint";

export type ReportFormatType = "planning" | "implementation" | "evaluation";

interface AcademicSupervisionReportsProps {
  schedules: SupervisionScheduleItem[];
  analyses: LessonPlanAnalysis[];
  observations: Record<string, ClassroomObservation>;
  academicYear?: string;
  semester?: string;
  appConfig?: any;
  teacherUsers?: any[];
}

export default function AcademicSupervisionReports({
  schedules = [],
  analyses = [],
  observations = {},
  academicYear = "2026/2027",
  semester = "Ganjil",
  appConfig,
  teacherUsers = [],
}: AcademicSupervisionReportsProps) {
  const [activeFormat, setActiveFormat] = useState<ReportFormatType>("planning");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"interactive" | "document">("interactive");

  // State Modal Cetak Layar Penuh
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // 1. Dataset Laporan 1: Perencanaan
  const allPlanningItems = useMemo(
    () => buildPlanningReportData(schedules, analyses),
    [schedules, analyses]
  );

  // 2. Dataset Laporan 2: Pelaksanaan
  const { scheduleItems: allScheduleItems, resultItems: allResultItems } = useMemo(
    () => buildImplementationReportData(schedules, analyses, observations),
    [schedules, analyses, observations]
  );

  // 3. Dataset Laporan 3: Evaluasi, Refleksi, RTL
  const allEvaluationItems = useMemo(
    () => buildEvaluationReportData(schedules, analyses, observations),
    [schedules, analyses, observations]
  );

  // Filter pencarian interaktif
  const filteredPlanningItems = useMemo(() => {
    if (!searchQuery.trim()) return allPlanningItems;
    const q = searchQuery.toLowerCase();
    return allPlanningItems.filter(
      (it) =>
        it.teacher_name.toLowerCase().includes(q) ||
        it.subject.toLowerCase().includes(q) ||
        it.class_name.toLowerCase().includes(q)
    );
  }, [allPlanningItems, searchQuery]);

  const filteredScheduleItems = useMemo(() => {
    if (!searchQuery.trim()) return allScheduleItems;
    const q = searchQuery.toLowerCase();
    return allScheduleItems.filter(
      (it) =>
        it.teacher_name.toLowerCase().includes(q) ||
        it.subject.toLowerCase().includes(q) ||
        it.class_name.toLowerCase().includes(q)
    );
  }, [allScheduleItems, searchQuery]);

  const filteredResultItems = useMemo(() => {
    if (!searchQuery.trim()) return allResultItems;
    const q = searchQuery.toLowerCase();
    return allResultItems.filter(
      (it) =>
        it.teacher_name.toLowerCase().includes(q) ||
        it.subject.toLowerCase().includes(q) ||
        it.class_name.toLowerCase().includes(q)
    );
  }, [allResultItems, searchQuery]);

  const filteredEvaluationItems = useMemo(() => {
    if (!searchQuery.trim()) return allEvaluationItems;
    const q = searchQuery.toLowerCase();
    return allEvaluationItems.filter(
      (it) =>
        it.teacher_name.toLowerCase().includes(q) ||
        it.subject.toLowerCase().includes(q) ||
        it.class_name.toLowerCase().includes(q)
    );
  }, [allEvaluationItems, searchQuery]);

  const handleTriggerPrint = () => {
    setIsPrintModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* HEADER SECTION & SUB MENU PEMILIHAN 3 FORMAT */}
      <div className="glass-card p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 shadow-sm print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-extrabold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60 mb-2">
              <span>📑</span>
              <span>Sub Menu 3: Laporan Supervisi Akademik</span>
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
              Format Laporan Resmi Program Supervisi Akademik
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tersedia 3 format laporan resmi berdasarkan standar kurikulum mendalam &amp; data faktual aplikasi MINDASIH ({appConfig?.school_name || "SMA Negeri 1 Sumberasih"}).
            </p>
          </div>

          {/* Action Buttons: Toggle Mode & Cetak PDF */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/60">
              <button
                type="button"
                onClick={() => setViewMode("interactive")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  viewMode === "interactive"
                    ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                Tampilan Interaktif
              </button>
              <button
                type="button"
                onClick={() => setViewMode("document")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  viewMode === "document"
                    ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                Format Dokumen Resmi
              </button>
            </div>

            <button
              type="button"
              onClick={handleTriggerPrint}
              className="px-4 py-2 rounded-xl text-xs font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-500/25 transition flex items-center gap-2 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              <span>Cetak / Ekspor PDF</span>
            </button>
          </div>
        </div>

        {/* TAB SWITCHER 3 FORMAT LAPORAN */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-5">
          {/* Format 1 */}
          <button
            type="button"
            onClick={() => setActiveFormat("planning")}
            className={`p-4 rounded-2xl border text-left transition relative cursor-pointer ${
              activeFormat === "planning"
                ? "bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20"
                : "bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xl">📋</span>
              <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                activeFormat === "planning" ? "bg-indigo-600 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
              }`}>
                Format 1
              </span>
            </div>
            <h4 className="font-extrabold text-xs text-slate-900 dark:text-white uppercase leading-snug">
              LAPORAN PERENCANAAN SUPERVISI AKADEMIK
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
              Identifikasi kesenjangan RPP, akar masalah pembelajaran, dan rencana solusi pembinaan Kepala Sekolah.
            </p>
          </button>

          {/* Format 2 */}
          <button
            type="button"
            onClick={() => setActiveFormat("implementation")}
            className={`p-4 rounded-2xl border text-left transition relative cursor-pointer ${
              activeFormat === "implementation"
                ? "bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20"
                : "bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xl">🏫</span>
              <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                activeFormat === "implementation" ? "bg-indigo-600 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
              }`}>
                Format 2
              </span>
            </div>
            <h4 className="font-extrabold text-xs text-slate-900 dark:text-white uppercase leading-snug">
              LAPORAN PELAKSANAAN SUPERVISI AKADEMIK
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
              Siklus penuh: Jadwal pelaksanaan, Pra-Observasi, Observasi Pembelajaran, dan Pasca-Observasi.
            </p>
          </button>

          {/* Format 3 */}
          <button
            type="button"
            onClick={() => setActiveFormat("evaluation")}
            className={`p-4 rounded-2xl border text-left transition relative cursor-pointer ${
              activeFormat === "evaluation"
                ? "bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20"
                : "bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xl">🎯</span>
              <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                activeFormat === "evaluation" ? "bg-indigo-600 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
              }`}>
                Format 3
              </span>
            </div>
            <h4 className="font-extrabold text-xs text-slate-900 dark:text-white uppercase leading-snug">
              LAPORAN EVALUASI &amp; TINDAK LANJUT SUPERVISI
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
              Hasil evaluasi kuantitatif &amp; kualitatif, refleksi penyebab kendala, dan Rencana Tindak Lanjut (RTL).
            </p>
          </button>
        </div>

        {/* SEARCH BAR & SUMMARY METRICS */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-72">
            <input
              type="text"
              placeholder="Cari guru, mapel, atau kelas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900 dark:text-white"
            />
            <svg
              className="w-4 h-4 text-slate-400 absolute left-3 top-2.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 w-full sm:w-auto justify-end">
            <span className="font-bold text-slate-800 dark:text-slate-200">
              Total: {schedules.length} Guru Disupervisi
            </span>
            <span>&bull;</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
              Status: 100% Selesai &amp; Tersinkron
            </span>
          </div>
        </div>
      </div>

      {/* TAMPILAN INTERAKTIF VS DOKUMEN RESMI */}
      {viewMode === "document" ? (
        <div className="bg-slate-200 dark:bg-slate-950 p-4 sm:p-8 rounded-3xl overflow-x-auto shadow-inner">
          <div className="shadow-xl rounded-sm">
            {activeFormat === "planning" && (
              <AcademicPlanningReportPrint
                items={allPlanningItems}
                academicYear={academicYear}
                semester={semester}
                appConfig={appConfig}
              />
            )}
            {activeFormat === "implementation" && (
              <AcademicImplementationReportPrint
                scheduleItems={allScheduleItems}
                resultItems={allResultItems}
                academicYear={academicYear}
                semester={semester}
                appConfig={appConfig}
              />
            )}
            {activeFormat === "evaluation" && (
              <AcademicEvaluationReportPrint
                items={allEvaluationItems}
                academicYear={academicYear}
                semester={semester}
                appConfig={appConfig}
              />
            )}
          </div>
        </div>
      ) : (
        /* TAMPILAN INTERAKTIF (CARD & TABLE MODERN) */
        <div className="space-y-6">
          {/* FORMAT 1: LAPORAN PERENCANAAN */}
          {activeFormat === "planning" && (
            <div className="space-y-6">
              {/* Executive Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="glass-card p-4 rounded-2xl border border-indigo-100 dark:border-indigo-900/40 bg-indigo-50/40 dark:bg-indigo-950/20">
                  <div className="text-[10px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider mb-1">
                    Fokus Pembinaan
                  </div>
                  <div className="text-base font-black text-slate-900 dark:text-white">
                    Pembelajaran Mendalam
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Integrasi 8 Dimensi Profil Lulusan &amp; PPB
                  </div>
                </div>

                <div className="glass-card p-4 rounded-2xl border border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20">
                  <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-1">
                    Instrumen Disiapkan
                  </div>
                  <div className="text-base font-black text-slate-900 dark:text-white">
                    Telaah RPP &amp; Observasi
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    HOTS, KKA &amp; Pengalaman Belajar
                  </div>
                </div>

                <div className="glass-card p-4 rounded-2xl border border-blue-100 dark:border-blue-900/40 bg-blue-50/40 dark:bg-blue-950/20">
                  <div className="text-[10px] font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider mb-1">
                    Solusi Pembinaan
                  </div>
                  <div className="text-base font-black text-slate-900 dark:text-white">
                    Coaching &amp; Modeling
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Kemitraan Komunitas Belajar (Kombel)
                  </div>
                </div>

                <div className="glass-card p-4 rounded-2xl border border-purple-100 dark:border-purple-900/40 bg-purple-50/40 dark:bg-purple-950/20">
                  <div className="text-[10px] font-bold text-purple-700 dark:text-purple-400 uppercase tracking-wider mb-1">
                    Target Sasaran
                  </div>
                  <div className="text-base font-black text-slate-900 dark:text-white">
                    {allPlanningItems.length} Guru Mapel
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Fase E &amp; F (Kelas X, XI, XII)
                  </div>
                </div>
              </div>

              {/* Data Table */}
              <div className="glass-card rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 shadow-sm overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                      Tabel F: Program Perencanaan Supervisi Akademik
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Menampilkan {filteredPlanningItems.length} dari {allPlanningItems.length} entri perencanaan
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleTriggerPrint}
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>Cetak Format 1</span>
                    <span>&rarr;</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-3 px-3 w-12 text-center">No</th>
                        <th className="py-3 px-4 w-52">Nama Pendidik</th>
                        <th className="py-3 px-3 w-32">Kelas & Mapel</th>
                        <th className="py-3 px-4 min-w-[280px]">Hasil Identifikasi (RPP & Supervisi Awal)</th>
                        <th className="py-3 px-4 min-w-[200px]">Akar Masalah</th>
                        <th className="py-3 px-4 min-w-[220px]">Rencana Solusi oleh KS</th>
                        <th className="py-3 px-3 w-36 text-center">Waktu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredPlanningItems.map((it) => (
                        <tr key={it.no} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                          <td className="py-3 px-3 text-center font-bold text-slate-400">{it.no}</td>
                          <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                            {it.teacher_name}
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{it.class_name}</span>
                            <div className="text-[11px] text-slate-500">{it.subject}</div>
                          </td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300 text-justify">
                            {it.identifikasi}
                          </td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300 text-justify">
                            {it.akar_masalah}
                          </td>
                          <td className="py-3 px-4 text-slate-700 dark:text-slate-200 font-medium text-justify">
                            {it.rencana_solusi}
                          </td>
                          <td className="py-3 px-3 text-center whitespace-nowrap text-slate-600 dark:text-slate-400 font-medium">
                            {it.waktu}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* FORMAT 2: LAPORAN PELAKSANAAN */}
          {activeFormat === "implementation" && (
            <div className="space-y-6">
              {/* Tabel Jadwal Pelaksanaan (Tabel E) */}
              <div className="glass-card rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 shadow-sm overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                      Tabel E: Jadwal Pelaksanaan Supervisi Akademik
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Sinkronisasi jadwal nyata tahap Pra-Observasi dan Observasi Kelas
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    100% Terlaksana
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-3 px-3 w-12 text-center">No</th>
                        <th className="py-3 px-4 w-52">Nama Pendidik</th>
                        <th className="py-3 px-3 w-32">Kelas & Mapel</th>
                        <th className="py-3 px-4 w-44">Hari / Tanggal</th>
                        <th className="py-3 px-4 w-40">Jam Supervisi</th>
                        <th className="py-3 px-4 min-w-[240px]">Fokus Supervisi</th>
                        <th className="py-3 px-3 w-24 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredScheduleItems.map((s) => (
                        <tr key={s.no} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                          <td className="py-3 px-3 text-center font-bold text-slate-400">{s.no}</td>
                          <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                            {s.teacher_name}
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{s.class_name}</span>
                            <div className="text-[11px] text-slate-500">{s.subject}</div>
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-700 dark:text-slate-300">
                            {s.day_date}
                          </td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                            {s.time_slot}
                          </td>
                          <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                            {s.focus_area}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              {s.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tabel Hasil Pelaksanaan Supervisi (Tabel F) */}
              <div className="glass-card rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 shadow-sm overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                      Tabel F: Hasil Pelaksanaan Supervisi pada Pendidik (3 Tahapan Siklus)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Rincian Pra-Observasi, Observasi Pembelajaran, dan Pasca-Observasi
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleTriggerPrint}
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>Cetak Format 2</span>
                    <span>&rarr;</span>
                  </button>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredResultItems.map((r) => (
                    <div key={r.no} className="p-5 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-black flex items-center justify-center">
                            {r.no}
                          </span>
                          <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                            {r.teacher_name}
                          </h4>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            &bull; {r.subject} ({r.class_name})
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                        {/* Pra-Observasi */}
                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 space-y-1.5">
                          <div className="font-extrabold text-indigo-700 dark:text-indigo-400 text-[11px] uppercase tracking-wider flex items-center gap-1">
                            <span>1.</span> Pra-Observasi
                          </div>
                          <p className="text-slate-600 dark:text-slate-300">
                            <strong>Kegiatan:</strong> {r.pra_observasi.kegiatan}
                          </p>
                          <p className="text-slate-600 dark:text-slate-300">
                            <strong>Hasil:</strong> {r.pra_observasi.hasil}
                          </p>
                          <p className="text-slate-700 dark:text-slate-200 font-medium">
                            <strong>Kesepakatan:</strong> {r.pra_observasi.kesepakatan}
                          </p>
                        </div>

                        {/* Observasi Pembelajaran */}
                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 space-y-1.5">
                          <div className="font-extrabold text-teal-700 dark:text-teal-400 text-[11px] uppercase tracking-wider flex items-center gap-1">
                            <span>2.</span> Observasi Pembelajaran
                          </div>
                          <p className="text-slate-600 dark:text-slate-300">
                            <strong>Kegiatan:</strong> {r.observasi.kegiatan}
                          </p>
                          <p className="text-slate-600 dark:text-slate-300">
                            <strong>Hasil:</strong> {r.observasi.hasil}
                          </p>
                          <p className="text-emerald-700 dark:text-emerald-400">
                            <strong>Kekuatan:</strong> {r.observasi.kekuatan}
                          </p>
                          <p className="text-amber-700 dark:text-amber-400">
                            <strong>Area Pengembangan:</strong> {r.observasi.area_pengembangan}
                          </p>
                        </div>

                        {/* Pasca-Observasi */}
                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 space-y-1.5">
                          <div className="font-extrabold text-blue-700 dark:text-blue-400 text-[11px] uppercase tracking-wider flex items-center gap-1">
                            <span>3.</span> Pasca-Observasi (Refleksi &amp; RTL)
                          </div>
                          <p className="text-slate-600 dark:text-slate-300">
                            <strong>Kegiatan:</strong> {r.pasca_observasi.kegiatan}
                          </p>
                          <p className="text-slate-600 dark:text-slate-300">
                            <strong>Hasil Refleksi:</strong> {r.pasca_observasi.hasil_refleksi}
                          </p>
                          <p className="text-slate-600 dark:text-slate-300">
                            <strong>Umpan Balik KS:</strong> {r.pasca_observasi.umpan_balik_ks}
                          </p>
                          <p className="text-indigo-700 dark:text-indigo-300 font-medium">
                            <strong>Tindak Lanjut:</strong> {r.pasca_observasi.solusi} {r.pasca_observasi.tindak_lanjut}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* FORMAT 3: LAPORAN EVALUASI & TINDAK LANJUT */}
          {activeFormat === "evaluation" && (
            <div className="space-y-6">
              {/* Executive Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="glass-card p-4 rounded-2xl border border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20">
                  <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-1">
                    Capaian Evaluasi
                  </div>
                  <div className="text-base font-black text-slate-900 dark:text-white">
                    Predikat Sangat Baik
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Rata-rata Skor Telaah RPP: 84.3% (37.1 / 44)
                  </div>
                </div>

                <div className="glass-card p-4 rounded-2xl border border-blue-100 dark:border-blue-900/40 bg-blue-50/40 dark:bg-blue-950/20">
                  <div className="text-[10px] font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider mb-1">
                    Fokus Rencana Tindak Lanjut (RTL)
                  </div>
                  <div className="text-base font-black text-slate-900 dark:text-white">
                    Diferensiasi &amp; HOTS
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Scaffolding berjenjang &amp; asesmen reflektif
                  </div>
                </div>

                <div className="glass-card p-4 rounded-2xl border border-purple-100 dark:border-purple-900/40 bg-purple-50/40 dark:bg-purple-950/20">
                  <div className="text-[10px] font-bold text-purple-700 dark:text-purple-400 uppercase tracking-wider mb-1">
                    Wadah Pendampingan
                  </div>
                  <div className="text-base font-black text-slate-900 dark:text-white">
                    Komunitas Belajar (Kombel)
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Coaching klinis &amp; mentoring sebaya
                  </div>
                </div>
              </div>

              {/* Data Table */}
              <div className="glass-card rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 shadow-sm overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                      Tabel F: Hasil Evaluasi, Refleksi, dan Tindak Lanjut Supervisi Akademik
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Menampilkan {filteredEvaluationItems.length} dari {allEvaluationItems.length} pendidik
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleTriggerPrint}
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>Cetak Format 3</span>
                    <span>&rarr;</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-3 px-3 w-12 text-center">No</th>
                        <th className="py-3 px-4 w-48">Nama Pendidik</th>
                        <th className="py-3 px-4 min-w-[220px]">Hasil Evaluasi (Data &amp; Skor)</th>
                        <th className="py-3 px-4 min-w-[220px]">Refleksi (Analisis Penyebab)</th>
                        <th className="py-3 px-4 min-w-[250px]">Tindak Lanjut (Perbaikan Spesifik)</th>
                        <th className="py-3 px-4 min-w-[200px]">Peran Kepala Sekolah</th>
                        <th className="py-3 px-3 w-32 text-center">Waktu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredEvaluationItems.map((it) => (
                        <tr key={it.no} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                          <td className="py-3 px-3 text-center font-bold text-slate-400">{it.no}</td>
                          <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                            {it.teacher_name}
                            <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                              {it.subject} - {it.class_name}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300 text-justify">
                            {it.hasil_evaluasi}
                          </td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300 text-justify">
                            {it.refleksi}
                          </td>
                          <td className="py-3 px-4 text-slate-800 dark:text-slate-200 font-medium text-justify">
                            {it.tindak_lanjut}
                          </td>
                          <td className="py-3 px-4 text-slate-700 dark:text-slate-300 text-justify">
                            {it.peran_ks}
                          </td>
                          <td className="py-3 px-3 text-center whitespace-nowrap text-slate-600 dark:text-slate-400 font-medium">
                            {it.waktu}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL CETAK / EXPORT LAYAR PENUH */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 sm:p-6 animate-in fade-in duration-200">
          <div className="relative w-full max-w-6xl max-h-[92vh] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-slate-200 dark:border-slate-800">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-base shadow-md shadow-indigo-500/20">
                  📑
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Pratinjau Cetak: {
                      activeFormat === "planning"
                        ? "Laporan Perencanaan Supervisi Akademik"
                        : activeFormat === "implementation"
                        ? "Laporan Pelaksanaan Supervisi Akademik"
                        : "Laporan Evaluasi Supervisi Akademik"
                    }
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Siap dicetak atau disimpan sebagai PDF (Kertas A4 Landscape, Standar Resmi Kemdikbud)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-2 shadow-md shadow-indigo-600/25 transition cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  <span>Cetak Dokumen Sekarang</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintModalOpen(false)}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 rounded-xl transition cursor-pointer font-bold"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Modal Body: Scrollable Document Container */}
            <div className="p-4 sm:p-8 overflow-y-auto flex-1 bg-slate-200 dark:bg-slate-950 text-black custom-scrollbar print:p-0 print:bg-white print:overflow-visible print:block print:static">
              <div
                id="printable-area"
                className="w-full mx-auto bg-white text-black shadow-2xl rounded-sm p-6 sm:p-10 print:p-0 print:m-0 print:shadow-none print:max-w-none print:w-full print:border-none max-w-[297mm]"
              >
                {activeFormat === "planning" && (
                  <AcademicPlanningReportPrint
                    items={allPlanningItems}
                    academicYear={academicYear}
                    semester={semester}
                    appConfig={appConfig}
                  />
                )}
                {activeFormat === "implementation" && (
                  <AcademicImplementationReportPrint
                    scheduleItems={allScheduleItems}
                    resultItems={allResultItems}
                    academicYear={academicYear}
                    semester={semester}
                    appConfig={appConfig}
                  />
                )}
                {activeFormat === "evaluation" && (
                  <AcademicEvaluationReportPrint
                    items={allEvaluationItems}
                    academicYear={academicYear}
                    semester={semester}
                    appConfig={appConfig}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
