import { latestMeasuredMap } from "@/lib/outclass/latest-map";
import { learnerSkillStates } from "@/lib/outclass/skill-evidence";
import { ArrowRight, LogOut, ShieldCheck } from "lucide-react";
import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { GuardianChildForm } from "@/components/outclass/GuardianChildForm";
import { GuardianPin } from "@/components/outclass/GuardianPin";
import { DeleteAccount } from "@/components/outclass/profile/DeleteAccount";
import { OttoSpeechBubble } from "@/components/outclass/otto/OttoSpeechBubble";
import { GuardianSessionGuard } from "@/components/outclass/GuardianSessionGuard";
import { MasteryHexChart } from "@/components/outclass/MasteryHexChart";
import { DiagnosticHistory } from "@/components/outclass/profile/DiagnosticHistory";
import { OutclassCard } from "@/components/outclass/ui/OutclassCard";
import { TactileButton } from "@/components/outclass/ui/TactileButton";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { dashboardGrades, graphForLearner } from "@/lib/outclass/dashboard";
import { guardianOnboardingDestination, maxManagedLearners } from "@/lib/outclass/family-forms";
import { formatGradeEquivalent } from "@/lib/outclass/grades";
import { prerequisiteMastery } from "@/lib/outclass/mastery-graph";
import { activeStreak, rollingMastery } from "@/lib/outclass/progress-metrics";
import { outclassLoginPath, outclassPath } from "@/lib/outclass/routing";
import { getOutclassSubjects } from "@/lib/outclass/subject-store";
import { assessmentSubjects, outclassSubjectTitle, type SubjectOption } from "@/lib/outclass/subjects";
import type { OutclassChildProfile } from "@/lib/outclass/types";
import "./guardian.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Guardian dashboard", robots: { index: false, follow: false } };

const notices: Record<string, string> = {
  saved: "Learner profile saved.",
  missing: "That learner profile isn’t available.",
  failed: "We couldn’t complete that request. Please try again.",
  locked: "Unlock the guardian dashboard to continue.",
  limit: "Each guardian account can manage up to three learners.",
  invalid_profile: "Check the learner’s profile fields and confirm permission before saving.",
  consent_unavailable: "Verified enrollment for younger learners is currently unavailable.",
  pin_wrong: "That PIN didn’t match. Try again.",
  rate_limited: "Too many PIN attempts. Try again in 10 minutes.",
};

function ChildAvatar({ child }: { child: OutclassChildProfile }) {
  return <span className="oc-family-avatar" data-color={child.avatar_color} aria-hidden="true">
    {Array.from(child.display_name)[0]?.toLocaleUpperCase()}
  </span>;
}

async function ChildInsights({ child, brandedHost, subjects }: {
  child: OutclassChildProfile; brandedHost: boolean; subjects: readonly SubjectOption[];
}) {
  const db = createOutclassAdminClient();
  if (!db) return <p role="alert">Learner progress is temporarily unavailable.</p>;
  const now = Date.now();
  const [profile, catalog, skills, diagnostic, events] = await Promise.all([
    db.from("outclass_profiles").select("last_active_date").eq("user_id", child.id).maybeSingle(),
    db.from("outclass_skill_nodes").select("*").order("grade_equivalent").order("slug"),
    learnerSkillStates(db, child.id),
    db.from("outclass_diagnostic_sessions").select("completed_at,subject_scores_json").eq("user_id", child.id)
      .eq("status", "completed").neq("duration_minutes", 3).order("completed_at", { ascending: false }).limit(1).maybeSingle(),
    db.from("outclass_progress_events").select("upgraded_skills,observed_mastery_seconds").eq("user_id", child.id)
      .gte("occurred_at", new Date(now - 7 * 86_400_000).toISOString()),
  ]);
  if (profile.error || catalog.error || skills.error || diagnostic.error || events.error) {
    return <p role="alert">Learner progress is temporarily unavailable.</p>;
  }

  const nodes = graphForLearner(catalog.data, skills.data);
  const grades = dashboardGrades(nodes, await latestMeasuredMap(db, child.id, diagnostic.data ?? undefined), subjects);
  const evidence = prerequisiteMastery(nodes);
  const verified = nodes.filter(node => node.status === "mastered");
  const gaps = nodes.filter(node => node.status === "gap");
  const inferred = Array.from(evidence.values()).filter(item => item.status === "inferred_mastered").length;
  const streak = activeStreak(child.streak_days, profile.data?.last_active_date ?? null, now);
  const { upgraded } = rollingMastery(events.data);
  const history = outclassPath("/guardian/history", brandedHost) + "?" + new URLSearchParams({ child: child.id });

  return <>
    <div className="oc-family-progress">
      <section aria-labelledby="guardian-mastery-heading">
        <h2 id="guardian-mastery-heading">Subject levels</h2>
        <MasteryHexChart grades={grades} subjects={subjects} />
      </section>
      <dl className="oc-family-stats">
        <div><dt>Skills improved</dt><dd>{upgraded} in the last 7 days</dd></div>
        <div><dt>Current streak</dt><dd>{streak} {streak === 1 ? "day" : "days"}</dd></div>
        <div><dt>Verified skills</dt><dd>{verified.length}</dd></div>
        <div><dt>Skills to practice</dt><dd>{gaps.length}</dd></div>
        <div><dt>Likely mastered</dt><dd>{inferred}</dd></div>
        <div><dt>Experience</dt><dd>{child.xp.toLocaleString("en-US")} XP</dd></div>
      </dl>
    </div>
    {(verified.length > 0 || gaps.length > 0) && <details className="oc-family-evidence">
      <summary>What’s mastered and what to practice</summary>
      <div className="oc-family-evidence-grid">{subjects.map(({ id: subject, title }) => {
        const known = verified.filter(node => node.subject_id === subject);
        const practice = gaps.filter(node => node.subject_id === subject);
        if (!known.length && !practice.length) return null;
        return <section key={subject}>
          <h3>{title}</h3>
          {known.length > 0 && <div><strong>Verified</strong><ul>{known.map(node => <li key={node.id}>{node.title}</li>)}</ul></div>}
          {practice.length > 0 && <div><strong>Skills to practice</strong><ul>{practice.map(node => <li key={node.id}>{node.title}</li>)}</ul></div>}
        </section>;
      })}</div>
    </details>}
    <DiagnosticHistory brandedHost={brandedHost} currentGrades={grades} endpoint={history} subjects={subjects} guardian />
  </>;
}

