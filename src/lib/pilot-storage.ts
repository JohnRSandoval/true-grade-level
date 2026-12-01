import path from "node:path";
import { mutateLocalPilotData, readLocalPilotData } from "./pilot-local-store";
import type { PilotAttempt, PilotResultRecord, PublicSkillMap } from "./pilot-types";
import { getSupabaseServerClient } from "./supabase";

const TABLE = "pilot_attempts";
const RESULT_COLUMNS = "id, created_at, completed_at, state";
const ACTIVE_WINDOW_MS = 3 * 60 * 1000;
const DEFAULT_STORE = path.join(process.cwd(), ".data", "pilot.json");
type PilotStore = Record<string, PilotAttempt>;
type AttemptUpdate = Partial<Pick<PilotAttempt,
  "completed_at" | "state" | "share_token" | "public_snapshot"
>>;

export const ATTEMPT_ID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
export const SHARE_TOKEN = /^share_[A-Za-z0-9_-]{32}$/;

function storePath() {
  return process.env.PILOT_LOCAL_STORE_PATH || DEFAULT_STORE;
}

function readLocal() {
  return readLocalPilotData<PilotStore>(storePath(), {});
}

function mutateLocal<T>(mutate: (store: PilotStore) => T | null) {
  return mutateLocalPilotData(storePath(), {}, mutate);
}

export async function createPilotAttempt(attempt: PilotAttempt): Promise<PilotAttempt | null> {
  const db = getSupabaseServerClient();
  if (db) {
    const { error } = await db.from(TABLE).insert(attempt);
    if (error?.code === "23505") return readOwnedAttempt(attempt.id, attempt.owner_hash);
    if (error) throw error;
    return attempt;
  }
  return mutateLocal((store) => {
    const existing = store[attempt.id];
    if (existing) return existing.owner_hash === attempt.owner_hash ? existing : null;
    store[attempt.id] = attempt;
    return attempt;
  });
}

export async function readOwnedAttempt(id: string, owner: string | null): Promise<PilotAttempt | null> {
  if (!owner || !ATTEMPT_ID.test(id)) return null;

  const db = getSupabaseServerClient();
  if (db) {
    const { data, error } = await db.from(TABLE).select("*")
      .eq("id", id).eq("owner_hash", owner).maybeSingle();
    if (error) throw error;
    return data as PilotAttempt | null;
  }
  const attempt = (await readLocal())[id];
  return attempt?.owner_hash === owner ? attempt : null;
}

export async function readLatestCompletedAttempt(owner: string | null): Promise<PilotAttempt | null> {
  if (!owner) return null;
  const db = getSupabaseServerClient();
  if (db) {
    const latest = () => db.from(TABLE).select("*").eq("owner_hash", owner)
      .not("completed_at", "is", null).order("completed_at", { ascending: false }).limit(1);
    const activity = await latest().not("state->>lessonOpenedAt", "is", null).maybeSingle();
    if (activity.error) throw activity.error;
    if (activity.data) return activity.data as PilotAttempt;

    const { data, error } = await latest().maybeSingle();
    if (error) throw error;
    return data as PilotAttempt | null;
  }
  const attempts = Object.values(await readLocal())
    .filter((attempt) => attempt.owner_hash === owner && attempt.completed_at)
    .sort((a, b) => b.completed_at!.localeCompare(a.completed_at!));
  return attempts.find((attempt) => attempt.state.lessonOpenedAt) || attempts[0] || null;
}

export async function listCompletedResults(offset: number, limit: number): Promise<PilotResultRecord[]> {
  const db = getSupabaseServerClient();
  if (db) {
    const { data, error } = await db.from(TABLE).select(RESULT_COLUMNS)
      .not("completed_at", "is", null).order("completed_at", { ascending: false }).order("id")
      .range(offset, offset + limit - 1);
    if (error) throw error;
    return data as PilotResultRecord[];
  }
  return Object.values(await readLocal())
    .filter((attempt) => attempt.completed_at)
    .sort((a, b) => b.completed_at!.localeCompare(a.completed_at!) || a.id.localeCompare(b.id))
    .slice(offset, offset + limit);
}

export async function listRecentUnfinishedAttempts(now = new Date()): Promise<Omit<PilotResultRecord, "completed_at">[]> {
  const cutoff = new Date(now.getTime() - ACTIVE_WINDOW_MS).toISOString();
  const through = now.toISOString();
  const db = getSupabaseServerClient();
  if (db) {
    const { data, error } = await db.from(TABLE).select("id, created_at, state")
      .is("completed_at", null).gte("created_at", cutoff).lte("created_at", through)
      .order("created_at", { ascending: false }).order("id");
    if (error) throw error;
    return data;
  }
  return Object.values(await readLocal())
    .filter((attempt) => !attempt.completed_at && attempt.created_at >= cutoff && attempt.created_at <= through)
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id))
    .map(({ id, created_at, state }) => ({ id, created_at, state }));
}

export async function readCompletedResult(idOrToken: string): Promise<PilotResultRecord | null> {
  const byId = ATTEMPT_ID.test(idOrToken);
  if (!byId && !SHARE_TOKEN.test(idOrToken)) return null;
  const db = getSupabaseServerClient();
  if (db) {
    const { data, error } = await db.from(TABLE).select(RESULT_COLUMNS)
      .eq(byId ? "id" : "share_token", idOrToken).not("completed_at", "is", null).maybeSingle();
    if (error) throw error;
    return data as PilotResultRecord | null;
  }
  const store = await readLocal();
  const attempt = byId ? store[idOrToken] : Object.values(store).find((entry) => entry.share_token === idOrToken);
  return attempt?.completed_at ? attempt : null;
}

export async function readPublicSnapshot(token: string): Promise<PublicSkillMap | null> {
  if (!SHARE_TOKEN.test(token)) return null;
  const db = getSupabaseServerClient();
  if (db) {
    const { data, error } = await db.from(TABLE).select("public_snapshot")
      .eq("share_token", token).maybeSingle();
    if (error) throw error;
    return (data?.public_snapshot as PublicSkillMap | null) || null;
  }
  return Object.values(await readLocal()).find((attempt) => attempt.share_token === token)
    ?.public_snapshot || null;
}

export async function updatePilotAttempt(
  attempt: PilotAttempt, update: AttemptUpdate,
): Promise<PilotAttempt | null> {
  const change = { ...update, version: attempt.version + 1 };
  const db = getSupabaseServerClient();
  if (db) {
    const { data, error } = await db.from(TABLE).update(change)
      .eq("id", attempt.id).eq("owner_hash", attempt.owner_hash)
      .eq("version", attempt.version).select("*").maybeSingle();
    if (error) throw error;
    return data as PilotAttempt | null;
  }
  return mutateLocal((store) => {
    const current = store[attempt.id];
    if (!current || current.version !== attempt.version || current.owner_hash !== attempt.owner_hash) {
      return null;
    }
    const updated = { ...current, ...change };
    store[attempt.id] = updated;
    return updated;
  });
}
