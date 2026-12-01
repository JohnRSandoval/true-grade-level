import { awaitingReveal, diagnosticProgress, getPublicSkillMap, isSavedSprintExpired, resultDestination } from "@/lib/pilot-diagnostic";
import { pilotJson, readPilotBody } from "@/lib/pilot-http";
import { generateOwnerToken, getPilotOwnerToken, hashOwner, setPilotOwner } from "@/lib/pilot-owner";
import { ATTEMPT_ID, createPilotAttempt, readOwnedAttempt } from "@/lib/pilot-storage";
import type { PilotAttempt } from "@/lib/pilot-types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await readPilotBody(request);
  if (!body || typeof body.id !== "string" || !ATTEMPT_ID.test(body.id)) {
    return pilotJson({ error: "A valid attempt ID is required." }, 400);
  }

  try {
    const existingToken = await getPilotOwnerToken();
    const token = existingToken || generateOwnerToken();
    const owner = hashOwner(token);
    const existing = await readOwnedAttempt(body.id, owner);
    if (existing) {
      const now = new Date();
      if (body.resumeSaved === true && isSavedSprintExpired(existing, now)) {
        return pilotJson({ error: "This sprint expired after 20 minutes of inactivity." }, 409);
      }
      return pilotJson({
        ...diagnosticProgress(existing, now),
        resultPath: existing.completed_at ? resultDestination(existing) : null,
      });
    }

    const mode = body.mode === "deep_48" ? "deep_48" : "sprint_12";
    const prior = mode === "deep_48" && typeof body.resume === "string"
      ? await readOwnedAttempt(body.resume, owner) : null;
    if (body.resume && (!prior?.completed_at || prior.state.mode !== "sprint_12")) {
      return pilotJson({ error: "This sprint can only be continued in its original browser." }, 404);
    }
    if (prior && awaitingReveal(prior)) {
      return pilotJson({ error: "Open your sprint results before starting the deep dive." }, 409);
    }

    const requestedChallenge = typeof body.challenge === "string" ? body.challenge : null;
    const challenge = requestedChallenge ? await getPublicSkillMap(requestedChallenge) : null;
    const now = new Date();
    const responses = prior?.state.responses || [];
    const attempt: PilotAttempt = {
      id: body.id,
      owner_hash: owner,
      created_at: now.toISOString(),
      completed_at: null,
      version: 0,
      state: {
        mode,
        responses,
        carried: responses.length,
        openedAt: now.toISOString(),
        challengeToken: challenge?.token || prior?.state.challengeToken || null,
        revealStatus: prior?.state.revealStatus,
      },
      share_token: null,
      public_snapshot: null,
    };
    const created = await createPilotAttempt(attempt);
    if (!created) return pilotJson({ error: "This attempt is unavailable." }, 409);

    const response = pilotJson(diagnosticProgress(created, now), 201);
    if (!existingToken) setPilotOwner(response, token, request);
    return response;
  } catch (error) {
    console.error("[pilot] Could not start diagnostic", error);
    return pilotJson({ error: "The check could not start. Please try again." }, 500);
  }
}
