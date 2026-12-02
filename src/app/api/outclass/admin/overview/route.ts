import { getOutclassAdminAccess } from "@/lib/outclass/admin-auth";
import { getOutclassAdminOverview, getOutclassAdminSprintFunnel } from "@/lib/outclass/admin-data";
import { outclassAdminJson } from "@/lib/outclass/admin-http";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!await getOutclassAdminAccess()) return outclassAdminJson({ error: "Not found." }, 404);
  try {
    const [overview, sprintFunnel] = await Promise.all([
      getOutclassAdminOverview(),
      getOutclassAdminSprintFunnel().catch(() => null),
    ]);
    return outclassAdminJson({ ...overview, sprintFunnel });
  } catch {
    return outclassAdminJson({ error: "Outclass metrics are temporarily unavailable." }, 503);
  }
}
