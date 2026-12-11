import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createOutclassAdminClient } from "./admin";
import { lessonDatabase } from "./lessons/database";
import type { Database, OutclassUserSkillState } from "./types";

type SkillState = Pick<OutclassUserSkillState, "skill_node_id" | "status" | "mastery_prob" | "updated_at"> & { missedPrompts?: string[] };
const measuredSkills = z.array(z.object({ id: z.string(), probability: z.number(),
  status: z.enum(["mastered", "gap", "in_progress", "unmapped"]), missed: z.array(z.string()) }));
const directEvidence = z.object({ nodeId: z.string(), misses: z.array(z.object({ prompt: z.string() })) });
const lessonEvidence = z.object({
  id: z.string(), target_node_id: z.string(), results: z.tuple([z.boolean(), z.boolean()]),
  first: z.string().nullish(), second: z.string().nullish(),
});

// The progress ledger retains lifetime mastery for rewards. A newer direct check can reopen the learning gap.
// The state and its receipt share the database transaction timestamp, so a subsequent mastery supersedes the gap.
export async function learnerSkillStates(db: SupabaseClient<Database>, learner: string, ids?: string[]) {
  let query = db.from("outclass_user_skill_states").select("skill_node_id,status,mastery_prob,updated_at").eq("user_id", learner);
  if (ids) query = query.in("skill_node_id", ids);
  const { data, error } = await query;
  if (error) return { data: null, error };
  const states: SkillState[] = data;
  const times = [...new Set(states.map(s => s.updated_at).filter(Boolean))];
  const diagnosticTimes = new Map<string, string>();
  const lessonTimes = new Map<string, string>();
  const byNode = new Map(states.map(s => [s.skill_node_id, s]));
  for (let i = 0; i < times.length; i += 40) {
    const events = await db.from("outclass_progress_events").select("occurred_at,context,kind,event_key")
      .eq("user_id", learner).in("occurred_at", times.slice(i, i + 40));
    if (events.error) return { data: null, error: events.error };
    for (const event of events.data) {
      if (event.kind === "lesson" && event.event_key.startsWith("lesson:")) {
        const runId = z.uuid().safeParse(event.event_key.slice("lesson:".length)).data;
        if (runId) lessonTimes.set(runId, event.occurred_at);
        continue;
      }
      if (event.kind === "diagnostic" && event.event_key.startsWith("diagnostic:")) {
        diagnosticTimes.set(event.event_key.slice("diagnostic:".length), event.occurred_at);
        continue;
      }
      if (event.kind === "review" && z.object({ passed: z.literal(false) }).safeParse(event.context).success) {
        const state = byNode.get(event.event_key.split(":")[1]);
        if (state?.updated_at === event.occurred_at) { state.status = "gap"; state.mastery_prob = Math.min(state.mastery_prob, 0.74); }
        continue;
      }
      const check = directEvidence.safeParse(event.context).data;
      const state = check && byNode.get(check.nodeId);
      if (state && state.updated_at === event.occurred_at && check?.misses.length) {
        state.status = "gap";
        state.mastery_prob = Math.min(state.mastery_prob, 0.74);
        state.missedPrompts = check.misses.map(miss => miss.prompt);
      }
    }
  }
  // Lesson runs are private to the scoring service. Only inspect the completed runs
  // identified by this learner's visible receipts, projecting no grading keys.
  const runs = [...lessonTimes.keys()];
  const admin = runs.length ? createOutclassAdminClient() : null;
  for (let i = 0; admin && i < runs.length; i += 40) {
    const records = await lessonDatabase(admin).from("outclass_lesson_runs")
      .select("id,target_node_id,results:state_json->transfer_results,first:payload_json->transfer->0->>prompt,second:payload_json->transfer->1->>prompt")
      .eq("user_id", learner).eq("stage", 5).in("id", runs.slice(i, i + 40));
    if (records.error) return { data: null, error: records.error };
    for (const row of records.data) {
      const lesson = lessonEvidence.safeParse(row).data;
      if (!lesson || lesson.results.every(Boolean)) continue;
      const state = byNode.get(lesson.target_node_id);
      if (!state || state.updated_at !== lessonTimes.get(lesson.id)) continue;
      state.status = "gap";
      state.mastery_prob = Math.min(state.mastery_prob, 0.74);
      state.missedPrompts = [lesson.first, lesson.second].flatMap((prompt, index) =>
        prompt && !lesson.results[index] ? [prompt.split(/\r?\n1\.\s/)[0].trim()] : []);
    }
  }
  const sessions = [...diagnosticTimes.keys()];
  for (let i = 0; i < sessions.length; i += 40) {
    const records = await db.from("outclass_diagnostic_sessions").select("id,evidence:runner_state->skillEvidence")
      .eq("user_id", learner).in("id", sessions.slice(i, i + 40));
    if (records.error) return { data: null, error: records.error };
    for (const row of records.data) {
      for (const measured of measuredSkills.safeParse(row.evidence).data ?? []) {
        const state = byNode.get(measured.id);
        if (!state || state.updated_at !== diagnosticTimes.get(row.id)) continue;
        state.status = measured.status;
        state.mastery_prob = measured.probability;
        if (measured.missed.length && measured.status !== "mastered") state.missedPrompts = measured.missed;
      }
    }
  }
  return { data: states, error: null };
}
