import { z } from "zod";
import { getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { sealOutclassSelection } from "@/lib/outclass/item-selection";
import { dueReview, reviewQuestion, reviewReceipt } from "@/lib/outclass/reviews";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
  const session = await getOutclassSession(await getOutclassHost());
  if (session.status !== "verified") return reply({ error: "Could not open this account." }, session.status === "signed-out" ? 401 : 503);
  if (!session.learnerId) return reply({ error: "Open a learner profile to review." }, 403);
  const id = z.uuid().safeParse(new URL(request.url).searchParams.get("id")).data;
  if (!id) return reply({ error: "Unknown skill." }, 400);
  try {
    const due = await dueReview(session.database, session.learnerId, id);
    if (!due?.next_review_at) return reply({ error: "This review is no longer due." }, 410);
    const receipt = reviewReceipt(id, due.next_review_at);
    const question = await reviewQuestion(id, { learner: session.learnerId, receipt });
    const selection = question && sealOutclassSelection(session.learnerId, receipt, ["review-v2", question.id]);
    if (!question || !selection) return reply({ error: "This review is temporarily unavailable." }, 503);
    return reply({ item: question.id, prompt: question.prompt, options: question.options, scheduled: due.next_review_at, selection });
  } catch {
    return reply({ error: "This review could not be loaded." }, 503);
  }
}
