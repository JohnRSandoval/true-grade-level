import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { lessonSchema } from "../generation/schemas";
import type { Database, Json } from "../types";
import { studioCriteria, type StudioStage } from "./contracts";
import type { StudioContext } from "./grader";

type StudioAssessment = {
  id: string;
  user_id: string;
  lesson_id: string;
  stage: number;
  passed: boolean;
  created_at: string;
};

type StudioRun = {
  id: string;
  user_id: string;
  stage: number;
  payload_json: Json;
  source_node_id: string;
  target_node_id: string;
  widget: string;
};

type ReadTable<Row> = { Row: Row; Insert: never; Update: never; Relationships: [] };
type StudioDatabase = {
  public: Omit<Database["public"], "Tables" | "Functions"> & {
    Tables: Database["public"]["Tables"] & {
      outclass_lesson_runs: ReadTable<StudioRun>;
      outclass_studio_assessments: ReadTable<StudioAssessment>;
    };
    Functions: Database["public"]["Functions"] & {
      outclass_record_studio_pass: {
        Args: { learner_id: string; lesson_id: string; stage_number: number };
        Returns: string | null;
      };
    };
  };
};

type AdminQueries = Pick<SupabaseClient, "from" | "rpc">;

function studioDatabase(admin: AdminQueries): SupabaseClient<StudioDatabase> {
  return admin as SupabaseClient<StudioDatabase>;
}

export class StudioRequestError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export async function loadStudioContext(
  admin: AdminQueries, learner: string, lessonId: string, stage: StudioStage, signal: AbortSignal,
): Promise<StudioContext> {
  const db = studioDatabase(admin);
  const { data: run, error } = await db
    .from("outclass_lesson_runs")
    .select("stage,payload_json,source_node_id,target_node_id,widget")
    .eq("id", lessonId)
    .eq("user_id", learner)
    .abortSignal(signal)
    .maybeSingle();
  if (error) throw error;
  if (!run) throw new StudioRequestError(404, "This lesson could not be found.");
  if (run.stage !== stage) throw new StudioRequestError(409, "Refresh the lesson to continue from its current step.");

  const parsed = lessonSchema.safeParse(run.payload_json);
  if (!parsed.success || run.widget !== "studio_critique" || parsed.data.bridge.widget.kind !== "studio_critique") {
    throw new StudioRequestError(409, "Studio feedback is unavailable for this lesson step.");
  }
  const lesson = parsed.data;
  const widget = parsed.data.bridge.widget;
  const transfer = stage === 2 ? undefined : lesson.transfer[stage - 3];

  const { data: skills, error: skillError } = await db.from("outclass_skill_nodes")
    .select("id,title,subject_id")
    .in("id", [run.source_node_id, run.target_node_id])
    .abortSignal(signal);
  if (skillError) throw skillError;

  const source = skills.find(skill => skill.id === run.source_node_id);
  const target = skills.find(skill => skill.id === run.target_node_id);
  if (!source || !target) throw new StudioRequestError(409, "This lesson is missing its skill information.");

  return {
    prompt: transfer?.prompt ?? widget.instructions,
    sample: stage === 2 ? widget.sample : undefined,
    expectedResponse: transfer?.expectedResponse,
    connection: lesson.bridge.concept,
    strength: { title: source.title, subject: source.subject_id },
    target: { title: target.title, subject: target.subject_id },
    rubric: studioCriteria(widget.rubric),
  };
}

export async function recordStudioPass(
  admin: AdminQueries, userId: string, lessonId: string, stage: StudioStage, signal: AbortSignal,
): Promise<string> {
  const { data, error } = await studioDatabase(admin).rpc("outclass_record_studio_pass", {
    learner_id: userId,
    lesson_id: lessonId,
    stage_number: stage,
  }).abortSignal(signal);
  if (error) throw error;
  if (!data) throw new StudioRequestError(409, "Refresh the lesson to continue from its current step.");
  return data;
}

export async function verifyStudioPass(
  admin: AdminQueries, userId: string, lessonId: string, stage: StudioStage, receiptId: string,
): Promise<boolean> {
  const { data, error } = await studioDatabase(admin).from("outclass_studio_assessments")
    .select("id")
    .eq("id", receiptId)
    .eq("user_id", userId)
    .eq("lesson_id", lessonId)
    .eq("stage", stage)
    .eq("passed", true)
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}
