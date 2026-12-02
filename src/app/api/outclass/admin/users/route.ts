import type { NextRequest } from "next/server";
import { getOutclassAdminAccess } from "@/lib/outclass/admin-auth";
import { outclassAdminPageSize, outclassAdminUserQuerySchema } from "@/lib/outclass/admin-contract";
import { listOutclassAdminUsers } from "@/lib/outclass/admin-data";
import { outclassAdminJson, readOutclassAdminJson } from "@/lib/outclass/admin-http";

export async function POST(request: NextRequest) {
  if (!await getOutclassAdminAccess()) return outclassAdminJson({ error: "Not found." }, 404);
  const input = await readOutclassAdminJson(request, outclassAdminUserQuerySchema);
  if (input.error) return input.error;
  try {
    return outclassAdminJson(await listOutclassAdminUsers({ ...input.data, pageSize: outclassAdminPageSize }));
  } catch {
    return outclassAdminJson({ error: "The activity table is temporarily unavailable." }, 503);
  }
}
