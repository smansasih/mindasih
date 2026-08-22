import { NextResponse } from "next/server";
import { calculateAssessmentScore } from "@/lib/assessment-scoring";
import {
  assessmentErrorResponse,
  canManageAssessments,
  sortDimensions,
  sortQuestions,
  type InstrumentRow,
} from "@/lib/assessment-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getAuthenticatedProfile } from "@/lib/server-auth";
import type {
  AssessmentAnswer,
  AssessmentDimension,
  AssessmentInterventionCandidate,
  AssessmentQuestion,
} from "@/types/assessment";

type InstrumentWithScale = InstrumentRow & {
  scale_min: number | null;
  scale_max: number | null;
};

type ProfileRelation = {
  id: string;
  full_name: string;
  username: string | null;
  employee_number: string | null;
  positions:
    | {
        name: string | null;
      }
    | {
        name: string | null;
      }[]
    | null;
};

type ResponseWithRelations = {
  id: string;
  instrument_id: string;
  profile_id: string;
  submitted_at: string | null;
  profiles: ProfileRelation | ProfileRelation[] | null;
  assessment_instruments: InstrumentWithScale | InstrumentWithScale[] | null;
};

type DimensionRow = AssessmentDimension & {
  instrument_id: string;
};

type QuestionRow = AssessmentQuestion & {
  instrument_id: string;
};

type AnswerRow = AssessmentAnswer & {
  response_id: string;
};

function firstItem<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

function groupBy<T>(
  rows: T[],
  getKey: (row: T) => string
) {
  return rows.reduce((current, row) => {
    const key = getKey(row);
    const items = current.get(key) ?? [];
    items.push(row);
    current.set(key, items);
    return current;
  }, new Map<string, T[]>());
}

function getRecommendedStage(categoryCode: string) {
  if (categoryCode === "F") return "follow_up" as const;
  if (categoryCode === "FG") return "coaching" as const;
  return "supervision" as const;
}

function getSeverity(categoryCode: string) {
  if (categoryCode === "F") return 1;
  if (categoryCode === "FG") return 2;
  if (categoryCode === "GF") return 3;
  return 4;
}

export async function GET(request: Request) {
  try {
    const auth = await getAuthenticatedProfile(request);

    if (!auth.ok) {
      return auth.response;
    }

    if (!canManageAssessments(auth.roleCodes)) {
      return NextResponse.json(
        {
          success: false,
          message: "Akses hanya untuk Admin atau Kepala Sekolah.",
        },
        { status: 403 }
      );
    }

    const responsesResult = await supabaseAdmin
      .from("assessment_responses")
      .select(
        `
        id,
        instrument_id,
        profile_id,
        submitted_at,
        profiles (
          id,
          full_name,
          username,
          employee_number,
          positions:positions!profiles_position_id_fkey (
            name
          )
        ),
        assessment_instruments (
          id,
          code,
          title,
          scale_min,
          scale_max,
          target_roles,
          is_active
        )
      `
      )
      .eq("status", "submitted")
      .order("submitted_at", { ascending: false });

    if (responsesResult.error) {
      return assessmentErrorResponse(responsesResult.error);
    }

    const responses = (responsesResult.data ?? []) as ResponseWithRelations[];
    const responseIds = responses.map((response) => response.id);
    const instrumentIds = [
      ...new Set(responses.map((response) => response.instrument_id)),
    ];

    if (responses.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          candidates: [],
        },
      });
    }

    const [dimensionsResult, questionsResult, answersResult] =
      await Promise.all([
        supabaseAdmin
          .from("assessment_dimensions")
          .select("id, instrument_id, code, name, description, sort_order")
          .in("instrument_id", instrumentIds),
        supabaseAdmin
          .from("assessment_questions")
          .select(
            "id, instrument_id, code, dimension_id, prompt, sort_order, is_reverse"
          )
          .in("instrument_id", instrumentIds),
        supabaseAdmin
          .from("assessment_answers")
          .select("response_id, question_id, score")
          .in("response_id", responseIds),
      ]);

    const error =
      dimensionsResult.error ?? questionsResult.error ?? answersResult.error;

    if (error) {
      return assessmentErrorResponse(error);
    }

    const dimensionsByInstrument = groupBy(
      (dimensionsResult.data ?? []) as DimensionRow[],
      (dimension) => dimension.instrument_id
    );
    const questionsByInstrument = groupBy(
      (questionsResult.data ?? []) as QuestionRow[],
      (question) => question.instrument_id
    );
    const answersByResponse = groupBy(
      (answersResult.data ?? []) as AnswerRow[],
      (answer) => answer.response_id
    );

    const candidates: AssessmentInterventionCandidate[] = responses
      .map((response) => {
        const instrument = firstItem(response.assessment_instruments);
        const profile = firstItem(response.profiles);

        if (!instrument || !profile) return null;

        const dimensions = sortDimensions(
          dimensionsByInstrument.get(response.instrument_id) ?? []
        );
        const questions = sortQuestions(
          questionsByInstrument.get(response.instrument_id) ?? []
        );
        const answers = answersByResponse.get(response.id) ?? [];
        const score = calculateAssessmentScore({
          dimensions,
          questions,
          answers,
          scaleMin: instrument.scale_min ?? 1,
          scaleMax: instrument.scale_max ?? 5,
        });

        if (!score.category.intervention_required) return null;

        const position = firstItem(profile.positions);

        return {
          response_id: response.id,
          instrument_id: response.instrument_id,
          instrument_title: instrument.title,
          profile_id: profile.id,
          full_name: profile.full_name,
          username: profile.username,
          employee_number: profile.employee_number,
          position_name: position?.name ?? null,
          submitted_at: response.submitted_at,
          score,
          recommended_stage: getRecommendedStage(score.category.code),
        };
      })
      .filter((candidate): candidate is AssessmentInterventionCandidate =>
        Boolean(candidate)
      )
      .sort(
        (first, second) =>
          getSeverity(first.score.category.code) -
          getSeverity(second.score.category.code)
      );

    return NextResponse.json({
      success: true,
      data: {
        candidates,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Internal Server Error",
      },
      { status: 500 }
    );
  }
}
