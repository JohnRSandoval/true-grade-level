import type { NextRequest } from "next/server";
import { z } from "zod";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassAuthOrigin, getOutclassHost, getOutclassSession, outclassAuthRedirect } from "@/lib/outclass/auth";
import { readPace } from "@/lib/outclass/path/plan";
import { savePath } from "@/lib/outclass/path/store";
import { outclassLoginPath, outclassPath } from "@/lib/outclass/routing";
import { isAssessedSubject } from "@/lib/outclass/subjects";

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) return new Response(null, { status: 403 });
  const brandedHost = await getOutclassHost();
  const base = outclassPath("/path", brandedHost);
  const session = await getOutclassSession(brandedHost);
  if (session.status === "signed-out") return outclassAuthRedirect(outclassLoginPath(brandedHost, "/path"));
  if (session.status !== "verified") return outclassAuthRedirect(base + "?notice=unavailable");
  const form = await request.formData().catch(() => null);
  // A guardian can switch the active child while an older tab is open.
  const learner = session.learnerId;
  if (!learner || learner !== form?.get("learner")) return outclassAuthRedirect(base + "?notice=changed");
  const goal = z.uuid().safeParse(form.get("goal")).data;
  const minutes = readPace(form.get("minutes"));
  if (!goal || !minutes) return outclassAuthRedirect(base + "?notice=invalid");
  const failure = base + "?" + new URLSearchParams({ goal, minutes: String(minutes), notice: "unavailable" });
  const admin = createOutclassAdminClient();
  if (!admin) return outclassAuthRedirect(failure);
  try {
    const { data, error } = await admin.from("outclass_skill_nodes").select("subject_id").eq("id", goal).maybeSingle();
    if (error) return outclassAuthRedirect(failure);
    if (!data || !isAssessedSubject(data.subject_id)) return outclassAuthRedirect(base + "?notice=invalid");
    return outclassAuthRedirect(await savePath(admin, learner, goal, minutes) ? base + "?notice=saved" : failure);
  } catch {
    return outclassAuthRedirect(failure);
  }
}
