import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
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
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
        <Link href={`/r/${attempt.id}`} className="text-sm font-medium text-blue-300 hover:text-blue-200">
          ← Your skill map
        </Link>
        <PilotLesson id={attempt.id} initial={lessonView(attempt.state.lesson || {}, new Date())} />
      </main>
    </div>
  );
}
