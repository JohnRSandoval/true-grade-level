import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createOutclassAdminClient } from "./admin";
import type { Database, Json } from "./types";

const count = z.number().int().nonnegative();
const paging = z.object({ total: count, page: z.number().int().min(1), pageSize: z.number().int().min(1).max(100) });
const overviewSchema = z.object({
  totalUsers: count,
  newUsers24h: count,
  managedLearners: count,
  dailyActiveLearners: count,
  weeklyActiveLearners: count,
  diagnosticsCompleted: count,
  diagnosticsByDuration: z.object({ 10: count, 15: count, 30: count, 60: count }),
  lessonsCompleted: count,
  averageLearningVelocity: z.number().nonnegative(),
  openFlaggedItems: count,
  acquisition: z.array(z.object({
    source: z.string(),
    signups: count,
    completedDiagnostic: count,
    completionRate: z.number().min(0).max(1),
  })),
});
const sprintFunnelSchema = z.object({
  windowDays: z.number().int().positive(),
  since: z.iso.datetime({ offset: true }),
  asOf: z.iso.datetime({ offset: true }),
  started: count,
  completed: count,
  signups: count,
  signupRate: z.number().min(0).max(1).nullable(),
});
const userSchema = z.object({
  id: z.uuid(),
  displayName: z.string().nullable(),
  email: z.string().nullable(),
  role: z.enum(["learner", "guardian"]),
  managed: z.boolean(),
  schoolStatus: z.enum(["elementary", "middle_school", "high_school", "college", "out_of_school"]).nullable(),
  grade: z.number().int().min(0).max(18).nullable(),
  diagnosticsCompleted: count,
  skillsMastered: count,
  xp: count,
  streakDays: count,
  lastActiveAt: z.iso.datetime({ offset: true }),
});
const flagSchema = z.object({
  itemId: z.uuid(),
  skillTitle: z.string(),
  promptSnippet: z.string(),
  itemType: z.enum(["mcq", "visual_bridge", "code_sandbox", "studio_critique"]),
  isAiGenerated: z.boolean(),
  flagCount: count,
  latestReportedAt: z.iso.datetime({ offset: true }),
  reasons: z.array(z.object({
    reason: z.enum(["wrong_answer", "ambiguous", "wrong_grade_level", "broken_widget", "other"]),
    count,
  })),
});
const moderationSchema = z.object({
  itemId: z.uuid(),
  action: z.enum(["dismiss", "disable"]),
  resolvedCount: count,
  disabled: z.boolean(),
});

export type OutclassAdminOverview = z.infer<typeof overviewSchema>;
export type OutclassAdminSprintFunnel = z.infer<typeof sprintFunnelSchema>;
export type OutclassAdminUser = z.infer<typeof userSchema>;
export type OutclassAdminFlag = z.infer<typeof flagSchema>;
export type OutclassAdminPage<T> = z.infer<typeof paging> & { items: T[] };

type PageOptions = { page?: number; pageSize?: number };
type SprintFunnelDatabase = {
  public: Omit<Database["public"], "Functions"> & {
    Functions: Database["public"]["Functions"] & {
      outclass_admin_sprint_funnel: { Args: Record<never, never>; Returns: Json };
    };
  };
};
type UserOptions = PageOptions & {
  search?: string;
  sort?: "last_active" | "diagnostics" | "mastery" | "xp" | "streak" | "name";
  direction?: "asc" | "desc";
};

function getDatabase() {
  const db = createOutclassAdminClient();
  if (!db) throw new Error("Outclass admin storage is unavailable.");
  return db;
}

function pageArgs(options: PageOptions) {
  return {
    page_number: Math.min(10_000, Math.max(1, Number.isSafeInteger(options.page) ? options.page! : 1)),
    page_size: Math.min(100, Math.max(1, Number.isSafeInteger(options.pageSize) ? options.pageSize! : 20)),
  };
}

export async function getOutclassAdminOverview(): Promise<OutclassAdminOverview> {
  const { data, error } = await getDatabase().rpc("outclass_admin_overview");
  if (error) throw error;
  const overview = overviewSchema.parse(data);
  // The original duration breakdown covers the longer Outclass diagnostics.
  const diagnosticsCompleted = Object.values(overview.diagnosticsByDuration).reduce((total, count) => total + count, 0);
  return { ...overview, diagnosticsCompleted };
}

export async function getOutclassAdminSprintFunnel(): Promise<OutclassAdminSprintFunnel> {
  const db = getDatabase() as unknown as SupabaseClient<SprintFunnelDatabase>;
  const { data, error } = await db.rpc("outclass_admin_sprint_funnel");
  if (error) throw error;
  return sprintFunnelSchema.parse(data);
}

export async function listOutclassAdminUsers(options: UserOptions = {}): Promise<OutclassAdminPage<OutclassAdminUser>> {
  const { data, error } = await getDatabase().rpc("outclass_admin_recent_users", {
    ...pageArgs(options),
    search_term: options.search?.trim().slice(0, 254) ?? "",
    sort_column: options.sort ?? "last_active",
    sort_direction: options.direction ?? "desc",
  });
  if (error) throw error;
  return paging.extend({ items: z.array(userSchema) }).parse(data);
}

export async function listOutclassAdminFlags(options: PageOptions = {}): Promise<OutclassAdminPage<OutclassAdminFlag>> {
  const { data, error } = await getDatabase().rpc("outclass_admin_flag_queue", pageArgs(options));
  if (error) throw error;
  return paging.extend({ items: z.array(flagSchema) }).parse(data);
}

export async function moderateOutclassItem(
  reviewerId: string, itemId: string, action: "dismiss" | "disable",
): Promise<z.infer<typeof moderationSchema> | null> {
  const { data, error } = await getDatabase().rpc("outclass_admin_moderate_item", {
    reviewer: reviewerId,
    bank_item: itemId,
    moderation_action: action,
  });
  if (error) throw error;
  return moderationSchema.nullable().parse(data);
}
