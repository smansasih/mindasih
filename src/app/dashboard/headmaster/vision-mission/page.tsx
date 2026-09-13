"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useProfile } from "@/providers/ProfileProvider";
import AspirationsSection from "@/components/headmaster/AspirationsSection";
import VisionMissionFormulationSection from "@/components/headmaster/VisionMissionFormulationSection";
import VisionMissionIntegrationSection from "@/components/headmaster/VisionMissionIntegrationSection";

type SubMenuTab = "aspirasi" | "perumusan" | "integrasi";

function VisionMissionContent() {
  const { profile, isHeadmaster, isSuperAdmin, isAdmin } = useProfile();
  const router = useRouter();
  const searchParams = useSearchParams();

  const queryTab = searchParams.get("tab") as SubMenuTab | null;
  const initialTab: SubMenuTab =
    queryTab === "perumusan" || queryTab === "integrasi" ? queryTab : "aspirasi";

  const [activeSubMenu, setActiveSubMenu] = useState<SubMenuTab>(initialTab);

  // Sync tab if search param changes
  useEffect(() => {
    if (queryTab && (queryTab === "aspirasi" || queryTab === "perumusan" || queryTab === "integrasi")) {
      setActiveSubMenu(queryTab);
    }
  }, [queryTab]);

  useEffect(() => {
    if (!profile) return;
    if (!isHeadmaster && !isSuperAdmin && !isAdmin) {
      router.replace("/dashboard");
    }
  }, [profile, isHeadmaster, isSuperAdmin, isAdmin, router]);

  const handleTabChange = (tab: SubMenuTab) => {
    setActiveSubMenu(tab);
    // Update URL shallowly
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    window.history.replaceState({}, "", url.toString());
  };

  return (
    <div className="space-y-6 pb-16 print:space-y-0 print:pb-0">
      {/* Top Main Page Header */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl relative overflow-hidden print:hidden">
        {/* Background decorative glow */}
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-12 -left-12 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-white font-extrabold text-xs tracking-wider uppercase border border-white/20">
              🎯 Penyelarasan Dokumen Mutu
            </span>
            <span className="text-xs text-indigo-200">
              Fase Implementasi Kurikulum & Perencanaan Berbasis Data
            </span>
          </div>

          <div className="max-w-3xl">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Visi, Misi & Tujuan Satuan Pendidikan
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100/90 mt-2 leading-relaxed">
              Siklus terpadu penyelarasan visi, misi, dan tujuan sekolah melalui 3 tahapan lembar kerja:
              pemetaan aspirasi seluruh warga sekolah, perumusan visi misi berbasis bukti supervisi telaah RPP, serta integrasi rencana ke dalam RKS & RKAS.
            </p>
          </div>

          {/* Sub-menu Navigation Pills */}
          <div className="pt-2">
            <div className="inline-flex flex-wrap items-center p-1.5 rounded-2xl bg-black/30 backdrop-blur-lg border border-white/10 gap-1.5">
              
              {/* Sub-Menu 1: Pemetaan Aspirasi */}
              <button
                type="button"
                onClick={() => handleTabChange("aspirasi")}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                  activeSubMenu === "aspirasi"
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30"
                    : "text-slate-300 hover:text-white hover:bg-white/10"
                }`}
              >
                <span>📥</span>
                <span>Pemetaan Aspirasi</span>
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-white/20">
                  LK 05
                </span>
              </button>

              {/* Sub-Menu 2: Perumusan Visi Misi Tujuan */}
              <button
                type="button"
                onClick={() => handleTabChange("perumusan")}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                  activeSubMenu === "perumusan"
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30"
                    : "text-slate-300 hover:text-white hover:bg-white/10"
                }`}
              >
                <span>✍️</span>
                <span>Perumusan Visi Misi Tujuan</span>
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-white/20">
                  LK 06
                </span>
              </button>

              {/* Sub-Menu 3: Integrasi Visi Misi Tujuan */}
              <button
                type="button"
                onClick={() => handleTabChange("integrasi")}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                  activeSubMenu === "integrasi"
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30"
                    : "text-slate-300 hover:text-white hover:bg-white/10"
                }`}
              >
                <span>🏛️</span>
                <span>Integrasi Visi Misi Tujuan</span>
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-white/20">
                  LK 07
                </span>
              </button>

            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area for Active Sub-Menu */}
      <div className="transition-all duration-300">
        {activeSubMenu === "aspirasi" && <AspirationsSection />}
        {activeSubMenu === "perumusan" && <VisionMissionFormulationSection />}
        {activeSubMenu === "integrasi" && <VisionMissionIntegrationSection />}
      </div>
    </div>
  );
}

export default function VisionMissionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-500">Memuat modul Visi, Misi & Tujuan...</p>
        </div>
      }
    >
      <VisionMissionContent />
    </Suspense>
  );
}
