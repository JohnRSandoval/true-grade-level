import { ArrowRight } from "lucide-react";
import { formatGradeEquivalent } from "@/lib/outclass/grades";
import { durationOptions, goalOptions, schoolOptions } from "@/lib/outclass/onboarding";
import { outclassPath } from "@/lib/outclass/routing";
import { outclassSubjectTitle, type SubjectOption } from "@/lib/outclass/subjects";
import type { OutclassProfile } from "@/lib/outclass/types";
import { SoundToggle } from "./SoundToggle";
import { TactileButton, TactileLink } from "./ui/TactileButton";

type ProfileSettings = Pick<OutclassProfile, "current_grade" | "school_status" | "primary_goal" | "focus_subjects">;

export function ProfilePanel({ settings, email, brandedHost, averageDays, peakDelta, projection, share, history, accountSecurity, showcase, isChild, subjects }: {
  settings: ProfileSettings | null;
  email: string | null;
  brandedHost: boolean;
  averageDays: number | null;
  peakDelta: { subject: string; delta: number } | null;
  projection: number | null;
  share?: React.ReactNode;
  showcase?: React.ReactNode;
  history?: React.ReactNode;
  accountSecurity?: React.ReactNode;
  isChild?: boolean;
  subjects: readonly SubjectOption[];
}) {
  const school = schoolOptions.find(option => option.value === settings?.school_status);
  const grade = settings?.current_grade;
  const goal = goalOptions.find(option => option.value === settings?.primary_goal);
  const focus = settings?.focus_subjects ?? [];
  const signed = (number: number) => (number > 0 ? "+" : "") + number;

  return (
    <section className="oc-app-panel oc-profile-panel" aria-labelledby="oc-profile-heading">
      <header><h1 id="oc-profile-heading">Profile</h1>{email && <p>{email}</p>}</header>
      {showcase}
      {share}
      <div className="oc-profile-sections">
        <section className="oc-profile-preferences" aria-labelledby="oc-preferences-heading">
          <h2 id="oc-preferences-heading">Learning preferences</h2>
          <dl className="oc-profile-settings">
            <div><dt>School stage</dt><dd>{school?.title ?? "Not set"}</dd></div>
            {typeof grade === "number" && <div><dt>Starting grade</dt><dd className="oc-grade-chip">{formatGradeEquivalent(grade)}</dd></div>}
            {goal && <div><dt>Learning goal</dt><dd>{goal.title}</dd></div>}
            <div><dt>Focus subjects</dt><dd>{focus.length ? focus.map(subject => outclassSubjectTitle(subjects, subject)).join(", ") : "Not set"}</dd></div>
          </dl>
          {!isChild && <TactileLink href={outclassPath("/onboarding", brandedHost)}>Edit preferences <ArrowRight size={17} aria-hidden="true" /></TactileLink>}
        </section>

        <section className="oc-profile-diagnostic" aria-labelledby="oc-profile-diagnostic-heading">
          <h2 id="oc-profile-diagnostic-heading">Assessments</h2>
          <p>Choose an assessment to start or resume. Times are estimates. Take as long as you need.</p>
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
              {peakDelta && <div><dt>Best result vs. starting grade</dt><dd>{signed(peakDelta.delta)} in {outclassSubjectTitle(subjects, peakDelta.subject)}</dd></div>}
              {projection !== null && <div><dt>Estimated weekly change</dt><dd>{signed(projection)} levels</dd></div>}
            </dl>
          </section>
        )}
      </div>
      {history}
      {accountSecurity}
      <div className="oc-profile-account">
        <SoundToggle showLabel />
        {!isChild && <form action={outclassPath("/auth", brandedHost)} method="post">
          <input type="hidden" name="mode" value="logout" />
          <TactileButton variant="secondary" type="submit">Sign out</TactileButton>
        </form>}
      </div>
    </section>
  );
}
