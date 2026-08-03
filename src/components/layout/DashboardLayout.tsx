"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import { ProfileProvider, useProfile } from "@/providers/ProfileProvider";

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { loading, errorMessage, logout } = useProfile();

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white transition-colors duration-300">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-200 dark:border-slate-700 border-t-indigo-600 dark:border-t-indigo-400" />
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Memuat MINDASIH...</p>
        </div>
      </main>
    );
  }

  if (errorMessage) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-6 text-slate-900 dark:text-white transition-colors duration-300">
        <div className="w-full max-w-md rounded-3xl border border-red-200 dark:border-red-900/50 bg-white dark:bg-slate-900 p-8 text-center shadow-2xl">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-500/10 text-3xl text-red-600 dark:text-red-400 animate-pulse">
            !
          </div>
          <h1 className="text-2xl font-bold">MINDASIH</h1>
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{errorMessage}</p>
          <button
            onClick={logout}
            className="mt-8 w-full rounded-xl bg-slate-100 dark:bg-slate-800 px-5 py-3.5 text-sm font-bold text-slate-900 dark:text-white transition-all hover:bg-slate-200 dark:hover:bg-slate-700 hover:-translate-y-0.5"
          >
            Kembali ke Login
          </button>
        </div>
      </main>
    );
  }

  return (
    <div className="relative flex h-screen h-[100dvh] w-full overflow-hidden bg-slate-50 dark:bg-slate-950 transition-colors duration-500 print:overflow-visible print:bg-white print:min-h-0 print:block">
      
      {/* Background Gradient Orbs for Modern Premium Feel */}
      <div className="pointer-events-none absolute -left-40 top-0 h-96 w-96 rounded-full bg-purple-400/20 dark:bg-purple-900/20 blur-3xl print:hidden" />
      <div className="pointer-events-none absolute right-0 top-40 h-96 w-96 rounded-full bg-indigo-400/20 dark:bg-indigo-900/20 blur-3xl print:hidden" />
      
      {/* Sidebar */}
      <div className="print:hidden">
        <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      </div>
      
      {/* Main Content Area */}
      <div className="relative z-10 flex flex-1 flex-col overflow-hidden print:overflow-visible print:block">
        <div className="print:hidden">
          <Navbar setSidebarOpen={setSidebarOpen} />
        </div>
        
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 custom-scrollbar print:overflow-visible print:p-0 print:block">
          <div className="mx-auto max-w-7xl animate-in fade-in slide-in-from-bottom-4 duration-700">
            {children}
          </div>
        </main>
      </div>

    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProfileProvider>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </ProfileProvider>
  );
}
