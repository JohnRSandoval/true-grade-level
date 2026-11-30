import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import {
  computeYearsAheadFlex,
  evaluateDiagnosticSession,
  type DiagnosticResult,
  type LearnerStage,
  type SubmittedResponseInput,
} from "./irt";

const VALID_STAGES = new Set<LearnerStage>([
  "middle_school",
  "high_school",
  "college",
  "self_taught",
]);

function parseStageFromRow(row: Record<string, unknown>): {
  learnerStage: LearnerStage | null;
  cleanArchetypeId: string;
} {
  const rawArch = String(row.archetype_id || "spiky");
  const rawCol = row.learner_stage;
  if (typeof rawCol === "string" && VALID_STAGES.has(rawCol as LearnerStage)) {
    return {
      learnerStage: rawCol as LearnerStage,
      cleanArchetypeId: rawArch.split("|stage:")[0],
    };
  }
  const match = rawArch.match(/\|stage:([a-z_]+)$/);
  if (match && VALID_STAGES.has(match[1] as LearnerStage)) {
    return {
      learnerStage: match[1] as LearnerStage,
      cleanArchetypeId: rawArch.replace(/\|stage:[a-z_]+$/, ""),
    };
  }
  return { learnerStage: null, cleanArchetypeId: rawArch };
}
import type { DiagnosticMode, DomainId } from "./questions";
import { getSupabaseServerClient } from "./supabase";

export interface WaitlistEntry {
  id: string;
  email: string;
  displayName?: string | null;
  role: "student" | "parent" | "educator" | "builder";
  sessionSlug?: string | null;
  topDomain?: DomainId | null;
  gapDomain?: DomainId | null;
  spikinessIndex?: number | null;
  source: string;
  createdAt: string;
}

interface LocalStoreFile {
  sessions: Record<string, DiagnosticResult>;
  waitlist: WaitlistEntry[];
}

const LOCAL_STORE_PATH = path.join(process.cwd(), ".data", "store.json");

/**
 * Two realistic built-in demo profiles (Maya & Dev) so visitors can preview
 * a live spiky chart and friend-vs-friend overlay immediately.
 */
function buildDemoProfiles(): Record<string, DiagnosticResult> {
  // Maya: College-level Systems & CS + Quantitative Math, Grade 8-9 Verbal & Rhetoric
  const mayaResponses: SubmittedResponseInput[] = [
    { questionId: "math-hs-01", selectedIndex: 2, responseMs: 14200 },
    { questionId: "math-hs-03", selectedIndex: 1, responseMs: 19400 },
    { questionId: "math-col-02", selectedIndex: 3, responseMs: 21100 },
    { questionId: "cs-hs-01", selectedIndex: 1, responseMs: 11800 },
    { questionId: "cs-hs-03", selectedIndex: 1, responseMs: 15500 },
    { questionId: "cs-col-02", selectedIndex: 1, responseMs: 17900 },
    { questionId: "verb-hs-01", selectedIndex: 0, responseMs: 22400 },
    { questionId: "verb-ms-03", selectedIndex: 1, responseMs: 18100 },
    { questionId: "verb-hs-01", selectedIndex: 0, responseMs: 19000 },
    { questionId: "verb-ms-04", selectedIndex: 0, responseMs: 19600 },
    { questionId: "sci-hs-01", selectedIndex: 1, responseMs: 14800 },
    { questionId: "sci-hs-03", selectedIndex: 1, responseMs: 17200 },
    { questionId: "sci-col-02", selectedIndex: 0, responseMs: 25800 },
  ];

  // Dev: College-level Verbal & Rhetoric + Scientific Reasoning, Grade 8-9 Systems & CS
  const devResponses: SubmittedResponseInput[] = [
    { questionId: "math-hs-01", selectedIndex: 2, responseMs: 18600 },
    { questionId: "math-hs-03", selectedIndex: 0, responseMs: 24100 },
    { questionId: "math-ms-04", selectedIndex: 1, responseMs: 15200 },
    { questionId: "cs-hs-01", selectedIndex: 0, responseMs: 23500 },
    { questionId: "cs-ms-03", selectedIndex: 0, responseMs: 21800 },
    { questionId: "cs-ms-01", selectedIndex: 2, responseMs: 14100 },
    { questionId: "verb-hs-01", selectedIndex: 1, responseMs: 12900 },
    { questionId: "verb-hs-03", selectedIndex: 1, responseMs: 15400 },
    { questionId: "verb-col-02", selectedIndex: 0, responseMs: 17600 },
    { questionId: "sci-hs-01", selectedIndex: 1, responseMs: 13200 },
    { questionId: "sci-hs-03", selectedIndex: 1, responseMs: 16400 },
    { questionId: "sci-col-02", selectedIndex: 1, responseMs: 19800 },
  ];

  const maya = evaluateDiagnosticSession({
    slug: "demo-maya",
    displayName: "Maya Lin",
    mode: "sprint_12",
    learnerStage: "high_school",
    responses: mayaResponses,
    durationSeconds: 168,
    createdAt: "2026-11-30T16:00:00.000Z",
  });

  const dev = evaluateDiagnosticSession({
    slug: "demo-dev",
    displayName: "Dev Patel",
    mode: "sprint_12",
    learnerStage: "high_school",
    challengedBySlug: "demo-maya",
    responses: devResponses,
    durationSeconds: 174,
    createdAt: "2026-11-30T16:12:00.000Z",
  });

  return {
    [maya.slug]: maya,
    [dev.slug]: dev,
  };
}

