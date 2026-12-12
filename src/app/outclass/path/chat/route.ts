import type { NextRequest } from "next/server";
import { z } from "zod";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthOrigin, getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { graphForLearner } from "@/lib/outclass/dashboard";
import { studyPath, weeklyPaces, type WeeklyMinutes } from "@/lib/outclass/path/plan";
import { paths } from "@/lib/outclass/path/store";
import { isAssessedSubject } from "@/lib/outclass/subjects";

const pace = z.custom<WeeklyMinutes>(value => weeklyPaces.some(minutes => minutes === value));
const changes = z.strictObject({
  learner: z.uuid(), goal: z.uuid(), minutes: pace,
  expected: z.strictObject({ target_node_id: z.uuid(), weekly_minutes: pace, started_at: z.iso.datetime({ offset: true }) }).nullable(),
  replace: z.boolean(),
});

function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) return reply({ error: "Invalid origin." }, 403);
  const session = await getOutclassSession(await getOutclassHost());
  if (session.status === "signed-out") return reply({ error: "Sign in again to save your plan." }, 401);
  const unavailable = () => reply({ error: "Saving is unavailable. Keep this preview open and try again." }, 503);
  if (session.status !== "verified") return unavailable();
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return reply({ error: "A JSON request is required." }, 415);
  }
  const input = changes.safeParse(await request.json().catch(() => null));
  if (!input.success) return reply({ error: "Check the goal and weekly pace." }, 400);
  const { learner, goal, minutes, expected, replace } = input.data;
  if (learner !== session.learnerId) return reply({ error: "The learner changed. Reopen the plan for this profile." }, 403);
  if (expected && goal !== expected.target_node_id && !replace) {
    return reply({ error: "Confirm the change before replacing your current goal." }, 400);
  }

  const admin = createOutclassAdminClient();
  if (!admin) return unavailable();
  const conflict = () => reply({ error: "Your saved plan changed. Open your learning path to review the latest version." }, 409);
  try {
    const { data, error } = await admin.from("outclass_skill_nodes").select("*");
    if (error || !data) return unavailable();
    const nodes = graphForLearner(data.filter(node => isAssessedSubject(node.subject_id)), []);
    if (!studyPath(nodes, goal, minutes, { bridges: [], dueIds: new Set(), grade: null, brandedHost: true })) {
      return reply({ error: "That goal is unavailable. Choose another skill." }, 400);
    }

    // Chat cards may outlive a goal edit in another tab or a later turn.
    // Match the original snapshot in the write itself, including on first save.
    const values = { target_node_id: goal, weekly_minutes: minutes };
    const table = paths(admin);
    const query = expected
      ? table.update({ ...values, ...(goal !== expected.target_node_id && { started_at: new Date().toISOString() }) })
        .eq("user_id", learner).eq("target_node_id", expected.target_node_id)
        .eq("weekly_minutes", expected.weekly_minutes).eq("started_at", expected.started_at)
      : table.insert({ ...values, user_id: learner, started_at: new Date().toISOString() });
    const result = await query.select("target_node_id,weekly_minutes,started_at").maybeSingle();
    if (result.error) return result.error.code === "23505" ? conflict() : unavailable();
    if (!result.data) return conflict();
    return reply({ saved: result.data });
  } catch {
    return unavailable();
  }
}
