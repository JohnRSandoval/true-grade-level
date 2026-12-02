import { getOutclassAdminAccess } from "@/lib/outclass/admin-auth";
import { getOutclassAdminOverview } from "@/lib/outclass/admin-data";
import { outclassAdminJson } from "@/lib/outclass/admin-http";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!await getOutclassAdminAccess()) return outclassAdminJson({ error: "Not found." }, 404);
  try {
    return outclassAdminJson(await getOutclassAdminOverview());
  } catch {
    return outclassAdminJson({ error: "Outclass metrics are temporarily unavailable." }, 503);
  }
}
