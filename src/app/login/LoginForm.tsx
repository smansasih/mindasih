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
        <input
          id="username"
          type="text"
          autoComplete="username"
          required
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          placeholder="username"
          className="w-full rounded-xl border border-slate-300 dark:border-white/20 bg-white/50 dark:bg-white/10 px-4 py-3 text-slate-900 dark:text-white outline-none transition focus:border-[var(--theme-color)] dark:focus:border-white/40 focus:ring-2 focus:ring-[var(--theme-color)]/20 dark:focus:ring-white/20 backdrop-blur-sm placeholder:text-slate-400 dark:placeholder:text-white/50"
        />
      </div>

      <div>
        <label htmlFor="password" className="mb-2 block text-sm font-bold text-[var(--theme-color)] dark:text-white transition-colors duration-500">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="••••••••"
          className="w-full rounded-xl border border-slate-300 dark:border-white/20 bg-white/50 dark:bg-white/10 px-4 py-3 text-slate-900 dark:text-white outline-none transition focus:border-[var(--theme-color)] dark:focus:border-white/40 focus:ring-2 focus:ring-[var(--theme-color)]/20 dark:focus:ring-white/20 backdrop-blur-sm placeholder:text-slate-400 dark:placeholder:text-white/50"
        />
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
