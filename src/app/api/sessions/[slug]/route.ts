import {
  awaitingReveal, diagnosticProgress, getNextQuestion, makeShareSnapshot, optionOrder, resultEvidence,
  resultDestination, resultPath, rewindDiagnosticAttempt, scoreAttempt, toSkillMap,
} from "@/lib/pilot-diagnostic";
import { pilotJson, readPilotBody } from "@/lib/pilot-http";
import { lessonView, recordLessonAnswer } from "@/lib/pilot-lesson";
import { parseMarketingSignup, saveMarketingSignup } from "@/lib/pilot-marketing";
import { getPilotOwner } from "@/lib/pilot-owner";
import { parseReportEmail } from "@/lib/pilot-report";
import { readOwnedAttempt, updatePilotAttempt } from "@/lib/pilot-storage";
import type { LessonStep, PilotAttempt } from "@/lib/pilot-types";

export const runtime = "nodejs";
type Context = { params: Promise<{ slug: string }> };

function progressResponse(attempt: PilotAttempt, now: Date) {
  return {
    ...diagnosticProgress(attempt, now),
    resultPath: attempt.completed_at ? resultDestination(attempt) : null,
  };
}

export async function GET(_request: Request, { params }: Context) {
  try {
    const { slug } = await params;
    const attempt = await readOwnedAttempt(slug, await getPilotOwner());
    if (!attempt) return pilotJson({ error: "Attempt not found." }, 404);

    const now = new Date();
    if (!attempt.completed_at || awaitingReveal(attempt)) return pilotJson(progressResponse(attempt, now));
    const result = scoreAttempt(attempt);
    return pilotJson({
      ...progressResponse(attempt, now),
      map: toSkillMap(result),
      evidence: resultEvidence(result, Boolean(attempt.state.answerReport)),
      lesson: lessonView(attempt.state.lesson || {}, now),
    });
  } catch (error) {
    console.error("[pilot] Could not load attempt", error);
    return pilotJson({ error: "Could not load this attempt." }, 500);
  }
}

function answerQuestion(attempt: PilotAttempt, body: Record<string, unknown>, now: Date) {
  if (attempt.completed_at || (body.revision !== undefined && body.revision !== attempt.version)) return null;
  const question = getNextQuestion(attempt);
  if (!question || body.questionId !== question.id ||
      body.sampled !== attempt.state.responses.length ||
      typeof body.choice !== "number" || !Number.isInteger(body.choice) ||
      body.choice < 0 || body.choice >= question.options.length) return null;

  const state: PilotAttempt["state"] = {
    ...attempt.state,
    openedAt: now.toISOString(),
    responses: [...attempt.state.responses, {
      questionId: question.id,
      selectedIndex: optionOrder(attempt, question)[body.choice],
      responseMs: Math.max(0, now.getTime() - Date.parse(attempt.state.openedAt)),
    }],
  };
  if (getNextQuestion({ ...attempt, state })) return { state };

  const finishedSeconds = Math.max(1, Math.round((now.getTime() - Date.parse(attempt.created_at)) / 1000));
  return {
    state: { ...state, finishedSeconds, revealStatus: state.carried > 0 ? state.revealStatus : "pending" },
    completed_at: now.toISOString(),
  };
}

