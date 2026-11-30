import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { evaluateDiagnosticSession, type DiagnosticResult, type SubmittedResponseInput } from "./irt";
import { getSupabaseServerClient } from "./supabase";

interface WaitlistEntry {
  id: string;
  email: string;
  role: "student";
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

let waitlistWrites = Promise.resolve();

export async function saveWaitlistSignup(
  email: string, source: "pilot_lesson" | "demo_result" = "pilot_lesson",
): Promise<void> {
  const db = getSupabaseServerClient();
  if (db) {
    const { error } = await db.from("waitlist_signups").upsert(
      { email, role: "student", source },
      { onConflict: "email", ignoreDuplicates: true },
    );
    if (error) throw error;
    return;
  }

  const write = waitlistWrites.then(async () => {
    const store = await readLocalStore();
    if (store.waitlist.some((entry) => entry.email === email)) return;
    store.waitlist.push({
      id: crypto.randomUUID(), email, role: "student", source, createdAt: new Date().toISOString(),
    });
    await writeLocalStore(store);
  });
  waitlistWrites = write.catch(() => {});
  await write;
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
