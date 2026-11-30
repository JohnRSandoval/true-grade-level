import { notFound, redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { PilotReveal } from "@/components/PilotReveal";
import { awaitingReveal, resultPath } from "@/lib/pilot-diagnostic";
import { getPilotOwner } from "@/lib/pilot-owner";
import { readOwnedAttempt } from "@/lib/pilot-storage";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Your skill map is ready",
  robots: { index: false, follow: false },
  openGraph: null,
  twitter: null,
};

export default async function RevealPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const attempt = await readOwnedAttempt(slug, await getPilotOwner());
  if (!attempt?.completed_at) notFound();
  if (!awaitingReveal(attempt)) redirect(resultPath(attempt));

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
        <PilotReveal id={attempt.id} revision={attempt.version} />
      </main>
    </div>
  );
}