const DEMO_PROFILES = buildDemoProfiles();

async function readLocalStore(): Promise<LocalStoreFile> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalStoreFile>;
    return {
      sessions: parsed.sessions || {},
      waitlist: Array.isArray(parsed.waitlist) ? parsed.waitlist : [],
    };
  } catch {
    return { sessions: {}, waitlist: [] };
  }
}

async function writeLocalStore(data: LocalStoreFile): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(data, null, 2), "utf8");
}

export function generateSessionSlug(displayName?: string): string {
  const cleanPrefix = (displayName || "spiky")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 14);
  const rand = crypto.randomBytes(3).toString("hex");
  return `${cleanPrefix || "spiky"}-${rand}`;
}

export async function saveDiagnosticSession(
  result: DiagnosticResult,
): Promise<{ result: DiagnosticResult; backend: "supabase" | "local" }> {
  const supabase = getSupabaseServerClient();

  if (supabase) {
    const basePayload = {
      slug: result.slug,
      display_name: result.displayName,
      mode: result.mode,
      challenged_by_slug: result.challengedBySlug || null,
      total_questions: result.totalQuestions,
      correct_count: result.correctCount,
      duration_seconds: result.durationSeconds,
      spikiness_index: result.spikinessIndex,
      overall_score: result.overallScore,
      archetype_id: result.archetype.id,
      archetype_title: result.archetype.title,
      archetype_summary: result.archetype.summary,
      top_domain: result.topDomain,
      gap_domain: result.gapDomain,
      domain_scores: result.domainScores,
      transfer_bridges: result.transferBridges,
    };

    let { data: sessionRow, error: sessionError } = await supabase
      .from("diagnostic_sessions")
      .insert({
        ...basePayload,
        learner_stage: result.learnerStage || null,
      })
      .select("id")
      .single();

    // If 002_add_learner_stage.sql has not been applied yet, retry seamlessly
    // encoding learnerStage on archetype_id so Supabase persistence works immediately.
    if (
      sessionError &&
      (sessionError.code === "PGRST204" ||
        sessionError.code === "42703" ||
        sessionError.message?.includes("learner_stage"))
    ) {
      const encodedArchetypeId = result.learnerStage
        ? `${result.archetype.id}|stage:${result.learnerStage}`
        : result.archetype.id;
      const retry = await supabase
        .from("diagnostic_sessions")
        .insert({
          ...basePayload,
          archetype_id: encodedArchetypeId,
        })
        .select("id")
        .single();
      sessionRow = retry.data;
      sessionError = retry.error;
    }

    if (!sessionError && sessionRow?.id) {
      if (result.responses.length > 0) {
        await supabase.from("diagnostic_responses").insert(
          result.responses.map((r) => ({
            session_id: sessionRow.id,
            question_id: r.questionId,
            domain: r.domain,
            selected_index: r.selectedIndex,
            is_correct: r.isCorrect,
            response_ms: r.responseMs,
            irt_difficulty: r.irtDifficulty,
            irt_discrimination: r.irtDiscrimination,
            theta_before: r.thetaBefore,
            theta_after: r.thetaAfter,
            step_index: r.stepIndex,
          })),
        );
      }

      return { result, backend: "supabase" };
    }
    console.warn(
      "[storage] Supabase insert failed, falling back to local store:",
      sessionError?.message,
    );
  }

  const store = await readLocalStore();
  store.sessions[result.slug] = result;
  await writeLocalStore(store);

  return { result, backend: "local" };
}

