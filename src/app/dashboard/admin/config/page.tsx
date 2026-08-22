"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { AppConfig } from "@/types/config";
import { useProfile } from "@/providers/ProfileProvider";
import { getSchools, updateSchool, type SchoolItem } from "@/services/schools/schools";
import Link from "next/link";
import { useRouter } from "next/navigation";

// Supabase Fetcher Functions for Global Config
const fetchConfig = async (): Promise<AppConfig> => {
  const { data, error } = await supabase
    .from("app_config")
    .select("*")
    .eq("id", 1)
    .single();

  if (error) throw new Error(error.message);
  return data;
};

const updateConfig = async (newConfig: Partial<AppConfig>) => {
  const { data, error } = await supabase
    .from("app_config")
    .update(newConfig)
    .eq("id", 1)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
};

const uploadImage = async (file: File, folder: string): Promise<string> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `${folder}_${Math.random().toString(36).substring(2, 10)}.${fileExt}`;
  
  const { error: uploadError } = await supabase.storage
    .from('public_assets')
    .upload(fileName, file);

  if (uploadError) throw new Error(`Gagal mengunggah gambar: ${uploadError.message}`);

  const { data } = supabase.storage
    .from('public_assets')
    .getPublicUrl(fileName);

  return data.publicUrl;
};

