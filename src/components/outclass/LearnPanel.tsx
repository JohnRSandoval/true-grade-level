"use client";

import { pathActions, type resumePath } from "@/lib/outclass/path/plan";
import type { learningPlan } from "@/lib/outclass/learning-plan";
import { SkillMissions, missionPath } from "./SkillMissions";
import "./learning-plan.css";
import { ArrowRight, Camera, ChartSpline, CircleCheck, ClipboardCheck, Clock3, Route, RefreshCw, RotateCcw, Zap } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { dashboardLessonPath, type DashboardBridge, type SubjectGrades } from "@/lib/outclass/dashboard";
import type { DailyBridgeProgress } from "@/lib/outclass/daily-goal";
import { durationOptions } from "@/lib/outclass/onboarding";
import type { ProgressPoint } from "@/lib/outclass/progression";
import { outclassPath } from "@/lib/outclass/routing";
import { outclassSubjectTitle, type SubjectOption } from "@/lib/outclass/subjects";
import type { OutclassSubjectId } from "@/lib/outclass/types";
import { DailyGoalRing } from "./DailyGoalRing";
import { ProgressionChart } from "./ProgressionChart";
import { TactileLink } from "./ui/TactileButton";
import { OttoCompanionDrawer } from "./otto/OttoCompanionDrawer";

const lessonMinutes = { visual_bridge: 10, code_sandbox: 12, studio_critique: 14 };

