"use client";

import { useState } from "react";
import type { User } from "@/types/user";
import { resetUserPassword } from "@/services/users/users";

type Props = {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onSuccess?: (message: string) => void;
};

function getPrimaryRoleName(user: User) {
  const role = user.profile_roles?.[0]?.roles;
  if (Array.isArray(role)) {
    return role[0]?.name ?? "-";
  }
  return role?.name ?? "-";
}

function getPrimaryRoleCode(user: User) {
  const role = user.profile_roles?.[0]?.roles;
  if (Array.isArray(role)) {
    return role[0]?.code ?? "TEACHER";
  }
  return role?.code ?? "TEACHER";
}

function getDefaultPassword(user: User) {
  const roleCode = getPrimaryRoleCode(user);
  if (roleCode === "STUDENT") {
    return user.student_number?.trim() || "";
  }
  if (roleCode === "COMMITTEE") {
    return user.employee_number?.trim() || user.username?.trim() || "Komite123#";
  }
  return user.employee_number?.trim() || "";
}

function generateRandomPassword() {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export default function UserResetPasswordDialog({
  open,
  user,
  onClose,
  onSuccess,
}: Props) {
  const [mode, setMode] = useState<"default" | "custom">("default");
  const [customPassword, setCustomPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successInfo, setSuccessInfo] = useState<{
    username: string;
    password: string;
    fullName: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open || !user) return null;

  const defaultPassword = getDefaultPassword(user);
  const roleCode = getPrimaryRoleCode(user);
  const defaultLabel = roleCode === "STUDENT" ? "NIS" : (roleCode === "COMMITTEE" ? "No. Identitas/Default" : "NIP");

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;

    setErrorMessage("");
    setSubmitting(true);

    const targetPassword =
      mode === "custom" ? customPassword.trim() : defaultPassword;

    if (mode === "default" && !defaultPassword) {
      setErrorMessage(`${defaultLabel} pengguna belum tersedia untuk reset default.`);
      setSubmitting(false);
      return;
    }

    if (mode === "custom") {
      if (!targetPassword) {
        setErrorMessage("Password baru wajib diisi.");
        setSubmitting(false);
        return;
      }
      if (targetPassword.length < 6) {
        setErrorMessage("Password baru minimal 6 karakter.");
        setSubmitting(false);
        return;
      }
    }

    try {
      const result = await resetUserPassword(
        user.id,
        mode === "custom" ? targetPassword : undefined
      );

      const resolvedPassword = result.initial_password || targetPassword;
      setSuccessInfo({
        username: user.username || user.employee_number || user.student_number || "-",
        password: resolvedPassword,
        fullName: user.full_name,
      });

      onSuccess?.(
        `Password untuk ${user.full_name} berhasil diatur ulang menjadi ${resolvedPassword}.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal mengatur ulang password."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleCopy() {
    if (!successInfo) return;
    const textToCopy = `Halo Bapak/Ibu/Sdr ${successInfo.fullName},\nBerikut adalah informasi akun login MINDASIH:\nUsername: ${successInfo.username}\nPassword: ${successInfo.password}\n\nSilakan login di sistem MINDASIH dan segera ubah password Anda.`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  }

  function handleClose() {
    setMode("default");
    setCustomPassword("");
    setShowPassword(false);
    setErrorMessage("");
    setSuccessInfo(null);
    setCopied(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-slate-900 shadow-2xl border border-slate-800">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 px-6 py-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
              </span>
              <h2 className="text-xl font-bold text-white">Atur Ulang Password</h2>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Kelola dan atur ulang kata sandi login pengguna.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800"
          >
            Tutup
          </button>
        </div>

        {/* User Info Bar */}
        <div className="bg-slate-950/60 border-b border-slate-800/80 px-6 py-3.5">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-white text-sm">{user.full_name}</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Username: <span className="font-mono text-blue-400">{user.username ?? "-"}</span> • Role: {getPrimaryRoleName(user)}
              </p>
            </div>
            <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs text-slate-300 font-mono">
              {defaultLabel}: {defaultPassword || "-"}
            </span>
          </div>
        </div>

        {/* Content Body */}
        <div className="overflow-y-auto p-6 space-y-5">
          {errorMessage && (
            <div className="rounded-xl border border-red-900 bg-red-950/40 p-4 text-sm text-red-200">
              {errorMessage}
            </div>
          )}

          {successInfo ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-800/60 bg-emerald-950/30 p-5">
                <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
                  <svg className="h-5 w-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Password Berhasil Diatur Ulang!
                </div>

                <div className="mt-4 space-y-2.5 bg-slate-950/70 rounded-xl p-4 border border-slate-800">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-400">Nama:</span>
                    <span className="font-medium text-white">{successInfo.fullName}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-400">Username:</span>
                    <span className="font-mono font-bold text-blue-400 bg-blue-950/60 px-2 py-0.5 rounded border border-blue-800/40">
                      {successInfo.username}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-400">Password Baru:</span>
                    <span className="font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/40">
                      {successInfo.password}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="mt-4 w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 px-4 text-sm font-semibold transition shadow-lg shadow-emerald-900/20"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                  </svg>
                  {copied ? "Tersalin ke Clipboard!" : "Salin Info Akun Login"}
                </button>
              </div>
            </div>
          ) : (
            <form id="reset-password-form" onSubmit={handleReset} className="space-y-4">
              {/* Option Selector */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMode("default")}
                  className={`flex flex-col text-left p-4 rounded-xl border transition ${
                    mode === "default"
                      ? "border-blue-500 bg-blue-950/30 text-white ring-1 ring-blue-500"
                      : "border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="font-semibold text-sm">Reset ke {defaultLabel}</span>
                    <span className={`h-4 w-4 rounded-full border flex items-center justify-center ${mode === "default" ? "border-blue-500 bg-blue-500" : "border-slate-600"}`}>
                      {mode === "default" && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </span>
                  </div>
                  <span className="mt-2 text-xs text-slate-400">
                    Otomatis memakai {defaultLabel} ({defaultPassword || "Belum ada"})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setMode("custom")}
                  className={`flex flex-col text-left p-4 rounded-xl border transition ${
                    mode === "custom"
                      ? "border-blue-500 bg-blue-950/30 text-white ring-1 ring-blue-500"
                      : "border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="font-semibold text-sm">Password Manual</span>
                    <span className={`h-4 w-4 rounded-full border flex items-center justify-center ${mode === "custom" ? "border-blue-500 bg-blue-500" : "border-slate-600"}`}>
                      {mode === "custom" && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </span>
                  </div>
                  <span className="mt-2 text-xs text-slate-400">
                    Ketik password baru pilihan Anda
                  </span>
                </button>
              </div>

              {mode === "default" ? (
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 text-sm text-slate-300">
                  <p className="font-medium text-white mb-1">Konfirmasi Reset Default</p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Password akun akan diatur ulang menjadi nomor {defaultLabel} pengguna:
                  </p>
                  <div className="mt-3 p-3 bg-slate-900 rounded-lg border border-slate-800 flex items-center justify-between">
                    <span className="text-xs text-slate-400">Password Baru:</span>
                    <span className="font-mono font-bold text-amber-400">{defaultPassword || "(NIP/NIS Kosong)"}</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-4">
                  <label className="block text-sm font-medium text-slate-300">
                    Masukkan Password Baru
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={customPassword}
                      onChange={(e) => setCustomPassword(e.target.value)}
                      placeholder="Minimal 6 karakter..."
                      required
                      minLength={6}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 pr-20 text-white placeholder:text-slate-600 outline-none focus:border-blue-500 font-mono text-sm"
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="rounded-lg p-1.5 text-xs text-slate-400 hover:text-white"
                        title={showPassword ? "Sembunyikan" : "Tampilkan"}
                      >
                        {showPassword ? "Tutup" : "Lihat"}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-slate-500">Minimal 6 karakter</span>
                    <button
                      type="button"
                      onClick={() => {
                        const random = generateRandomPassword();
                        setCustomPassword(random);
                        setShowPassword(true);
                      }}
                      className="text-xs text-blue-400 hover:text-blue-300 font-medium underline underline-offset-2"
                    >
                      Acak Password Baru
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 border-t border-slate-800 px-6 py-4 bg-slate-950/40">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl border border-slate-700 px-5 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >
            {successInfo ? "Selesai" : "Batal"}
          </button>

          {!successInfo && (
            <button
              type="submit"
              form="reset-password-form"
              disabled={submitting || (mode === "default" && !defaultPassword)}
              className="rounded-xl bg-blue-600 hover:bg-blue-500 px-5 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 transition"
            >
              {submitting ? "Memproses..." : "Simpan Password Baru"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
