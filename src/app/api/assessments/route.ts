import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getAuthenticatedProfile } from "@/lib/server-auth";
import {
  assessmentErrorResponse,
  canManageAssessments,
  canViewInstrument,
  toInstrumentSummary,
  type InstrumentRow,
  type ResponseRow,
} from "@/lib/assessment-server";

export async function GET(request: Request) {
  try {
    const auth = await getAuthenticatedProfile(request);

    if (!auth.ok) {
      return auth.response;
    }

    const instrumentsResult = await supabaseAdmin
      .from("assessment_instruments")
      .select(
        `
        id,
        code,
        title,
        description,
        estimated_minutes,
        target_roles,
        is_active
      `
      )
      .eq("is_active", true)
      .order("created_at", { ascending: true });

    if (instrumentsResult.error) {
      return assessmentErrorResponse(instrumentsResult.error);
    }

    const instruments = (instrumentsResult.data ?? []) as InstrumentRow[];
    const visibleInstruments = instruments.filter((instrument) =>
      canViewInstrument(instrument.target_roles, auth.roleCodes)
    );
    const instrumentIds = visibleInstruments.map((instrument) => instrument.id);

    let responses: ResponseRow[] = [];
    let questionCounts = new Map<string, number>();

    if (instrumentIds.length > 0) {
      const responsesResult = await supabaseAdmin
        .from("assessment_responses")
        .select("id, instrument_id, status, submitted_at, updated_at")
        .eq("profile_id", auth.profile.id)
        .in("instrument_id", instrumentIds);

      if (responsesResult.error) {
        return assessmentErrorResponse(responsesResult.error);
      }

      responses = (responsesResult.data ?? []) as ResponseRow[];

      const questionsResult = await supabaseAdmin
        .from("assessment_questions")
        .select("id, instrument_id")
        .in("instrument_id", instrumentIds);

      if (questionsResult.error) {
        return assessmentErrorResponse(questionsResult.error);
      }

      questionCounts = (questionsResult.data ?? []).reduce(
        (current, question) => {
          const count = current.get(question.instrument_id) ?? 0;
          current.set(question.instrument_id, count + 1);
          return current;
        },
        new Map<string, number>()
      );
    }

    const responseByInstrumentId = new Map(
      responses.map((response) => [response.instrument_id, response])
    );

    return NextResponse.json({
      success: true,
      data: {
        can_manage: canManageAssessments(auth.roleCodes),
        role_codes: auth.roleCodes,
        instruments: visibleInstruments.map((instrument) =>
          toInstrumentSummary({
            instrument,
            response: responseByInstrumentId.get(instrument.id),
            questionCount: questionCounts.get(instrument.id) ?? 0,
          })
        ),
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
