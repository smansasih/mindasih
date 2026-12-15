"use client";

import { useState, useEffect } from "react";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import { ProfileProvider, useProfile } from "@/providers/ProfileProvider";

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { loading, errorMessage, logout } = useProfile();

  // Load collapsed state from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("mindasih_sidebar_collapsed");
      if (saved !== null) {
        setIsCollapsed(saved === "true");
      }
    } catch {
      // ignore
    }
  }, []);

  const handleToggleCollapse = (val: boolean | ((prev: boolean) => boolean)) => {
    setIsCollapsed((prev) => {
      const next = typeof val === "function" ? val(prev) : val;
      try {
        localStorage.setItem("mindasih_sidebar_collapsed", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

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
    <div className="flex h-dvh w-full max-w-full overflow-hidden bg-slate-50 dark:bg-slate-950 transition-colors duration-300 print:overflow-visible print:bg-white print:static print:h-auto">
      
      {/* Background Subtle Gradient Orbs (desktop only to avoid mobile GPU blur overhead) */}
      <div className="hidden md:block pointer-events-none absolute -left-40 top-0 h-96 w-96 rounded-full bg-purple-400/10 dark:bg-purple-900/10 blur-3xl print:hidden" />
      <div className="hidden md:block pointer-events-none absolute right-0 top-40 h-96 w-96 rounded-full bg-indigo-400/10 dark:bg-indigo-900/10 blur-3xl print:hidden" />
      
      {/* Sidebar (Fixed Height, Independent Scroll) */}
      <div className="print:hidden flex-shrink-0 h-full">
        <Sidebar
          isOpen={sidebarOpen}
          setIsOpen={setSidebarOpen}
          isCollapsed={isCollapsed}
          setIsCollapsed={handleToggleCollapse}
        />
      </div>
      
      {/* Main Column (Fixed Viewport, Header Fixed at Top, Only Content Area Scrolls) */}
      <div className="relative flex flex-1 flex-col h-full min-w-0 max-w-full overflow-hidden print:overflow-visible print:block">
        
        {/* Fixed Header Navbar: Never scrolls vertically or horizontally */}
        <div className="flex-shrink-0 z-30 w-full select-none print:hidden">
          <Navbar setSidebarOpen={setSidebarOpen} />
        </div>
        
        {/* Scrollable Main Content Container: High Density & Fluid */}
        <main className="flex-1 min-w-0 max-w-full overflow-y-auto overflow-x-hidden p-3 sm:p-5 lg:p-6 custom-scrollbar print:overflow-visible print:p-0 print:block">
          <div className="mx-auto w-full max-w-7xl min-w-0">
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
