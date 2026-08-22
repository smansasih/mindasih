"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import UserManagement from "@/components/users/UserManagement";

type MeResponse = {
  success: boolean;
  message?: string;
  data?: {
    roleCodes: string[];
  };
};

export default function UserManagementPage() {
  const router = useRouter();
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let mounted = true;

    async function checkAccess() {
      setCheckingAccess(true);
      setErrorMessage("");

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (!mounted) return;

      if (sessionError) {
        setErrorMessage("Sesi login tidak dapat dibaca.");
        setCheckingAccess(false);
        return;
      }

      if (!session?.access_token) {
        router.replace("/login");
        return;
      }

      const response = await fetch("/api/me", {
        cache: "no-store",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!mounted) return;

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      const result = (await response.json()) as MeResponse;

      if (!response.ok || !result.success || !result.data) {
        setErrorMessage(result.message ?? "Akses administrator gagal dibaca.");
        setCheckingAccess(false);
        return;
      }

      if (
        !result.data.roleCodes.includes("SUPER_ADMIN") &&
        !result.data.roleCodes.includes("ADMIN") &&
        !result.data.roleCodes.includes("HEADMASTER")
      ) {
        router.replace("/dashboard");
        return;
      }

      setCheckingAccess(false);
    }

    checkAccess();

    return () => {
      mounted = false;
    };
  }, [router]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/");
    router.refresh();
  }

  if (checkingAccess) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 dark:text-slate-400">
        <p>Memuat manajemen pengguna...</p>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="max-w-md rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-6 text-center">
          <h1 className="text-xl font-semibold text-red-600 dark:text-red-400">MINDASIH</h1>
          <p className="mt-3 text-sm text-red-700 dark:text-red-300">{errorMessage}</p>
          <button
            onClick={() => router.push("/dashboard")}
            className="mt-6 rounded-xl bg-slate-200 dark:bg-white px-5 py-2 text-sm font-semibold text-slate-900"
          >
            Kembali ke Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-500">
      <header className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-medium text-blue-500 dark:text-blue-400">Admin</p>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Manajemen Pengguna</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Kelola pengguna dan hak akses MINDASIH.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => router.push("/dashboard")}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 transition hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Dashboard
          </button>
        </div>
      </header>

      <div className="mt-6">
        <UserManagement />
      </div>
    </div>
  );
}
