import type { NextRequest } from "next/server";
import { sprintIdSchema } from "@/lib/sprint/contract";
import { getOutclassAuthClient, getOutclassAuthOrigin, getOutclassHost, outclassAuthRedirect } from "@/lib/outclass/auth";
import { outclassLoginPath, outclassPath } from "@/lib/outclass/routing";
import { completeSprintImport, readSprintProfile, sprintOnboardingPath } from "@/lib/outclass/sprint-import";

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return new Response("Invalid request origin", { status: 403 });
  }
  const form = await request.formData().catch(() => null);
  const id = sprintIdSchema.safeParse(form?.get("sprintImport")).data;
  const brandedHost = await getOutclassHost();
  if (!form || !id) return outclassAuthRedirect(outclassPath("/onboarding?notice=sprint_unavailable", brandedHost));

  const auth = await getOutclassAuthClient(brandedHost);
  const next = sprintOnboardingPath(id);
  const session = await auth?.auth.getClaims();
  if (!auth || session?.error || !session?.data?.claims.sub) return outclassAuthRedirect(outclassLoginPath(brandedHost, next));

  const profile = form.has("sprintGrade") ? readSprintProfile(form) : null;
  const problem = typeof profile === "string" ? profile
    : await completeSprintImport(auth, { id, profile, email: null, startedAt: Date.now() }, false);
  return outclassAuthRedirect(outclassPath(problem ? sprintOnboardingPath(id, problem) : "/dashboard?tab=map&imported=1", brandedHost));
}
