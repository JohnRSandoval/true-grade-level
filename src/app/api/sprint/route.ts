import { pilotJson, readPilotBody } from "@/lib/pilot-http";
import { generateOwnerToken, getPilotOwnerToken, hashOwner, setPilotOwner } from "@/lib/pilot-owner";
import { sprintCommandSchema, type SprintProgress } from "@/lib/sprint/contract";
import { continueSprint, shareSprint, SprintError, startSprint } from "@/lib/sprint/service";
import { readOwnedSprint } from "@/lib/sprint/store";

export const runtime = "nodejs";

function progressReply(progress: SprintProgress, status = 200) {
  // Older open tabs add 250 ms to this field before requesting a refresh.
  // Omitting it would trigger continuous zero-delay reads in those tabs.
  // Refreshes are read-only and never expire or restart an attempt.
  return pilotJson({ ...progress, idleRemainingMs: 2_147_483_647 - 250 }, status);
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return pilotJson({ error: "Invalid request origin." }, 403);
  const command = sprintCommandSchema.safeParse(await readPilotBody(request));
  if (!command.success) return pilotJson({ error: "This check request is incomplete." }, 400);

  const input = command.data;
  const now = new Date();
  try {
    const existing = await getPilotOwnerToken();
    if (input.action === "start") {
      const token = existing ?? generateOwnerToken();
      const response = progressReply(await startSprint(hashOwner(token), input, now));
      if (!existing) setPilotOwner(response, token, request);
      return response;
    }
    const attempt = await readOwnedSprint(input.attemptId, existing ? hashOwner(existing) : null);
    if (!attempt) return pilotJson({ error: "This check is unavailable in this browser." }, 404);
    if (input.action === "share") return pilotJson({ token: await shareSprint(attempt) });
    const { progress, stale } = await continueSprint(attempt, input, now);
    return progressReply(progress, stale ? 409 : 200);
  } catch (error) {
    if (error instanceof SprintError) return pilotJson({ error: error.message }, error.status);
    console.error("[sprint] Unable to save the skill check.", error instanceof Error ? error.message : undefined);
    return pilotJson({ error: "The check couldn’t load. Please try again." }, 503);
  }
}
