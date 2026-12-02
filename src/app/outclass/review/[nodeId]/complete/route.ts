import type { NextRequest } from "next/server";
import { z } from "zod";
import { recordOutclassProgress } from "@/lib/outclass/achievements";
import { getOutclassAuthOrigin, outclassAuthRedirect, requireOutclassAccount } from "@/lib/outclass/auth";
import { dueReview, reviewQuestion, reviewReceipt } from "@/lib/outclass/reviews";
import { outclassPath } from "@/lib/outclass/routing";

export async function POST(request: NextRequest, { params }: { params: Promise<{ nodeId: string }> }) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) return new Response(null, { status: 403 });
  const nodeId = z.uuid().safeParse((await params).nodeId).data;
  if (!nodeId) return new Response(null, { status: 400 });

  const { database, learnerId, brandedHost } = await requireOutclassAccount(`/review/${nodeId}`);
  const form = await request.formData().catch(() => null);
  const scheduled = form?.get("scheduled");
  const selection = form?.get("answer");
  if (typeof scheduled !== "string" || typeof selection !== "string" || !/^[0-3]$/.test(selection)
    || !Number.isFinite(Date.parse(scheduled))) return new Response(null, { status: 400 });

  const key = reviewReceipt(nodeId, scheduled);
  const dashboard = outclassPath("/dashboard", brandedHost);
  const redirect = () => outclassAuthRedirect(dashboard + "?" + new URLSearchParams({ progress: key }));
  const existing = await database.from("outclass_progress_events").select("event_key")
    .eq("user_id", learnerId).eq("event_key", key).maybeSingle();
  if (existing.data) return redirect();

  const due = await dueReview(database, learnerId, nodeId);
  const item = await reviewQuestion(nodeId);
  if (due?.next_review_at !== scheduled || !item || item.id !== form?.get("item")) {
    return outclassAuthRedirect(dashboard + "?notice=review-unavailable");
  }

  const passed = Number(selection) === item.correctIndex;
  try {
    await recordOutclassProgress(learnerId, {
      key, kind: "review", context: { expected_review_at: scheduled, passed, explanation: item.explanation },
      results: [{ skill_node_id: nodeId, passed }],
    });
    return redirect();
  } catch {
    return outclassAuthRedirect(dashboard + "?notice=review-unavailable");
  }
}
