"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useProfile } from "@/providers/ProfileProvider";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type SidebarProps = {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean | ((prev: boolean) => boolean)) => void;
};

// --- ICON COMPONENTS ---
const IconHome = () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>;
const IconUsers = () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>;
const IconClipboard = () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>;
const IconCog = () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
const IconChartBar = () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>;
const IconChartPie = () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" /><path strokeLinecap="round" strokeLinejoin="round" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" /></svg>;
const IconChat = () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>;
const IconClipboardCheck = () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>;
const IconPrinter = () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>;
const IconPencil = () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>;
const IconDocument = () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
const IconLightBulb = () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>;
const IconTrendingUp = () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>;
const IconBook = () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>;
const IconBuilding = () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>;
const IconFlag = () => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" /></svg>;

function NavLink({
  href,
  label,
  icon,
  onNavigate,
  isCollapsed,
}: {
  href: string;
  label: string;
  icon?: React.ReactNode;
  onNavigate?: () => void;
  isCollapsed?: boolean;
}) {
  const pathname = usePathname();
  const isActive = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));

  return (
    <Link
      href={href}
      onClick={onNavigate}
      title={isCollapsed ? label : undefined}
      className={`group relative flex items-center rounded-xl py-2.5 text-sm font-semibold transition-all duration-200 ${
        isCollapsed ? "justify-center px-2" : "gap-3 px-3.5"
      } ${
        isActive
          ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20 dark:bg-indigo-600 dark:text-white"
          : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100"
      }`}
    >
      {icon && (
        <span
          className={`flex-shrink-0 transition-transform duration-200 group-hover:scale-110 ${
            isActive ? "text-white" : "text-slate-500 dark:text-slate-400"
          }`}
        >
          {icon}
        </span>
      )}

      {/* Label Text (Hidden when collapsed) */}
      {!isCollapsed && <span className="truncate">{label}</span>}

      {/* Tooltip for Collapsed Mode on Desktop */}
      {isCollapsed && (
        <div className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white shadow-xl opacity-0 transition-opacity group-hover:opacity-100 lg:block dark:bg-slate-800 dark:border dark:border-slate-700">
          {label}
        </div>
      )}
    </Link>
  );
}

