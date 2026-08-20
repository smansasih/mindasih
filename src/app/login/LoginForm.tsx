"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type LoginResponse = {
  success: boolean;
  message?: string;
  data?: {
    access_token: string;
    refresh_token: string;
  };
};

export default function LoginForm({ themeColor }: { themeColor: string }) {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showUsername, setShowUsername] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setErrorMessage("");

    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    const result = (await response.json()) as LoginResponse;

    if (!response.ok || !result.success || !result.data) {
      setErrorMessage(result.message ?? "Login gagal.");
      setLoading(false);
      return;
    }

    const { error } = await supabase.auth.setSession({
      access_token: result.data.access_token,
      refresh_token: result.data.refresh_token,
    });

    if (error) {
      setErrorMessage("Sesi login gagal disimpan.");
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={handleLogin} className="space-y-5">
      <div>
        <label htmlFor="username" className="mb-2 block text-sm font-bold text-[var(--theme-color)] dark:text-white transition-colors duration-500">
          Username
        </label>
        <div className="relative">
          <input
            id="username"
            type={showUsername ? "text" : "password"}
            autoComplete="username"
            required
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="username"
            className="w-full rounded-xl border border-slate-300 dark:border-white/20 bg-white/50 dark:bg-white/10 pl-4 pr-11 py-3 text-slate-900 dark:text-white outline-none transition focus:border-[var(--theme-color)] dark:focus:border-white/40 focus:ring-2 focus:ring-[var(--theme-color)]/20 dark:focus:ring-white/20 backdrop-blur-sm placeholder:text-slate-400 dark:placeholder:text-white/50"
          />
          <button
            type="button"
            onClick={() => setShowUsername(!showUsername)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-white/50 dark:hover:text-white transition-colors p-1"
            title={showUsername ? "Sembunyikan username" : "Tampilkan username"}
            aria-label={showUsername ? "Sembunyikan username" : "Tampilkan username"}
          >
            {showUsername ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <div>
        <label htmlFor="password" className="mb-2 block text-sm font-bold text-[var(--theme-color)] dark:text-white transition-colors duration-500">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-slate-300 dark:border-white/20 bg-white/50 dark:bg-white/10 pl-4 pr-11 py-3 text-slate-900 dark:text-white outline-none transition focus:border-[var(--theme-color)] dark:focus:border-white/40 focus:ring-2 focus:ring-[var(--theme-color)]/20 dark:focus:ring-white/20 backdrop-blur-sm placeholder:text-slate-400 dark:placeholder:text-white/50"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-white/50 dark:hover:text-white transition-colors p-1"
            title={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
          >
            {showPassword ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-red-500/50 bg-red-50 dark:bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-200 backdrop-blur-sm">
          {errorMessage}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="group relative w-full overflow-hidden rounded-xl px-4 py-3.5 font-bold text-white shadow-xl transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 dark:border dark:border-white/20"
        style={{ 
          backgroundColor: themeColor,
          boxShadow: `0 10px 25px -5px ${themeColor}80`
        }}
      >
        <div className="absolute inset-0 w-full h-full bg-white/20 scale-x-0 group-hover:scale-x-100 transform origin-left transition-transform duration-300 ease-out" />
        <span className="relative z-10 flex items-center justify-center gap-2">
          {loading ? (
            <>
              <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Memproses...
            </>
          ) : (
            "Masuk Sekarang"
          )}
        </span>
      </button>
    </form>
  );
}
