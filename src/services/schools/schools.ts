import { supabase } from "@/lib/supabase";
import { fetchWithCache, invalidateCachePattern } from "@/lib/cache";

export type SchoolItem = {
  id: string;
  name: string;
  code: string | null;
  npsn: string | null;
  address: string | null;
  district: string | null;
  regency: string | null;
  province: string | null;
  logo_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  stats?: {
    totalUsers: number;
    headmasters: number;
    teachers: number;
    staff: number;
    students: number;
  };
};

export type CreateSchoolRequest = {
  name: string;
  code?: string | null;
  npsn?: string | null;
  address?: string | null;
  district?: string | null;
  regency?: string | null;
  province?: string | null;
  logo_url?: string | null;
  is_active?: boolean;
};

export type UpdateSchoolRequest = Partial<CreateSchoolRequest>;

async function getAccessToken() {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.access_token) {
    throw new Error("Sesi login tidak ditemukan.");
  }
  return data.session.access_token;
}

export async function getSchools(forceRefresh = false): Promise<SchoolItem[]> {
  const token = await getAccessToken();

  if (forceRefresh) {
    invalidateCachePattern("api:admin:schools");
  }

  return fetchWithCache(
    "api:admin:schools",
    async () => {
      const response = await fetch("/api/admin/schools", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal memuat data sekolah.");
      }

      return result.data as SchoolItem[];
    },
    60_000
  );
}

export async function createSchool(data: CreateSchoolRequest): Promise<SchoolItem> {
  const token = await getAccessToken();

  const response = await fetch("/api/admin/schools", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Gagal membuat sekolah baru.");
  }

  invalidateCachePattern("api:admin:schools");
  invalidateCachePattern("api:users:options");

  return result.data as SchoolItem;
}

export async function updateSchool(
  id: string,
  data: UpdateSchoolRequest
): Promise<SchoolItem> {
  const token = await getAccessToken();

  const response = await fetch(`/api/admin/schools/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Gagal memperbarui data sekolah.");
  }

  invalidateCachePattern("api:admin:schools");
  invalidateCachePattern("api:users:options");

  return result.data as SchoolItem;
}

export async function toggleSchoolActive(
  id: string,
  isActive: boolean
): Promise<SchoolItem> {
  return updateSchool(id, { is_active: isActive });
}

export async function deleteSchool(id: string): Promise<void> {
  const token = await getAccessToken();

  const response = await fetch(`/api/admin/schools/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Gagal menghapus sekolah.");
  }

  invalidateCachePattern("api:admin:schools");
  invalidateCachePattern("api:users:options");
}
