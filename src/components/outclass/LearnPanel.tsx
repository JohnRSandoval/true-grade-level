"use client";

import { ArrowRight, BookOpen, Braces, Calculator, CircleCheck, Clock3, FlaskConical, Palette, PenLine, Route, Zap } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { dashboardLessonPath, type DashboardBridge, type SubjectGrades } from "@/lib/outclass/dashboard";
import type { DailyBridgeProgress } from "@/lib/outclass/daily-goal";
import type { ProgressPoint } from "@/lib/outclass/progression";
import { outclassPath } from "@/lib/outclass/routing";
import { outclassSubjectTitle, type SubjectOption } from "@/lib/outclass/subjects";
import type { OutclassSubjectId } from "@/lib/outclass/types";
import { MomentumStats } from "./AppShell";
import { MasteryHexChart } from "./MasteryHexChart";
import { durationOptions } from "@/lib/outclass/onboarding";
import { DailyGoalRing } from "./DailyGoalRing";
import { ProgressionChart } from "./ProgressionChart";
import { TactileLink } from "./ui/TactileButton";

import { mapNudge } from "@/lib/outclass/otto";
import { OttoSpeechBubble } from "./otto/OttoSpeechBubble";
import { OttoCompanionDrawer } from "./otto/OttoCompanionDrawer";

const subjectIcons = { reading: BookOpen, writing: PenLine, math: Calculator, science: FlaskConical, engineering: Braces, arts: Palette };
const lessonMinutes = { visual_bridge: 4, code_sandbox: 5, studio_critique: 6 };

