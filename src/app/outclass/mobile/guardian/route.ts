import type { NextRequest } from "next/server";
import { guardianInsightsAccess } from "@/lib/outclass/guardian-insights";
import { mobileMasteryGrades } from "@/lib/outclass/mobile-map";
import { getOutclassSubjects } from "@/lib/outclass/subject-store";

export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  const access = await guardianInsightsAccess(request);
  if (access instanceof Response) return access;
  const { db, child } = access;
  const grades = await mobileMasteryGrades(db, child, await getOutclassSubjects(), true);
  const headers = { "Cache-Control": "private, no-store" };
  if (!grades) return Response.json({ error: "The mastery map could not load." }, { status: 503, headers });
  return Response.json({ grades }, { headers });
}
