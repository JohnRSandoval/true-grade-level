import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { getPilotOwner } from "@/lib/pilot-owner";
import { sprintIdSchema } from "@/lib/sprint/contract";
import { readOwnedSprint } from "@/lib/sprint/store";
import { createOutclassAdminClient, getOutclassAdminCredentials } from "./admin";
import { getOutclassAuthClient } from "./auth";
import { resolveOutclassFamily } from "./family";
import { MAX_OUTCLASS_GRADE } from "./grades";
import { goalOptions, needsGuardian, schoolOptions } from "./onboarding";
import { outclassPath } from "./routing";
import { sprintImportSummary } from "./sprint-import-preview";
import { assessmentSubjects } from "./subjects";
import { getOutclassSubjects } from "./subject-store";

const importCookie = "outclass-sprint-setup";
const importCookieSeconds = 3600;
const choiceSchema = z.object({
  school: z.enum(schoolOptions.map(option => option.value)),
  grade: z.number().int().min(0).max(MAX_OUTCLASS_GRADE).nullable(),
  goal: z.enum(goalOptions.map(option => option.value)),
});
const draftSchema = z.object({
  id: sprintIdSchema,
  profile: choiceSchema.nullable(),
  email: z.email().nullable(),
  startedAt: z.number().int(),
});
type Draft = z.infer<typeof draftSchema>;
type AuthClient = NonNullable<Awaited<ReturnType<typeof getOutclassAuthClient>>>;

export function sprintOnboardingPath(id: string, notice?: string) {
  return "/onboarding?" + new URLSearchParams({ import: id, ref: "3min-check", ...(notice && { notice }) });
}

export function sprintImportFromPath(path: string) {
  const url = new URL(path, "https://outclass.invalid");
  return url.pathname === "/onboarding" && url.searchParams.get("ref") === "3min-check"
    ? sprintIdSchema.safeParse(url.searchParams.get("import")).data : undefined;
}

export async function ownedSprintBaseline(id: string) {
  const owner = await getPilotOwner();
  if (!owner) return null;
  const attempt = await readOwnedSprint(id, owner).catch(() => null);
  return attempt?.completed_at && attempt.result_json ? { owner, result: attempt.result_json } : null;
}

export function readSprintProfile(form: FormData) {
  const selection = form.get("sprintGrade");
  const grade = typeof selection === "string" && /^\d{1,2}$/.test(selection) ? Number(selection) : null;
  const school = selection === "independent" ? "out_of_school" : grade === null ? null
    : schoolOptions.find(option => (option.grades as readonly number[]).includes(grade))?.value;
  if (form.get("age") === "under_13" || (school && needsGuardian(school, null))) return "guardian_required";
  if (form.get("age") !== "13_plus") return "invalid_profile";
  return choiceSchema.safeParse({ school, grade, goal: form.get("primaryGoal") }).data ?? "invalid_profile";
}

function importCookieOptions(brandedHost: boolean) {
  return { path: outclassPath("/auth/callback", brandedHost), httpOnly: true, sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" };
}

function signDraft(value: string) {
  const key = getOutclassAdminCredentials()?.key;
  return key ? createHmac("sha256", key).update("outclass-sprint-setup:" + value).digest("base64url") : null;
}

export async function keepSprintSignup(brandedHost: boolean, draft: Draft) {
  const value = Buffer.from(JSON.stringify(draft)).toString("base64url");
  const signature = signDraft(value);
  if (signature) (await cookies()).set(importCookie, value + "." + signature, {
    ...importCookieOptions(brandedHost), maxAge: importCookieSeconds,
  });
}

export async function takeSprintSignup(brandedHost: boolean, id: string) {
  const store = await cookies();
  const cookie = store.get(importCookie)?.value;
  if (!cookie) return null;
  store.set(importCookie, "", { ...importCookieOptions(brandedHost), maxAge: 0 });
  const parts = cookie.split(".");
  if (parts.length !== 2 || cookie.length > 2048) return null;
  const [value, signature] = parts;
  const expected = signDraft(value);
  if (!expected || signature.length !== expected.length
    || !/^[A-Za-z0-9_-]+$/.test(signature)
    || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try {
    const draft = draftSchema.safeParse(JSON.parse(Buffer.from(value, "base64url").toString("utf8"))).data;
    return draft?.id === id && Date.now() - draft.startedAt < importCookieSeconds * 1000 ? draft : null;
  } catch {
    return null;
  }
}

export async function completeSprintImport(supabase: AuthClient, draft: Draft, signup: boolean) {
  const auth = await supabase.auth.getUser();
  const user = auth.data.user;
  if (auth.error || !user || (draft.email && draft.email.toLowerCase() !== user.email?.toLowerCase())) return "credentials";
  const claims = await supabase.auth.getClaims();
  if (claims.error || claims.data?.claims.sub !== user.id) return "family_unavailable";
  const family = await resolveOutclassFamily(claims.data.claims);
  if (!family || family.mode !== "learner") return "family_unavailable";
  const [attempt, catalog] = await Promise.all([ownedSprintBaseline(draft.id), getOutclassSubjects()]);
  if (!attempt) return "sprint_unavailable";
  const admin = createOutclassAdminClient();
  if (!admin) return "profile_config";
  const active = assessmentSubjects(catalog).map(subject => subject.id);
  const focus = sprintImportSummary(attempt.result).focusSubjects.filter(subject => active.includes(subject));
  if (!focus.length && active.length) focus.push(active[0]);
  const { error, data } = await admin.rpc("outclass_import_sprint", {
    learner_id: user.id, sprint_id: draft.id, sprint_owner: attempt.owner,
    school: draft.profile?.school ?? null, grade: draft.profile?.grade ?? null, goal: draft.profile?.goal ?? null,
    focus, from_signup: signup,
    signup_started_at: signup ? new Date(draft.startedAt).toISOString() : null,
  });
  if (error) {
    console.error("Could not import Outclass sprint", error.code);
    return "profile_failed";
  }
  if (data === "imported" || data === "already_imported") return null;
  if (data === "claimed") return "sprint_claimed";
  return data === "not_eligible" ? "sprint_ineligible" : "sprint_unavailable";
}
