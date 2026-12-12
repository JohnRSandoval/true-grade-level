import { notFound, redirect } from "next/navigation";
import { CheckShell } from "@/components/CheckShell";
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
    <CheckShell page="reveal">
      <PilotReveal id={attempt.id} revision={attempt.version} />
    </CheckShell>
  );
}