export async function POST(request: Request, { params }: Context) {
  const body = await readPilotBody(request);
  if (!body) return pilotJson({ error: "A JSON request is required." }, 400);
  try {
    const { slug } = await params;
    const owner = await getPilotOwner();
    for (let retry = 0; retry < 4; retry += 1) {
      const attempt = await readOwnedAttempt(slug, owner);
      if (!attempt) return pilotJson({ error: "Attempt not found." }, 404);
      const now = new Date();
      const timestamp = now.toISOString();
      const state = { ...attempt.state };

      if (body.action === "answer") {
        const change = answerQuestion(attempt, body, now);
        if (!change) return pilotJson(progressResponse(attempt, now), 409);
        const updated = await updatePilotAttempt(attempt, change);
        if (updated) return pilotJson(progressResponse(updated, now));
        continue;
      }

      if (body.action === "back") {
        const change = body.revision === attempt.version ? rewindDiagnosticAttempt(attempt, now) : null;
        if (!change) return pilotJson(progressResponse(attempt, now), 409);
        const updated = await updatePilotAttempt(attempt, change);
        if (updated) return pilotJson(progressResponse(updated, now));
        continue;
      }

      if (!attempt.completed_at) return pilotJson({ error: "Complete the check first." }, 409);

      if (body.action === "reveal") {
        if (!awaitingReveal(attempt)) return pilotJson({ resultPath: resultPath(attempt) });
        if (body.reportEmail) {
          const email = parseReportEmail(body.reportEmail);
          if (!email) return pilotJson({ error: "Enter a valid email address for your report." }, 400);
          state.answerReport ||= { email, unlockedAt: timestamp, source: "reveal" };
        }
        if (body.choice === "subscribe") {
          const signup = parseMarketingSignup(body);
          if (!signup) return pilotJson({ error: "Enter your name and email and confirm the email opt-in." }, 400);
          await saveMarketingSignup(signup, timestamp);
          state.revealStatus = "subscribed";
        } else if (body.choice === "skip") {
          state.revealStatus = "skipped";
        } else {
          return pilotJson({ error: "Choose whether to sign up for email updates." }, 400);
        }
        const updated = await updatePilotAttempt(attempt, { state });
        if (updated) return pilotJson({ resultPath: resultPath(updated) });
        continue;
      }

      if (awaitingReveal(attempt)) {
        return pilotJson({ error: "Open your map first.", resultPath: resultDestination(attempt) }, 409);
      }

      switch (body.action) {
        case "answer_report": {
          if (state.answerReport) return pilotJson({ ok: true });
          const email = parseReportEmail(body.email);
          if (!email) {
            return pilotJson({ error: "Enter a valid email address to unlock your report." }, 400);
          }
          state.answerReport = { email, unlockedAt: timestamp, source: "result" };
          break;
        }
        case "share": {
          if (attempt.share_token) return pilotJson({ token: attempt.share_token });
          const snapshot = makeShareSnapshot(attempt);
          state.shareCreatedAt ||= timestamp;
          const updated = await updatePilotAttempt(attempt, {
            state, share_token: snapshot.token, public_snapshot: snapshot,
          });
          if (updated) return pilotJson({ token: updated.share_token }, 201);
          continue;
        }
        case "revoke": {
          if (!attempt.share_token) return pilotJson({ token: null });
          const updated = await updatePilotAttempt(attempt, {
            share_token: null, public_snapshot: null,
          });
          if (updated) return pilotJson({ token: null });
          continue;
        }
        case "lesson_answer": {
          if (typeof body.value !== "number") {
            return pilotJson({ error: "Enter a whole number." }, 400);
          }
          const lesson = recordLessonAnswer(state.lesson || {}, body.step as LessonStep, body.value, now);
          if (!lesson) {
            return pilotJson({ lesson: lessonView(state.lesson || {}, now) }, 409);
          }
          state.lesson = lesson;
          state.lessonOpenedAt ||= timestamp;
          const updated = await updatePilotAttempt(attempt, { state });
          if (updated) return pilotJson({ lesson: lessonView(lesson, now) });
          continue;
        }
        case "map_view":
        case "lesson_open": {
          const event = body.action === "map_view" ? "mapViewedAt" : "lessonOpenedAt";
          const returned = now.getTime() - Date.parse(attempt.completed_at) >= 24 * 60 * 60 * 1000;
          if (state[event] && (!returned || state.returnedAt)) return pilotJson({ ok: true });
          state[event] ||= timestamp;
          if (returned) state.returnedAt ||= timestamp;
          break;
        }
        case "recognized":
          if (typeof body.value !== "boolean") return pilotJson({ error: "Choose yes or no." }, 400);
          if (state.recognized === body.value) return pilotJson({ ok: true });
          state.recognized = body.value;
          break;
        case "link_copy":
          if (!attempt.share_token || state.linkCopiedAt) return pilotJson({ ok: true });
          state.linkCopiedAt = timestamp;
          break;
        case "card_request":
          if (state.cardRequestedAt) return pilotJson({ ok: true });
          state.cardRequestedAt = timestamp;
          break;
        default:
          return pilotJson({ error: "Unknown attempt action." }, 400);
      }

      const updated = await updatePilotAttempt(attempt, { state });
      if (updated) return pilotJson({ ok: true });
    }
    return pilotJson({ error: "This attempt changed. Please try again." }, 409);
  } catch (error) {
    console.error("[pilot] Could not update attempt", error);
    return pilotJson({ error: "Could not save your progress. Please try again." }, 500);
  }
}
