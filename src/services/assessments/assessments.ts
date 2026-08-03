import type {
  AssessmentAnswer,
  AssessmentInterventionCandidate,
  AssessmentInstrumentDetail,
  AssessmentInstrumentSummary,
  SaveAssessmentResult,
} from "@/types/assessment";
import { supabase } from "@/lib/supabase";

export type AssessmentListResult = {
  can_manage: boolean;
  role_codes: string[];
  instruments: AssessmentInstrumentSummary[];
};

async function getAccessToken() {
  const { data, error } = await supabase.auth.getSession();

  if (error || !data.session?.access_token) {
    throw new Error("Sesi login tidak ditemukan.");
  }

  return data.session.access_token;
}

async function readJsonResponse<T>(response: Response): Promise<T> {
  const result = await response.json();

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data;
}

export async function getAssessments(): Promise<AssessmentListResult> {
  const token = await getAccessToken();

  const response = await fetch("/api/assessments", {
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return readJsonResponse<AssessmentListResult>(response);
}

export async function getAssessment(
  id: string
): Promise<AssessmentInstrumentDetail> {
  const token = await getAccessToken();

  const response = await fetch(`/api/assessments/${id}`, {
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return readJsonResponse<AssessmentInstrumentDetail>(response);
}

export async function saveAssessmentResponse({
  instrumentId,
  answers,
  submit,
}: {
  instrumentId: string;
  answers: AssessmentAnswer[];
  submit: boolean;
}): Promise<SaveAssessmentResult> {
  const token = await getAccessToken();

  const response = await fetch(`/api/assessments/${instrumentId}/responses`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      answers,
      submit,
    }),
  });

  return readJsonResponse<SaveAssessmentResult>(response);
}

export async function getInterventionCandidates(): Promise<
  AssessmentInterventionCandidate[]
> {
  const token = await getAccessToken();

  const response = await fetch("/api/assessments/supervision", {
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await readJsonResponse<{
    candidates: AssessmentInterventionCandidate[];
  }>(response);

  return data.candidates;
}
