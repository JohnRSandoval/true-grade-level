import { NextResponse } from "next/server";
import {
  evaluateDiagnosticSession,
  type LearnerStage,
  type SubmittedResponseInput,
} from "@/lib/irt";
import type { DiagnosticMode } from "@/lib/questions";
import {
  generateSessionSlug,
  saveDiagnosticSession,
} from "@/lib/storage";

export const runtime = "nodejs";

const VALID_STAGES = new Set<LearnerStage>([
  "middle_school",
  "high_school",
  "college",
  "self_taught",
]);

interface CreateSessionBody {
  displayName?: string;
  mode?: DiagnosticMode;
  learnerStage?: string | null;
  challengedBySlug?: string | null;
  durationSeconds?: number;
  responses?: SubmittedResponseInput[];
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CreateSessionBody;

    if (!Array.isArray(body.responses) || body.responses.length === 0) {
      return NextResponse.json(
        { error: "At least one response is required to score a session." },
        { status: 400 },
      );
    }

    const mode: DiagnosticMode =
      body.mode === "deep_48" ? "deep_48" : "sprint_12";

    const sanitizedResponses: SubmittedResponseInput[] = body.responses
      .filter(
        (r) =>
          r &&
          typeof r.questionId === "string" &&
          typeof r.selectedIndex === "number" &&
          Number.isInteger(r.selectedIndex) &&
          r.selectedIndex >= 0 &&
          r.selectedIndex <= 3,
      )
      .map((r) => ({
        questionId: r.questionId,
        selectedIndex: r.selectedIndex,
        responseMs:
          typeof r.responseMs === "number" && Number.isFinite(r.responseMs)
            ? r.responseMs
            : 15000,
      }));

    if (sanitizedResponses.length === 0) {
      return NextResponse.json(
        { error: "No valid question responses were provided." },
        { status: 400 },
      );
    }

    const learnerStage: LearnerStage | null =
      body.learnerStage && VALID_STAGES.has(body.learnerStage as LearnerStage)
        ? (body.learnerStage as LearnerStage)
        : null;

    const slug = generateSessionSlug(body.displayName);
    const result = evaluateDiagnosticSession({
      slug,
      displayName: body.displayName,
      mode,
      learnerStage,
      challengedBySlug: body.challengedBySlug || null,
      responses: sanitizedResponses,
      durationSeconds: body.durationSeconds,
    });

    const { backend } = await saveDiagnosticSession(result);

    return NextResponse.json(
      {
        slug: result.slug,
        backend,
        result,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[api/sessions] Error creating session:", error);
    return NextResponse.json(
      { error: "Failed to score and save diagnostic session." },
      { status: 500 },
    );
  }
}
