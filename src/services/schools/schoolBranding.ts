import { supabaseAdmin } from "@/lib/supabase-admin";

export type SchoolBranding = {
  id: string;
  name: string;
  code: string;
  npsn?: string | null;
  address?: string | null;
  district?: string | null;
  regency?: string | null;
  province?: string | null;
  logo_url?: string | null;
  theme_color?: string;
  hero_bg_url?: string | null;
  login_bg_url?: string | null;
  headmaster_name?: string | null;
  headmaster_nip?: string | null;
  headmaster_signature?: string | null;
  academic_year?: string;
  active_semester?: "GANJIL" | "GENAP";
};

export async function getSchoolBySlug(slug: string): Promise<SchoolBranding | null> {
  if (!slug) return null;
  const cleanSlug = slug.trim().toLowerCase();

  // 1. Cari berdasarkan kode atau ID
  let query = supabaseAdmin
    .from("schools")
    .select("id, name, code, npsn, address, district, regency, province, logo_url")
    .eq("is_active", true);

  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanSlug);
  if (isUUID) {
    query = query.eq("id", cleanSlug);
  } else {
    query = query.ilike("code", cleanSlug);
  }

  const { data: school, error } = await query.maybeSingle();

  if (error || !school) {
    // Coba fallback cari berdasarkan nama jika kode tidak cocok
    const { data: fallbackSchool } = await supabaseAdmin
      .from("schools")
      .select("id, name, code, npsn, address, district, regency, province, logo_url")
      .eq("is_active", true)
      .ilike("name", `%${cleanSlug}%`)
      .limit(1)
      .maybeSingle();

    if (!fallbackSchool) return null;
    return mergeSchoolBranding(fallbackSchool);
  }

  return mergeSchoolBranding(school);
}

async function mergeSchoolBranding(school: any): Promise<SchoolBranding> {
  // Ambil branding custom dari app_settings
  const [brandingRes, sigRes, globalConfigRes] = await Promise.all([
    supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", `school_branding_${school.id}`)
      .maybeSingle(),
    supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", `headmaster_signature_${school.id}`)
      .maybeSingle(),
    supabaseAdmin
      .from("app_config")
      .select("school_logo_url, theme_color, hero_bg_url, login_bg_url, academic_year, active_semester")
      .eq("id", 1)
      .maybeSingle(),
  ]);

  const branding = brandingRes.data?.value || {};
  const signature = sigRes.data?.value?.base64 || null;
  const globalConfig: Record<string, any> = globalConfigRes.data || {};

  return {
    id: school.id,
    name: school.name,
    code: school.code || "SEKOLAH",
    npsn: school.npsn || null,
    address: school.address || null,
    district: school.district || null,
    regency: school.regency || null,
    province: school.province || "Jawa Timur",
    logo_url: school.logo_url || globalConfig.school_logo_url || null,
    theme_color: branding.theme_color || globalConfig.theme_color || "#012f5b",
    hero_bg_url: branding.hero_bg_url || globalConfig.hero_bg_url || "https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=2070&auto=format&fit=crop",
    login_bg_url: branding.login_bg_url || globalConfig.login_bg_url || "https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=2070&auto=format&fit=crop",
    headmaster_name: branding.headmaster_name || null,
    headmaster_nip: branding.headmaster_nip || null,
    headmaster_signature: signature,
    academic_year: branding.academic_year || globalConfig.academic_year || "2026/2027",
    active_semester: branding.active_semester || globalConfig.active_semester || "GANJIL",
  };
}
