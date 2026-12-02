import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { OutclassCard } from "@/components/outclass/ui/OutclassCard";
import { TactileButton } from "@/components/outclass/ui/TactileButton";
import { requireOutclassAccount } from "@/lib/outclass/auth";
import { sealOutclassSelection } from "@/lib/outclass/item-selection";
import { dueReview, reviewQuestion, reviewReceipt } from "@/lib/outclass/reviews";
import { outclassPath } from "@/lib/outclass/routing";

export const metadata: Metadata = { title: "Retention check", robots: { index: false, follow: false } };

export default async function RetentionReview({ params }: { params: Promise<{ nodeId: string }> }) {
  const nodeId = z.uuid().safeParse((await params).nodeId).data;
  if (!nodeId) notFound();

  const { database, learnerId, brandedHost } = await requireOutclassAccount(`/review/${nodeId}`);
  const review = await dueReview(database, learnerId, nodeId);
  const item = review ? await reviewQuestion(nodeId) : null;
  const selection = review?.next_review_at && item
    ? sealOutclassSelection(learnerId, reviewReceipt(nodeId, review.next_review_at), [item.id])
    : null;
  const dashboard = outclassPath("/dashboard", brandedHost);

  return (
    <main className="oc-account">
      <OutclassCard className="oc-account-card">
        <h1>2-Min Retention Check</h1>
        {review?.next_review_at && item && selection ? (
          <>
            <p>{review.outclass_skill_nodes?.title}</p>
            <form className="oc-review-form" action={outclassPath(`/review/${nodeId}/complete`, brandedHost)} method="post">
              <input type="hidden" name="item" value={item.id} />
              <input type="hidden" name="selection" value={selection} />
              <input type="hidden" name="scheduled" value={review.next_review_at} />
              <fieldset>
                <legend>{item.prompt}</legend>
                {item.options.map((option, index) => <label key={option}>
                  <input type="radio" name="answer" value={index} required />{option}
                </label>)}
              </fieldset>
              <TactileButton type="submit">Check my answer</TactileButton>
            </form>
          </>
        ) : <p>This review is unavailable or has already been completed.</p>}
        <Link className="oc-inline-link" href={dashboard}>Back to your dashboard</Link>
      </OutclassCard>
    </main>
  );
}
