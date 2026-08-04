import { User } from "@/types/user";
import { supabase } from "@/lib/supabase";
import { fetchWithCache } from "@/lib/cache";

export async function getUsers(): Promise<User[]> {
  const { data, error } = await supabase.auth.getSession();

  if (error || !data.session?.access_token) {
    throw new Error("Sesi login tidak ditemukan.");
  }

  const token = data.session.access_token;

  return fetchWithCache(
    `admin_users_list_${token.slice(-10)}`,
    async () => {
      const response = await fetch("/api/admin/users", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message ?? "Gagal mengambil data pengguna.");
      }

      const result = await response.json();
      return result.data ?? [];
    },
    30_000
  );
}
