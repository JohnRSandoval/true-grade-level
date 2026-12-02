import "server-only";

import { z } from "zod";
import { createOutclassAdminClient } from "./admin";
import { diagnosticGrades } from "./dashboard";
import { MAX_OUTCLASS_GRADE, MIN_OUTCLASS_GRADE } from "./grades";
import { subjectIds } from "./generation/schemas";
import type { Json, OutclassMasteryStatus, OutclassProgressEvent, OutclassSubjectId } from "./types";

export type SkillOutcome = {
  skill_node_id: string;
  mastery_prob: number;
  irt_theta: number;
  status: OutclassMasteryStatus;
};

type Activity =
  | { kind: "lesson" | "diagnostic" | "quick_verify"; key: string; context: Json; results: SkillOutcome[] }
  | {
    kind: "review"; key: string;
    context: { expected_review_at: string; passed: boolean; explanation: string };
    results: [{ skill_node_id: string; passed: boolean }];
  };

export async function recordOutclassProgress(userId: string, activity: Activity) {
  const admin = createOutclassAdminClient();
  if (!admin) throw new Error("Outclass progress storage is unavailable.");
  const { data, error } = await admin.rpc("outclass_record_progress", {
    learner_id: userId,
    activity_key: activity.key,
    activity_kind: activity.kind,
    results: activity.results,
    activity_context: activity.context,
  });
  if (error) throw error;
  return data;
}

const upgrades = z.array(z.object({
  id: z.uuid(),
  title: z.string(),
  subject: z.enum(subjectIds),
  grade: z.number().min(MIN_OUTCLASS_GRADE).max(MAX_OUTCLASS_GRADE),
}));

const reviewFeedback = z.object({ passed: z.boolean(), explanation: z.string() });

export function progressCelebration(event: OutclassProgressEvent) {
  const skills = upgrades.safeParse(event.upgraded_skills).data ?? [];
  const feedback = event.kind === "review" ? reviewFeedback.safeParse(event.context).data : undefined;
  const context = event.context;
  const scores = context && typeof context === "object" && !Array.isArray(context) ? context.subject_scores : null;
  const estimates = scores && typeof scores === "object" && !Array.isArray(scores)
    ? Object.values(diagnosticGrades({ completed_at: null, subject_scores_json: scores })).filter(grade => grade !== null)
    : [];
  const peak = Math.max(-1, ...estimates, ...skills.map(skill => skill.grade));
  return {
    key: event.event_key,
    xp: event.xp_awarded,
    streak: event.streak_days,
    streakAdvanced: event.streak_advanced,
    upgrades: skills,
    peak: peak >= MIN_OUTCLASS_GRADE ? peak : null,
    gradeUpSubjects: event.grade_up_subjects,
    badgeIds: event.earned_achievements,
    feedback,
  };
}

export type ProgressCelebration = ReturnType<typeof progressCelebration>;
export type DiagnosticScoreContext = Partial<Record<OutclassSubjectId, { grade_equivalent: number }>>;
