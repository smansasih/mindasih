"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useProfile } from "@/providers/ProfileProvider";
import { useRouter } from "next/navigation";
import {
  PEER_OBSERVATION_ASPECTS,
  PeerObservationAssignment,
  PeerObservationRecord,
  DEFAULT_PEER_OBSERVATION_ASSIGNMENTS,
} from "@/types/peer-observation-and-reflection";
import {
  OFFICIAL_TEACHERS_REFERENCE,
  OfficialTeacherReference,
} from "@/types/teacher-administration-supervision";
import { generatePeerObservationRecord } from "@/lib/peer-reflection-generator";
import { supabase } from "@/lib/supabase";
import PeerObservationPrintDocument from "@/components/instruments/PeerObservationPrintDocument";

export default function TeacherPeerObservationPage() {
  const { profile, isTeacher, isStaff, isHeadmaster, isSuperAdmin, isAdmin } = useProfile();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [assignments, setAssignments] = useState<PeerObservationAssignment[]>([]);
  const [peerObservations, setPeerObservations] = useState<PeerObservationRecord[]>([]);
  const [teachers, setTeachers] = useState<OfficialTeacherReference[]>(OFFICIAL_TEACHERS_REFERENCE);
  const [appConfig, setAppConfig] = useState<any>(null);

  // Tab: "my_tasks" (Guru mengobservasi orang lain) vs "observed_of_me" (Guru diobservasi oleh rekan)
  const [activeTab, setActiveTab] = useState<"observe" | "my_feedback">("observe");

  // Active working record in form
  const [activeRecord, setActiveRecord] = useState<PeerObservationRecord | null>(null);

  // Print mode
  const [showPrint, setShowPrint] = useState(false);
  const [alertMsg, setAlertMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Identify current teacher
  const currentTeacherName = profile?.full_name || "Sri Yunati, S.Pd";
  const currentTeacherNip = profile?.employee_number || "197601012007012043";

  const loadData = async () => {
    try {
      setLoading(true);
      const [resData, configRes] = await Promise.all([
        fetch("/api/headmaster/peer-observation-reflection?action=all").then((r) => r.json()),
        supabase.from("app_config").select("*").eq("id", 1).maybeSingle(),
      ]);

      if (resData.success) {
        setAssignments(resData.assignments || DEFAULT_PEER_OBSERVATION_ASSIGNMENTS);
        setPeerObservations(resData.peerObservations || []);
        if (resData.teachers?.length) setTeachers(resData.teachers);
      }
      if (configRes.data) {
        setAppConfig(configRes.data);
      }
    } catch (err) {
      console.error("Load peer obs error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Penugasan untuk guru yang sedang login
  const myAssignment = useMemo(() => {
    const norm = currentTeacherName.toLowerCase().trim();
    return (
      assignments.find((a) => a.observer_name.toLowerCase().trim().includes(norm)) ||
      assignments[0] // fallback if not matched
    );
  }, [assignments, currentTeacherName]);

  // Record yang sudah pernah diisi oleh guru ini
  const existingMySubmission = useMemo(() => {
    if (!myAssignment) return null;
    return peerObservations.find(
      (p) =>
        p.observer_name.toLowerCase().trim() === myAssignment.observer_name.toLowerCase().trim() &&
        p.target_teacher_name.toLowerCase().trim() === myAssignment.target_teacher_name.toLowerCase().trim()
    );
  }, [peerObservations, myAssignment]);

  // Observasi terhadap diri saya (dari rekan guru lain)
  const feedbackAboutMe = useMemo(() => {
    const norm = currentTeacherName.toLowerCase().trim();
    return peerObservations.filter((p) => p.target_teacher_name.toLowerCase().trim().includes(norm));
  }, [peerObservations, currentTeacherName]);

  // Inisialisasi atau load activeRecord saat myAssignment atau existing ready
  useEffect(() => {
    if (existingMySubmission) {
      setActiveRecord(existingMySubmission);
    } else if (myAssignment) {
      const initial = generatePeerObservationRecord(
        {
          teacher_name: myAssignment.target_teacher_name,
          teacher_nip: myAssignment.target_teacher_nip,
          subject: myAssignment.target_subject,
          class_name: myAssignment.target_class,
        },
        {
          teacher_name: myAssignment.observer_name,
          teacher_nip: myAssignment.observer_nip,
        },
        appConfig?.school_name,
        myAssignment.observation_date
      );
      initial.assignment_id = myAssignment.id;
      setActiveRecord(initial);
    }
  }, [existingMySubmission, myAssignment, appConfig?.school_name]);

  const showAlert = (type: "success" | "error", text: string) => {
    setAlertMsg({ type, text });
    setTimeout(() => setAlertMsg(null), 5000);
  };

  // Simpan & Kirim ke Kepala Sekolah
  const handleSaveObservation = async () => {
    if (!activeRecord) return;
    try {
      setSubmitting(true);
      const res = await fetch("/api/headmaster/peer-observation-reflection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_peer_observation",
          record: {
            ...activeRecord,
            status: "submitted",
            submitted_at: new Date().toISOString(),
          },
        }),
      }).then((r) => r.json());

      if (res.success) {
        showAlert("success", "Laporan observasi teman sejawat berhasil disimpan & dikirim ke Kepala Sekolah!");
        await loadData();
      } else {
        showAlert("error", res.message || "Gagal menyimpan laporan");
      }
    } catch (err: any) {
      showAlert("error", err.message || "Terjadi kesalahan koneksi");
    } finally {
      setSubmitting(false);
    }
  };

  // Reset ke Rekomendasi Cerdas
  const handleApplySmartRecommendation = () => {
    if (!myAssignment) return;
    const generated = generatePeerObservationRecord(
      {
        teacher_name: myAssignment.target_teacher_name,
        teacher_nip: myAssignment.target_teacher_nip,
        subject: myAssignment.target_subject,
        class_name: myAssignment.target_class,
      },
      {
        teacher_name: myAssignment.observer_name,
        teacher_nip: myAssignment.observer_nip,
      },
      appConfig?.school_name,
      myAssignment.observation_date
    );
    generated.assignment_id = myAssignment.id;
    setActiveRecord(generated);
    showAlert("success", "Rekomendasi telaah pedagogis cerdas berhasil dimuat!");
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
          <p className="text-sm font-semibold text-slate-600">Memuat Instrumen Observasi Teman Sejawat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-6 pb-20 print:p-0 print:m-0 print:bg-white">
      {/* PRINT MODAL PREVIEW */}
      {showPrint && activeRecord && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 p-4 backdrop-blur-sm print:static print:p-0 print:bg-white print:overflow-visible">
          <div className="relative mx-auto my-6 max-w-4xl rounded-2xl bg-white p-6 shadow-2xl print:my-0 print:max-w-none print:p-0 print:shadow-none print:border-none">
            <div className="mb-4 flex items-center justify-between border-b pb-4 print:hidden">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Cetak Lembar Observasi Pembelajaran Oleh Teman Sejawat
                </h3>
                <p className="text-xs text-slate-500">
                  Kop Resmi &bull; Tanda Tangan Observer, Guru yang Diamati, &amp; Kepala Sekolah (Barcode)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 shadow-md shadow-indigo-600/20"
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

            <div id="teacher-peer-obs-printable-area" className="w-full">
              <PeerObservationPrintDocument record={activeRecord} appConfig={appConfig} />
            </div>
          </div>
        </div>
      )}

      {/* DASHBOARD CONTENT (COMPLETELY HIDDEN ON PRINT) */}
      <div className={showPrint ? "print:hidden" : "space-y-6"}>
        {/* HEADER SECTION */}
        <div className="rounded-3xl border border-slate-200/80 bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 p-6 sm:p-8 text-white shadow-xl">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200 backdrop-blur-md">
              <span>👥</span>
              <span>Instrumen Guru &bull; Observasi Pembelajaran Oleh Teman Sejawat</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Observasi Teman Sejawat
            </h1>
            <p className="text-sm text-indigo-100/80 max-w-2xl leading-relaxed">
              Instrumen pengamatan pembelajaran di kelas antar pendidik untuk saling bertukar praktik baik, menelaah kesesuaian sintaks mengajar dengan Modul Ajar/RPP, dan refleksi pedagogis.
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

      {/* PENUGASAN SAYA BREADCRUMB CARD */}
      {myAssignment && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white font-bold text-lg shadow-md shadow-indigo-600/30">
                🎯
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                  Tugas Observasi Anda (Ditetapkan Kepala Sekolah):
                </p>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Mengobservasi: {myAssignment.target_teacher_name} ({myAssignment.target_subject} - Kelas {myAssignment.target_class || "X"})
                </h3>
              </div>
            </div>
            <div className="text-xs text-indigo-900 dark:text-indigo-200 font-semibold">
              📅 Jadwal: {myAssignment.observation_date_formatted || myAssignment.observation_date} &bull; {myAssignment.room || "Ruang Kelas"}
            </div>
          </div>
        </div>
      )}

      {/* TABS */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 space-x-4">
        <button
          type="button"
          onClick={() => setActiveTab("observe")}
          className={`pb-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 ${
            activeTab === "observe"
              ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span>✍️</span>
          <span>Isi Lembar Observasi Rekan Guru</span>
          {existingMySubmission && (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
              Terkirim ✓
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("my_feedback")}
          className={`pb-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 ${
            activeTab === "my_feedback"
              ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span>📬</span>
          <span>Umpan Balik Observasi Terhadap Saya</span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
            {feedbackAboutMe.length}
          </span>
        </button>
      </div>

      {/* FORM OBSERVASI */}
      {activeTab === "observe" && activeRecord && (
        <div className="space-y-6">
          {/* IDENTITAS OBSERVASI BOX */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 border-b pb-2">
              Identitas Pengamatan
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Nama Guru Yang Diamati</label>
                <div className="font-bold text-slate-900 dark:text-white">{activeRecord.target_teacher_name}</div>
                <div className="text-[10px] text-slate-500 font-mono">NIP. {activeRecord.target_teacher_nip || "-"}</div>
              </div>
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Mata Pelajaran &amp; Kelas</label>
                <div className="font-bold text-slate-900 dark:text-white">
                  {activeRecord.subject} &bull; Kelas {activeRecord.class_name}
                </div>
              </div>
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Penilai / Teman Sejawat</label>
                <div className="font-bold text-slate-900 dark:text-white">{activeRecord.observer_name}</div>
                <div className="text-[10px] text-slate-500 font-mono">NIP. {activeRecord.observer_nip || "-"}</div>
              </div>
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Hari &amp; Tanggal Observasi</label>
                <input
                  type="date"
                  value={activeRecord.observation_date}
                  onChange={(e) =>
                    setActiveRecord({
                      ...activeRecord,
                      observation_date: e.target.value,
                      observation_date_formatted: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 p-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
          </div>

          {/* TABEL 11 ASPEK PENGAMATAN */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="p-4 border-b bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  Rubrik Penilaian Pembelajaran Oleh Teman Sejawat
                </h3>
                <p className="text-xs text-slate-500">
                  Tentukan kesesuaian dengan RPP dan berikan saran / catatan hasil diskusi refleksi.
                </p>
              </div>
              <button
                type="button"
                onClick={handleApplySmartRecommendation}
                className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 transition"
              >
                ⚡ Isi Cepat Rekomendasi
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider dark:bg-slate-800">
                  <tr>
                    <th className="py-3 px-4 w-10 text-center">No</th>
                    <th className="py-3 px-4 w-56">Aspek Yang Diamati</th>
                    <th className="py-3 px-4 w-36 text-center">Kesesuaian RPP</th>
                    <th className="py-3 px-4">Saran / Hasil Diskusi / Refleksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeRecord.items.map((item, idx) => {
                    const isNewCategory =
                      idx === 0 || item.category !== activeRecord.items[idx - 1].category;

                    return (
                      <React.Fragment key={item.item_no}>
                        {isNewCategory && (
                          <tr className="bg-indigo-50/50 dark:bg-indigo-950/20 font-black text-indigo-900 dark:text-indigo-300">
                            <td colSpan={4} className="py-2 px-4 uppercase tracking-wide text-[11px]">
                              {item.category}
                            </td>
                          </tr>
                        )}
                        <tr className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                          <td className="py-3 px-4 text-center font-bold text-slate-400">{item.item_no}</td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900 dark:text-white">{item.aspect}</div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-slate-800 border">
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = [...activeRecord.items];
                                  updated[idx].compliance = "sesuai";
                                  setActiveRecord({ ...activeRecord, items: updated });
                                }}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                                  item.compliance === "sesuai"
                                    ? "bg-emerald-600 text-white shadow-sm"
                                    : "text-slate-500 hover:text-slate-800"
                                }`}
                              >
                                ✓ Sesuai
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = [...activeRecord.items];
                                  updated[idx].compliance = "tidak_sesuai";
                                  setActiveRecord({ ...activeRecord, items: updated });
                                }}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                                  item.compliance === "tidak_sesuai"
                                    ? "bg-rose-600 text-white shadow-sm"
                                    : "text-slate-500 hover:text-slate-800"
                                }`}
                              >
                                ✕ Tidak
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <input
                              type="text"
                              value={item.notes}
                              onChange={(e) => {
                                const updated = [...activeRecord.items];
                                updated[idx].notes = e.target.value;
                                setActiveRecord({ ...activeRecord, items: updated });
                              }}
                              className="w-full rounded-xl border border-slate-200 p-2 text-xs dark:border-slate-700 dark:bg-slate-800 font-medium"
                              placeholder="Masukkan saran / hasil diskusi..."
                            />
                          </td>
                        </tr>
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* SARAN TINDAK LANJUT UMUM */}
            <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <label className="font-bold text-slate-900 dark:text-white text-xs block">
                Saran Tindak Lanjut Secara Umum:
              </label>
              <textarea
                rows={3}
                value={activeRecord.general_follow_up_advice}
                onChange={(e) =>
                  setActiveRecord({
                    ...activeRecord,
                    general_follow_up_advice: e.target.value,
                  })
                }
                className="w-full rounded-2xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                placeholder="Tuliskan catatan apresiatif dan rekomendasi tindak lanjut..."
              />
            </div>

            {/* ACTION BAR */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="text-xs text-slate-500">
                Laporan yang disimpan akan otomatis masuk ke akun <strong>Kepala Sekolah</strong>.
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
                  onClick={handleSaveObservation}
                  className="rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-black text-white hover:bg-indigo-700 shadow-md shadow-indigo-600/30 transition disabled:opacity-50"
                >
                  {submitting ? "Menyimpan..." : "💾 Simpan & Kirim ke Kepala Sekolah"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FEEDBACK ABOUT ME TAB */}
      {activeTab === "my_feedback" && (
        <div className="space-y-4">
          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Hasil Pengamatan Pembelajaran oleh Teman Sejawat Terhadap Anda
            </h3>
            <p className="text-xs text-slate-500">
              Umpan balik dan saran konstruktif dari rekan guru yang mengamati kelas Anda.
            </p>
          </div>

          {feedbackAboutMe.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-400">
              Belum ada laporan observasi teman sejawat yang diserahkan untuk Anda.
            </div>
          ) : (
            feedbackAboutMe.map((rec) => (
              <div
                key={rec.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3"
              >
                <div className="flex items-center justify-between border-b pb-3">
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                      Diobservasi oleh: {rec.observer_name}
                    </h4>
                    <p className="text-xs text-slate-500">
                      Mata Pelajaran: {rec.subject} &bull; Tanggal: {rec.observation_date_formatted || rec.observation_date}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveRecord(rec);
                      setShowPrint(true);
                    }}
                    className="rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-600 hover:bg-indigo-100"
                  >
                    🖨️ Cetak Lembar Ini
                  </button>
                </div>
                <div className="text-xs bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border">
                  <p className="font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Saran Tindak Lanjut dari Observer:
                  </p>
                  <p className="italic text-slate-600 dark:text-slate-400 leading-relaxed">
                    "{rec.general_follow_up_advice}"
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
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
          #teacher-peer-obs-printable-area, #teacher-peer-obs-printable-area * {
            visibility: visible;
          }
          #teacher-peer-obs-printable-area {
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