export default function Sidebar({
  isOpen,
  setIsOpen,
  isCollapsed,
  setIsCollapsed,
}: SidebarProps) {
  const {
    isSuperAdmin,
    isAdmin,
    isHeadmaster,
    isTeacher,
    isStaff,
    isStudent,
    isCommittee,
    profile,
  } = useProfile();

  const [appLogo, setAppLogo] = useState<string | null>(null);

  useEffect(() => {
    async function loadConfig() {
      try {
        const { data } = await supabase
          .from("app_config")
          .select("app_logo_url, school_logo_url")
          .eq("id", 1)
          .maybeSingle();

        const logo = data?.app_logo_url || data?.school_logo_url;
        if (logo) {
          setAppLogo(logo);
        }
      } catch (err) {
        console.error("Failed to load app logo:", err);
      }
    }
    loadConfig();
  }, []);

  if (!profile) return null;

  const closeSidebar = () => setIsOpen(false);

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm lg:hidden animate-in fade-in duration-200"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl transition-all duration-300 ease-in-out lg:static lg:flex lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } ${isCollapsed ? "lg:w-20" : "w-72"}`}
      >
        {/* Header: Logo & Branding */}
        <div className="flex h-16 items-center justify-between px-4 sm:px-5 border-b border-slate-100 dark:border-slate-800/80">
          <Link
            href="/dashboard"
            onClick={closeSidebar}
            className={`flex items-center gap-3 group overflow-hidden ${
              isCollapsed ? "justify-center w-full" : ""
            }`}
          >
            {appLogo ? (
              <img
                src={appLogo}
                alt="Logo MINDASIH"
                className="h-8 max-h-9 w-auto max-w-[36px] object-contain drop-shadow-sm transition-transform group-hover:scale-105"
                onError={() => setAppLogo(null)}
              />
            ) : (
              <div className="w-8 h-8 rounded-xl bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 transition-transform group-hover:scale-105 flex-shrink-0">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
            )}

            {!isCollapsed && (
              <span className="text-xl font-black tracking-tight text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                MINDASIH
              </span>
            )}
          </Link>

          {/* Close button inside mobile drawer */}
          <button
            type="button"
            onClick={closeSidebar}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            ✕
          </button>
        </div>

        {/* Menu Navigation */}
        <nav className="flex-1 space-y-6 overflow-y-auto overflow-x-hidden p-3 custom-scrollbar">
          
          {/* Dashboard Home */}
          <div className="space-y-1">
            <NavLink
              href="/dashboard"
              label="Dashboard"
              icon={<IconHome />}
              onNavigate={closeSidebar}
              isCollapsed={isCollapsed}
            />
          </div>

          {/* Super Admin Nav Links */}
          {isSuperAdmin && (
            <div className="space-y-1">
              {!isCollapsed && (
                <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Super Admin
                </div>
              )}
              <NavLink
                href="/dashboard/admin/users"
                label="Manajemen Pengguna"
                icon={<IconUsers />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
              <NavLink
                href="/dashboard/admin/instruments"
                label="Manajemen Instrumen"
                icon={<IconClipboard />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
              <NavLink
                href="/dashboard/admin/config"
                label="Pengaturan Sistem"
                icon={<IconCog />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
              <NavLink
                href="/dashboard/admin/product-book"
                label="Buku Produk"
                icon={<IconBook />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
            </div>
          )}

          {/* Admin Sekolah Nav Links */}
          {isAdmin && !isSuperAdmin && (
            <div className="space-y-1">
              {!isCollapsed && (
                <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Admin Sekolah
                </div>
              )}
              <NavLink
                href="/dashboard/admin/users"
                label="Manajemen Pengguna"
                icon={<IconUsers />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
              <NavLink
                href="/dashboard/admin/instruments"
                label="Manajemen Instrumen"
                icon={<IconClipboard />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
              <NavLink
                href="/dashboard/admin/config"
                label="Pengaturan Sekolah"
                icon={<IconCog />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
            </div>
          )}

          {/* Kepala Sekolah Nav Links (Hanya Supervisi & Analisa Akademik) */}
          {isHeadmaster && !isSuperAdmin && (
            <div className="space-y-1">
              {!isCollapsed && (
                <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Kepala Sekolah
                </div>
              )}
              <NavLink
                href="/dashboard/headmaster/progress"
                label="Progres Pemetaan"
                icon={<IconChartBar />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
              <NavLink
                href="/dashboard/headmaster/analysis"
                label="Analisa Pola Pikir"
                icon={<IconChartPie />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
              <NavLink
                href="/dashboard/headmaster/supervision"
                label="Coaching Pola Pikir"
                icon={<IconChat />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
              <NavLink
                href="/dashboard/headmaster/follow-up"
                label="Mentoring Pola Pikir"
                icon={<IconClipboardCheck />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
              <NavLink
                href="/dashboard/headmaster/lesson-plan-supervision"
                label="Supervisi Akademik"
                icon={<IconDocument />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
              <NavLink
                href="/dashboard/headmaster/teacher-administration-supervision"
                label="Supervisi Administrasi Guru"
                icon={<IconClipboard />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
              <NavLink
                href="/dashboard/headmaster/peer-observation-reflection"
                label="Observasi Sejawat dan Refleksi Guru"
                icon={<IconUsers />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />

              <NavLink
                href="/dashboard/headmaster/vision-mission"
                label="Visi, Misi & Tujuan"
                icon={<IconFlag />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />

              <div className="pt-1">
                <NavLink
                  href="/dashboard/headmaster/reports"
                  label="Cetak Laporan"
                  icon={<IconPrinter />}
                  onNavigate={closeSidebar}
                  isCollapsed={isCollapsed}
                />
              </div>
            </div>
          )}

          {/* Guru & Tendik Nav Links */}
          {(isTeacher || isStaff) && (
            <div className="space-y-1">
              {!isCollapsed && (
                <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Pola Pikir Pendidik
                </div>
              )}
              <NavLink
                href="/dashboard/assessments"
                label="Instrumen Pola Pikir"
                icon={<IconPencil />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
              {isTeacher && (
                <>
                  <NavLink
                    href="/dashboard/lesson-plan-analysis"
                    label="Instrumen RPP-PM (PPB)"
                    icon={<IconDocument />}
                    onNavigate={closeSidebar}
                    isCollapsed={isCollapsed}
                  />
                  <NavLink
                    href="/dashboard/teacher/peer-observation"
                    label="Observasi Teman Sejawat"
                    icon={<IconUsers />}
                    onNavigate={closeSidebar}
                    isCollapsed={isCollapsed}
                  />
                  <NavLink
                    href="/dashboard/teacher/self-reflection"
                    label="Refleksi Diri Guru"
                    icon={<IconLightBulb />}
                    onNavigate={closeSidebar}
                    isCollapsed={isCollapsed}
                  />
                </>
              )}
              <NavLink
                href="/dashboard/results"
                label="Hasil Pola Pikir"
                icon={<IconChartBar />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
              <NavLink
                href="/dashboard/reflection"
                label="Refleksi Diri"
                icon={<IconLightBulb />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
              <NavLink
                href="/dashboard/action-plan"
                label="Pengembangan Diri"
                icon={<IconTrendingUp />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
            </div>
          )}

          {/* Siswa Nav Links */}
          {isStudent && (
            <div className="space-y-1">
              {!isCollapsed && (
                <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Ruang Siswa
                </div>
              )}
              <NavLink
                href="/dashboard/assessments"
                label="Instrumen Pola Pikir"
                icon={<IconPencil />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
              <NavLink
                href="/dashboard/results"
                label="Hasil Pola Pikir"
                icon={<IconDocument />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
              <NavLink
                href="/dashboard/action-plan"
                label="Pengembangan Diri"
                icon={<IconTrendingUp />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
            </div>
          )}

          {/* Komite / Masyarakat Nav Links */}
          {isCommittee && (
            <div className="space-y-1">
              {!isCollapsed && (
                <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Komite & Masyarakat
                </div>
              )}
              <NavLink
                href="/dashboard/assessments"
                label="Kuesioner Instrumen"
                icon={<IconClipboardCheck />}
                onNavigate={closeSidebar}
                isCollapsed={isCollapsed}
              />
            </div>
          )}

        </nav>

        {/* Footer Sidebar: Quick Toggle Button */}
        <div className="hidden lg:flex p-3 border-t border-slate-100 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            className="w-full py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/60 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            title={isCollapsed ? "Buka Navigasi Sidebar" : "Sempitkan Navigasi Sidebar"}
          >
            <svg
              className={`w-4 h-4 transition-transform duration-300 ${
                isCollapsed ? "rotate-180" : ""
              }`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
          </button>
        </div>

      </aside>
    </>
  );
}
