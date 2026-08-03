import { NextResponse } from "next/server";
import { calculateAssessmentScore } from "@/lib/assessment-scoring";
import {
  assessmentErrorResponse,
  canFillInstrument,
  normalizeAnswers,
  sortDimensions,
  sortQuestions,
  toResponseSummary,
  type InstrumentRow,
  type ResponseRow,
} from "@/lib/assessment-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getAuthenticatedProfile } from "@/lib/server-auth";
import type {
  AssessmentAnswer,
  AssessmentDimension,
  AssessmentQuestion,
  SaveAssessmentRequest,
} from "@/types/assessment";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

function validateAnswers({
  answers,
  questions,
  scaleMin,
  scaleMax,
  submit,
}: {
  answers: AssessmentAnswer[];
  questions: AssessmentQuestion[];
  scaleMin: number;
  scaleMax: number;
  submit: boolean;
}) {
  const questionIds = new Set(questions.map((question) => question.id));
  const answerQuestionIds = new Set<string>();

  for (const answer of answers) {
    if (!questionIds.has(answer.question_id)) {
      return "Ada jawaban untuk pertanyaan yang tidak valid.";
    }

    if (answerQuestionIds.has(answer.question_id)) {
      return "Ada pertanyaan yang dijawab lebih dari satu kali.";
    }

    if (
      !Number.isInteger(answer.score) ||
      answer.score < scaleMin ||
      answer.score > scaleMax
    ) {
      return `Skor jawaban harus angka ${scaleMin} sampai ${scaleMax}.`;
    }

    answerQuestionIds.add(answer.question_id);
  }

  if (submit && answerQuestionIds.size !== questions.length) {
    return "Semua pertanyaan wajib dijawab sebelum dikirim.";
  }

  return null;
}

async function upsertResponse({
  instrumentId,
  profileId,
  submit,
}: {
  instrumentId: string;
  profileId: string;
  submit: boolean;
}) {
  const existing = await supabaseAdmin
    .from("assessment_responses")
    .select("id")
    .eq("instrument_id", instrumentId)
    .eq("profile_id", profileId)
    .maybeSingle();

  if (existing.error) {
    return {
      data: null,
      error: existing.error,
    };
  }

  const payload = {
    status: submit ? "submitted" : "draft",
    submitted_at: submit ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };

  if (existing.data) {
    return supabaseAdmin
      .from("assessment_responses")
      .update(payload)
      .eq("id", existing.data.id)
      .select("id, instrument_id, status, submitted_at, updated_at")
      .single();
  }

  return supabaseAdmin
    .from("assessment_responses")
    .insert({
      instrument_id: instrumentId,
      profile_id: profileId,
      ...payload,
    })
    .select("id, instrument_id, status, submitted_at, updated_at")
    .single();
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const auth = await getAuthenticatedProfile(request);

    if (!auth.ok) {
      return auth.response;
    }

    const { id } = await params;
    const body = (await request.json()) as SaveAssessmentRequest;
    const submit = Boolean(body.submit);
    const incomingAnswers = normalizeAnswers(body.answers ?? []);

    const instrumentResult = await supabaseAdmin
      .from("assessment_instruments")
      .select("id, target_roles, is_active, scale_min, scale_max")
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
    const scaleMin = instrument.scale_min ?? 1;
    const scaleMax = instrument.scale_max ?? 5;

    if (!canFillInstrument(instrument.target_roles, auth.roleCodes)) {
      return NextResponse.json(
        {
          success: false,
          message: "Anda belum memiliki akses untuk mengisi instrumen ini.",
        },
        { status: 403 }
      );
    }

    const [dimensionsResult, questionsResult] = await Promise.all([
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
    ]);

    const listError = dimensionsResult.error ?? questionsResult.error;

    if (listError) {
      return assessmentErrorResponse(listError);
    }

    const dimensions = sortDimensions(
      (dimensionsResult.data ?? []) as AssessmentDimension[]
    );
    const questions = sortQuestions(
      (questionsResult.data ?? []) as AssessmentQuestion[]
    );
    const validationError = validateAnswers({
      answers: incomingAnswers,
      questions,
      scaleMin,
      scaleMax,
      submit,
    });

    if (validationError) {
      return NextResponse.json(
        {
          success: false,
          message: validationError,
        },
        { status: 400 }
      );
    }

    const responseResult = await upsertResponse({
      instrumentId: id,
      profileId: auth.profile.id,
      submit,
    });

    if (responseResult.error || !responseResult.data) {
      return assessmentErrorResponse(
        responseResult.error ?? {
          message: "Gagal menyimpan respon asesmen.",
        }
      );
    }

    const response = responseResult.data as ResponseRow;

    const deleteResult = await supabaseAdmin
      .from("assessment_answers")
      .delete()
      .eq("response_id", response.id);

    if (deleteResult.error) {
      return assessmentErrorResponse(deleteResult.error);
    }

    if (incomingAnswers.length > 0) {
      const insertResult = await supabaseAdmin
        .from("assessment_answers")
        .insert(
          incomingAnswers.map((answer) => ({
            response_id: response.id,
            question_id: answer.question_id,
            score: answer.score,
          }))
        );

      if (insertResult.error) {
        return assessmentErrorResponse(insertResult.error);
      }
    }

    const score = calculateAssessmentScore({
      dimensions,
      questions,
      answers: incomingAnswers,
      scaleMin,
      scaleMax,
    });

    return NextResponse.json({
      success: true,
      message: submit
        ? "Jawaban instrumen berhasil dikirim."
        : "Draft instrumen berhasil disimpan.",
      data: {
        response: toResponseSummary(response),
        answers: incomingAnswers,
        score,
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
