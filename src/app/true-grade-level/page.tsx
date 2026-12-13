import Link from "next/link";
import { ArrowRight, Clock3 } from "lucide-react";
import { LandingPreview, type PreviewProfile } from "@/components/LandingPreview";
import { CheckShell } from "@/components/CheckShell";
import { EmailLinkRedirect } from "@/components/outclass/EmailLinkRedirect";
import { StartForm } from "@/components/StartForm";
import { getOutclassAdminCredentials } from "@/lib/outclass/admin";
import { safeAcquisitionLabel } from "@/lib/outclass/attribution";
import { freeCheckPath, trueGradeLevelUrl } from "@/lib/outclass/marketing";
import { getOutclassSubjects } from "@/lib/outclass/subject-store";
import { assessmentSubjects } from "@/lib/outclass/subjects";
import { DOMAIN_ORDER } from "@/lib/domains";
import { getPilotOwner } from "@/lib/pilot-owner";
import { readLatestCompletedAttempt } from "@/lib/pilot-storage";
import { getDemoProfiles } from "@/lib/storage";
import { getPublicCheckResult } from "@/lib/sprint/result-store";
import { readLatestCompletedSprint } from "@/lib/sprint/store";

export const dynamic = "force-dynamic";

export const metadata = {
  title: { absolute: "Free Grade Level Test by Subject | True Grade Level by Outclass" },
  description: "Take a free adaptive skill check and see your estimated grade level in each subject. Get a skill map and ideas for what to practice next. No signup required.",
  alternates: { canonical: trueGradeLevelUrl() },
};

const exampleSubjects = [
  { id: "math", title: "Math" }, { id: "engineering", title: "Systems & CS" },
  { id: "reading", title: "Verbal reasoning" }, { id: "science", title: "Science" },
];

function exampleProfiles(): [PreviewProfile, PreviewProfile] {
  const { maya, dev } = getDemoProfiles();
  function profile(name: string, demo: typeof maya): PreviewProfile {
    const scores = Object.fromEntries(DOMAIN_ORDER.map((domain) => {
      const score = demo.domainScores[domain];
      return [domain, { score: score.score, caption: score.gradeEquivalent }];
    })) as PreviewProfile["scores"];
    return { name, scores };
  }
  return [profile("Maya", maya), profile("Dev", dev)];
}

export default async function TrueGradeLevelPage({
  searchParams,
}: {
  searchParams: Promise<{ challenge?: string; from?: string; ref?: string }>;
}) {
  const { challenge, from, ref } = await searchParams;
  const owner = await getPilotOwner();
  const [challenger, latest, sprint, subjects] = await Promise.all([
    typeof challenge === "string" ? getPublicCheckResult(challenge) : null,
    readLatestCompletedAttempt(owner),
    readLatestCompletedSprint(owner),
    getOutclassAdminCredentials() ? getOutclassSubjects().then(assessmentSubjects) : exampleSubjects,
  ]);
  const latestSprint = sprint?.completed_at && (!latest?.completed_at || Date.parse(sprint.completed_at) >= Date.parse(latest.completed_at));
  const latestId = latestSprint ? sprint.id : latest?.id;
  const openedLesson = !latestSprint && Boolean(latest?.state.lessonOpenedAt);

  const referral = from === "outclass" ? safeAcquisitionLabel(ref) ?? "true-grade-check" : undefined;
  const checkHref = freeCheckPath(challenger?.map.token, referral);
  return (
    <CheckShell page="home" challengeToken={challenger?.map.token} referral={referral}>
      <EmailLinkRedirect />
      <section className="tgl-hero" aria-labelledby="check-title">
        <div className="tgl-width">
          <div className="tgl-hero-copy">
            <p className="tgl-eyebrow"><Clock3 size={19} aria-hidden="true" />Adaptive skill check · No time limit</p>
            <h1 id="check-title">{challenger ? <>Compare maps<br /><em>with a friend.</em></> : <>Find your level<br /><em>in each subject.</em></>}</h1>
            <p className="tgl-lede">{challenger
              ? "Answer a few questions to see how your strengths line up. You’ll see both sets of results on one chart."
              : "Answer a few questions that adapt as you go. See your estimated grade levels and what to practice next."}</p>
            <StartForm href={checkHref} challenge={Boolean(challenger)} />
            {latestId && <Link className="tgl-return" href={`/r/${latestId}${openedLesson ? "/lesson" : ""}`}>
              {openedLesson ? "Return to your lesson" : "Open your last skill map"} <ArrowRight size={16} aria-hidden="true" />
            </Link>}
          </div>
        </div>
      </section>

      <div className="tgl-width">
        {subjects.length > 0 && <ul aria-label="Subjects in the check" className="tgl-subjects">
          {subjects.map(subject => <li key={subject.id}><span className="oc-subject-art" data-subject={subject.id} aria-hidden="true" />{subject.title}</li>)}
        </ul>}
        <section id="how-it-works" aria-labelledby="process-title" className="tgl-process">
          <div>
            <h2 id="process-title">How it works</h2>
            <ol>
              <li><h3>Answer at your own pace</h3><p>The clock shows how long you’ve spent. Questions get easier or harder based on your answers.</p></li>
              <li><h3>Read your skill map</h3><p>Points farther from the center show a higher estimated level. Use the map as a starting point for practice.</p></li>
              <li><h3>Choose what to practice</h3><p>Review the skills you tried. Save your map in Outclass to start a lesson that builds on what you know.</p></li>
            </ol>
            <Link className="tgl-return" href={checkHref}>Take the check <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
          <LandingPreview profiles={exampleProfiles()} />
        </section>
      </div>
      <section className="tgl-finish">
        <h2>What’s your strongest subject?</h2>
        <p>Get a free skill map and see what to practice next.</p>
        <Link className="oc-button oc-button--primary" href={checkHref}>
          {challenger ? "Join challenge" : "Start free check"} <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </section>
    </CheckShell>
  );
}