export function LearnPanel({ goal, canReviewWork, plan, name, path, bridges, points, dailyGoal, review, brandedHost, subjects, hasBaseline, grades }: {
  goal?: ReturnType<typeof resumePath>;
  canReviewWork?: boolean;
  plan: ReturnType<typeof learningPlan>;
  name?: string | null;
  grades: SubjectGrades;
  path: DashboardBridge[];
  bridges: DashboardBridge[];
  points: ProgressPoint[] | null;
  dailyGoal: DailyBridgeProgress | null;
  review: { id: string; title: string } | null | undefined;
  brandedHost: boolean;
  subjects: readonly SubjectOption<OutclassSubjectId>[];
  hasBaseline?: boolean;
}) {
  const [filter, setFilter] = useState<OutclassSubjectId | "all">("all");
  const step = goal?.step;
  const bridge = path[0];
  const featuredId = step?.id ?? bridge?.target.id;
  const [limit, setLimit] = useState(3);
  const first = name?.trim().split(/\s+/)[0];
  const greeting = hasBaseline || bridge || step ? "Welcome back" : "Welcome";
  const mission = hasBaseline && !bridge && !step ? plan.missions[0] : undefined;
  const title = bridge?.target.title ?? mission?.target.title ?? (hasBaseline ? "Find your next skill" : "Find your starting point");
  const options = new Map<string, DashboardBridge>();
  for (const candidate of [...path, ...bridges]) {
    if (candidate.target.id !== featuredId && !options.has(candidate.target.id)) options.set(candidate.target.id, candidate);
  }
  const all = [...options.values()];
  const filtered = filter === "all" ? all : all.filter(candidate => candidate.target.subject_id === filter);
  const [subject, setSubject] = useState("");
  const assessmentPath = (duration: number) => outclassPath("/diagnostic?duration=" + duration + (subject ? "&subject=" + subject : ""), brandedHost);
  const map = outclassPath("/dashboard?tab=map", brandedHost);

  return (
    <section className="oc-app-panel oc-learn-panel" aria-labelledby="oc-learn-heading">
      <header className="oc-learn-greeting">
        <h1 id="oc-learn-heading">{first && !first.includes("@") && first.length <= 18 ? greeting + ", " + first + "!" : "Today’s plan"}</h1>
        <OttoCompanionDrawer canReviewWork={canReviewWork} brandedHost={brandedHost} stage="map" title="Your skill map" grades={grades} />
      </header>
      <div className="oc-learn-feature">
        {step && goal ? <section className="oc-learn-hero" aria-labelledby="oc-learn-hero-title"
          data-long={step.title.length > 38 || goal.title.length > 45 || step.shortcut}>
          <div className="oc-hero-subject">{step.shortcut ? "Your path · Starting point" : step.kind === "review" ? "Your path · Review" : "Next on your path"}</div>
          <h2 id="oc-learn-hero-title">{step.title}</h2>
          <p>{goal.title === step.title ? step.reason : <>
            {step.shortcut ? "See where to start with" : step.kind === "review" ? "Keep this skill fresh for" : "Work toward"} <strong>{goal.title}</strong>
          </>}</p>
          <div className="oc-hero-meta">
            <span><Clock3 size={16} aria-hidden="true" /> About {step.minutes} min</span>
            <span><CircleCheck size={16} aria-hidden="true" /> {goal.mastered} of {goal.total} mastered</span>
          </div>
          <TactileLink href={step.href}>
            {step.shortcut ? "Check my starting point" : pathActions[step.kind]} <ArrowRight size={18} aria-hidden="true" />
          </TactileLink>
          {goal.basicsHref && <Link className="oc-inline-link oc-path-basics" href={goal.basicsHref}>Start from basics</Link>}
        </section> : <section className="oc-learn-hero" data-long={title.length > 38 || (bridge?.source.title.length ?? 0) > 45} aria-labelledby="oc-learn-hero-title">
          <div className="oc-hero-subject">{bridge ? "Next lesson · " + outclassSubjectTitle(subjects, bridge.target.subject_id) : mission ? mission.target.strand.title : "Skill assessment"}</div>
          <h2 id="oc-learn-hero-title">{title}</h2>
          <p>{bridge ? <>Build on <strong>{bridge.source.title}</strong></> : mission
            ? (mission.kind === "repair" ? "Work through the steps, then check your understanding." : "Try four questions to sharpen your skill map.") : hasBaseline
            ? "Update your skill map with a fresh assessment to get new lesson recommendations."
            : "Answer a few questions to get lessons that match your skills."}</p>
          <div className="oc-hero-meta">
            <span><Clock3 size={16} aria-hidden="true" /> {bridge ? "About " + lessonMinutes[bridge.widget] : mission ? "About 4" : "About 15"} min</span>
            {!mission && <span><Zap size={16} aria-hidden="true" /> {bridge ? "10+ XP" : "25+ XP"}</span>}
          </div>
          <TactileLink href={bridge ? dashboardLessonPath(bridge, brandedHost) : mission ? missionPath(mission, brandedHost) : outclassPath("/diagnostic", brandedHost)}>
            {bridge ? "Open lesson" : mission ? "Start quest" : "Start assessment"} <ArrowRight size={18} aria-hidden="true" />
          </TactileLink>
        </section>}
        {dailyGoal && <DailyGoalRing progress={dailyGoal} endpoint={outclassPath("/dashboard/daily-goal", brandedHost)} />}
      </div>
      <nav className="oc-study-tools" aria-label="Study tools">
        <Link href={outclassPath("/path", brandedHost)}>
          <Route aria-hidden /><span><strong>{goal?.title ?? "Learning path"}</strong>
          {goal ? (goal.complete ? "Goal reached · Choose another" : goal.mastered + " of " + goal.total + " skills · " + goal.weeklyMinutes + " min/week") : "Set a goal and pace"}</span>
        </Link>
        <Link href={outclassPath("/labs", brandedHost)}>
          <ChartSpline aria-hidden /><span><strong>Math labs</strong>18 hands-on challenges</span>
        </Link>
        {canReviewWork && <Link href={outclassPath("/work-review?mode=lesson", brandedHost)}>
          <Camera aria-hidden /><span><strong>Study from a photo</strong>Build a lesson or check your steps</span>
        </Link>}
        <Link href={outclassPath("/diagnostic", brandedHost)}>
          <ClipboardCheck aria-hidden /><span><strong>Assessment</strong>One subject or all</span>
        </Link>
      </nav>
      {review && <section className="oc-learn-review" aria-labelledby="oc-review-heading">
        <RefreshCw size={22} aria-hidden="true" />
        <div><h2 id="oc-review-heading">2-minute review</h2><p>{review.title}</p></div>
        <TactileLink variant="secondary" href={outclassPath("/review/" + review.id, brandedHost)}>Start review <ArrowRight size={16} aria-hidden="true" /></TactileLink>
      </section>}
      {plan.comebackCount > 0 && <section className="oc-learn-review" aria-labelledby="oc-comeback-heading">
        <RotateCcw size={22} aria-hidden="true" />
        <div><h2 id="oc-comeback-heading">Comeback round</h2>
          <p>Try {plan.comebackCount === 1 ? "a skill" : plan.comebackCount + " skills"} you missed</p></div>
        <TactileLink variant="secondary" href={outclassPath("/learn/comeback", brandedHost)}>Practice <ArrowRight size={16} aria-hidden="true" /></TactileLink>
      </section>}
      {hasBaseline && plan.strands.length > 0 && <SkillMissions plan={plan} brandedHost={brandedHost} />}
      {all.length > 0 && <section className="oc-learn-alternates" aria-labelledby="oc-learn-alternates-heading">
        <h2 id="oc-learn-alternates-heading">Explore lessons</h2>
        <div className="oc-learn-subject-filters" role="group" aria-label="Filter lessons by subject">
          {([{ id: "all", title: "All subjects" }, ...subjects] as const).map(({ id, title }) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => { setFilter(id); setLimit(3); }}>
              {title}
            </button>
          ))}
        </div>
        {filtered.length ? <ul>
          {filtered.slice(0, limit).map(alternate => {
            const subject = alternate.target.subject_id;
            return (
              <li key={alternate.target.id}>
                <Link className="oc-learn-alternate" href={dashboardLessonPath(alternate, brandedHost)}>
                  <span className="oc-alt-art" data-subject={subject}><span className="oc-subject-art" aria-hidden="true" data-subject={subject} /></span>
                  <span className="oc-alt-subject">{outclassSubjectTitle(subjects, subject)}</span>
                  <strong>{alternate.target.title}</strong>
                  <span className="oc-alt-time"><Clock3 size={14} aria-hidden="true" /> {lessonMinutes[alternate.widget]} min</span>
                  <ArrowRight size={19} aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul> : <p role="status" className="oc-learn-filter-empty">No {outclassSubjectTitle(subjects, filter)} lessons are ready yet. <Link href={map}>Find a skill to practice</Link></p>}
        {limit < filtered.length && <button className="oc-inline-link" type="button" onClick={() => setLimit(limit + 6)}>Show more lessons</button>}
      </section>}
      <div className="oc-learn-summary">
        {points && <ProgressionChart points={points} />}
        <section className="oc-plan-assessment">
          <h2>{hasBaseline ? "Update your skill map" : "Choose an assessment"}</h2>
          <p>{hasBaseline ? "Start or resume an assessment to see how your skills have changed." : "Longer assessments cover more skills."} Times are estimates. There’s no time limit.</p>
          <select className="oc-study-scope" aria-label="Choose assessment subject" value={subject} onChange={e => setSubject(e.target.value)}>
            <option value="">All subjects</option>
            {subjects.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
          <div className="oc-mastery-durations">{durationOptions.map(option => <TactileLink key={option.value} variant="secondary"
            href={assessmentPath(option.value)}>{option.value} min</TactileLink>)}</div>
          <Link className="oc-inline-link" href={map}>View skill map <ArrowRight size={16} aria-hidden="true" /></Link>
        </section>
      </div>
      {review === null && step?.kind !== "review" && hasBaseline && <p className="oc-review-caught-up"><CircleCheck size={17} aria-hidden="true" /> You’re caught up on reviews.</p>}
      {review === undefined && <p className="oc-review-unavailable">Reviews are unavailable right now.</p>}
    </section>
  );
}
