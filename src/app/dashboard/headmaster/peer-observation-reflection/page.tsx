"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useProfile } from "@/providers/ProfileProvider";
import { useRouter } from "next/navigation";
import {
  DEFAULT_PEER_OBSERVATION_ASSIGNMENTS,
  PEER_OBSERVATION_ASPECTS,
  PeerObservationAssignment,
  PeerObservationRecord,
  TeacherSelfReflectionRecord,
  TEACHER_14_CORE_COMPETENCIES,
} from "@/types/peer-observation-and-reflection";
import {
  OFFICIAL_TEACHERS_REFERENCE,
  OfficialTeacherReference,
} from "@/types/teacher-administration-supervision";
import {
  generatePeerObservationRecord,
  generateTeacherSelfReflectionRecord,
} from "@/lib/peer-reflection-generator";
import { supabase } from "@/lib/supabase";
import PeerObservationPrintDocument from "@/components/instruments/PeerObservationPrintDocument";
import TeacherSelfReflectionPrintDocument from "@/components/instruments/TeacherSelfReflectionPrintDocument";
import PeerObservationRecapPrintDocument from "@/components/instruments/PeerObservationRecapPrintDocument";
import TeacherSelfReflectionRecapPrintDocument from "@/components/instruments/TeacherSelfReflectionRecapPrintDocument";

