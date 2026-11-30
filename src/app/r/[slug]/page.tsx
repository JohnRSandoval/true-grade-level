import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { ResultDashboard } from "@/components/ResultDashboard";
import { compareProfiles, getGradeDeltaBadge } from "@/lib/irt";
import { DOMAIN_META } from "@/lib/questions";
import { getDiagnosticSessionBySlug } from "@/lib/storage";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ vs?: string; reveal?: string }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { vs } = await searchParams;

  const primary = await getDiagnosticSessionBySlug(slug);
  if (!primary) {
    return {
      title: "Profile Not Found",
    };
  }

  const secondary = vs ? await getDiagnosticSessionBySlug(vs) : null;
  const validSecondary =
    secondary && secondary.slug !== primary.slug ? secondary : null;

  const ogPath = validSecondary
    ? `/api/og?slug=${encodeURIComponent(primary.slug)}&vs=${encodeURIComponent(validSecondary.slug)}`
    : `/api/og?slug=${encodeURIComponent(primary.slug)}`;

  if (validSecondary) {
    const cmp = compareProfiles(primary, validSecondary);
    const firstA = primary.displayName.split(" ")[0] || primary.displayName;
    const firstB =
      validSecondary.displayName.split(" ")[0] || validSecondary.displayName;
    const deltaA = cmp.axisDeltas.find((d) => d.domain === cmp.aTeachesB);
    const deltaB = cmp.axisDeltas.find((d) => d.domain === cmp.bTeachesA);

    const title = `${firstA} vs. ${firstB}: Who's Further Ahead?`;
    const description =
      deltaA && deltaB
        ? `${firstA} leads ${DOMAIN_META[deltaA.domain].shortLabel} (+${Math.max(1, deltaA.delta)}) · ${firstB} leads ${DOMAIN_META[deltaB.domain].shortLabel} (+${Math.max(1, -deltaB.delta)}). Tap to overlay your True Grade Level.`
        : `Compare ${firstA} and ${firstB}'s True Grade Level — tap to overlay yours.`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        images: [{ url: ogPath, width: 1200, height: 630, alt: title }],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [ogPath],
      },
    };
  }

  const deltaBadge = getGradeDeltaBadge(primary);
  const title = `${primary.archetype.title} · ${deltaBadge}`;
  const description = `${primary.displayName}'s 3-minute True Grade Level map — tap to overlay yours.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: ogPath, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogPath],
    },
  };
}

export default async function ResultPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { vs } = await searchParams;

  const primary = await getDiagnosticSessionBySlug(slug);
  if (!primary) {
    notFound();
  }

  const secondaryRaw = vs ? await getDiagnosticSessionBySlug(vs) : null;
  const secondary =
    secondaryRaw && secondaryRaw.slug !== primary.slug ? secondaryRaw : null;

  return (
    <div className="min-h-screen">
      <Navbar active="result" />

      <main className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6 sm:pt-12">
        <ResultDashboard primary={primary} secondary={secondary} animateReveal />

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-6 text-xs text-slate-400">
          <span>
            {primary.responses.length < 48
              ? `Ready to map all 48 sub-skills? Skip your first ${primary.responses.length} answers and finish the rest.`
              : "All 48 sub-skills mapped across Middle School through College."}
          </span>
          <div className="flex items-center gap-4">
            {primary.responses.length < 48 ? (
              <Link
                href={`/diagnostic?mode=deep&resume=${encodeURIComponent(primary.slug)}`}
                className="font-semibold text-blue-300 hover:text-blue-200"
              >
                Continue 9-Min Deep Dive →
              </Link>
            ) : null}
            <Link
              href="/diagnostic"
              className="font-semibold text-slate-300 hover:text-white"
            >
              Retake 3-Min Check →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
