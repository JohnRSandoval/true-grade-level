import { ArrowRight, BookOpen, Braces, Calculator, CircleCheck, Clock3, FlaskConical, Palette, PenLine, Route, Zap } from "lucide-react";
import { dashboardLessonPath, type DashboardBridge } from "@/lib/outclass/dashboard";
import { formatGradeEquivalent } from "@/lib/outclass/grades";
import { durationOptions, goalOptions, schoolOptions, subjectLabels } from "@/lib/outclass/onboarding";
import { outclassPath } from "@/lib/outclass/routing";
import type { OutclassProfile } from "@/lib/outclass/types";
import { MomentumStats } from "./AppShell";
import { SoundToggle } from "./SoundToggle";
import { TactileButton, TactileLink } from "./ui/TactileButton";

const subjectIcons = { reading: BookOpen, writing: PenLine, math: Calculator, science: FlaskConical, engineering: Braces, arts: Palette };
const lessonMinutes = { visual_bridge: 4, code_sandbox: 5, studio_critique: 6 };

export function LearnPanel({ bridge, review, momentum, brandedHost }: {
  bridge?: DashboardBridge;
  review: { id: string; title: string } | null | undefined;
  momentum: { xp: number; streak: number; velocity: number };
  brandedHost: boolean;
}) {
  const Icon = bridge ? subjectIcons[bridge.target.subject_id] : Route;
  const title = bridge ? bridge.target.title : "Find your starting point";
  return (
    <section className="oc-app-panel oc-learn-panel" aria-labelledby="oc-learn-heading">
      <h1 id="oc-learn-heading">Learn</h1>
      <section className="oc-learn-hero" aria-labelledby="oc-learn-hero-title">
        <div className="oc-hero-subject">
          <span><Icon size={23} aria-hidden="true" /></span>
          {bridge ? subjectLabels[bridge.target.subject_id] + " bridge" : "Mastery diagnostic"}
        </div>
        <h2 id="oc-learn-hero-title">{title}</h2>
        <p>{bridge ? <>Build on <strong>{bridge.source.title}</strong></> : "Get a baseline in all six subjects so Outclass can find your next bridge."}</p>
        <div className="oc-hero-meta">
          <span className="oc-nowrap"><Clock3 size={16} aria-hidden="true" /> {bridge ? "~" + lessonMinutes[bridge.widget] : 15} min</span>
          <span className="oc-nowrap"><Zap size={16} aria-hidden="true" /> {bridge ? "Up to 20 XP" : "25+ XP"}</span>
        </div>
        <TactileLink href={bridge ? dashboardLessonPath(bridge, brandedHost) : outclassPath("/diagnostic?duration=15", brandedHost)}>
          {bridge ? "Start lesson" : "Start diagnostic"} <ArrowRight size={18} aria-hidden="true" />
        </TactileLink>
      </section>
      <div className="oc-learn-momentum"><MomentumStats {...momentum} /></div>
      {review ? (
        <section className="oc-learn-review" aria-labelledby="oc-review-heading">
          <div><h2 id="oc-review-heading">2-min retention check</h2><p>{review.title}</p></div>
          <TactileLink variant="secondary" href={outclassPath("/review/" + review.id, brandedHost)}>Start review</TactileLink>
        </section>
      ) : review === null ? (
        <p className="oc-review-caught-up"><CircleCheck size={17} aria-hidden="true" /> All reviews caught up</p>
      ) : <p className="oc-review-unavailable">Reviews are unavailable right now.</p>}
    </section>
  );
}

type ProfileSettings = Pick<OutclassProfile, "current_grade" | "school_status" | "primary_goal" | "focus_subjects">;

export function ProfilePanel({ settings, email, brandedHost, averageDays, peakDelta, projection }: {
  settings: ProfileSettings | null;
  email: string | null;
  brandedHost: boolean;
  averageDays: number | null;
  peakDelta: { subject: keyof typeof subjectLabels; delta: number } | null;
  projection: number | null;
}) {
  const school = schoolOptions.find(option => option.value === settings?.school_status);
  const grade = settings?.current_grade;
  const goal = goalOptions.find(option => option.value === settings?.primary_goal);
  const focus = settings?.focus_subjects ?? [];
  const signed = (number: number) => (number > 0 ? "+" : "") + number;

  return (
    <section className="oc-app-panel oc-profile-panel" aria-labelledby="oc-profile-heading">
      <header><h1 id="oc-profile-heading">Profile</h1>{email && <p>{email}</p>}</header>
      <div className="oc-profile-sections">
        <section className="oc-profile-preferences" aria-labelledby="oc-preferences-heading">
          <h2 id="oc-preferences-heading">Learning preferences</h2>
          <dl className="oc-profile-settings">
            <div><dt>School stage</dt><dd>{school?.title ?? "Not set"}</dd></div>
            {typeof grade === "number" && <div><dt>Starting grade</dt><dd className="oc-grade-chip">{formatGradeEquivalent(grade)}</dd></div>}
            {goal && <div><dt>Learning goal</dt><dd>{goal.title}</dd></div>}
            <div><dt>Focus subjects</dt><dd>{focus.length ? focus.map(subject => subjectLabels[subject]).join(", ") : "Not set"}</dd></div>
          </dl>
          <TactileLink href={outclassPath("/onboarding", brandedHost)}>Edit preferences <ArrowRight size={17} aria-hidden="true" /></TactileLink>
        </section>

        <section className="oc-profile-diagnostic" aria-labelledby="oc-profile-diagnostic-heading">
          <h2 id="oc-profile-diagnostic-heading">Diagnostics</h2>
          <div className="oc-mastery-durations">
            {durationOptions.map(option => (
              <TactileLink key={option.value} variant="secondary"
                href={outclassPath("/diagnostic?duration=" + option.value, brandedHost)}>
                <strong className="oc-nowrap">{option.value} min</strong><span>{option.title}</span>
              </TactileLink>
            ))}
          </div>
        </section>

        {(averageDays !== null || peakDelta || projection !== null) && (
          <section className="oc-profile-pace" aria-labelledby="oc-profile-pace-heading">
            <h2 id="oc-profile-pace-heading">Learning pace</h2>
            <dl className="oc-profile-settings">
              {averageDays !== null && <div><dt>Average time to mastery</dt><dd>{averageDays < 1 ? "Under a day" : averageDays.toFixed(1) + " days"}</dd></div>}
              {peakDelta && <div><dt>Peak grade delta</dt><dd>{signed(peakDelta.delta)} in {subjectLabels[peakDelta.subject]}</dd></div>}
              {projection !== null && <div><dt>Projected grade gain</dt><dd>{signed(projection)} levels per week</dd></div>}
            </dl>
          </section>
        )}
      </div>
      <div className="oc-profile-account">
        <SoundToggle showLabel />
        <form action={outclassPath("/auth", brandedHost)} method="post">
          <input type="hidden" name="mode" value="logout" />
          <TactileButton variant="secondary" type="submit">Sign out</TactileButton>
        </form>
      </div>
    </section>
  );
}
