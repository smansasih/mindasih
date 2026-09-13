"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function VisionMissionIntegrationRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard/headmaster/vision-mission?tab=integrasi");
  }, [router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[350px] space-y-3">
      <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-xs text-slate-500">Membuka menu Integrasi Visi Misi Tujuan...</p>
    </div>
  );
}