export function LearnPanel({ path, bridges, points, dailyGoal, review, momentum, brandedHost, subjects, hasBaseline, grades, mapSubjects }: {
  grades: SubjectGrades;
  mapSubjects: readonly SubjectOption[];
  path: DashboardBridge[];
  bridges: DashboardBridge[];
  points: ProgressPoint[] | null;
  dailyGoal: DailyBridgeProgress | null;
  review: { id: string; title: string } | null | undefined;
  momentum: { xp: number; streak: number; velocity: number };
  brandedHost: boolean;
  subjects: readonly SubjectOption<OutclassSubjectId>[];
  hasBaseline?: boolean;
}) {
  const [filter, setFilter] = useState<OutclassSubjectId | "all">("all");
  const [bridge, ...upNext] = path;
  const Icon = bridge ? subjectIcons[bridge.target.subject_id] : Route;
  const title = bridge ? bridge.target.title : hasBaseline ? "Explore more of your map" : "Find your starting point";
  const other = bridges.filter(candidate => candidate.target.id !== bridge?.target.id);
  const defaultOptions = new Map<string, DashboardBridge>();
  for (const candidate of [...upNext, ...other]) {
    if (!defaultOptions.has(candidate.target.id)) defaultOptions.set(candidate.target.id, candidate);
  }
  const visible = filter === "all" ? [...defaultOptions.values()].slice(0, 2)
    : bridges.filter(candidate => candidate.target.subject_id === filter).slice(0, 4);

  return (
    <section className="oc-app-panel oc-learn-panel" aria-labelledby="oc-learn-heading">
      <h1 id="oc-learn-heading">Learn</h1>
      <div className="oc-otto-nudge"><OttoSpeechBubble>{mapNudge(grades, mapSubjects)}</OttoSpeechBubble>
        <OttoCompanionDrawer brandedHost={brandedHost} stage="map" title="Your mastery map" grades={grades} />
      </div>
      <div className="oc-learn-feature">
        <section className="oc-learn-hero" aria-labelledby="oc-learn-hero-title">
          <div className="oc-hero-subject">
            <span><Icon size={23} aria-hidden="true" /></span>
            {bridge ? "Your mixed daily path" : "Mastery diagnostic"}
          </div>
          <h2 id="oc-learn-hero-title">{title}</h2>
          <p>{bridge ? <>Build on <strong>{bridge.source.title}</strong></> : hasBaseline
            ? "Try a longer diagnostic to find more skills and your next bridge."
            : "Start with a baseline so Outclass can find your next bridge."}</p>
          <div className="oc-hero-meta">
            {bridge && <span>{outclassSubjectTitle(subjects, bridge.target.subject_id)}</span>}
            <span className="oc-nowrap"><Clock3 size={16} aria-hidden="true" /> {bridge ? "~" + lessonMinutes[bridge.widget] : 15} min</span>
            <span className="oc-nowrap"><Zap size={16} aria-hidden="true" /> {bridge ? "Up to 20 XP" : "25+ XP"}</span>
          </div>
          <TactileLink href={bridge ? dashboardLessonPath(bridge, brandedHost) : outclassPath("/diagnostic?duration=15", brandedHost)}>
            {bridge ? "Start lesson" : "Start diagnostic"} <ArrowRight size={18} aria-hidden="true" />
          </TactileLink>
          {upNext.length > 0 && <p className="oc-hero-up-next">Up next in {upNext.map(next => outclassSubjectTitle(subjects, next.target.subject_id)).join(" and ")}</p>}
        </section>
        {dailyGoal && <DailyGoalRing progress={dailyGoal} endpoint={outclassPath("/dashboard/daily-goal", brandedHost)} />}
      </div>
      <section className="oc-learn-map-preview" aria-label="Mastery constellation and assessments">
        <div><h2>Your mastery constellation</h2><MasteryHexChart grades={grades} subjects={mapSubjects} /></div>
        <div><h3>Start or resume an assessment</h3><p>Choose how long you’d like to spend on your map.</p>
          <div className="oc-mastery-durations">{durationOptions.map(option => <TactileLink key={option.value} variant="secondary"
            href={outclassPath("/diagnostic?duration=" + option.value, brandedHost)}>{option.value} min</TactileLink>)}</div>
        </div>
      </section>
      <div className="oc-learn-momentum"><MomentumStats {...momentum} /></div>
      {points && <ProgressionChart points={points} />}
      {review ? (
        <section className="oc-learn-review" aria-labelledby="oc-review-heading">
          <div><h2 id="oc-review-heading">2-min retention check</h2><p>{review.title}</p></div>
          <TactileLink variant="secondary" href={outclassPath("/review/" + review.id, brandedHost)}>Start review</TactileLink>
        </section>
      ) : review === null ? (
        <p className="oc-review-caught-up"><CircleCheck size={17} aria-hidden="true" /> All reviews caught up</p>
      ) : <p className="oc-review-unavailable">Reviews are unavailable right now.</p>}
      <section className="oc-learn-alternates" aria-labelledby="oc-learn-alternates-heading">
        <h2 id="oc-learn-alternates-heading">Pick your path</h2>
        <div className="oc-learn-subject-filters" role="group" aria-label="Filter lessons by subject">
          {([{ id: "all", title: "All" }, ...subjects] as const).map(({ id, title }) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {title}
            </button>
          ))}
        </div>
        {visible.length ? <ul>
          {visible.map(alternate => {
            const subject = alternate.target.subject_id;
            const SubjectIcon = subjectIcons[subject];
            return (
              <li key={alternate.target.id}>
                <Link className="oc-learn-alternate" href={dashboardLessonPath(alternate, brandedHost)}>
                  <span className="oc-learn-alternate-subject"><SubjectIcon size={17} aria-hidden="true" /> {outclassSubjectTitle(subjects, subject)}</span>
                  <strong>{alternate.target.title}</strong>
                  <span>Build on {alternate.source.title}</span>
                  <span className="oc-learn-alternate-time"><Clock3 size={14} aria-hidden="true" /> ~{lessonMinutes[alternate.widget]} min</span>
                </Link>
              </li>
            );
          })}
        </ul> : <p role="status" className="oc-learn-filter-empty">No {filter === "all" ? "other" : outclassSubjectTitle(subjects, filter)} bridges ready. Explore skills in your <Link href={outclassPath("/dashboard?tab=map", brandedHost)}>Map</Link>.</p>}
      </section>
    </section>
  );
}
