import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckShell } from "@/components/CheckShell";
import { PilotLesson } from "@/components/PilotLesson";
import { awaitingReveal, resultDestination } from "@/lib/pilot-diagnostic";
import { lessonView } from "@/lib/pilot-lesson";
import { getPilotOwner } from "@/lib/pilot-owner";
import { readOwnedAttempt } from "@/lib/pilot-storage";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Array offsets and linear equations",
  robots: { index: false, follow: false },
  openGraph: null,
  twitter: null,
};

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const attempt = await readOwnedAttempt(slug, await getPilotOwner());
  if (!attempt?.completed_at) notFound();
  if (awaitingReveal(attempt)) redirect(resultDestination(attempt));

  return (
    <CheckShell page="lesson">
      <Link href={`/r/${attempt.id}`} className="tgl-return">
        ← Back to your skill map
      </Link>
      <PilotLesson id={attempt.id} initial={lessonView(attempt.state.lesson || {}, new Date())} />
    </CheckShell>
  );
}