export default function ConfigPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { profile, isSuperAdmin, isHeadmaster, loading: profileLoading } = useProfile();
  
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  // Active Tab for Super Admin ('platform' | 'school')
  const [activeTab, setActiveTab] = useState<"platform" | "school">("platform");

  // Selected School for School-level config (for Super Admin selector or Headmaster auto-bound)
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>("");

  // States for file uploads
  const [appLogoFile, setAppLogoFile] = useState<File | null>(null);
  const [schoolLogoFile, setSchoolLogoFile] = useState<File | null>(null);
  const [heroBgFile, setHeroBgFile] = useState<File | null>(null);
  
  // States for signature (app_settings)
  const [signatureBase64, setSignatureBase64] = useState<string | null>(null);
  const [fetchingSig, setFetchingSig] = useState(true);

  // Fetch list of schools for Super Admin selector
  const { data: schools = [] } = useQuery({
    queryKey: ["admin", "schools"],
    queryFn: () => getSchools(false),
    enabled: isSuperAdmin,
  });

  // Local state form for Global Platform Config
  const [globalFormData, setGlobalFormData] = useState<Partial<AppConfig>>({
    school_name: "MINDASIH Platform",
    academic_year: "2026/2027",
    active_semester: "GANJIL",
    maintenance_mode: false,
    app_logo_url: "",
    school_logo_url: "",
    theme_color: "#012f5b",
    hero_bg_url: "",
    login_bg_url: "",
  });

  // Local state form for School Branding Config
  const [schoolFormData, setSchoolFormData] = useState({
    name: "",
    code: "",
    npsn: "",
    logo_url: "",
    theme_color: "#012f5b",
    academic_year: "2026/2027",
    active_semester: "GANJIL" as "GANJIL" | "GENAP",
    address: "",
    district: "",
    regency: "",
  });

  // Redirect unauthorized users
  useEffect(() => {
    if (!profileLoading && !isSuperAdmin && !isHeadmaster) {
      router.replace("/dashboard");
    }
  }, [profileLoading, isSuperAdmin, isHeadmaster, router]);

  // Set default selected school
  useEffect(() => {
    if (isHeadmaster && profile?.school_id) {
      setSelectedSchoolId(profile.school_id);
    } else if (isSuperAdmin && schools.length > 0 && !selectedSchoolId) {
      setSelectedSchoolId(schools[0].id);
    }
  }, [isHeadmaster, isSuperAdmin, profile, schools, selectedSchoolId]);

  // React Query Fetch for Global Config
  const { data: config, isLoading: configLoading } = useQuery({
    queryKey: ["app_config"],
    queryFn: fetchConfig,
  });

  useEffect(() => {
    if (config) {
      setGlobalFormData({
        school_name: config.school_name,
        academic_year: config.academic_year,
        active_semester: config.active_semester,
        maintenance_mode: config.maintenance_mode,
        app_logo_url: config.app_logo_url || "",
        school_logo_url: config.school_logo_url || "",
        theme_color: config.theme_color || "#012f5b",
        hero_bg_url: config.hero_bg_url || "",
        login_bg_url: config.login_bg_url || "",
      });
    }
  }, [config]);

  // Load signature and school data
  useEffect(() => {
    async function loadSchoolData() {
      if (!selectedSchoolId) return;

      const targetSchool = schools.find((s) => s.id === selectedSchoolId);
      if (targetSchool) {
        setSchoolFormData({
          name: targetSchool.name || "",
          code: targetSchool.code || "",
          npsn: targetSchool.npsn || "",
          logo_url: targetSchool.logo_url || "",
          theme_color: config?.theme_color || "#012f5b",
          academic_year: config?.academic_year || "2026/2027",
          active_semester: config?.active_semester || "GANJIL",
          address: targetSchool.address || "",
          district: targetSchool.district || "",
          regency: targetSchool.regency || "",
        });
      }

      // Load Headmaster Signature
      try {
        setFetchingSig(true);
        const { data } = await supabase
          .from("app_settings")
          .select("value")
          .eq("key", `headmaster_signature_${selectedSchoolId}`)
          .maybeSingle();

        if (data && data.value?.base64) {
          setSignatureBase64(data.value.base64);
        } else {
          // Fallback to legacy single signature
          const { data: legacyData } = await supabase
            .from("app_settings")
            .select("value")
            .eq("key", "headmaster_signature")
            .maybeSingle();

          setSignatureBase64(legacyData?.value?.base64 || null);
        }
      } catch (err) {
        console.error("Gagal memuat tanda tangan:", err);
      } finally {
        setFetchingSig(false);
      }
    }

    loadSchoolData();
  }, [selectedSchoolId, schools, config]);

  // Mutations
  const globalConfigMutation = useMutation({
    mutationFn: updateConfig,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["app_config"] });
      setSuccessMessage("Pengaturan platform global berhasil diperbarui!");
      setIsUploading(false);
      setAppLogoFile(null);
      setHeroBgFile(null);
      setTimeout(() => setSuccessMessage(""), 4000);
    },
    onError: (err: any) => {
      setErrorMessage(err.message || "Gagal memperbarui pengaturan platform.");
      setIsUploading(false);
    },
  });

  const handleGlobalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);
    setErrorMessage("");
    try {
      const payload = { ...globalFormData };
      
      if (appLogoFile) payload.app_logo_url = await uploadImage(appLogoFile, "logo_app");
      if (heroBgFile) payload.hero_bg_url = await uploadImage(heroBgFile, "bg_hero");

      globalConfigMutation.mutate(payload);
    } catch (err: any) {
      setErrorMessage(err.message);
      setIsUploading(false);
    }
  };

  const handleSchoolSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSchoolId) return;

    setIsUploading(true);
    setErrorMessage("");
    try {
      let finalLogoUrl = schoolFormData.logo_url;

      if (schoolLogoFile) {
        finalLogoUrl = await uploadImage(schoolLogoFile, "logo_school");
      }

      // Update school record
      await updateSchool(selectedSchoolId, {
        name: schoolFormData.name.trim(),
        code: schoolFormData.code.trim() || null,
        npsn: schoolFormData.npsn.trim() || null,
        address: schoolFormData.address.trim() || null,
        district: schoolFormData.district.trim() || null,
        regency: schoolFormData.regency.trim() || null,
        logo_url: finalLogoUrl || null,
      });

      // Update app_config for school branding & academic year
      await updateConfig({
        school_name: schoolFormData.name.trim(),
        school_logo_url: finalLogoUrl || null,
        theme_color: schoolFormData.theme_color,
        academic_year: schoolFormData.academic_year,
        active_semester: schoolFormData.active_semester,
      });

      // Save headmaster signature
      if (signatureBase64) {
        await supabase.from("app_settings").upsert({
          key: `headmaster_signature_${selectedSchoolId}`,
          value: { base64: signatureBase64 },
        });
      }

      queryClient.invalidateQueries({ queryKey: ["app_config"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "schools"] });

      setSuccessMessage("Pengaturan sekolah dan branding berhasil disimpan!");
      setSchoolLogoFile(null);
      setTimeout(() => setSuccessMessage(""), 4000);
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menyimpan pengaturan sekolah.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSignatureFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("Ukuran file terlalu besar. Maksimal 2MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setSignatureBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveSignature = async () => {
    if (!selectedSchoolId) return;
    setIsUploading(true);
    try {
      await supabase.from("app_settings").delete().eq("key", `headmaster_signature_${selectedSchoolId}`);
      await supabase.from("app_settings").delete().eq("key", "headmaster_signature");
      setSignatureBase64(null);
      setSuccessMessage("Tanda tangan berhasil dihapus.");
      setTimeout(() => setSuccessMessage(""), 4000);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  if (profileLoading) return null;

  return (
    <div className="w-full max-w-4xl space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              {isSuperAdmin ? "Pengaturan Sistem & Platform" : "Pengaturan Sekolah"}
            </h1>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
              isSuperAdmin 
                ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300"
                : "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
            }`}>
              {isSuperAdmin ? "Super Admin" : "Admin Sekolah"}
            </span>
          </div>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isSuperAdmin
              ? "Kelola konfigurasi platform global serta preferensi branding masing-masing sekolah."
              : `Atur identitas, logo, tahun ajaran, dan tanda tangan digital untuk ${profile?.schools ? (Array.isArray(profile.schools) ? profile.schools[0]?.name : profile.schools.name) : "sekolah Anda"}.`}
          </p>
        </div>

        {isSuperAdmin && (
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/admin/schools"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl transition"
            >
              <span>🏛️ Master Sekolah</span>
            </Link>
            <Link
              href="/dashboard/admin/product-book"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md transition"
            >
              <span>📖 Buku Produk</span>
            </Link>
          </div>
        )}
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm font-semibold text-emerald-800 dark:text-emerald-300 flex items-center justify-between animate-in fade-in">
          <span>✓ {successMessage}</span>
          <button onClick={() => setSuccessMessage("")}>✕</button>
        </div>
      )}

      {errorMessage && (
        <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-4 text-sm font-semibold text-red-800 dark:text-red-300 flex items-center justify-between animate-in fade-in">
          <span>{errorMessage}</span>
          <button onClick={() => setErrorMessage("")}>✕</button>
        </div>
      )}

      {/* Super Admin Tab Navigator */}
      {isSuperAdmin && (
        <div className="flex border-b border-slate-200 dark:border-slate-800 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("platform")}
            className={`pb-3 px-4 text-sm font-bold border-b-2 transition ${
              activeTab === "platform"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            ⚙️ Pengaturan Global Platform
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("school")}
            className={`pb-3 px-4 text-sm font-bold border-b-2 transition ${
              activeTab === "school"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            🏫 Branding & Preferensi Sekolah
          </button>
        </div>
      )}

      {/* ============================================================================== */}
      {/* 1. SUPER ADMIN GLOBAL PLATFORM SETTINGS */}
      {/* ============================================================================== */}
      {isSuperAdmin && activeTab === "platform" && (
        <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Konfigurasi Inti Platform MINDASIH
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pengaturan ini berlaku sebagai default sistem bagi seluruh sekolah.
            </p>
          </div>

          <form onSubmit={handleGlobalSubmit} className="space-y-6">
            {/* Maintenance Mode Box */}
            <div className="flex items-center justify-between rounded-2xl border border-red-200 dark:border-red-900/40 bg-red-50/50 dark:bg-red-950/20 p-5">
              <div>
                <h3 className="text-sm font-bold text-red-900 dark:text-red-300">
                  Mode Pemeliharaan Global (Platform Maintenance)
                </h3>
                <p className="text-xs text-red-700/80 dark:text-red-400/80 mt-1 max-w-xl">
                  Jika diaktifkan, seluruh pengguna non-admin (Guru, Tendik, Siswa, Kepala Sekolah) di semua sekolah tidak dapat mengakses instrumen.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={globalFormData.maintenance_mode}
                onClick={() =>
                  setGlobalFormData({
                    ...globalFormData,
                    maintenance_mode: !globalFormData.maintenance_mode,
                  })
                }
                className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 ${
                  globalFormData.maintenance_mode ? "bg-red-600" : "bg-slate-300 dark:bg-slate-700"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                    globalFormData.maintenance_mode ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Default App Logo */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Logo Utama Aplikasi Platform
                </label>
                {globalFormData.app_logo_url && !appLogoFile && (
                  <img src={globalFormData.app_logo_url} alt="App Logo" className="h-12 object-contain mb-2 bg-white p-1 rounded-lg border" />
                )}
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/webp, image/svg+xml"
                  onChange={(e) => setAppLogoFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
              </div>

              {/* Default Theme Color */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Warna Tema Default Platform
                </label>
                <div className="flex gap-3">
                  <input
                    type="color"
                    value={globalFormData.theme_color || "#012f5b"}
                    onChange={(e) => setGlobalFormData({ ...globalFormData, theme_color: e.target.value })}
                    className="h-10 w-12 cursor-pointer rounded-lg border border-slate-300 dark:border-slate-700 p-1"
                  />
                  <input
                    type="text"
                    value={globalFormData.theme_color || ""}
                    onChange={(e) => setGlobalFormData({ ...globalFormData, theme_color: e.target.value })}
                    className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2 text-sm text-slate-900 dark:text-white font-mono"
                    placeholder="#012f5b"
                  />
                </div>
              </div>

              {/* Default Academic Year */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Tahun Ajaran Global
                </label>
                <input
                  type="text"
                  value={globalFormData.academic_year || "2026/2027"}
                  onChange={(e) => setGlobalFormData({ ...globalFormData, academic_year: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>

              {/* Default Active Semester */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Semester Aktif Global
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {["GANJIL", "GENAP"].map((sem) => (
                    <button
                      key={sem}
                      type="button"
                      onClick={() => setGlobalFormData({ ...globalFormData, active_semester: sem as "GANJIL" | "GENAP" })}
                      className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                        globalFormData.active_semester === sem
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400"
                          : "border-slate-200 dark:border-slate-800 text-slate-600"
                      }`}
                    >
                      {sem}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="submit"
                disabled={globalConfigMutation.isPending || isUploading}
                className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-indigo-500 transition disabled:opacity-50"
              >
                {globalConfigMutation.isPending || isUploading ? "Menyimpan..." : "Simpan Pengaturan Global"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================================== */}
      {/* 2. SCHOOL BRANDING & PREFERENCES (FOR HEADMASTER / SUPER ADMIN ON SCHOOL TAB) */}
      {/* ============================================================================== */}
      {(!isSuperAdmin || activeTab === "school") && (
        <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Identitas & Branding Sekolah
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Kustomisasi nama, logo, warna tema, dan tanda tangan digital kepala sekolah.
              </p>
            </div>

            {/* Super Admin School Switcher Dropdown */}
            {isSuperAdmin && schools.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">Pilih Sekolah:</span>
                <select
                  value={selectedSchoolId}
                  onChange={(e) => setSelectedSchoolId(e.target.value)}
                  className="rounded-xl border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 outline-none"
                >
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <form onSubmit={handleSchoolSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* School Name */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Nama Resmi Sekolah *
                </label>
                <input
                  type="text"
                  required
                  value={schoolFormData.name}
                  onChange={(e) => setSchoolFormData({ ...schoolFormData, name: e.target.value })}
                  placeholder="Contoh: SMA Negeri 1 Sumberasih"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* School NPSN & Code */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    NPSN
                  </label>
                  <input
                    type="text"
                    value={schoolFormData.npsn}
                    onChange={(e) => setSchoolFormData({ ...schoolFormData, npsn: e.target.value })}
                    placeholder="NPSN"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Singkatan / Kode
                  </label>
                  <input
                    type="text"
                    value={schoolFormData.code}
                    onChange={(e) => setSchoolFormData({ ...schoolFormData, code: e.target.value })}
                    placeholder="SMANSASIH"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              {/* Upload School Logo */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Logo Sekolah
                </label>
                {schoolFormData.logo_url && !schoolLogoFile && (
                  <img src={schoolFormData.logo_url} alt="Logo Sekolah" className="h-12 object-contain mb-2 bg-white p-1 rounded-lg border" />
                )}
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/webp"
                  onChange={(e) => setSchoolLogoFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
              </div>

              {/* School Theme Color */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Warna Tema Sekolah (Aksen)
                </label>
                <div className="flex gap-3">
                  <input
                    type="color"
                    value={schoolFormData.theme_color}
                    onChange={(e) => setSchoolFormData({ ...schoolFormData, theme_color: e.target.value })}
                    className="h-10 w-12 cursor-pointer rounded-lg border border-slate-300 dark:border-slate-700 p-1"
                  />
                  <input
                    type="text"
                    value={schoolFormData.theme_color}
                    onChange={(e) => setSchoolFormData({ ...schoolFormData, theme_color: e.target.value })}
                    className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2 text-sm text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              {/* Academic Year */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Tahun Ajaran Aktif Sekolah
                </label>
                <input
                  type="text"
                  value={schoolFormData.academic_year}
                  onChange={(e) => setSchoolFormData({ ...schoolFormData, academic_year: e.target.value })}
                  placeholder="2026/2027"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>

              {/* Semester */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Semester Aktif
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {["GANJIL", "GENAP"].map((sem) => (
                    <button
                      key={sem}
                      type="button"
                      onClick={() => setSchoolFormData({ ...schoolFormData, active_semester: sem as "GANJIL" | "GENAP" })}
                      className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                        schoolFormData.active_semester === sem
                          ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                          : "border-slate-200 dark:border-slate-800 text-slate-600"
                      }`}
                    >
                      {sem}
                    </button>
                  ))}
                </div>
              </div>

              {/* Address */}
              <div className="space-y-2 md:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Alamat Sekolah
                </label>
                <input
                  type="text"
                  value={schoolFormData.address}
                  onChange={(e) => setSchoolFormData({ ...schoolFormData, address: e.target.value })}
                  placeholder="Jl. Raya ..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>

              {/* Tanda Tangan Kepala Sekolah */}
              <div className="space-y-2 md:col-span-2 pt-4 border-t border-slate-200 dark:border-slate-800">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Tanda Tangan Digital Kepala Sekolah (Untuk Lembar Laporan)
                </label>
                <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                  {fetchingSig ? (
                    <div className="h-16 w-32 animate-pulse bg-slate-200 dark:bg-slate-800 rounded"></div>
                  ) : signatureBase64 ? (
                    <div className="relative">
                      <img 
                        src={signatureBase64} 
                        alt="Tanda Tangan" 
                        className="max-h-20 object-contain mix-blend-multiply dark:mix-blend-normal bg-white p-1 rounded border"
                      />
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400 italic">Belum ada tanda tangan</div>
                  )}

                  <div className="flex-1 w-full space-y-2">
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      onChange={handleSignatureFile}
                      className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                    {signatureBase64 && (
                      <button
                        type="button"
                        onClick={handleRemoveSignature}
                        className="text-xs font-bold text-rose-600 hover:text-rose-700 underline"
                      >
                        Hapus Tanda Tangan
                      </button>
                    )}
                    <p className="text-[11px] text-slate-400">
                      Disarankan menggunakan format PNG dengan background transparan.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="submit"
                disabled={isUploading}
                className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-blue-500 transition disabled:opacity-50"
                style={{ backgroundColor: schoolFormData.theme_color || undefined }}
              >
                {isUploading ? "Menyimpan..." : "Simpan Pengaturan Sekolah"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
