"use client";

import { ChangeEvent, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  downloadInstrumentTemplate,
  parseInstrumentFile,
  type ParseInstrumentFileResult,
  type ParsedStage,
} from "@/utils/excel/instrumentTemplate";

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
};

export const TARGET_ROLE_OPTIONS = [
  {
    id: "Warga Sekolah",
    label: "Warga Sekolah (Umum)",
    subtitle: "Instrumen umum dan sama untuk Guru, Tendik, dan Siswa",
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
    subtitle: "Khusus pemetaan pola pikir pembelajaran guru",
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
    subtitle: "Khusus pemetaan pola pikir staf & tata usaha",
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
    subtitle: "Khusus pemetaan pola pikir dan motivasi belajar murid",
    badgeColor: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300 border-sky-300",
    icon: (
      <svg className="w-5 h-5 text-sky-600 dark:text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" />
      </svg>
    ),
  },
];

export default function AddInstrumentModal({ open, onClose, onCreated }: Props) {
  const [targetRole, setTargetRole] = useState("Warga Sekolah");
  const [title, setTitle] = useState("Instrumen Pemetaan Pola Pikir (Warga Sekolah)");
  const [description, setDescription] = useState(
    "Instrumen asesmen diagnostik pola pikir pembelajaran mendalam untuk seluruh warga sekolah (Guru, Tendik, Siswa)."
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [parseResult, setParseResult] = useState<ParseInstrumentFileResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  if (!open) return null;

  const handleRoleChange = (newRole: string) => {
    setTargetRole(newRole);
    if (newRole === "Warga Sekolah") {
      setTitle("Instrumen Pemetaan Pola Pikir (Warga Sekolah)");
      setDescription("Instrumen asesmen diagnostik pola pikir pembelajaran mendalam untuk seluruh warga sekolah (Guru, Tendik, Siswa).");
    } else if (newRole === "Guru") {
      setTitle("Instrumen Pemetaan Pola Pikir (Guru)");
      setDescription("Instrumen asesmen diagnostik pola pikir pembelajaran mendalam khusus Guru.");
    } else if (newRole === "Tendik") {
      setTitle("Instrumen Pemetaan Pola Pikir (Tendik)");
      setDescription("Instrumen asesmen diagnostik pola pikir pembelajaran mendalam khusus Tenaga Kependidikan.");
    } else if (newRole === "Siswa") {
      setTitle("Instrumen Pemetaan Pola Pikir (Siswa)");
      setDescription("Instrumen asesmen diagnostik pola pikir pembelajaran mendalam khusus Siswa.");
    }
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

    setSubmitting(true);
    setErrorMsg("");

    try {
      let fileAttachmentUrl = "";

      // Upload document file to Supabase storage if file is selected
      if (selectedFile) {
        try {
          const fileExt = selectedFile.name.split(".").pop() || "bin";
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

      // 1. Create Instrument Record
      const finalDescription = fileAttachmentUrl
        ? `${description.trim()}\n\n[Lampiran Dokumen: ${selectedFile?.name}](${fileAttachmentUrl})`
        : description.trim();

      const { data: newInst, error: errInst } = await supabase
        .from("instruments")
        .insert({
          title: title.trim(),
          description: finalDescription,
          target_role: targetRole,
          is_active: false,
        })
        .select()
        .single();

      if (errInst) throw errInst;

      // 2. Stages to Insert (from parsed file or standard defaults)
      const stagesData: ParsedStage[] = parseResult?.stages || [
        {
          stage_number: 1,
          title: "Tahap 1: Pemetaan Awal",
          description: "",
          required_questions_count: 10,
          questions: Array.from({ length: 10 }, (_, i) => ({
            order_number: i + 1,
            question_text: `[Kosong] Tuliskan pertanyaan untuk Tahap 1 - Soal ${i + 1}`,
          })),
        },
        {
          stage_number: 2,
          title: "Tahap 2: Pemetaan Mendalam",
          description: "",
          required_questions_count: 20,
          questions: Array.from({ length: 20 }, (_, i) => ({
            order_number: i + 1,
            question_text: `[Kosong] Tuliskan pertanyaan untuk Tahap 2 - Soal ${i + 1}`,
          })),
        },
        {
          stage_number: 3,
          title: "Tahap 3: Pemetaan Alternatif",
          description: "",
          required_questions_count: 8,
          questions: Array.from({ length: 8 }, (_, i) => ({
            order_number: i + 1,
            question_text: `[Kosong] Tuliskan pertanyaan untuk Tahap 3 - Soal ${i + 1}`,
          })),
        },
      ];

      // 3. Insert Stages
      const stagesToInsert = stagesData.map((s) => ({
        instrument_id: newInst.id,
        stage_number: s.stage_number,
        title: s.title,
        description: s.description || "",
        required_questions_count: s.required_questions_count || s.questions.length,
      }));

      const { data: createdStages, error: errStages } = await supabase
        .from("instrument_stages")
        .insert(stagesToInsert)
        .select();

      if (errStages) throw errStages;

      // 4. Insert Questions for each created stage
      const questionsToInsert: any[] = [];
      createdStages.forEach((dbStage) => {
        const sourceStage = stagesData.find((s) => s.stage_number === dbStage.stage_number);
        if (sourceStage && sourceStage.questions.length > 0) {
          sourceStage.questions.forEach((q) => {
            questionsToInsert.push({
              stage_id: dbStage.id,
              question_text: q.question_text,
              order_number: q.order_number,
            });
          });
        }
      });

      if (questionsToInsert.length > 0) {
        const { error: errQ } = await supabase.from("questions").insert(questionsToInsert);
        if (errQ) throw errQ;
      }

      onCreated();
      onClose();
    } catch (err: any) {
      setErrorMsg("Gagal membuat instrumen: " + (err.message || "Terjadi kesalahan internal."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/30">
          <div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
              <span className="p-2 rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </span>
              Tambah Instrumen Baru
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Buat master instrumen, pilih target responden, dan unggah data file (Word, PDF, Excel).
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800 dark:text-slate-200">
          
          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/30 dark:border-rose-800 dark:text-rose-300 text-sm flex items-center gap-3">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 1. Target Responden */}
          <div className="space-y-2">
            <label className="block text-sm font-bold text-slate-900 dark:text-white">
              1. Pilih Target Responden <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TARGET_ROLE_OPTIONS.map((opt) => {
                const isSelected = targetRole === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleRoleChange(opt.id)}
                    className={`p-3.5 rounded-2xl border text-left transition flex items-start gap-3 relative ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 dark:border-indigo-500 shadow-sm"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 flex-shrink-0 mt-0.5">
                      {opt.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">
                          {opt.label}
                        </span>
                        {isSelected && (
                          <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                        {opt.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Informasi Instrumen */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-900 dark:text-white mb-1">
                2. Judul Instrumen <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Instrumen Pemetaan Pola Pikir (Warga Sekolah)"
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
                placeholder="Tuliskan tujuan atau penjelasan umum mengenai instrumen ini..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-950 text-slate-900 dark:text-white text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition resize-none"
              />
            </div>
          </div>

          {/* 3. Upload Berkas Dokumen (Word, PDF, Excel) */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="block text-sm font-bold text-slate-900 dark:text-white">
                3. Unggah Berkas Instrumen <span className="text-xs font-normal text-slate-500">(Opsional: Word, PDF, Excel)</span>
              </label>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Unduh Template Excel
              </button>
            </div>

            {!selectedFile ? (
              <label className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-400 rounded-2xl p-6 text-center cursor-pointer block transition bg-slate-50/50 dark:bg-slate-800/20 group">
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.docx,.doc,.pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="flex flex-col items-center gap-2">
                  <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                  </div>
                  <div>
                    <span className="font-bold text-sm text-indigo-600 dark:text-indigo-400">
                      Klik untuk memilih berkas
                    </span>{" "}
                    <span className="text-sm text-slate-500">atau tarik file ke sini</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                      Word (.docx, .doc)
                    </span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300">
                      PDF (.pdf)
                    </span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                      Excel (.xlsx, .xls)
                    </span>
                  </div>
                </div>
              </label>
            ) : (
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-400 font-bold text-xs uppercase">
                      {selectedFile.name.split(".").pop() || "FILE"}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate max-w-sm">
                        {selectedFile.name}
                      </h4>
                      <p className="text-xs text-slate-500">
                        {(selectedFile.size / 1024).toFixed(1)} KB &bull; {parseResult?.fileType.toUpperCase()}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-900/30 transition text-xs font-bold"
                  >
                    Ganti File
                  </button>
                </div>

                {parsing ? (
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <div className="w-3.5 h-3.5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                    <span>Menganalisis isi dokumen...</span>
                  </div>
                ) : parseResult ? (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        {parseResult.fileType === "excel"
                          ? `Total ${parseResult.totalQuestions} butir soal terdeteksi dari Excel`
                          : "Dokumen berhasil dilampirkan & disiapkan kerangka 3 tahapan"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowPreview(!showPreview)}
                        className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
                      >
                        {showPreview ? "Tutup Rincian" : "Lihat Rincian"}
                      </button>
                    </div>

                    {showPreview && (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                        {parseResult.stages.map((stg) => (
                          <div key={stg.stage_number} className="flex justify-between items-center py-1">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              {stg.title}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold">
                              {stg.questions.length} Soal
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            )}
          </div>

          <div className="p-3.5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 text-xs text-indigo-800 dark:text-indigo-300 leading-relaxed">
            💡 <strong>Catatan:</strong> Instrumen baru akan dibuat dalam status <strong>Draft</strong>. Anda dapat meninjau dan mengedit setiap butir soal sebelum mengaktifkannya untuk responden.
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-200 dark:border-slate-800 flex justify-end items-center gap-3 bg-slate-50/50 dark:bg-slate-800/30">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl font-bold text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="px-6 py-2.5 rounded-xl font-bold text-sm bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/25 transition disabled:opacity-50 flex items-center gap-2"
          >
            {submitting ? (
              <>
                <svg className="w-4 h-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Menyimpan Instrumen...
              </>
            ) : (
              "Buat & Simpan Instrumen"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