export default function HeadmasterPeerObservationReflectionPage() {
  const { profile, isHeadmaster, isSuperAdmin, isAdmin } = useProfile();
  const router = useRouter();

  // Active Tab
  const [activeTab, setActiveTab] = useState<"assignments" | "peer_observations" | "reflections">("assignments");

  // Data States
  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState<PeerObservationAssignment[]>([]);
  const [peerObservations, setPeerObservations] = useState<PeerObservationRecord[]>([]);
  const [reflections, setReflections] = useState<TeacherSelfReflectionRecord[]>([]);
  const [teachers, setTeachers] = useState<OfficialTeacherReference[]>(OFFICIAL_TEACHERS_REFERENCE);
  const [appConfig, setAppConfig] = useState<any>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");

  // Print Modal States
  const [printMode, setPrintMode] = useState<"none" | "peer_single" | "peer_recap" | "reflection_single" | "reflection_recap">("none");
  const [selectedPeerRecord, setSelectedPeerRecord] = useState<PeerObservationRecord | null>(null);
  const [selectedReflectionRecord, setSelectedReflectionRecord] = useState<TeacherSelfReflectionRecord | null>(null);

  // Edit / Form Modal States
  const [editingPeerObs, setEditingPeerObs] = useState<PeerObservationRecord | null>(null);
  const [editingReflection, setEditingReflection] = useState<TeacherSelfReflectionRecord | null>(null);

  // Edit Assignment Modal State
  const [editingAssignment, setEditingAssignment] = useState<PeerObservationAssignment | null>(null);

  // Notification / Alert
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Protect Route
  useEffect(() => {
    if (profile && !isHeadmaster && !isSuperAdmin && !isAdmin) {
      router.replace("/dashboard");
    }
  }, [profile, isHeadmaster, isSuperAdmin, isAdmin, router]);

  // Load Initial Data
  const fetchData = async () => {
    try {
      setLoading(true);
      const [resData, configRes] = await Promise.all([
        fetch("/api/headmaster/peer-observation-reflection?action=all").then((r) => r.json()),
        supabase.from("app_config").select("*").eq("id", 1).maybeSingle(),
      ]);

      if (resData.success) {
        setAssignments(resData.assignments || DEFAULT_PEER_OBSERVATION_ASSIGNMENTS);
        setPeerObservations(resData.peerObservations || []);
        setReflections(resData.reflections || []);
        if (resData.teachers && resData.teachers.length > 0) {
          setTeachers(resData.teachers);
        }
      }
      if (configRes.data) {
        setAppConfig(configRes.data);
      }
    } catch (err) {
      console.error("Failed to load peer observation data:", err);
      showAlert("error", "Gagal memuat data dari server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showAlert = (type: "success" | "error", text: string) => {
    setFeedbackMsg({ type, text });
    setTimeout(() => setFeedbackMsg(null), 5000);
  };

  // 1. Simpan Perubahan Penugasan
  const handleSaveAssignments = async (newAssignments: PeerObservationAssignment[]) => {
    try {
      setActionLoading(true);
      const res = await fetch("/api/headmaster/peer-observation-reflection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_assignments", assignments: newAssignments }),
      }).then((r) => r.json());

      if (res.success) {
        setAssignments(newAssignments);
        showAlert("success", "Pengaturan penugasan berhasil diperbarui dan disimpan!");
        setEditingAssignment(null);
      } else {
        showAlert("error", res.message || "Gagal menyimpan penugasan");
      }
    } catch (err: any) {
      showAlert("error", err.message || "Terjadi kesalahan koneksi");
    } finally {
      setActionLoading(false);
    }
  };

  // 2. Reset Penugasan ke Default Rumpun Sejawat
  const handleResetToDefaultAssignments = () => {
    if (confirm("Kembalikan pasangan observasi sejawat ke susunan rekomendasi rumpun resmi?")) {
      handleSaveAssignments(DEFAULT_PEER_OBSERVATION_ASSIGNMENTS);
    }
  };

  // 3. Batch Auto-Fill Observasi Sejawat
  const handleBulkGeneratePeerObs = async (forceAll: boolean = false) => {
    try {
      setActionLoading(true);
      const res = await fetch("/api/headmaster/peer-observation-reflection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "bulk_generate_peer_observations", force_all: forceAll }),
      }).then((r) => r.json());

      if (res.success) {
        showAlert("success", res.message);
        await fetchData();
      } else {
        showAlert("error", res.message || "Gagal mengisi otomatis");
      }
    } catch (err: any) {
      showAlert("error", err.message || "Terjadi kesalahan");
    } finally {
      setActionLoading(false);
    }
  };

  // 4. Batch Auto-Fill Refleksi Diri 17 Guru
  const handleBulkGenerateReflections = async (forceAll: boolean = false) => {
    try {
      setActionLoading(true);
      const res = await fetch("/api/headmaster/peer-observation-reflection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "bulk_generate_reflections", force_all: forceAll }),
      }).then((r) => r.json());

      if (res.success) {
        showAlert("success", res.message);
        await fetchData();
      } else {
        showAlert("error", res.message || "Gagal mengisi otomatis");
      }
    } catch (err: any) {
      showAlert("error", err.message || "Terjadi kesalahan");
    } finally {
      setActionLoading(false);
    }
  };

  // 5. Simpan Hasil Edit Observasi Sejawat
  const handleSaveEditedPeerObs = async (record: PeerObservationRecord) => {
    try {
      setActionLoading(true);
      const res = await fetch("/api/headmaster/peer-observation-reflection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_peer_observation", record }),
      }).then((r) => r.json());

      if (res.success) {
        showAlert("success", "Laporan observasi teman sejawat berhasil disimpan!");
        setEditingPeerObs(null);
        await fetchData();
      } else {
        showAlert("error", res.message || "Gagal menyimpan");
      }
    } catch (err: any) {
      showAlert("error", err.message || "Terjadi kesalahan");
    } finally {
      setActionLoading(false);
    }
  };

  // 6. Simpan Hasil Edit Refleksi Diri
  const handleSaveEditedReflection = async (record: TeacherSelfReflectionRecord) => {
    try {
      setActionLoading(true);
      const res = await fetch("/api/headmaster/peer-observation-reflection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_reflection", record }),
      }).then((r) => r.json());

      if (res.success) {
        showAlert("success", "Laporan refleksi diri guru berhasil diperbarui!");
        setEditingReflection(null);
        await fetchData();
      } else {
        showAlert("error", res.message || "Gagal menyimpan");
      }
    } catch (err: any) {
      showAlert("error", err.message || "Terjadi kesalahan");
    } finally {
      setActionLoading(false);
    }
  };

  // Filtered Assignments
  const filteredAssignments = useMemo(() => {
    return assignments.filter((a) => {
      const q = searchQuery.toLowerCase();
      return (
        a.observer_name.toLowerCase().includes(q) ||
        a.target_teacher_name.toLowerCase().includes(q) ||
        a.target_subject.toLowerCase().includes(q)
      );
    });
  }, [assignments, searchQuery]);

  // Map of Records by pair
  const peerObsMap = useMemo(() => {
    const map = new Map<string, PeerObservationRecord>();
    for (const p of peerObservations) {
      const key = `${p.observer_name.toLowerCase().trim()}:::${p.target_teacher_name.toLowerCase().trim()}`;
      map.set(key, p);
    }
    return map;
  }, [peerObservations]);

  // Map of Reflections by teacher name
  const reflectionMap = useMemo(() => {
    const map = new Map<string, TeacherSelfReflectionRecord>();
    for (const r of reflections) {
      map.set(r.teacher_name.toLowerCase().trim(), r);
    }
    return map;
  }, [reflections]);

  if (loading && assignments.length === 0) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
            Memuat data Observasi Sejawat &amp; Refleksi Guru...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-6 pb-20 print:p-0 print:m-0 print:space-y-0 print:bg-white">
      {/* PRINT VIEW CONTAINER (When Active) */}
      {printMode !== "none" && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 p-4 backdrop-blur-sm print:static print:p-0 print:bg-white print:overflow-visible">
          <div className="relative mx-auto my-6 max-w-5xl rounded-2xl bg-white p-6 shadow-2xl print:my-0 print:max-w-none print:p-0 print:shadow-none print:border-none">
            {/* Top Toolbar (Hidden on Print) */}
            <div className="mb-4 flex items-center justify-between border-b pb-4 print:hidden">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 font-bold">
                  🖨️
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {printMode === "peer_single" && "Dokumen Lembar Observasi Teman Sejawat"}
                    {printMode === "peer_recap" && "Dokumen Rekapitulasi Observasi Teman Sejawat"}
                    {printMode === "reflection_single" && "Dokumen Refleksi Diri Guru"}
                    {printMode === "reflection_recap" && "Dokumen Rekapitulasi Refleksi Diri Guru"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Format cetak resmi &bull; Dilengkapi Kop Sekolah &amp; Tanda Tangan Barcode Digital
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition"
                >
                  Cetak / Save as PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPrintMode("none")}
                  className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 transition"
                >
                  Tutup
                </button>
              </div>
            </div>

            {/* Document Renderers with Printable Area ID */}
            <div id="peer-obs-printable-area" className="w-full">
              {printMode === "peer_single" && selectedPeerRecord && (
                <PeerObservationPrintDocument record={selectedPeerRecord} appConfig={appConfig} />
              )}
              {printMode === "peer_recap" && (
                <PeerObservationRecapPrintDocument
                  assignments={assignments}
                  records={peerObservations}
                  appConfig={appConfig}
                />
              )}
              {printMode === "reflection_single" && selectedReflectionRecord && (
                <TeacherSelfReflectionPrintDocument record={selectedReflectionRecord} appConfig={appConfig} />
              )}
              {printMode === "reflection_recap" && (
                <TeacherSelfReflectionRecapPrintDocument
                  records={reflections}
                  appConfig={appConfig}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* DASHBOARD CONTENT (COMPLETELY HIDDEN ON PRINT) */}
      <div className={printMode !== "none" ? "print:hidden" : "space-y-6"}>
        {/* HEADER SECTION */}
        <div className="rounded-3xl border border-slate-200/80 bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 p-6 sm:p-8 text-white shadow-xl">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200 backdrop-blur-md">
              <span>🏛️</span>
              <span>Kepala Sekolah &bull; Ruang Supervisi Kolaboratif</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Observasi Sejawat dan Refleksi Guru
            </h1>
            <p className="text-sm text-indigo-100/80 max-w-2xl leading-relaxed">
              Pusat kelola penugasan observasi antar guru, pemantauan hasil evaluasi teman sejawat di kelas, dan pelaporan refleksi diri 14 kompetensi pendidik SMA Negeri 1 Sumberasih.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPrintMode(activeTab === "reflections" ? "reflection_recap" : "peer_recap")}
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md hover:bg-white/20 transition border border-white/20 shadow-sm"
            >
              <span>🖨️ Cetak Rekapitulasi</span>
            </button>
            <button
              type="button"
              onClick={() =>
                activeTab === "reflections"
                  ? handleBulkGenerateReflections(false)
                  : handleBulkGeneratePeerObs(false)
              }
              disabled={actionLoading}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-300 transition shadow-lg shadow-amber-400/20 disabled:opacity-50"
            >
              <span>⚡ Rekomendasi Cerdas Otomatis</span>
            </button>
          </div>
        </div>

        {/* FEEDBACK ALERT */}
        {feedbackMsg && (
          <div
            className={`mt-4 rounded-xl p-3 text-xs font-bold transition flex items-center justify-between ${
              feedbackMsg.type === "success"
                ? "bg-emerald-500/20 text-emerald-200 border border-emerald-500/30"
                : "bg-rose-500/20 text-rose-200 border border-rose-500/30"
            }`}
          >
            <span>{feedbackMsg.text}</span>
            <button type="button" onClick={() => setFeedbackMsg(null)}>
              ✕
            </button>
          </div>
        )}
      </div>

      {/* STATS OVERVIEW CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Pasangan Observasi</p>
          <div className="mt-2 flex items-baseline justify-between">
            <h3 className="text-2xl font-black text-slate-900 dark:text-white">{assignments.length}</h3>
            <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 dark:bg-indigo-900/40 px-2 py-0.5 rounded-md">
              17 Pendidik
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Laporan Observasi Masuk</p>
          <div className="mt-2 flex items-baseline justify-between">
            <h3 className="text-2xl font-black text-slate-900 dark:text-white">{peerObservations.length}</h3>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-900/40 px-2 py-0.5 rounded-md">
              {Math.round((peerObservations.length / Math.max(1, assignments.length)) * 100)}% Lengkap
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Refleksi Diri Terisi</p>
          <div className="mt-2 flex items-baseline justify-between">
            <h3 className="text-2xl font-black text-slate-900 dark:text-white">{reflections.length}</h3>
            <span className="text-xs font-semibold text-teal-600 bg-teal-50 dark:bg-teal-900/40 px-2 py-0.5 rounded-md">
              {Math.round((reflections.length / 17) * 100)}% Pendidik
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Pengesahan Digital</p>
          <div className="mt-2 flex items-baseline justify-between">
            <h3 className="text-sm font-black text-emerald-600 dark:text-emerald-400">Aktif &amp; Terhubung</h3>
            <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 dark:bg-indigo-900/40 px-2 py-0.5 rounded-md">
              Barcode QR
            </span>
          </div>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 space-x-1 sm:space-x-4">
        <button
          type="button"
          onClick={() => setActiveTab("assignments")}
          className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 ${
            activeTab === "assignments"
              ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <span>👥</span>
          <span>1. Pengaturan Penugasan Pasangan</span>
          <span className="ml-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-extrabold text-slate-600 dark:text-slate-300">
            {assignments.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("peer_observations")}
          className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 ${
            activeTab === "peer_observations"
              ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <span>📋</span>
          <span>2. Laporan Observasi Teman Sejawat</span>
          <span className="ml-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
            {peerObservations.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("reflections")}
          className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 ${
            activeTab === "reflections"
              ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <span>💡</span>
          <span>3. Laporan Refleksi Diri Guru</span>
          <span className="ml-1 rounded-full bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 text-[10px] font-extrabold text-teal-600 dark:text-teal-400">
            {reflections.length}
          </span>
        </button>
      </div>

      {/* TAB 1: PENGATURAN PENUGASAN PASANGAN (PAIRING ASSIGNMENTS) */}
      {activeTab === "assignments" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Kelola Pasangan Guru &bull; Observasi Teman Sejawat
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kepala Sekolah dapat menetapkan siapa guru pengamat (observer) yang mengobservasi guru sasaran tertentu.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetToDefaultAssignments}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition"
              >
                🔄 Reset ke Rumpun Sejawat
              </button>
              <button
                type="button"
                onClick={() => setPrintMode("peer_recap")}
                className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 transition"
              >
                🖨️ Cetak SK / Matriks Penugasan
              </button>
            </div>
          </div>

          {/* TABLE OF ASSIGNMENTS */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:bg-slate-800/80 dark:text-slate-400">
                  <tr>
                    <th className="py-3 px-4 w-10 text-center">No</th>
                    <th className="py-3 px-4">Guru Pengamat (Observer)</th>
                    <th className="py-3 px-4 w-6 text-center">➡️</th>
                    <th className="py-3 px-4">Guru yang Dinilai</th>
                    <th className="py-3 px-4">Mata Pelajaran</th>
                    <th className="py-3 px-4 text-center">Kelas</th>
                    <th className="py-3 px-4">Jadwal Observasi</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center w-28">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredAssignments.map((item, idx) => {
                    const key = `${item.observer_name.toLowerCase().trim()}:::${item.target_teacher_name.toLowerCase().trim()}`;
                    const rec = peerObsMap.get(key);
                    const isDone = Boolean(rec);

                    return (
                      <tr key={item.id || idx} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                        <td className="py-3 px-4 text-center font-bold text-slate-400">{idx + 1}</td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-white">{item.observer_name}</div>
                          <div className="text-[10px] text-slate-500 font-mono">NIP. {item.observer_nip || "-"}</div>
                        </td>
                        <td className="py-3 px-4 text-center text-slate-400 font-bold">➡️</td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-white">{item.target_teacher_name}</div>
                          <div className="text-[10px] text-slate-500 font-mono">NIP. {item.target_teacher_nip || "-"}</div>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">
                          {item.target_subject}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-slate-800 dark:text-slate-200">
                          {item.target_class || "X"}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">
                            {item.observation_date_formatted || item.observation_date}
                          </div>
                          <div className="text-[10px] text-slate-500">{item.room || "Ruang Kelas"}</div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          {isDone ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                              ✓ Selesai
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
                              ⏳ Terjadwal
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => setEditingAssignment(item)}
                            className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-400 transition"
                          >
                            ✏️ Atur
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LAPORAN OBSERVASI TEMAN SEJAWAT */}
      {activeTab === "peer_observations" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Daftar Hasil Lembar Observasi Teman Sejawat
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pemeriksaan kesesuaian pembelajaran dengan RPP/Modul Ajar dan saran tindak lanjut refleksi.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleBulkGeneratePeerObs(false)}
                className="rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600 transition"
              >
                ⚡ Isi Otomatis yang Belum
              </button>
              <button
                type="button"
                onClick={() => setPrintMode("peer_recap")}
                className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 transition"
              >
                🖨️ Cetak Rekapitulasi
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:bg-slate-800/80 dark:text-slate-400">
                  <tr>
                    <th className="py-3 px-4 w-10 text-center">No</th>
                    <th className="py-3 px-4">Guru yang Dinilai</th>
                    <th className="py-3 px-4">Mata Pelajaran</th>
                    <th className="py-3 px-4">Guru Pengamat</th>
                    <th className="py-3 px-4 text-center">Kesesuaian RPP</th>
                    <th className="py-3 px-4">Saran Tindak Lanjut</th>
                    <th className="py-3 px-4 text-center w-36">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {assignments.map((item, idx) => {
                    const key = `${item.observer_name.toLowerCase().trim()}:::${item.target_teacher_name.toLowerCase().trim()}`;
                    const rec = peerObsMap.get(key);
                    const isDone = Boolean(rec);
                    const sesuaiCount = rec?.items?.filter((i) => i.compliance === "sesuai").length || 0;

                    return (
                      <tr key={item.id || idx} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                        <td className="py-3 px-4 text-center font-bold text-slate-400">{idx + 1}</td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-white">{item.target_teacher_name}</div>
                          <div className="text-[10px] text-slate-500 font-mono">NIP. {item.target_teacher_nip || "-"}</div>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">
                          {item.target_subject} &bull; Kelas {item.target_class || "X"}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-white">{item.observer_name}</div>
                          <div className="text-[10px] text-slate-500">Observer Teman Sejawat</div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          {isDone ? (
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">
                              {sesuaiCount} / 11 Sesuai
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Belum Ada</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[11px] text-slate-600 dark:text-slate-400 max-w-xs">
                          {rec?.general_follow_up_advice ? (
                            <span className="line-clamp-2">{rec.general_follow_up_advice}</span>
                          ) : (
                            <span className="text-slate-400 italic">Belum diisi oleh observer</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {isDone && rec ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedPeerRecord(rec);
                                    setPrintMode("peer_single");
                                  }}
                                  className="rounded-lg bg-indigo-50 p-1.5 text-xs font-bold text-indigo-600 hover:bg-indigo-100 transition"
                                  title="Cetak Dokumen"
                                >
                                  🖨️
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingPeerObs(rec)}
                                  className="rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700 hover:bg-amber-100 transition"
                                >
                                  ✏️ Edit
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  const generated = generatePeerObservationRecord(
                                    {
                                      teacher_name: item.target_teacher_name,
                                      teacher_nip: item.target_teacher_nip,
                                      subject: item.target_subject,
                                      class_name: item.target_class,
                                    },
                                    {
                                      teacher_name: item.observer_name,
                                      teacher_nip: item.observer_nip,
                                    },
                                    appConfig?.school_name,
                                    item.observation_date
                                  );
                                  setEditingPeerObs(generated);
                                }}
                                className="rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white hover:bg-emerald-700 transition"
                              >
                                ⚡ Bantu Isi
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LAPORAN REFLEKSI DIRI GURU */}
      {activeTab === "reflections" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Daftar Dokumen Refleksi Diri 17 Pendidik
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Laporan evaluasi diri 14 kompetensi inti (Pedagogik, Kepribadian, Sosial, Profesional) dan pengembangan mutu.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleBulkGenerateReflections(false)}
                className="rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700 transition"
              >
                ⚡ Isi Otomatis yang Belum
              </button>
              <button
                type="button"
                onClick={() => setPrintMode("reflection_recap")}
                className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 transition"
              >
                🖨️ Cetak Rekapitulasi
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:bg-slate-800/80 dark:text-slate-400">
                  <tr>
                    <th className="py-3 px-4 w-10 text-center">No</th>
                    <th className="py-3 px-4">Nama Guru &amp; NIP</th>
                    <th className="py-3 px-4">Mata Pelajaran</th>
                    <th className="py-3 px-4">Tanggal Pelaksanaan</th>
                    <th className="py-3 px-4 text-center">14 Kompetensi</th>
                    <th className="py-3 px-4">Fokus Pengembangan Diri</th>
                    <th className="py-3 px-4 text-center w-36">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {OFFICIAL_TEACHERS_REFERENCE.map((t, idx) => {
                    const rec = reflectionMap.get(t.full_name.toLowerCase().trim());
                    const isSubmitted = Boolean(rec);

                    return (
                      <tr key={t.employee_number || idx} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                        <td className="py-3 px-4 text-center font-bold text-slate-400">{idx + 1}</td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-white">{t.full_name}</div>
                          <div className="text-[10px] text-slate-500 font-mono">NIP. {t.employee_number}</div>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">
                          {t.subject}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                          {rec?.execution_date_formatted || rec?.execution_date || "28 Juli 2026"}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {isSubmitted ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                              ✓ 14 Lengkap
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Belum Ada</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[11px] text-slate-600 dark:text-slate-400 max-w-xs">
                          {rec?.core_competency_development?.efforts ? (
                            <span className="line-clamp-2">{rec.core_competency_development.efforts}</span>
                          ) : (
                            <span className="text-slate-400 italic">Belum mengisi instrumen</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {isSubmitted && rec ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedReflectionRecord(rec);
                                    setPrintMode("reflection_single");
                                  }}
                                  className="rounded-lg bg-indigo-50 p-1.5 text-xs font-bold text-indigo-600 hover:bg-indigo-100 transition"
                                  title="Cetak Dokumen"
                                >
                                  🖨️
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingReflection(rec)}
                                  className="rounded-lg bg-teal-50 px-2 py-1 text-xs font-bold text-teal-700 hover:bg-teal-100 transition"
                                >
                                  ✏️ Edit
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  const generated = generateTeacherSelfReflectionRecord(
                                    t,
                                    appConfig?.school_name,
                                    "2026-07-28"
                                  );
                                  setEditingReflection(generated);
                                }}
                                className="rounded-lg bg-teal-600 px-2 py-1 text-xs font-bold text-white hover:bg-teal-700 transition"
                              >
                                ⚡ Bantu Isi
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      </div>

      {/* MODAL 1: EDIT ATUR PENUGASAN PASANGAN */}
      {editingAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b pb-3 dark:border-slate-800">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Atur Pasangan Observasi Teman Sejawat
              </h3>
              <button
                type="button"
                onClick={() => setEditingAssignment(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300">
                  Guru Pengamat (Observer / Penilai)
                </label>
                <select
                  value={editingAssignment.observer_name}
                  onChange={(e) => {
                    const sel = teachers.find((t) => t.full_name === e.target.value);
                    setEditingAssignment({
                      ...editingAssignment,
                      observer_name: e.target.value,
                      observer_nip: sel?.employee_number || editingAssignment.observer_nip,
                    });
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-slate-800 font-medium"
                >
                  {teachers.map((t) => (
                    <option key={t.full_name} value={t.full_name}>
                      {t.full_name} ({t.subject})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300">
                  Guru Sasaran (Yang Dinilai / Diobservasi)
                </label>
                <select
                  value={editingAssignment.target_teacher_name}
                  onChange={(e) => {
                    const sel = teachers.find((t) => t.full_name === e.target.value);
                    setEditingAssignment({
                      ...editingAssignment,
                      target_teacher_name: e.target.value,
                      target_teacher_nip: sel?.employee_number || editingAssignment.target_teacher_nip,
                      target_subject: sel?.subject || editingAssignment.target_subject,
                    });
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-slate-800 font-medium"
                >
                  {teachers.map((t) => (
                    <option key={t.full_name} value={t.full_name}>
                      {t.full_name} ({t.subject})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300">Mata Pelajaran</label>
                  <input
                    type="text"
                    value={editingAssignment.target_subject}
                    onChange={(e) =>
                      setEditingAssignment({ ...editingAssignment, target_subject: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-slate-800 font-medium"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300">Kelas</label>
                  <input
                    type="text"
                    value={editingAssignment.target_class || "X"}
                    onChange={(e) =>
                      setEditingAssignment({ ...editingAssignment, target_class: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-slate-800 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300">Tanggal Observasi</label>
                  <input
                    type="date"
                    value={editingAssignment.observation_date}
                    onChange={(e) =>
                      setEditingAssignment({
                        ...editingAssignment,
                        observation_date: e.target.value,
                        observation_date_formatted: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-slate-800 font-medium"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300">Ruang / Tempat</label>
                  <input
                    type="text"
                    value={editingAssignment.room || "Ruang Kelas"}
                    onChange={(e) =>
                      setEditingAssignment({ ...editingAssignment, room: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-slate-800 font-medium"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingAssignment(null)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => {
                  const updated = assignments.map((a) =>
                    a.id === editingAssignment.id ? editingAssignment : a
                  );
                  handleSaveAssignments(updated);
                }}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 shadow-md shadow-indigo-600/20"
              >
                Simpan Penugasan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: FORM / EDIT OBSERVASI SEJAWAT */}
      {editingPeerObs && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="my-8 w-full max-w-4xl rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3 dark:border-slate-800">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Lembar Observasi Pembelajaran Oleh Teman Sejawat
                </h3>
                <p className="text-xs text-slate-500">
                  Guru Yang Dinilai: <strong className="text-slate-800 dark:text-slate-200">{editingPeerObs.target_teacher_name}</strong> &bull; Observer: <strong className="text-slate-800 dark:text-slate-200">{editingPeerObs.observer_name}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPeerObs(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            {/* TABEL RUBRIK OBSERVASI */}
            <div className="space-y-4 text-xs">
              <table className="w-full border-collapse border border-slate-200 dark:border-slate-700">
                <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold">
                  <tr>
                    <th className="p-2 border border-slate-200 dark:border-slate-700 w-8 text-center">No</th>
                    <th className="p-2 border border-slate-200 dark:border-slate-700 w-44">Aspek Yang Diamati</th>
                    <th className="p-2 border border-slate-200 dark:border-slate-700 w-32 text-center">Kesesuaian RPP</th>
                    <th className="p-2 border border-slate-200 dark:border-slate-700">Saran / Hasil Diskusi / Refleksi</th>
                  </tr>
                </thead>
                <tbody>
                  {editingPeerObs.items.map((item, idx) => (
                    <tr key={item.item_no} className="hover:bg-slate-50/50">
                      <td className="p-2 border border-slate-200 dark:border-slate-700 text-center font-bold">{idx + 1}</td>
                      <td className="p-2 border border-slate-200 dark:border-slate-700">
                        <div className="font-bold text-slate-800 dark:text-slate-200">{item.aspect}</div>
                        <div className="text-[10px] text-slate-400">{item.category}</div>
                      </td>
                      <td className="p-2 border border-slate-200 dark:border-slate-700 text-center">
                        <select
                          value={item.compliance}
                          onChange={(e) => {
                            const val = e.target.value as "sesuai" | "tidak_sesuai";
                            const updatedItems = [...editingPeerObs.items];
                            updatedItems[idx].compliance = val;
                            setEditingPeerObs({ ...editingPeerObs, items: updatedItems });
                          }}
                          className={`rounded-lg px-2 py-1 text-xs font-bold border ${
                            item.compliance === "sesuai"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                              : "bg-rose-50 text-rose-800 border-rose-300"
                          }`}
                        >
                          <option value="sesuai">✓ Sesuai</option>
                          <option value="tidak_sesuai">✕ Tidak Sesuai</option>
                        </select>
                      </td>
                      <td className="p-2 border border-slate-200 dark:border-slate-700">
                        <input
                          type="text"
                          value={item.notes}
                          onChange={(e) => {
                            const updatedItems = [...editingPeerObs.items];
                            updatedItems[idx].notes = e.target.value;
                            setEditingPeerObs({ ...editingPeerObs, items: updatedItems });
                          }}
                          className="w-full rounded-lg border border-slate-200 p-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div>
                <label className="font-bold text-slate-800 dark:text-slate-200 mb-1 block">
                  Saran Tindak Lanjut Secara Umum:
                </label>
                <textarea
                  rows={3}
                  value={editingPeerObs.general_follow_up_advice}
                  onChange={(e) =>
                    setEditingPeerObs({
                      ...editingPeerObs,
                      general_follow_up_advice: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingPeerObs(null)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleSaveEditedPeerObs(editingPeerObs)}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 shadow-md shadow-indigo-600/20"
              >
                Simpan &amp; Sahkan Laporan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: FORM / EDIT REFLEKSI DIRI GURU */}
      {editingReflection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="my-8 w-full max-w-4xl rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3 dark:border-slate-800">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Edit Refleksi Diri Guru: {editingReflection.teacher_name}
                </h3>
                <p className="text-xs text-slate-500">
                  Mata Pelajaran: {editingReflection.subject} &bull; NIP: {editingReflection.teacher_nip}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingReflection(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <h4 className="font-extrabold text-indigo-600 uppercase tracking-wide">
                14 Butir Kompetensi Inti (Pedagogik, Kepribadian, Sosial, Profesional)
              </h4>
              <div className="space-y-2.5">
                {editingReflection.competencies.map((c, idx) => (
                  <div key={c.item_no} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700 bg-slate-50/50">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {c.item_no}. {c.competency}
                      </span>
                      <span className="text-[10px] uppercase font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                        {c.domain}
                      </span>
                    </div>
                    <textarea
                      rows={2}
                      value={c.self_evaluation}
                      onChange={(e) => {
                        const updated = [...editingReflection.competencies];
                        updated[idx].self_evaluation = e.target.value;
                        setEditingReflection({ ...editingReflection, competencies: updated });
                      }}
                      className="w-full rounded-lg border border-slate-200 p-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                ))}
              </div>

              <h4 className="font-extrabold text-indigo-600 uppercase tracking-wide pt-2">
                Program Pengembangan Keprofesian &amp; Penunjang (Bagian II s/d V)
              </h4>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700 space-y-2">
                <p className="font-bold text-slate-900">Pengembangan 14 Kompetensi Inti (PKB):</p>
                <input
                  type="text"
                  placeholder="Usaha yang dilakukan"
                  value={editingReflection.core_competency_development?.efforts || ""}
                  onChange={(e) =>
                    setEditingReflection({
                      ...editingReflection,
                      core_competency_development: {
                        ...editingReflection.core_competency_development,
                        efforts: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 p-2 text-xs dark:bg-slate-800"
                />
              </div>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700 space-y-2">
                <p className="font-bold text-slate-900">Catatan &amp; Umpan Balik Kepala Sekolah:</p>
                <textarea
                  rows={2}
                  value={editingReflection.headmaster_feedback || ""}
                  onChange={(e) =>
                    setEditingReflection({
                      ...editingReflection,
                      headmaster_feedback: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 p-2 text-xs dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingReflection(null)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleSaveEditedReflection(editingReflection)}
                className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 shadow-md shadow-teal-600/20"
              >
                Simpan Refleksi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Print Isolation Styles */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          @page {
            size: ${printMode === "peer_recap" || printMode === "reflection_recap" ? "A4 landscape" : "A4 portrait"};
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
          #peer-obs-printable-area, #peer-obs-printable-area * {
            visibility: visible;
          }
          #peer-obs-printable-area {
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