export async function getDiagnosticSessionBySlug(
  slug: string,
): Promise<DiagnosticResult | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug) return null;

  if (DEMO_PROFILES[cleanSlug]) {
    return DEMO_PROFILES[cleanSlug];
  }

  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { data: sessionRow, error } = await supabase
      .from("diagnostic_sessions")
      .select("*")
      .eq("slug", cleanSlug)
      .maybeSingle();

    if (!error && sessionRow) {
      const { data: responseRows } = await supabase
        .from("diagnostic_responses")
        .select("*")
        .eq("session_id", sessionRow.id)
        .order("step_index", { ascending: true });

      const submitted: SubmittedResponseInput[] = (responseRows || []).map(
        (row) => ({
          questionId: String(row.question_id),
          selectedIndex: Number(row.selected_index),
          responseMs: Number(row.response_ms),
        }),
      );

      const { learnerStage, cleanArchetypeId } = parseStageFromRow(
        sessionRow as Record<string, unknown>,
      );

      if (submitted.length > 0) {
        return evaluateDiagnosticSession({
          slug: String(sessionRow.slug),
          displayName: String(sessionRow.display_name || "Anonymous Learner"),
          mode: (sessionRow.mode as DiagnosticMode) || "sprint_12",
          learnerStage,
          challengedBySlug: sessionRow.challenged_by_slug
            ? String(sessionRow.challenged_by_slug)
            : null,
          responses: submitted,
          durationSeconds: Number(sessionRow.duration_seconds || 180),
          createdAt: String(sessionRow.created_at || new Date().toISOString()),
        });
      }

      const topDomain = (sessionRow.top_domain as DomainId) || "quantitative_math";
      const domainScores = sessionRow.domain_scores;

      // Fallback reconstruct directly from JSONB if responses weren't attached
      return {
        slug: String(sessionRow.slug),
        displayName: String(sessionRow.display_name || "Anonymous Learner"),
        mode: (sessionRow.mode as DiagnosticMode) || "sprint_12",
        learnerStage,
        yearsAheadFlex: computeYearsAheadFlex(
          learnerStage,
          domainScores,
          topDomain,
        ),
        challengedBySlug: sessionRow.challenged_by_slug
          ? String(sessionRow.challenged_by_slug)
          : null,
        createdAt: String(sessionRow.created_at || new Date().toISOString()),
        totalQuestions: Number(sessionRow.total_questions || 12),
        correctCount: Number(sessionRow.correct_count || 0),
        durationSeconds: Number(sessionRow.duration_seconds || 180),
        overallScore: Number(sessionRow.overall_score || 50),
        spikinessIndex: Number(sessionRow.spikiness_index || 3.0),
        gradeSpreadLabel: "Multi-grade spread",
        topDomain,
        gapDomain: (sessionRow.gap_domain as DomainId) || "verbal_and_rhetoric",
        archetype: {
          id: cleanArchetypeId,
          title: String(sessionRow.archetype_title || "Spiky Learner"),
          tagline: String(sessionRow.archetype_summary || ""),
          summary: String(sessionRow.archetype_summary || ""),
        },
        domainScores,
        transferBridges: Array.isArray(sessionRow.transfer_bridges)
          ? sessionRow.transfer_bridges
          : [],
        responses: [],
      };
    }
  }

  const store = await readLocalStore();
  return store.sessions[cleanSlug] || null;
}

export async function saveWaitlistSignup(input: {
  email: string;
  displayName?: string | null;
  role?: "student" | "parent" | "educator" | "builder";
  sessionSlug?: string | null;
  topDomain?: DomainId | null;
  gapDomain?: DomainId | null;
  spikinessIndex?: number | null;
  source?: string;
}): Promise<{
  alreadyRegistered: boolean;
  position: number;
  backend: "supabase" | "local";
}> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const role = input.role || "student";
  const source = input.source || "result_blueprint_gate";

  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { error } = await supabase.from("waitlist_signups").insert({
      email: normalizedEmail,
      display_name: input.displayName || null,
      role,
      session_slug: input.sessionSlug || null,
      top_domain: input.topDomain || null,
      gap_domain: input.gapDomain || null,
      spikiness_index:
        typeof input.spikinessIndex === "number" ? input.spikinessIndex : null,
      source,
    });

    if (!error) {
      return {
        alreadyRegistered: false,
        position: 418 + Math.floor(Math.random() * 25),
        backend: "supabase",
      };
    }

    // Postgres unique violation code 23505
    if (error.code === "23505") {
      return {
        alreadyRegistered: true,
        position: 412,
        backend: "supabase",
      };
    }

    console.warn(
      "[storage] Supabase waitlist insert failed, falling back to local store:",
      error.message,
    );
  }

  const store = await readLocalStore();
  const existingIndex = store.waitlist.findIndex(
    (entry) => entry.email === normalizedEmail,
  );
  if (existingIndex >= 0) {
    return {
      alreadyRegistered: true,
      position: 412 + existingIndex,
      backend: "local",
    };
  }

  store.waitlist.push({
    id: crypto.randomUUID(),
    email: normalizedEmail,
    displayName: input.displayName || null,
    role,
    sessionSlug: input.sessionSlug || null,
    topDomain: input.topDomain || null,
    gapDomain: input.gapDomain || null,
    spikinessIndex:
      typeof input.spikinessIndex === "number" ? input.spikinessIndex : null,
    source,
    createdAt: new Date().toISOString(),
  });
  await writeLocalStore(store);

  return {
    alreadyRegistered: false,
    position: 412 + store.waitlist.length,
    backend: "local",
  };
}

export function getDemoProfiles(): {
  maya: DiagnosticResult;
  dev: DiagnosticResult;
} {
  return {
    maya: DEMO_PROFILES["demo-maya"],
    dev: DEMO_PROFILES["demo-dev"],
  };
}
