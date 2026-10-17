"use client";

import { ChangeEvent, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  downloadInstrumentTemplate,
  parseInstrumentFile,
  type ParseInstrumentFileResult,
  type ParsedStage,
} from "@/utils/excel/instrumentTemplate";
import { createAdminInstrument } from "@/services/instruments/instrumentsAdmin";
import { type SchoolItem } from "@/services/schools/schools";
import {
  formatQuestionText,
  type QuestionType,
  type StatementFormat,
} from "@/lib/question-types";

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
};

export const TARGET_ROLE_OPTIONS = [
  {
    id: "Warga Sekolah",
    label: "Warga Sekolah (Semua)",
    subtitle: "Instrumen umum dan serentak untuk Guru, Tendik, Siswa, Komite, Wali Siswa, dan Masyarakat",
    badgeColor: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-300",
    icon: (
      <svg className="w-5 h-5 text-emerald-600 dark:text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
    ),
  },
  {
    id: "Guru",
    label: "Guru / Pendidik",
    subtitle: "Khusus kuesioner pembelajaran dan kinerja guru",
    badgeColor: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 border-indigo-300",
    icon: (
      <svg className="w-5 h-5 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
  },
  {
    id: "Tendik",
    label: "Tendik / Tenaga Kependidikan",
    subtitle: "Khusus kuesioner staf & administrasi sekolah",
    badgeColor: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-amber-300",
    icon: (
      <svg className="w-5 h-5 text-amber-600 dark:text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    id: "Siswa",
    label: "Siswa / Peserta Didik",
    subtitle: "Khusus kuesioner dan evaluasi belajar murid",
    badgeColor: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300 border-sky-300",
    icon: (
      <svg className="w-5 h-5 text-sky-600 dark:text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" />
      </svg>
    ),
  },
  {
    id: "Komite",
    label: "Komite Sekolah",
    subtitle: "Khusus kuesioner pengurus & anggota komite sekolah",
    badgeColor: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 border-purple-300",
    icon: (
      <svg className="w-5 h-5 text-purple-600 dark:text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
    ),
  },
  {
    id: "Wali Siswa",
    label: "Wali Siswa / Orang Tua",
    subtitle: "Khusus kuesioner orang tua & wali murid",
    badgeColor: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 border-rose-300",
    icon: (
      <svg className="w-5 h-5 text-rose-600 dark:text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ),
  },
  {
    id: "Masyarakat",
    label: "Tokoh Masyarakat / Mitra",
    subtitle: "Khusus kuesioner tokoh masyarakat & mitra sekolah",
    badgeColor: "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300 border-teal-300",
    icon: (
      <svg className="w-5 h-5 text-teal-600 dark:text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
      </svg>
    ),
  },
  {
    id: "Kepala Sekolah",
    label: "Kepala Sekolah",
    subtitle: "Khusus instrumen supervisi dan evaluasi manajerial/akademik kepala sekolah",
    badgeColor: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300 border-cyan-300",
    icon: (
      <svg className="w-5 h-5 text-cyan-600 dark:text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
];

type ManualQuestionItem = {
  id: string;
  type: QuestionType;
  statementFormat: StatementFormat;
  cleanText: string;
};

export default function AddInstrumentModal({ open, onClose, onCreated }: Props) {
  const [targetRole, setTargetRole] = useState("Warga Sekolah");
  const [title, setTitle] = useState("Instrumen Kuesioner (Warga Sekolah)");
  const [description, setDescription] = useState(
    "Instrumen kuesioner untuk seluruh warga sekolah (Guru, Tendik, Siswa, Komite, Wali Siswa, Masyarakat)."
  );

  // Creation mode: Manual input (2 choices: Statement vs Essay) vs Upload Excel
  const [creationMode, setCreationMode] = useState<"MANUAL" | "EXCEL">("MANUAL");

  // Manual questions state
  const [manualQuestions, setManualQuestions] = useState<ManualQuestionItem[]>([
    {
      id: "q_1",
      type: "statement",
      statementFormat: "ya_tidak",
      cleanText: "",
    },
  ]);

  // Multi-school target scope state
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [schoolTargetType, setSchoolTargetType] = useState<"ALL" | "SPECIFIC">("ALL");
  const [selectedSchoolIds, setSelectedSchoolIds] = useState<string[]>([]);

  // Excel upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [parseResult, setParseResult] = useState<ParseInstrumentFileResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    async function loadSchoolsList() {
      try {
        const { data } = await supabase
          .from("schools")
          .select("id, name, code, is_active")
          .eq("is_active", true)
          .order("name", { ascending: true });
        setSchools((data as any) || []);
      } catch (err) {
        console.error("Gagal memuat daftar sekolah:", err);
      }
    }
    if (open) {
      loadSchoolsList();
    }
  }, [open]);

  if (!open) return null;

  const handleRoleChange = (newRole: string) => {
    setTargetRole(newRole);
    if (newRole === "Warga Sekolah") {
      setTitle("Instrumen Kuesioner (Warga Sekolah)");
      setDescription("Instrumen kuesioner untuk seluruh warga sekolah (Guru, Tendik, Siswa, Komite, Wali Siswa, Masyarakat).");
    } else if (newRole === "Guru") {
      setTitle("Instrumen Kuesioner (Guru / Pendidik)");
      setDescription("Instrumen kuesioner dan evaluasi khusus Guru / Pendidik.");
    } else if (newRole === "Tendik") {
      setTitle("Instrumen Kuesioner (Tendik)");
      setDescription("Instrumen kuesioner dan evaluasi khusus Tenaga Kependidikan.");
    } else if (newRole === "Siswa") {
      setTitle("Instrumen Kuesioner (Siswa / Peserta Didik)");
      setDescription("Instrumen kuesioner dan evaluasi khusus Siswa / Peserta Didik.");
    } else if (newRole === "Komite") {
      setTitle("Instrumen Kuesioner (Komite Sekolah)");
      setDescription("Instrumen kuesioner dan aspirasi khusus Komite Sekolah.");
    } else if (newRole === "Wali Siswa") {
      setTitle("Instrumen Kuesioner (Wali Siswa)");
      setDescription("Instrumen kuesioner dan umpan balik khusus Orang Tua / Wali Murid.");
    } else if (newRole === "Masyarakat") {
      setTitle("Instrumen Kuesioner (Tokoh Masyarakat & Mitra)");
      setDescription("Instrumen kuesioner khusus Tokoh Masyarakat dan Mitra Sekolah.");
    }
  };

  const toggleSchoolSelection = (schoolId: string) => {
    setSelectedSchoolIds((prev) =>
      prev.includes(schoolId) ? prev.filter((id) => id !== schoolId) : [...prev, schoolId]
    );
  };

  const handleAddQuestionRow = (type: QuestionType = "statement") => {
    setManualQuestions((prev) => [
      ...prev,
      {
        id: `q_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        type,
        statementFormat: "ya_tidak",
        cleanText: "",
      },
    ]);
  };

  const handleRemoveQuestionRow = (id: string) => {
    if (manualQuestions.length <= 1) return;
    setManualQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const handleUpdateQuestion = (id: string, updates: Partial<ManualQuestionItem>) => {
    setManualQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, ...updates } : q))
    );
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setErrorMsg("");
    setParsing(true);

    try {
      const result = await parseInstrumentFile(file);
      setParseResult(result);
    } catch (err: any) {
      setErrorMsg("Gagal membaca file: " + (err.message || "Format file tidak valid."));
      setParseResult(null);
    } finally {
      setParsing(false);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setParseResult(null);
    setErrorMsg("");
  };

  const handleDownloadTemplate = async () => {
    try {
      await downloadInstrumentTemplate(targetRole);
    } catch (err: any) {
      alert("Gagal mengunduh template: " + err.message);
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      setErrorMsg("Judul instrumen tidak boleh kosong.");
      return;
    }

    if (schoolTargetType === "SPECIFIC" && selectedSchoolIds.length === 0) {
      setErrorMsg("Silakan pilih minimal 1 sekolah penerima akses instrumen.");
      return;
    }

    // Validation for manual questions if in MANUAL mode
    if (creationMode === "MANUAL") {
      const emptyItemIndex = manualQuestions.findIndex((q) => !q.cleanText.trim());
      if (emptyItemIndex !== -1) {
        setErrorMsg(`Teks butir pertanyaan No. ${emptyItemIndex + 1} belum diisi.`);
        return;
      }
    }

    // Validation for Excel mode if file is selected
    if (creationMode === "EXCEL" && !parseResult) {
      setErrorMsg("Silakan pilih file Excel instrumen yang valid terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    try {
      let fileAttachmentUrl = "";

      // Upload document file to Supabase storage if file is selected in Excel mode
      if (creationMode === "EXCEL" && selectedFile) {
        try {
          const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
          const storagePath = `instruments/${Date.now()}_${safeName}`;

          const { error: uploadError } = await supabase.storage
            .from("public_assets")
            .upload(storagePath, selectedFile, { upsert: true });

          if (!uploadError) {
            const { data: urlData } = supabase.storage
              .from("public_assets")
              .getPublicUrl(storagePath);
            fileAttachmentUrl = urlData?.publicUrl || "";
          }
        } catch (storageErr) {
          console.warn("Storage upload warning (proceeding with db creation):", storageErr);
        }
      }

      // 1. Final description
      const finalDescription = fileAttachmentUrl
        ? `${description.trim()}\n\n[Lampiran Dokumen: ${selectedFile?.name}](${fileAttachmentUrl})`
        : description.trim();

      // 2. Stages to Insert
      let stagesData: ParsedStage[] = [];

      if (creationMode === "EXCEL" && parseResult) {
        stagesData = parseResult.stages;
      } else {
        // Manual mode: 1 clean stage containing the questions created by the user
        stagesData = [
          {
            stage_number: 1,
            title: "Daftar Butir Instrumen",
            description: description.trim() || "Kuesioner evaluasi dan refleksi",
            required_questions_count: manualQuestions.length,
            questions: manualQuestions.map((q, idx) => ({
              order_number: idx + 1,
              question_text: formatQuestionText(q.cleanText, q.type, q.statementFormat),
            })),
          },
        ];
      }

      // 3. Target Scope Sekolah
      const targetIds = schools.length <= 1 || schoolTargetType === "ALL" ? ["ALL"] : selectedSchoolIds;

      // 4. Create Instrument via Admin API
      await createAdminInstrument({
        title: title.trim(),
        description: finalDescription,
        target_role: targetRole,
        is_active: false,
        school_ids: targetIds,
        stages: stagesData.map((s) => ({
          stage_number: s.stage_number,
          title: s.title,
          description: s.description || "",
          required_questions_count: s.required_questions_count,
          questions: s.questions?.map((q) => ({
            order_number: q.order_number,
            question_text: q.question_text,
          })),
        })),
      });

      onCreated();
      onClose();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Gagal membuat instrumen.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden my-8">
        
        {/* Header Modal */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">
                Buat Instrumen Baru
              </h2>
              <p className="text-xs text-slate-500">
                Pilih target responden, atur butir pertanyaan (tipe pernyataan / uraian), atau unggah berkas Excel.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto custom-scrollbar">
          
          {errorMsg && (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {/* 1. Target Responden */}
          <div className="space-y-2">
            <label className="block text-sm font-bold text-slate-900 dark:text-white">
              1. Target Responden Instrumen <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {TARGET_ROLE_OPTIONS.map((opt) => {
                const isSelected = targetRole === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleRoleChange(opt.id)}
                    className={`p-3 rounded-2xl border text-left transition flex items-start gap-2.5 relative ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 dark:border-indigo-500 shadow-sm"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <div className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 flex-shrink-0 mt-0.5">
                      {opt.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                          {opt.label}
                        </span>
                        {isSelected && (
                          <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0"></span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                        {opt.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Cakupan Akses Sekolah (Jika multi-sekolah > 1) */}
          {schools.length > 1 && (
            <div className="space-y-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800">
              <label className="block text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>🏫</span>
                <span>2. Opsi Sekolah yang Bisa Akses Instrumen Ini</span>
              </label>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSchoolTargetType("ALL")}
                  className={`p-3 rounded-xl border text-left text-xs font-bold transition flex items-center gap-2.5 ${
                    schoolTargetType === "ALL"
                      ? "border-indigo-600 bg-indigo-100/70 text-indigo-900 dark:bg-indigo-900/40 dark:text-indigo-200 dark:border-indigo-500"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <span className="text-base">🌐</span>
                  <div>
                    <div>Semua Sekolah (Global)</div>
                    <div className="text-[10px] font-normal opacity-80">Berlaku untuk seluruh sekolah</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSchoolTargetType("SPECIFIC")}
                  className={`p-3 rounded-xl border text-left text-xs font-bold transition flex items-center gap-2.5 ${
                    schoolTargetType === "SPECIFIC"
                      ? "border-indigo-600 bg-indigo-100/70 text-indigo-900 dark:bg-indigo-900/40 dark:text-indigo-200 dark:border-indigo-500"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <span className="text-base">🏫</span>
                  <div>
                    <div>Khusus Sekolah Pilihan</div>
                    <div className="text-[10px] font-normal opacity-80">Hanya sekolah tertentu yang dipilih</div>
                  </div>
                </button>
              </div>

              {schoolTargetType === "SPECIFIC" && (
                <div className="pt-2 space-y-2 border-t border-slate-200 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Pilih sekolah yang berhak mengakses:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto p-1">
                    {schools.map((sch) => {
                      const isChecked = selectedSchoolIds.includes(sch.id);
                      return (
                        <label
                          key={sch.id}
                          onClick={() => toggleSchoolSelection(sch.id)}
                          className={`flex items-center gap-2.5 p-2 rounded-xl border text-xs cursor-pointer transition ${
                            isChecked
                              ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 font-bold text-indigo-900 dark:text-indigo-200"
                              : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}}
                            className="rounded text-indigo-600 focus:ring-indigo-500"
                          />
                          <span className="truncate">{sch.name}</span>
                          {sch.code && (
                            <span className="text-[10px] font-mono opacity-60">({sch.code})</span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. Informasi Instrumen */}
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-bold text-slate-900 dark:text-white mb-1">
                {schools.length > 1 ? "3." : "2."} Judul Instrumen <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Masukkan judul instrumen..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-950 text-slate-900 dark:text-white font-semibold text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-900 dark:text-white mb-1">
                Deskripsi & Keterangan Instrumen
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tuliskan tujuan atau penjelasan mengenai instrumen ini..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-950 text-slate-900 dark:text-white text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition resize-none"
              />
            </div>
          </div>

          {/* 4. Metode Pembuatan Butir Pertanyaan */}
          <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="block text-sm font-bold text-slate-900 dark:text-white">
                {schools.length > 1 ? "4." : "3."} Pengaturan Butir Pertanyaan / Kuesioner
              </label>
              
              {/* Tab Selector: Manual vs Excel */}
              <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setCreationMode("MANUAL")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                    creationMode === "MANUAL"
                      ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                  }`}
                >
                  <span>✍️</span>
                  <span>Input Butir Manual</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCreationMode("EXCEL")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                    creationMode === "EXCEL"
                      ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                  }`}
                >
                  <span>📊</span>
                  <span>Unggah Berkas Excel</span>
                </button>
              </div>
            </div>

            {/* TAB 1: INPUT MANUAL (Pilihan 1: Pernyataan vs Pilihan 2: Uraian) */}
            {creationMode === "MANUAL" && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Tersedia 2 Pilihan Tipe Butir Pertanyaan:
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      <strong>1. Pernyataan:</strong> Pilihan respon (Ya/Tidak, Setuju/Tidak Setuju, atau Skala 4). <br className="hidden sm:inline" />
                      <strong>2. Uraian:</strong> Responden mengisi dengan mengetikkan penjelasan bebas.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleAddQuestionRow("statement")}
                      className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-xs flex items-center gap-1"
                    >
                      <span>+ Pernyataan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddQuestionRow("essay")}
                      className="px-2.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition shadow-xs flex items-center gap-1"
                    >
                      <span>+ Uraian</span>
                    </button>
                  </div>
                </div>

                {/* List Butir Pertanyaan Manual */}
                <div className="space-y-3">
                  {manualQuestions.map((q, idx) => {
                    const isStatement = q.type === "statement";
                    const isEssay = q.type === "essay";

                    return (
                      <div
                        key={q.id}
                        className={`p-3.5 rounded-2xl border transition space-y-3 ${
                          isEssay
                            ? "bg-purple-50/20 dark:bg-purple-950/20 border-purple-200 dark:border-purple-900/60"
                            : "bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800"
                        }`}
                      >
                        {/* Header Butir */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black text-xs flex items-center justify-center">
                              {idx + 1}
                            </span>
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                              Butir Pertanyaan No. {idx + 1}
                            </span>
                          </div>

                          {/* Pilihan Tipe: Pernyataan vs Uraian */}
                          <div className="flex items-center gap-2">
                            <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px] font-bold">
                              <button
                                type="button"
                                onClick={() => handleUpdateQuestion(q.id, { type: "statement" })}
                                className={`px-2.5 py-1 rounded-lg transition ${
                                  isStatement
                                    ? "bg-indigo-600 text-white shadow-xs"
                                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                                }`}
                              >
                                🔘 1. Pernyataan (Pilihan)
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateQuestion(q.id, { type: "essay" })}
                                className={`px-2.5 py-1 rounded-lg transition ${
                                  isEssay
                                    ? "bg-purple-600 text-white shadow-xs"
                                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                                }`}
                              >
                                📝 2. Uraian (Mengetik)
                              </button>
                            </div>

                            {manualQuestions.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveQuestionRow(q.id)}
                                className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition text-xs"
                                title="Hapus Butir Ini"
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Format Opsi jika Tipe Pernyataan */}
                        {isStatement && (
                          <div className="flex items-center gap-2 flex-wrap bg-slate-50 dark:bg-slate-900 p-2 rounded-xl border border-slate-200/80 dark:border-slate-800">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              Format Opsi:
                            </span>
                            {[
                              { id: "ya_tidak", label: "Ya / Tidak" },
                              { id: "setuju_tidak", label: "Setuju / Tidak Setuju" },
                              { id: "skala_4", label: "Skala 4 Tingkat (Sangat Setuju - Sangat Tidak Setuju)" },
                            ].map((fmt) => (
                              <button
                                key={fmt.id}
                                type="button"
                                onClick={() => handleUpdateQuestion(q.id, { statementFormat: fmt.id as any })}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                                  q.statementFormat === fmt.id
                                    ? "bg-indigo-600 text-white shadow-xs"
                                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-300"
                                }`}
                              >
                                {fmt.label}
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Text Area Butir */}
                        <div>
                          <textarea
                            rows={2}
                            value={q.cleanText}
                            onChange={(e) => handleUpdateQuestion(q.id, { cleanText: e.target.value })}
                            placeholder={
                              isEssay
                                ? "Tuliskan pertanyaan uraian atau instruksi yang harus diketik responden..."
                                : "Tuliskan butir pernyataan atau indikator yang akan dinilai responden..."
                            }
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition resize-none"
                          />
                        </div>

                        {/* Preview respon */}
                        <div className="text-[11px] text-slate-500 flex items-center gap-2">
                          <span className="font-semibold">Respon siswa/guru:</span>
                          {isEssay ? (
                            <span className="italic text-purple-600 dark:text-purple-400 font-medium">
                              [Kotak isian teks untuk mengetik jawaban bebas]
                            </span>
                          ) : q.statementFormat === "ya_tidak" ? (
                            <span className="inline-flex gap-1">
                              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold text-[10px]">Ya</span>
                              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 font-bold text-[10px]">Tidak</span>
                            </span>
                          ) : q.statementFormat === "setuju_tidak" ? (
                            <span className="inline-flex gap-1">
                              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold text-[10px]">Setuju</span>
                              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 font-bold text-[10px]">Tidak Setuju</span>
                            </span>
                          ) : (
                            <span className="inline-flex gap-1 text-[10px]">
                              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">Sangat Setuju</span>
                              <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 font-bold">Setuju</span>
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">Tidak Setuju</span>
                              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">Sangat Tidak Setuju</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Tombol Tambah Baris */}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-slate-500 font-semibold">
                    Total: {manualQuestions.length} butir pertanyaan
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleAddQuestionRow("statement")}
                      className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition flex items-center gap-1.5 border border-slate-300 dark:border-slate-700"
                    >
                      <span>+ Tambah Pernyataan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddQuestionRow("essay")}
                      className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition flex items-center gap-1.5 border border-slate-300 dark:border-slate-700"
                    >
                      <span>+ Tambah Uraian</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: UNGGAH BERKAS EXCEL */}
            {creationMode === "EXCEL" && (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Unggah file Excel instrumen (.xlsx)
                  </span>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    <span>Unduh Format Excel</span>
                  </button>
                </div>

                {!selectedFile ? (
                  <label className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-400 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer bg-slate-50 dark:bg-slate-950/50 transition group">
                    <div className="p-3 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition duration-200">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                    </div>
                    <span className="mt-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                      Klik untuk memilih file Excel instrumen
                    </span>
                    <span className="text-[11px] text-slate-400 mt-0.5">
                      Mendukung .xlsx, .xls, .docx, .pdf
                    </span>
                    <input
                      type="file"
                      accept=".xlsx, .xls, .docx, .doc, .pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-xl">📄</span>
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-xs sm:max-w-md">
                            {selectedFile.name}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {(selectedFile.size / 1024).toFixed(1)} KB • {selectedFile.name.split(".").pop()?.toUpperCase()}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveFile}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                      >
                        ✕
                      </button>
                    </div>

                    {parsing && (
                      <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                        <span className="w-3.5 h-3.5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></span>
                        <span>Menganalisis butir instrumen dari file...</span>
                      </div>
                    )}

                    {parseResult && (
                      <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-indigo-900/40 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          ✓ Ditemukan: {parseResult.totalQuestions} butir terbagi dalam {parseResult.stages.length} bagian
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowPreview(!showPreview)}
                          className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          {showPreview ? "Sembunyikan" : "Lihat Rincian"}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

        </div>

        {/* Footer Modal */}
        <div className="p-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3 bg-slate-50 dark:bg-slate-950/40">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || parsing}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-lg shadow-indigo-500/20 transition disabled:opacity-50 flex items-center gap-2"
          >
            {submitting ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                <span>Menyimpan...</span>
              </>
            ) : (
              <span>Simpan Instrumen</span>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
