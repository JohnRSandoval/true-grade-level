import type { NextRequest } from "next/server";
import { getOutclassAdminAccess } from "@/lib/outclass/admin-auth";
import { outclassAdminModerationSchema, outclassAdminPageSchema, outclassAdminPageSize } from "@/lib/outclass/admin-contract";
import { listOutclassAdminFlags, moderateOutclassItem } from "@/lib/outclass/admin-data";
import { outclassAdminJson, readOutclassAdminJson } from "@/lib/outclass/admin-http";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!await getOutclassAdminAccess()) return outclassAdminJson({ error: "Not found." }, 404);
  const page = outclassAdminPageSchema.safeParse(Number(request.nextUrl.searchParams.get("page") ?? "1"));
  if (!page.success) return outclassAdminJson({ error: "Invalid report page." }, 400);
  try {
    return outclassAdminJson(await listOutclassAdminFlags({ page: page.data, pageSize: outclassAdminPageSize }));
  } catch {
    return outclassAdminJson({ error: "The report queue is temporarily unavailable." }, 503);
  }
}

export async function POST(request: NextRequest) {
  const admin = await getOutclassAdminAccess();
  if (!admin) return outclassAdminJson({ error: "Not found." }, 404);
  const input = await readOutclassAdminJson(request, outclassAdminModerationSchema);
  if (input.error) return input.error;
  try {
    const result = await moderateOutclassItem(admin.userId, input.data.itemId, input.data.action);
    return result ? outclassAdminJson(result) : outclassAdminJson({ error: "Item not found." }, 404);
  } catch {
    return outclassAdminJson({ error: "The report couldn't be resolved. Try again." }, 503);
  }
}