export default async function GuardianDashboard({ searchParams }: { searchParams: Promise<{ child?: string; notice?: string }> }) {
  const brandedHost = await getOutclassHost();
  const [viewer, params] = await Promise.all([getOutclassSession(brandedHost), searchParams]);
  if (viewer.status === "signed-out") redirect(outclassLoginPath(brandedHost, "/guardian"));
  if (viewer.status === "unavailable") return <main className="oc-family oc-family-unlock">
    <OutclassCard><h1>Guardian dashboard</h1><p>Guardian accounts are temporarily unavailable. Try again in a moment.</p></OutclassCard>
  </main>;
  if (viewer.mode === "learner") redirect(outclassPath(viewer.learnerId ? "/dashboard" : guardianOnboardingDestination, brandedHost));

  const action = outclassPath("/guardian/manage", brandedHost);
  const message = typeof params.notice === "string" && Object.hasOwn(notices, params.notice) ? notices[params.notice] : null;
  if (viewer.mode === "child") return <main className="oc-family oc-family-unlock">
    <OutclassCard>
      <ShieldCheck size={36} aria-hidden="true" />
      <h1>Unlock guardian dashboard</h1>
      <p>Enter the guardian PIN to leave child mode.</p>
      {message && <p role="alert">{message}</p>}
      <form action={action} method="post" className="oc-family-form">
        <input type="hidden" name="action" value="unlock" />
        <GuardianPin />
        <TactileButton type="submit">Unlock</TactileButton>
      </form>
      <a className="oc-inline-link" href={outclassPath("/dashboard", brandedHost)}>Back to child mode</a>
    </OutclassCard>
  </main>;

  const [children, subjects] = await Promise.all([
    viewer.supabase.from("outclass_child_profiles").select("*")
      .eq("guardian_user_id", viewer.accountId).order("created_at").order("id"),
    getOutclassSubjects(),
  ]);
  const assessed = assessmentSubjects(subjects);
  const profiles = children.data ?? [];
  const selectedId = z.uuid().safeParse(params.child).data;
  const child = selectedId ? profiles.find(profile => profile.id === selectedId) : profiles[0];
  if (params.child && (!selectedId || !child) && !children.error) notFound();
  const base = outclassPath("/guardian", brandedHost);

  return <main className="oc-family" id="outclass-guardian-dashboard">
    <GuardianSessionGuard />
    <header className="oc-family-header">
      <div><h1>Guardian dashboard</h1></div>
      <form method="post" action={outclassPath("/auth", brandedHost)}>
        <input type="hidden" name="mode" value="logout" />
        <TactileButton type="submit" variant="secondary"><LogOut size={16} aria-hidden="true" /> Sign out</TactileButton>
      </form>
    </header>
    {message && <p className="oc-family-notice" role="status">{message}</p>}
    {children.error ? <p role="alert">Learner profiles couldn’t load. Please refresh.</p> : <>
      {child && <OttoSpeechBubble mood="welcome">Here’s how {child.display_name} is doing. Switch to child mode when it’s time to practice.</OttoSpeechBubble>}
      <nav className="oc-family-profiles" aria-label="Learner profiles">
        {profiles.map(profile => <a className="oc-family-profile-tab" key={profile.id}
          href={base + "?" + new URLSearchParams({ child: profile.id })} aria-current={profile.id === child?.id ? "page" : undefined}>
          <ChildAvatar child={profile} />
          <span><strong>{profile.display_name}</strong><small>{formatGradeEquivalent(profile.current_grade)}</small></span>
        </a>)}
        {profiles.length < maxManagedLearners && <GuardianChildForm action={action} draftId={randomUUID()} subjects={assessed} />}
      </nav>
      {child ? <OutclassCard className="oc-family-insights">
        <header>
          <div className="oc-family-name"><ChildAvatar child={child} />
            <div><h2>{child.display_name}</h2><p>{formatGradeEquivalent(child.current_grade)} · {child.focus_subjects.map(subject => outclassSubjectTitle(subjects, subject)).join(", ")}</p></div>
          </div>
          <div className="oc-family-actions">
            <GuardianChildForm key={child.id} action={action} profile={child} subjects={assessed} />
            <form method="post" action={action}>
              <input type="hidden" name="action" value="switch" /><input type="hidden" name="childId" value={child.id} />
              <TactileButton type="submit">Switch to child mode <ArrowRight size={16} aria-hidden="true" /></TactileButton>
            </form>
          </div>
        </header>
        <ChildInsights child={child} brandedHost={brandedHost} subjects={subjects} />
      </OutclassCard> : <OutclassCard className="oc-family-empty">
        <h2>Add your first learner</h2><OttoSpeechBubble mood="welcome">Choose a nickname, grade and focus subjects. I’ll help each learner build their own map.</OttoSpeechBubble>
      </OutclassCard>}
    </>}
    <DeleteAccount brandedHost={brandedHost} />
  </main>;
}
