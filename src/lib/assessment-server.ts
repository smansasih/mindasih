import { NextResponse } from "next/server";
import type {
  AssessmentAnswer,
  AssessmentDimension,
  AssessmentInstrumentSummary,
  AssessmentQuestion,
  AssessmentResponseSummary,
  AssessmentScaleOption,
} from "@/types/assessment";

export const ASSESSMENT_TABLE_ERROR =
  "Tabel asesmen belum tersedia. Jalankan supabase/assessment-module.sql di Supabase SQL Editor.";

export type InstrumentRow = {
  id: string;
  code: string;
  title: string;
  description: string | null;
  instructions?: string | null;
  estimated_minutes: number | null;
  target_roles: string[] | null;
  is_active: boolean;
  scale_min?: number | null;
  scale_max?: number | null;
  scale_min_label?: string | null;
  scale_max_label?: string | null;
  scale_options?: AssessmentScaleOption[] | null;
};

export type ResponseRow = {
  id: string;
  instrument_id: string;
  status: "draft" | "submitted";
  submitted_at: string | null;
  updated_at: string | null;
};

export function isAssessmentTableError(error: { message?: string }) {
  const message = error.message?.toLowerCase() ?? "";

  return (
    message.includes("assessment_") ||
    message.includes("could not find the table") ||
    message.includes("relation") ||
    message.includes("schema cache")
  );
}

export function assessmentErrorResponse(error: { message?: string }) {
  return NextResponse.json(
    {
      success: false,
      message: isAssessmentTableError(error)
        ? ASSESSMENT_TABLE_ERROR
        : error.message ?? "Gagal memproses data asesmen.",
    },
    { status: 500 }
  );
}

export function canManageAssessments(roleCodes: string[]) {
  return (
    roleCodes.includes("SUPER_ADMIN") || roleCodes.includes("HEADMASTER")
  );
}

export function canFillInstrument(
  targetRoles: string[] | null,
  roleCodes: string[]
) {
  const targets = targetRoles ?? [];

  return targets.some((roleCode) => roleCodes.includes(roleCode));
}

export function canViewInstrument(
  targetRoles: string[] | null,
  roleCodes: string[]
) {
  return canManageAssessments(roleCodes) || canFillInstrument(targetRoles, roleCodes);
}

export function toResponseSummary(
  response: ResponseRow | null | undefined
): AssessmentResponseSummary | null {
  if (!response) return null;

  return {
    id: response.id,
    status: response.status,
    submitted_at: response.submitted_at,
    updated_at: response.updated_at,
  };
}

export function toInstrumentSummary({
  instrument,
  response,
  questionCount,
}: {
  instrument: InstrumentRow;
  response?: ResponseRow | null;
  questionCount: number;
}): AssessmentInstrumentSummary {
  return {
    id: instrument.id,
    code: instrument.code,
    title: instrument.title,
    description: instrument.description,
    estimated_minutes: instrument.estimated_minutes,
    target_roles: instrument.target_roles ?? [],
    response: toResponseSummary(response),
    question_count: questionCount,
  };
}

export function sortDimensions(dimensions: AssessmentDimension[]) {
  return [...dimensions].sort(
    (first, second) => first.sort_order - second.sort_order
  );
}

export function sortQuestions(questions: AssessmentQuestion[]) {
  return [...questions].sort(
    (first, second) => first.sort_order - second.sort_order
  );
}

export function normalizeAnswers(answers: AssessmentAnswer[]) {
  return answers
    .filter((answer) => Number.isInteger(answer.score))
    .map((answer) => ({
      question_id: answer.question_id,
      score: answer.score,
    }));
}
