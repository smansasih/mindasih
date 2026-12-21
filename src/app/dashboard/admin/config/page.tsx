"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { compressImageToWebP } from "@/lib/image-compress";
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
  const { data: { session } } = await supabase.auth.getSession();
  const res = await fetch("/api/admin/config", {
    method: "PUT",
    headers: { 
      "Content-Type": "application/json",
      "Authorization": `Bearer ${session?.access_token}`
    },
    body: JSON.stringify(newConfig),
  });
  const json = await res.json();
  if (!res.ok || !json.success) throw new Error(json.message || "Failed to update config");
  return json.data;
};

const uploadImage = async (file: File, folder: string): Promise<string> => {
  const compressed = await compressImageToWebP(file, 1000, 0.82); const fileExt = compressed.name.split(".").pop() || "webp";
  const uniqueId = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).substring(2, 10)}`; const fileName = `${folder}_${uniqueId}.${fileExt}`;
  
  const { error: uploadError } = await supabase.storage
    .from('public_assets')
    .upload(fileName, compressed, { cacheControl: "31536000", contentType: compressed.type || "image/webp", upsert: true });

  if (uploadError) throw new Error(`Gagal mengunggah gambar: ${uploadError.message}`);

  const { data } = supabase.storage
    .from('public_assets')
    .getPublicUrl(fileName);

  return data.publicUrl;
};

export default function ConfigPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { profile, isSuperAdmin, isHeadmaster, isAdmin, loading: profileLoading } = useProfile();
  
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Active Tab for Super Admin ('platform' | 'school' | 'permissions')
  const [activeTab, setActiveTab] = useState<"platform" | "school" | "permissions">((isSuperAdmin || isAdmin) ? "platform" : "school");

  // Selected School for School-level config (for Super Admin selector or Headmaster auto-bound)
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>("");

  // States for file uploads
  const [appLogoFile, setAppLogoFile] = useState<File | null>(null);
  const [schoolLogoFile, setSchoolLogoFile] = useState<File | null>(null);
  const [heroBgFile, setHeroBgFile] = useState<File | null>(null);
  const [schoolHeroBgFile, setSchoolHeroBgFile] = useState<File | null>(null);
  const [schoolLoginBgFile, setSchoolLoginBgFile] = useState<File | null>(null);
  
  // States for signature (app_settings)
  const [signatureBase64, setSignatureBase64] = useState<string | null>(null);
  const [fetchingSig, setFetchingSig] = useState(true);

  // Fetch list of schools for Super Admin selector
  const { data: schools = [] } = useQuery({
    queryKey: ["admin", "schools"],
    queryFn: () => getSchools(false),
    enabled: isSuperAdmin || isAdmin,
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
    app_logo_url: "",
    theme_color: "#012f5b",
    academic_year: "2026/2027",
    active_semester: "GANJIL" as "GANJIL" | "GENAP",
    address: "",
    district: "",
    regency: "",
    province: "Jawa Timur",
    headmaster_name: "",
    headmaster_nip: "",
    hero_bg_url: "",
    login_bg_url: "",
    maintenance_mode: false,
  });

  // Local state form for Permissions Delegation
  const [permissionsFormData, setPermissionsFormData] = useState({
    manage_users: true,
    reset_passwords: true,
    manage_instruments: true,
    manage_branding: true,
    manage_supervision: true,
    manage_reports: true,
    export_excel: true,
    two_way_sync: true,
  });
  const [savingPermissions, setSavingPermissions] = useState(false);

  // Redirect unauthorized users (Hanya Super Admin dan Admin Sekolah)
  useEffect(() => {
    if (!profileLoading && !isSuperAdmin && !isAdmin) {
      router.replace("/dashboard");
    }
  }, [profileLoading, isSuperAdmin, isAdmin, router]);

  // Set default selected school
  useEffect(() => {
    if (isAdmin && profile?.school_id) {
      setSelectedSchoolId(profile.school_id);
    } else if (isSuperAdmin && schools.length > 0 && !selectedSchoolId) {
      setSelectedSchoolId(schools[0].id);
    }
  }, [isAdmin, isSuperAdmin, profile, schools, selectedSchoolId]);

  // React Query Fetch for Global Config
  const { data: config } = useQuery({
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

  // Load Permissions Delegation
  useEffect(() => {
    async function loadPermissions() {
      try {
        const { data } = await supabase
          .from("app_settings")
          .select("value")
          .eq("key", "school_admin_permissions")
          .maybeSingle();

        if (data && data.value) {
          setPermissionsFormData(prev => ({
            ...prev,
            ...data.value,
          }));
        }
      } catch (err) {
        console.error("Gagal memuat delegasi hak akses:", err);
      }
    }

    loadPermissions();
  }, []);

  // Load signature and school data
  useEffect(() => {
    async function loadSchoolData() {
      if (!selectedSchoolId) return;

      try {
        // 1. Ambil data sekolah dari tabel schools
        const { data: targetSchool } = await supabase
          .from("schools")
          .select("*")
          .eq("id", selectedSchoolId)
          .maybeSingle();

        // 2. Ambil data branding khusus dari app_settings
        const { data: brandingData } = await supabase
          .from("app_settings")
          .select("value")
          .eq("key", `school_branding_${selectedSchoolId}`)
          .maybeSingle();

        const branding = brandingData?.value || {};

        if (targetSchool) {
          setSchoolFormData({
            name: targetSchool.name || "",
            code: targetSchool.code || "",
            npsn: targetSchool.npsn || "",
            logo_url: targetSchool.logo_url || "",
            app_logo_url: config?.app_logo_url || "",
            theme_color: branding.theme_color || config?.theme_color || "#012f5b",
            academic_year: branding.academic_year || config?.academic_year || "2026/2027",
            active_semester: branding.active_semester || config?.active_semester || "GANJIL",
            address: targetSchool.address || "",
            district: targetSchool.district || "",
            regency: targetSchool.regency || "",
            province: targetSchool.province || "Jawa Timur",
            headmaster_name: branding.headmaster_name || "",
            headmaster_nip: branding.headmaster_nip || "",
            hero_bg_url: branding.hero_bg_url || config?.hero_bg_url || "",
            login_bg_url: branding.login_bg_url || config?.login_bg_url || "",
            maintenance_mode: config?.maintenance_mode || false,
          });
        }

        // 3. Load Headmaster Signature
        setFetchingSig(true);
        const { data: sigData } = await supabase
          .from("app_settings")
          .select("value")
          .eq("key", `headmaster_signature_${selectedSchoolId}`)
          .maybeSingle();

        if (sigData && sigData.value?.base64) {
          setSignatureBase64(sigData.value.base64);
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
        console.error("Gagal memuat data sekolah:", err);
      } finally {
        setFetchingSig(false);
      }
    }

    loadSchoolData();
  }, [selectedSchoolId, config]);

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
      let finalAppLogoUrl = schoolFormData.app_logo_url;
      let finalHeroBgUrl = schoolFormData.hero_bg_url;
      let finalLoginBgUrl = schoolFormData.login_bg_url;

      if (appLogoFile) {
        finalAppLogoUrl = await uploadImage(appLogoFile, "logo_app");
      }
      if (schoolLogoFile) {
        finalLogoUrl = await uploadImage(schoolLogoFile, "logo_school");
      }
      if (schoolHeroBgFile) {
        finalHeroBgUrl = await uploadImage(schoolHeroBgFile, "bg_school_hero");
      }
      if (schoolLoginBgFile) {
        finalLoginBgUrl = await uploadImage(schoolLoginBgFile, "bg_school_login");
      }

      const cleanCode = schoolFormData.code.trim().toUpperCase();

      // 1. Update tabel schools
      await updateSchool(selectedSchoolId, {
        name: schoolFormData.name.trim(),
        code: cleanCode || null,
        npsn: schoolFormData.npsn.trim() || null,
        address: schoolFormData.address.trim() || null,
        district: schoolFormData.district.trim() || null,
        regency: schoolFormData.regency.trim() || null,
        logo_url: finalLogoUrl || null,
      });

      // 2. Update branding sekolah di app_settings
      await supabase.from("app_settings").upsert({
        key: `school_branding_${selectedSchoolId}`,
        value: {
          headmaster_name: schoolFormData.headmaster_name.trim() || null,
          headmaster_nip: schoolFormData.headmaster_nip.trim() || null,
          hero_bg_url: finalHeroBgUrl || null,
          login_bg_url: finalLoginBgUrl || null,
          theme_color: schoolFormData.theme_color,
          academic_year: schoolFormData.academic_year,
          active_semester: schoolFormData.active_semester,
        },
      });

      // 3. Simpan tanda tangan kepala sekolah (simpan ke key sekolah dan key global)
      if (signatureBase64) {
        await supabase.from("app_settings").upsert([
          {
            key: `headmaster_signature_${selectedSchoolId}`,
            value: { base64: signatureBase64 },
          },
          {
            key: "headmaster_signature",
            value: { base64: signatureBase64 },
          },
        ]);
      }

      // 4. Update global app_config to mirror school branding (single school sync)
      await updateConfig({
        school_name: schoolFormData.name.trim(),
        app_logo_url: finalAppLogoUrl || null,
        school_logo_url: finalLogoUrl || null,
        hero_bg_url: finalHeroBgUrl || null,
        login_bg_url: finalLoginBgUrl || null,
        theme_color: schoolFormData.theme_color || null,
        academic_year: schoolFormData.academic_year || undefined,
      });

      // Update local state
      setSchoolFormData(prev => ({
        ...prev,
        code: cleanCode,
        logo_url: finalLogoUrl,
        app_logo_url: finalAppLogoUrl,
        hero_bg_url: finalHeroBgUrl,
        login_bg_url: finalLoginBgUrl,
      }));

      queryClient.invalidateQueries({ queryKey: ["app_config"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "schools"] });
      router.refresh();

      setSuccessMessage("Pengaturan & branding sekolah berhasil disimpan!");
      setSchoolLogoFile(null);
      setSchoolHeroBgFile(null);
      setSchoolLoginBgFile(null);
      setTimeout(() => setSuccessMessage(""), 4000);
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menyimpan pengaturan sekolah.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSavePermissions = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPermissions(true);
    setErrorMessage("");
    try {
      await supabase.from("app_settings").upsert({
        key: "school_admin_permissions",
        value: {
          ...permissionsFormData,
          updated_at: new Date().toISOString(),
        },
      });

      setSuccessMessage("Matriks delegasi hak akses Admin Sekolah berhasil disimpan!");
      setTimeout(() => setSuccessMessage(""), 4000);
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menyimpan delegasi hak akses.");
    } finally {
      setSavingPermissions(false);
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
    if (!confirm("Apakah Anda yakin ingin menghapus tanda tangan digital?")) return;
    try {
      if (selectedSchoolId) {
        await supabase.from("app_settings").delete().in("key", [`headmaster_signature_${selectedSchoolId}`, "headmaster_signature"]);
      }
      setSignatureBase64(null);
      setSuccessMessage("Tanda tangan berhasil dihapus.");
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menghapus tanda tangan.");
    }
  };

  const portalSlug = schoolFormData.code ? schoolFormData.code.toLowerCase() : "";
  const portalUrl = typeof window !== "undefined" && portalSlug ? `${window.location.origin}/${portalSlug}` : `https://mindasih.vercel.app/${portalSlug}`;

  const copyPortalLink = () => {
    if (!portalSlug) return;
    navigator.clipboard.writeText(portalUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md pb-3 pt-1 border-b border-slate-200/60 dark:border-slate-800/60 mb-2">
        <div>
          <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white">
            {(isSuperAdmin || isAdmin) ? "Pengaturan Sistem Utama" : "Pengaturan Identitas & Branding Sekolah"}
          </h1>
          {(isSuperAdmin || isAdmin) && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Kelola konfigurasi platform pusat dan branding sekolah. (Full Akses Admin Sekolah)
            </p>
          )}
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-sm font-semibold flex items-center gap-2">
          <svg className="w-5 h-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-sm font-semibold flex items-center gap-2">
          <svg className="w-5 h-5 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          {errorMessage}
        </div>
      )}



        {/* FORM PENGATURAN IDENTITAS SEKOLAH */}
        <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Identitas & Branding Sekolah Mandiri
              </h2>
            </div>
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

                {/* School NPSN & Code / URL Slug */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      NPSN Sekolah
                    </label>
                    <input
                      type="text"
                      value={schoolFormData.npsn}
                      onChange={(e) => setSchoolFormData({ ...schoolFormData, npsn: e.target.value })}
                      placeholder="20575418"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-white font-mono"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      Kode / Link URL
                    </label>
                    <input
                      type="text"
                      value={schoolFormData.code}
                      onChange={(e) => setSchoolFormData({ ...schoolFormData, code: e.target.value.replace(/[^a-zA-Z0-9_-]/g, '') })}
                      placeholder="smansasih"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-white font-mono uppercase"
                    />
                  </div>
                </div>

                {/* Upload App Logo */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Logo Aplikasi Utama (MINDASIH)
                  </label>
                  {schoolFormData.app_logo_url && !appLogoFile && (
                    <img src={schoolFormData.app_logo_url} alt="Logo Aplikasi" loading="lazy" decoding="async" className="h-12 object-contain mb-2 bg-slate-900 p-1 rounded-lg border" />
                  )}
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/webp"
                    onChange={(e) => setAppLogoFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>

                {/* Upload School Logo */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Logo Sekolah
                  </label>
                  {schoolFormData.logo_url && !schoolLogoFile && (
                    <img src={schoolFormData.logo_url} alt="Logo Sekolah" loading="lazy" decoding="async" className="h-12 object-contain mb-2 bg-white p-1 rounded-lg border" />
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
                    Warna Tema Utama Sekolah (Aksen)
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

                {/* Background Hero Portal Sekolah */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Background Halaman Awal (Get Started)
                  </label>
                  {schoolFormData.hero_bg_url && !schoolHeroBgFile && (
                    <img src={schoolFormData.hero_bg_url} alt="Hero Background" loading="lazy" decoding="async" className="h-12 w-24 object-cover mb-2 rounded-lg border" />
                  )}
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/webp"
                    onChange={(e) => setSchoolHeroBgFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>

                {/* Background Halaman Login Sekolah */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Background Halaman Login Sekolah
                  </label>
                  {schoolFormData.login_bg_url && !schoolLoginBgFile && (
                    <img src={schoolFormData.login_bg_url} alt="Login Background" loading="lazy" decoding="async" className="h-12 w-24 object-cover mb-2 rounded-lg border" />
                  )}
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/webp"
                    onChange={(e) => setSchoolLoginBgFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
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

                {/* Headmaster Name & NIP */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Nama Kepala Sekolah
                  </label>
                  <input
                    type="text"
                    value={schoolFormData.headmaster_name}
                    onChange={(e) => setSchoolFormData({ ...schoolFormData, headmaster_name: e.target.value })}
                    placeholder="Drs. H. Ahmad, M.Pd"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    NIP Kepala Sekolah
                  </label>
                  <input
                    type="text"
                    value={schoolFormData.headmaster_nip}
                    onChange={(e) => setSchoolFormData({ ...schoolFormData, headmaster_nip: e.target.value })}
                    placeholder="197501012000031001"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white font-mono"
                  />
                </div>

                {/* Address, District, Regency */}
                <div className="space-y-2 md:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Alamat Lengkap Sekolah
                  </label>
                  <input
                    type="text"
                    value={schoolFormData.address}
                    onChange={(e) => setSchoolFormData({ ...schoolFormData, address: e.target.value })}
                    placeholder="Jl. Raya Probolinggo - Surabaya KM. 08"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 md:col-span-2">
                  <div className="space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      Kecamatan
                    </label>
                    <input
                      type="text"
                      value={schoolFormData.district}
                      onChange={(e) => setSchoolFormData({ ...schoolFormData, district: e.target.value })}
                      placeholder="Sumberasih"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      Kabupaten / Kota
                    </label>
                    <input
                      type="text"
                      value={schoolFormData.regency}
                      onChange={(e) => setSchoolFormData({ ...schoolFormData, regency: e.target.value })}
                      placeholder="Probolinggo"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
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
                          loading="lazy"
                          decoding="async"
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
                  className="rounded-xl px-6 py-2.5 text-sm font-bold text-white shadow-lg transition disabled:opacity-50"
                  style={{ backgroundColor: schoolFormData.theme_color || "#2563eb" }}
                >
                  {isUploading ? "Menyimpan..." : "Simpan Pengaturan Sekolah"}
                </button>
              </div>
            </form>
          </div>
    </div>
  );
}
