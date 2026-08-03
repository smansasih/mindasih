import { User } from "@/types/user";
import { supabase } from "@/lib/supabase";

export async function getUsers(): Promise<User[]> {
  const { data, error } = await supabase.auth.getSession();

  if (error || !data.session?.access_token) {
    throw new Error("Sesi login tidak ditemukan.");
  }

  const response = await fetch("/api/admin/users", {
    headers: {
      Authorization: `Bearer ${data.session.access_token}`,
    },
  });

  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.message ?? "Gagal mengambil data pengguna.");
  }

  const result = await response.json();

  return result.data ?? [];
}
