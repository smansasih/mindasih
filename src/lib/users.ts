import { supabase } from "@/lib/supabase";
import type { User } from "@/types/user";

export async function getUsers(): Promise<User[]> {
  const { data, error } = await supabase.auth.getSession();

  if (error || !data.session?.access_token) {
    throw new Error("Sesi login tidak ditemukan.");
  }

  const response = await fetch("/api/users", {
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${data.session.access_token}`,
    },
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message ?? "Gagal mengambil data pengguna.");
  }

  return result.data ?? [];
}
