import type { NextRequest } from "next/server";
import { guardianInsightsAccess } from "@/lib/outclass/guardian-insights";
import { readOutclassDiagnosticHistory } from "@/lib/outclass/diagnostic-history";

export async function GET(request: NextRequest) {
  const access = await guardianInsightsAccess(request);
  if (access instanceof Response) return access;
  return readOutclassDiagnosticHistory(access.db, access.child, request.nextUrl.searchParams);
}
