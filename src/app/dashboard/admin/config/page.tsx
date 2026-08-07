"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { AppConfig } from "@/types/config";
import { useProfile } from "@/providers/ProfileProvider";
import Link from "next/link";
import { useRouter } from "next/navigation";


// Supabase Fetcher Functions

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
  const { isSuperAdmin, loading: profileLoading } = useProfile();
  const [successMessage, setSuccessMessage] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  // States for file uploads
  const [appLogoFile, setAppLogoFile] = useState<File | null>(null);
  const [schoolLogoFile, setSchoolLogoFile] = useState<File | null>(null);
  const [heroBgFile, setHeroBgFile] = useState<File | null>(null);
  
  // States for signature (app_settings)
  const [signatureBase64, setSignatureBase64] = useState<string | null>(null);
  const [fetchingSig, setFetchingSig] = useState(true);

  // Redirect if not Super Admin and fetch signature
  useEffect(() => {
    if (!profileLoading && !isSuperAdmin) {
      router.replace("/dashboard");
    }
    
    async function loadSignature() {
      if (!isSuperAdmin) return;
      try {
        const { data, error } = await supabase
          .from("app_settings")
          .select("value")
          .eq("key", "headmaster_signature")
          .single();
        if (data && data.value?.base64) {
          setSignatureBase64(data.value.base64);
        }
      } catch (err) {
        console.error("Gagal memuat tanda tangan:", err);
      } finally {
        setFetchingSig(false);
      }
    }
    
    loadSignature();
  }, [profileLoading, isSuperAdmin, router]);

  // React Query Fetch
  const { data: config, isLoading, isError, error } = useQuery({
    queryKey: ["app_config"],
    queryFn: fetchConfig,
    enabled: isSuperAdmin,
  });

  // React Query Mutation
  const mutation = useMutation({
    mutationFn: updateConfig,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["app_config"] });
      setSuccessMessage("Pengaturan berhasil diperbarui!");
      setTimeout(() => setSuccessMessage(""), 4000);
      setIsUploading(false);
      // Reset files state
      setAppLogoFile(null);
      setSchoolLogoFile(null);
      setHeroBgFile(null);
    },
    onError: () => setIsUploading(false),
  });

  // Local state form
  const [formData, setFormData] = useState<Partial<AppConfig>>({
    school_name: "",
    academic_year: "",
    active_semester: "GANJIL",
    maintenance_mode: false,
    app_logo_url: "",
    school_logo_url: "",
    theme_color: "#3b82f6",
    hero_bg_url: "",
    login_bg_url: "",
  });

  useEffect(() => {
    if (config) {
      setFormData({
        school_name: config.school_name,
        academic_year: config.academic_year,
        active_semester: config.active_semester,
        maintenance_mode: config.maintenance_mode,
        app_logo_url: config.app_logo_url || "",
        school_logo_url: config.school_logo_url || "",
        theme_color: config.theme_color || "#3b82f6",
        hero_bg_url: config.hero_bg_url || "",
        login_bg_url: config.login_bg_url || "",
      });
    }
  }, [config]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);
    try {
      const payload = { ...formData };
      
      if (appLogoFile) payload.app_logo_url = await uploadImage(appLogoFile, "logo_app");
      if (schoolLogoFile) payload.school_logo_url = await uploadImage(schoolLogoFile, "logo_school");
      if (heroBgFile) payload.hero_bg_url = await uploadImage(heroBgFile, "bg_hero");

      mutation.mutate(payload);
      
      // Save signature to app_settings if exists
      if (signatureBase64) {
        const { error: sigError } = await supabase
          .from("app_settings")
          .upsert({ 
            key: "headmaster_signature", 
            value: { base64: signatureBase64 } 
          });
          
        if (sigError) {
          throw new Error("Tanda tangan gagal disimpan: " + sigError.message + " (Pastikan Anda sudah menjalankan SQL untuk app_settings)");
        }
      }

    } catch (err: any) {
      alert(err.message);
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
    setIsUploading(true);
    try {
      await supabase.from("app_settings").delete().eq("key", "headmaster_signature");
      setSignatureBase64(null);
      setSuccessMessage("Tanda tangan berhasil dihapus.");
      setTimeout(() => setSuccessMessage(""), 4000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, setter: React.Dispatch<React.SetStateAction<File | null>>) => {
    if (e.target.files && e.target.files[0]) {
      setter(e.target.files[0]);
    }
  };

  if (profileLoading || !isSuperAdmin) return null;

  return (
    <div className="w-full max-w-4xl animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Pengaturan Sistem
          </h1>
          <p className="mt-2 text-slate-500 dark:text-slate-400">
            Atur variabel inti aplikasi MINDASIH serta kustomisasi tema dan visual aplikasi.
          </p>
        </div>
        <Link
          href="/dashboard/admin/product-book"
          className="inline-flex items-center gap-2.5 px-5 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-bold text-sm rounded-2xl shadow-lg shadow-indigo-500/20 transition-all shrink-0 hover:-translate-y-0.5"
        >
          <svg className="w-5 h-5 text-indigo-200" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
          <span>📖 Buku Produk MINDASIH</span>
        </Link>
      </div>


      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/40 p-1 backdrop-blur-2xl shadow-sm">
        <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-900/60 p-6 sm:p-10">
          {isLoading ? (
            <div className="flex h-40 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 dark:border-slate-700 border-t-blue-500" />
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/20 p-5 text-red-600 dark:text-red-400">
              Gagal memuat pengaturan: {error.message}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-10">
              
              {/* SECTION: DATA UMUM */}
              <div>
                <h2 className="mb-5 text-lg font-semibold text-slate-800 dark:text-white">Data Utama</h2>
                <div className="grid gap-6 md:grid-cols-2">
                  
                  {/* School Name */}
                  <div className="space-y-2">
                    <label htmlFor="school_name" className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Nama Sekolah
                    </label>
                    <input
                      id="school_name"
                      type="text"
                      required
                      value={formData.school_name}
                      onChange={(e) => setFormData({ ...formData, school_name: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                      placeholder="Contoh: SMANSASIH"
                    />
                  </div>

                  {/* Academic Year */}
                  <div className="space-y-2">
                    <label htmlFor="academic_year" className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Tahun Ajaran Aktif
                    </label>
                    <input
                      id="academic_year"
                      type="text"
                      required
                      value={formData.academic_year}
                      onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                      placeholder="Contoh: 2026/2027"
                    />
                  </div>

                  {/* Active Semester */}
                  <div className="space-y-2 md:col-span-2">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Semester Aktif
                    </label>
                    <div className="grid grid-cols-2 gap-4">
                      {["GANJIL", "GENAP"].map((sem) => (
                        <button
                          key={sem}
                          type="button"
                          onClick={() => setFormData({ ...formData, active_semester: sem as "GANJIL" | "GENAP" })}
                          className={`rounded-xl border px-4 py-3 text-sm font-bold tracking-wider transition-all duration-200 ${
                            formData.active_semester === sem
                              ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400 ring-2 ring-blue-500/20"
                              : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-500 hover:border-slate-300 dark:hover:border-slate-600 hover:text-slate-700 dark:hover:text-slate-300"
                          }`}
                        >
                          {sem}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <hr className="border-slate-200 dark:border-slate-800" />

              {/* SECTION: VISUAL & TEMA */}
              <div>
                <h2 className="mb-5 text-lg font-semibold text-slate-800 dark:text-white">Visual & Tema Aplikasi</h2>
                <div className="grid gap-6 md:grid-cols-2">
                  
                  {/* Theme Color */}
                  <div className="space-y-2">
                    <label htmlFor="theme_color" className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Warna Tema Utama (Hex)
                    </label>
                    <div className="flex gap-3">
                      <input
                        type="color"
                        value={formData.theme_color || "#3b82f6"}
                        onChange={(e) => setFormData({ ...formData, theme_color: e.target.value })}
                        className="h-11 w-12 cursor-pointer rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-1"
                      />
                      <input
                        id="theme_color"
                        type="text"
                        value={formData.theme_color || ""}
                        onChange={(e) => setFormData({ ...formData, theme_color: e.target.value })}
                        className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                        placeholder="#3b82f6"
                      />
                    </div>
                  </div>

                  {/* Spacer for grid */}
                  <div className="hidden md:block"></div>

                  {/* App Logo */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Upload Logo Aplikasi
                    </label>
                    {formData.app_logo_url && !appLogoFile && (
                      <img src={formData.app_logo_url} alt="App Logo" className="h-12 object-contain mb-2" />
                    )}
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp, image/svg+xml"
                      onChange={(e) => handleFileChange(e, setAppLogoFile)}
                      className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                  </div>

                  {/* School Logo */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Upload Logo Sekolah
                    </label>
                    {formData.school_logo_url && !schoolLogoFile && (
                      <img src={formData.school_logo_url} alt="School Logo" className="h-12 object-contain mb-2" />
                    )}
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp, image/svg+xml"
                      onChange={(e) => handleFileChange(e, setSchoolLogoFile)}
                      className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                  </div>
                  

                  {/* Hero Background (Get Started) */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Upload Background Halaman Awal
                    </label>
                    {formData.hero_bg_url && !heroBgFile && (
                      <div className="h-20 w-40 bg-cover bg-center rounded-lg border border-slate-200 dark:border-slate-800 mb-2" style={{backgroundImage: `url(${formData.hero_bg_url})`}} />
                    )}
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      onChange={(e) => handleFileChange(e, setHeroBgFile)}
                      className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                  </div>

                  {/* Tanda Tangan Kepala Sekolah */}
                  <div className="space-y-2 md:col-span-2 mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Tanda Tangan Kepala Sekolah (Untuk Cetak Laporan)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                      {fetchingSig ? (
                        <div className="h-16 w-32 animate-pulse bg-slate-200 dark:bg-slate-800 rounded"></div>
                      ) : signatureBase64 ? (
                        <div className="relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img 
                            src={signatureBase64} 
                            alt="Tanda Tangan" 
                            className="max-h-24 object-contain mix-blend-multiply dark:mix-blend-normal"
                          />
                        </div>
                      ) : (
                        <div className="text-sm text-slate-500 italic">Belum ada tanda tangan</div>
                      )}
                      
                      <div className="flex-1 w-full space-y-3">
                        <input
                          type="file"
                          accept="image/png, image/jpeg, image/webp"
                          onChange={handleSignatureFile}
                          className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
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
                          Unggah gambar asli atau barcode. Pastikan ukuran di bawah 2MB. Disarankan background transparan (PNG).
                        </p>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              <hr className="border-slate-200 dark:border-slate-800" />

              {/* Maintenance Mode Toggle */}
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/50 p-5 transition-colors">
                <div>
                  <h3 className="font-semibold text-slate-800 dark:text-slate-200">Mode Perbaikan (Maintenance)</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Jika diaktifkan, pengguna non-admin tidak akan bisa mengakses fitur utama aplikasi.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={formData.maintenance_mode}
                  onClick={() => setFormData({ ...formData, maintenance_mode: !formData.maintenance_mode })}
                  className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    formData.maintenance_mode ? "bg-red-500" : "bg-slate-300 dark:bg-slate-700"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      formData.maintenance_mode ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Form Action */}
              <div className="flex items-center justify-end gap-4 pt-4">
                {successMessage && (
                  <span className="animate-in fade-in slide-in-from-right-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                    ✓ {successMessage}
                  </span>
                )}
                
                <button
                  type="submit"
                  disabled={mutation.isPending || isUploading}
                  className="rounded-xl bg-blue-600 px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/30 disabled:opacity-50 disabled:hover:translate-y-0"
                  style={{ backgroundColor: formData.theme_color || undefined }}
                >
                  {mutation.isPending || isUploading ? "Mengunggah & Menyimpan..." : "Simpan Pengaturan"}
                </button>
              </div>

            </form>
          )}
        </div>
      </div>
    </div>
  );
}
