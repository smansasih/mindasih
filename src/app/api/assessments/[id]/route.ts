import { NextResponse } from "next/server";
import { calculateAssessmentScore } from "@/lib/assessment-scoring";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getAuthenticatedProfile } from "@/lib/server-auth";
import {
  assessmentErrorResponse,
  canFillInstrument,
  canViewInstrument,
  sortDimensions,
  sortQuestions,
  toInstrumentSummary,
  toResponseSummary,
  type InstrumentRow,
  type ResponseRow,
} from "@/lib/assessment-server";
import type {
  AssessmentAnswer,
  AssessmentDimension,
  AssessmentQuestion,
} from "@/types/assessment";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const auth = await getAuthenticatedProfile(request);

    if (!auth.ok) {
      return auth.response;
    }

    const { id } = await params;

    const instrumentResult = await supabaseAdmin
      .from("assessment_instruments")
      .select(
        `
        id,
        code,
        title,
        description,
        instructions,
        estimated_minutes,
        target_roles,
        is_active,
        scale_min,
        scale_max,
        scale_min_label,
        scale_max_label,
        scale_options
      `
      )
      .eq("id", id)
      .eq("is_active", true)
      .maybeSingle();

    if (instrumentResult.error) {
      return assessmentErrorResponse(instrumentResult.error);
    }

    if (!instrumentResult.data) {
      return NextResponse.json(
        {
          success: false,
          message: "Instrumen tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    const instrument = instrumentResult.data as InstrumentRow;

    if (!canViewInstrument(instrument.target_roles, auth.roleCodes)) {
      return NextResponse.json(
        {
          success: false,
          message: "Anda belum memiliki akses ke instrumen ini.",
        },
        { status: 403 }
      );
    }

    const [dimensionsResult, questionsResult, responseResult] =
      await Promise.all([
        supabaseAdmin
          .from("assessment_dimensions")
          .select("id, code, name, description, sort_order")
          .eq("instrument_id", id)
          .order("sort_order", { ascending: true }),
        supabaseAdmin
          .from("assessment_questions")
          .select("id, code, dimension_id, prompt, sort_order, is_reverse")
          .eq("instrument_id", id)
          .order("sort_order", { ascending: true }),
        supabaseAdmin
          .from("assessment_responses")
          .select("id, instrument_id, status, submitted_at, updated_at")
          .eq("instrument_id", id)
          .eq("profile_id", auth.profile.id)
          .maybeSingle(),
      ]);

    const error =
      dimensionsResult.error ??
      questionsResult.error ??
      responseResult.error;

    if (error) {
      return assessmentErrorResponse(error);
    }

    const dimensions = sortDimensions(
      (dimensionsResult.data ?? []) as AssessmentDimension[]
    );
    const questions = sortQuestions(
      (questionsResult.data ?? []) as AssessmentQuestion[]
    );
    const response = responseResult.data as ResponseRow | null;
    let answers: AssessmentAnswer[] = [];

    if (response) {
      const answersResult = await supabaseAdmin
        .from("assessment_answers")
        .select("question_id, score")
        .eq("response_id", response.id);

      if (answersResult.error) {
        return assessmentErrorResponse(answersResult.error);
      }

      answers = (answersResult.data ?? []) as AssessmentAnswer[];
    }

    const score = calculateAssessmentScore({
      dimensions,
      questions,
      answers,
      scaleMin: instrument.scale_min ?? 1,
      scaleMax: instrument.scale_max ?? 5,
    });

    return NextResponse.json({
      success: true,
      data: {
        ...toInstrumentSummary({
          instrument,
          response,
          questionCount: questions.length,
        }),
        instructions: instrument.instructions ?? null,
        scale_min: instrument.scale_min ?? 1,
        scale_max: instrument.scale_max ?? 5,
        scale_min_label: instrument.scale_min_label ?? null,
        scale_max_label: instrument.scale_max_label ?? null,
        scale_options: instrument.scale_options ?? [],
        dimensions,
        questions,
        answers,
        response: toResponseSummary(response),
        score,
        can_submit: canFillInstrument(instrument.target_roles, auth.roleCodes),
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
