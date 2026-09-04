"use client";

import { useEffect, useRef, useState } from "react";
import type { User } from "@/types/user";
import { uploadUserSignature, deleteUserSignature } from "@/services/users/users";

type Props = {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onSaved: (signatureUrl: string | null) => void;
};

function getPrimaryRoleName(user: User) {
  const role = user.profile_roles?.[0]?.roles;
  if (Array.isArray(role)) return role[0]?.name ?? "Guru / Tendik";
  return role?.name ?? "Guru / Tendik";
}

export default function UserBarcodeModal({ open, user, onClose, onSaved }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open && user) {
      setFile(null);
      setPreviewUrl(user.signature_url || null);
      setErrorMessage("");
      setSuccessMessage("");
    }
  }, [open, user]);

  if (!open || !user) return null;

  const roleName = getPrimaryRoleName(user);
  const identifier = user.employee_number || user.student_number || "-";
  const schoolName = user.schools?.name || "SMA NEGERI 1 SUMBERASIH";

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (selectedFile.size > 2 * 1024 * 1024) {
      setErrorMessage("Ukuran file terlalu besar. Maksimal 2MB.");
      return;
    }

    if (!selectedFile.type.startsWith("image/")) {
      setErrorMessage("Format file harus berupa gambar (PNG, JPG, SVG, WebP).");
      return;
    }

    setErrorMessage("");
    setFile(selectedFile);

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(selectedFile);
  };

  // Generate Barcode / Cap Tanda Tangan Digital Otomatis ke Canvas
  const handleGenerateAutomaticBarcode = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 440;
    canvas.height = 180;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background putih bersih
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Border ganda elegan (bingkai tanda tangan digital)
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#38bdf8";
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

    // Header Lembaga
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(11, 11, canvas.width - 22, 28);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(schoolName.toUpperCase(), canvas.width / 2, 29);

    // Label Dokumen Pengesahan
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText("TANDA TANGAN DIGITAL TERVERIFIKASI", canvas.width / 2, 58);

    // Gambar Barcode Garis-Garis (Code 128 Simulation)
    const barcodeY = 66;
    const barcodeHeight = 36;
    const startX = 35;
    const totalBars = 74;
    const seed = (identifier.replace(/\D/g, "") || "1234567890") + user.full_name;

    for (let i = 0; i < totalBars; i++) {
      const charCode = seed.charCodeAt(i % seed.length);
      const isThick = ((charCode + i * 7) % 3 === 0);
      const isGap = ((charCode + i * 3) % 5 === 0);

      if (!isGap) {
        ctx.fillStyle = "#0f172a";
        const width = isThick ? 3 : 1.5;
        const x = startX + i * 5;
        ctx.fillRect(x, barcodeY, width, barcodeHeight);
      }
    }

    // Nomor Barcode / NIP
    ctx.font = "10px monospace";
    ctx.fillStyle = "#475569";
    ctx.fillText(`*${identifier || "VERIFIED"}*`, canvas.width / 2, 115);

    // Garis Pemisah Halus
    ctx.strokeStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.moveTo(25, 122);
    ctx.lineTo(canvas.width - 25, 122);
    ctx.stroke();

    // Nama & Jabatan Penandatangan
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText(user.full_name, canvas.width / 2, 139);

    ctx.fillStyle = "#64748b";
    ctx.font = "10px sans-serif";
    const pos = user.positions?.name ? `${user.positions.name} • ` : "";
    ctx.fillText(`${pos}NIP. ${identifier}`, canvas.width / 2, 154);

    // Watermark Platform
    ctx.fillStyle = "#94a3b8";
    ctx.font = "italic 8px sans-serif";
    ctx.fillText("MINDASIH DIGITAL CERTIFIED • VALID FOR OFFICIAL FORMS", canvas.width / 2, 169);

    const generatedDataUrl = canvas.toDataURL("image/png");
    setPreviewUrl(generatedDataUrl);
    setFile(null); // Gunakan data URL langsung
    setSuccessMessage("Barcode verifikasi digital otomatis berhasil digenerate! Klik Simpan untuk menerapkan.");
  };

  const handleSave = async () => {
    if (!previewUrl) {
      setErrorMessage("Pilih file gambar barcode atau buat barcode otomatis terlebih dahulu.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const targetPayload = file || previewUrl;
      const res = await uploadUserSignature(user.id, targetPayload);
      setSuccessMessage("Tanda tangan digital / barcode berhasil disimpan.");
      onSaved(res.signature_url);
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menyimpan tanda tangan digital.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Apakah Anda yakin ingin menghapus barcode tanda tangan digital pengguna ini?")) {
      return;
    }

    setIsDeleting(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      await deleteUserSignature(user.id);
      setPreviewUrl(null);
      setFile(null);
      setSuccessMessage("Tanda tangan digital / barcode berhasil dihapus.");
      onSaved(null);
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menghapus tanda tangan digital.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800">
        
        {/* Header Modal */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 px-6 py-4 bg-slate-50/70 dark:bg-slate-900/70">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Tanda Tangan Digital / Barcode Pengesahan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Digunakan untuk form pengesahan dokumen resmi Guru & Tendik
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content Body */}
        <div className="overflow-y-auto p-6 space-y-5">
          
          {/* User Card */}
          <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-white font-bold text-sm">
                {user.full_name.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {user.full_name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  NIP. {identifier} • <span className="font-semibold text-indigo-600 dark:text-indigo-400">{roleName}</span>
                </p>
              </div>
            </div>

            <div className="text-right hidden sm:block">
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                previewUrl 
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20" 
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
              }`}>
                {previewUrl ? "✓ Barcode Terdaftar" : "Belum Ada Barcode"}
              </span>
            </div>
          </div>

          {/* Alert Messages */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium">
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
              {successMessage}
            </div>
          )}

          {/* Preview Box */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              Pratinjau Pengesahan Dokumen
            </label>
            <div className="relative flex flex-col items-center justify-center min-h-[160px] rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/50 dark:bg-slate-950/40 p-4">
              {previewUrl ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="bg-white p-3 rounded-lg shadow-sm border border-slate-200 flex items-center justify-center max-w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt={`Tanda Tangan Barcode ${user.full_name}`}
                      className="max-h-24 max-w-full object-contain"
                    />
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Bentuk tampilan pada kolom tanda tangan dokumen cetak / PDF
                  </span>
                </div>
              ) : (
                <div className="text-center py-4 space-y-1">
                  <svg className="mx-auto h-10 w-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Belum ada tanda tangan digital atau barcode yang diunggah
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Pilih file gambar barcode resmi atau gunakan generator otomatis di bawah
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Actions: Upload & Generator */}
          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/svg+xml,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Tombol Upload File */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 shadow-xs transition"
              >
                <svg className="h-4 w-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                <span>{previewUrl ? "Ganti File Barcode" : "Pilih File Gambar Barcode"}</span>
              </button>

              {/* Tombol Generate Otomatis */}
              <button
                type="button"
                onClick={handleGenerateAutomaticBarcode}
                className="flex items-center justify-center gap-2 rounded-xl border border-blue-200 dark:border-blue-900/40 bg-blue-50/60 dark:bg-blue-950/40 px-4 py-2.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition"
              >
                <svg className="h-4 w-4 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span>Generate Barcode Otomatis</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Format yang didukung: <strong>PNG, JPG, SVG, WebP</strong> (maksimal 2MB). Barcode ini akan langsung otomatis dicetak pada lembar pengesahan instrumen/observasi guru & tendik.
            </p>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 px-6 py-4 bg-slate-50/50 dark:bg-slate-900/50">
          <div>
            {user.signature_url && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting || isSubmitting}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400 hover:underline disabled:opacity-50"
              >
                {isDeleting ? "Menghapus..." : "Hapus Barcode"}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting || isDeleting}
              className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Tutup
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSubmitting || isDeleting || !previewUrl}
              className="flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                  </svg>
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Simpan Barcode</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
