import { supabase } from "@/lib/supabase";
import type { User } from "@/types/user";
import { fetchWithCache } from "@/lib/cache";

export async function getUsers(): Promise<User[]> {
  const { data, error } = await supabase.auth.getSession();

  if (error || !data.session?.access_token) {
    throw new Error("Sesi login tidak ditemukan.");
  }

  const token = data.session.access_token;

  return fetchWithCache(
    `users_list_${token.slice(-10)}`,
    async () => {
      const response = await fetch("/api/users", {
        cache: "no-store",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message ?? "Gagal mengambil data pengguna.");
      }

      return result.data ?? [];
    },
    30_000
  );
}

