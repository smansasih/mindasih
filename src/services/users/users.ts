import type { User } from "@/types/user";
import { supabase } from "@/lib/supabase";
import { fetchWithCache, invalidateCachePattern } from "@/lib/cache";

export type UserOption = {
  id: string;
  name: string;
};

export type UserRoleOption = UserOption & {
  code: string;
};

export type UserPositionOption = UserOption & {
  category: string | null;
};

export type UserFormOptions = {
  roles: UserRoleOption[];
  schools: UserOption[];
  positions: UserPositionOption[];
};

export type CreateUserRequest = {
  full_name: string;
  username: string;
  password?: string | null;
  email?: string | null;
  employee_number?: string | null;
  student_number?: string | null;
  employee_type?: string | null;
  class_name?: string | null;
  school_id?: string | null;
  position_id?: string | null;
  additional_position_id?: string | null;
  role_code: string;
};

export type CreateUserResult = {
  user: User;
  initial_password: string;
};

export type UpdateUserRequest = Partial<CreateUserRequest> & {
  is_active?: boolean;
  password?: string | null;
  signature_url?: string | null;
  signature_base64?: string | null;
};

export type ResetUserPasswordResult = {
  user: User;
  initial_password: string;
};

async function getAccessToken() {
  const { data, error } = await supabase.auth.getSession();

  if (error || !data.session?.access_token) {
    throw new Error("Sesi login tidak ditemukan.");
  }

  return data.session.access_token;
}

export async function getUsers(): Promise<User[]> {
  const token = await getAccessToken();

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

      if (!result.success) {
        throw new Error(result.message);
      }

      return result.data ?? [];
    },
    30_000
  );
}

export async function createUser(data: CreateUserRequest): Promise<User> {
  const token = await getAccessToken();

  const response = await fetch("/api/users", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.message);
  }

  invalidateCachePattern("users");
  return result.data.user;
}

export async function createUserWithInitialPassword(
  data: CreateUserRequest
): Promise<CreateUserResult> {
  const token = await getAccessToken();

  const response = await fetch("/api/users", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.message);
  }

  invalidateCachePattern("users");
  return result.data;
}

export async function updateUser(
  id: string,
  data: UpdateUserRequest
): Promise<User> {
  const token = await getAccessToken();

  const response = await fetch(`/api/users/${id}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.message);
  }

  invalidateCachePattern("users");
  return result.data;
}

export async function setUserActive(
  id: string,
  isActive: boolean
): Promise<User> {
  return updateUser(id, {
    is_active: isActive,
  });
}

export async function resetUserPassword(
  id: string,
  password?: string
): Promise<ResetUserPasswordResult> {
  const token = await getAccessToken();

  const response = await fetch(`/api/users/${id}/reset-password`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: password ? JSON.stringify({ password }) : undefined,
  });

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.message);
  }

  invalidateCachePattern("users");
  return result.data;
}

export async function deleteUser(id: string): Promise<void> {
  const token = await getAccessToken();

  const response = await fetch(`/api/users/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.message);
  }

  invalidateCachePattern("users");
}

export async function getUserFormOptions(): Promise<UserFormOptions> {
  const token = await getAccessToken();

  return fetchWithCache(
    `user_form_options`,
    async () => {
      const response = await fetch("/api/users/options", {
        cache: "no-store",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.message);
      }

      return result.data;
    },
    300_000 // Options rarely change (5 mins cache)
  );
}

export async function uploadUserSignature(
  id: string,
  fileOrData: File | string
): Promise<{ signature_url: string }> {
  const token = await getAccessToken();

  let response: Response;

  if (typeof fileOrData === "string") {
    // base64 atau URL string
    response = await fetch(`/api/users/${id}/signature`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ base64: fileOrData }),
    });
  } else {
    // File binary
    const formData = new FormData();
    formData.append("file", fileOrData);

    response = await fetch(`/api/users/${id}/signature`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });
  }

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.message || "Gagal mengunggah tanda tangan digital.");
  }

  invalidateCachePattern("users");
  return result.data;
}

export async function deleteUserSignature(id: string): Promise<void> {
  const token = await getAccessToken();

  const response = await fetch(`/api/users/${id}/signature`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.message || "Gagal menghapus tanda tangan digital.");
  }

  invalidateCachePattern("users");
}

export async function batchGenerateUserSignatures(): Promise<{
  generated_count: number;
  total_eligible: number;
  message: string;
}> {
  const token = await getAccessToken();

  const response = await fetch("/api/users/batch-generate-signatures", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.message || "Gagal membuat barcode otomatis massal.");
  }

  invalidateCachePattern("users");
  return {
    ...result.data,
    message: result.message,
  };
}

