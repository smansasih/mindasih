import { supabase } from "@/lib/supabase";

export type AdminInstrument = {
  id: string;
  title: string;
  description: string;
  is_active: boolean;
  target_role?: string;
  created_at?: string;
};

export type AdminStage = {
  id: string;
  instrument_id: string;
  stage_number: number;
  title: string;
  description: string;
  required_questions_count: number;
};

export type AdminQuestion = {
  id: string;
  stage_id: string;
  question_text: string;
  order_number: number;
};

async function getAccessToken() {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.access_token) {
    throw new Error("Sesi login tidak valid atau telah berakhir. Silakan muat ulang halaman.");
  }
  return data.session.access_token;
}

export async function fetchAdminInstruments(): Promise<AdminInstrument[]> {
  const token = await getAccessToken();
  const res = await fetch("/api/admin/instruments", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Gagal memuat daftar instrumen.");
  }
  return json.data || [];
}

export async function createAdminInstrument(data: {
  title: string;
  description?: string;
  target_role?: string;
  is_active?: boolean;
  school_ids?: string[];
  stages?: Array<{
    stage_number: number;
    title: string;
    description?: string;
    required_questions_count?: number;
    questions?: Array<{
      order_number: number;
      question_text: string;
    }>;
  }>;
}): Promise<AdminInstrument> {
  const token = await getAccessToken();
  const res = await fetch("/api/admin/instruments", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Gagal membuat instrumen.");
  }
  return json.data;
}

export async function fetchAdminInstrumentDetails(id: string): Promise<{
  instrument: AdminInstrument;
  stages: AdminStage[];
  questions: AdminQuestion[];
}> {
  const token = await getAccessToken();
  const res = await fetch(`/api/admin/instruments/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Gagal memuat rincian instrumen.");
  }
  return json.data;
}

export async function updateAdminInstrument(
  id: string,
  data: {
    title?: string;
    description?: string;
    target_role?: string;
    is_active?: boolean;
  }
): Promise<AdminInstrument> {
  const token = await getAccessToken();
  const res = await fetch(`/api/admin/instruments/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Gagal memperbarui instrumen.");
  }
  return json.data;
}

export async function deleteAdminInstrument(id: string): Promise<void> {
  const token = await getAccessToken();
  const res = await fetch(`/api/admin/instruments/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Gagal menghapus instrumen.");
  }
}

export async function addAdminQuestion(
  instrumentId: string,
  data: {
    stage_id: string;
    question_text: string;
    order_number: number;
  }
): Promise<AdminQuestion> {
  const token = await getAccessToken();
  const res = await fetch(`/api/admin/instruments/${instrumentId}/questions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Gagal menambah butir instrumen.");
  }
  return json.data;
}

export async function updateAdminQuestion(
  instrumentId: string,
  data: {
    question_id: string;
    question_text: string;
    order_number?: number;
  }
): Promise<AdminQuestion> {
  const token = await getAccessToken();
  const res = await fetch(`/api/admin/instruments/${instrumentId}/questions`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Gagal memperbarui butir instrumen.");
  }
  return json.data;
}

export async function deleteAdminQuestion(
  instrumentId: string,
  questionId: string
): Promise<void> {
  const token = await getAccessToken();
  const res = await fetch(
    `/api/admin/instruments/${instrumentId}/questions?question_id=${questionId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Gagal menghapus butir instrumen.");
  }
}
