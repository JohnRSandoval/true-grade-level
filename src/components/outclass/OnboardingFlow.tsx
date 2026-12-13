"use client";

import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { track } from "@/lib/outclass/analytics";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  durationOptions, emptyDraft, goalOptions, importSlugSchema, needsGuardian, savedOnboardingSchema,
  outclassDraftKey, schoolOptions, subjectChoicesSchema, withOnboardingPreset,
  type OnboardingDraft, type OnboardingPreset,
} from "@/lib/outclass/onboarding";
import { outclassLoginPath, outclassPath } from "@/lib/outclass/routing";
import { FIRST_COLLEGE_GRADE, formatGradeEquivalent } from "@/lib/outclass/grades";
import { playOutclassSound } from "@/lib/outclass/sound";
import { OutclassCard } from "./ui/OutclassCard";
import { ProgressBar } from "./ui/ProgressBar";
import { TactileButton } from "./ui/TactileButton";
import { outclassSpring } from "./ui/motion";
import { AcquisitionInput, CaptureAcquisition } from "./marketing/Acquisition";
import { AppleAccountButton } from "./AppleAccountButton";
import { GuardianOnboarding } from "./GuardianOnboarding";
import { SignupLegalNotice } from "./marketing/SignupLegalNotice";
import type { SubjectOption } from "@/lib/outclass/subjects";
import type { OutclassSubjectId } from "@/lib/outclass/types";

import { OttoSpeechBubble } from "./otto/OttoSpeechBubble";
import { guardianOnboardingDestination } from "@/lib/outclass/family-forms";

const titles = ["Where are you right now?", "What’s your main goal?", "Which subjects matter most?", "Set your baseline"] as const;

const notices: Record<string, string> = {
  confirm: "Check your email for a confirmation link. Open it in this browser to resume your choices.",
  guardian_sent: "Check the guardian’s inbox for an approval link.",
  guardian_failed: "We couldn’t send the parent link. Check the address and try again.",
  guardian_required: "A parent or guardian must approve this setup.",
  guardian_different_email: "Enter an address that belongs to your parent or guardian.",
  guardian_rate_limited: "An approval link was requested recently. Check the inbox or try again later.",
  guardian_approved: "Guardian approval recorded. You can now finish setting up the learner’s skill map.",
  guardian_unavailable: "Verified parent or guardian enrollment is currently unavailable.",
  email_unavailable: "Email signup is currently unavailable. Existing accounts can still sign in.",
  credentials: "Check the email address and password.",
  password: "Choose a password with at least 8 characters.",
  signup: "We couldn’t create the account. Check the details and try again.",
  google: "We couldn’t start Google sign-in. Try again or use an email address.",
  callback: "The sign-in link couldn’t be verified. Request a fresh link from this browser.",
  invalid_profile: "Review your choices, then try saving again.",
  profile_config: "Profile setup requires a configured Supabase project.",
  profile_failed: "We couldn’t save your choices. Please try again.",
  pin_invalid: "Enter the same four digits in both PIN fields.",
  adult_required: "Confirm that you’re an adult setting up the account for learners in your care.",
  guardian_account_failed: "We couldn’t set up a guardian account. Confirm your email and use an account that hasn’t finished learner setup.",
  family_unavailable: "Account setup couldn’t load. Please try again.",
  import_unavailable: "That skill map couldn’t be opened. Use a valid share link or continue without importing.",
  sprint_unavailable: "We couldn’t reopen this sprint result. Use the browser where you took the check.",
  config: "Signup and sign-in are currently unavailable.",
};

function Choice({
  checked, children, onSelect, disabled,
}: { checked: boolean; children: ReactNode; onSelect: () => void; disabled?: boolean }) {
  return (
    <button
      type="button" className="oc-choice" aria-pressed={checked} disabled={disabled}
      onClick={() => { void playOutclassSound("tap"); onSelect(); }}
    >
      {children}
    </button>
  );
}

function schoolStageComplete(draft: OnboardingDraft) {
  const school = schoolOptions.find(option => option.value === draft.schoolStatus);
  return !!school && (school.grades.length === 0 || draft.currentGrade !== null)
    && (needsGuardian(school.value, null) || draft.age !== null);
}

function restoreDraft() {
  try {
    const raw = localStorage.getItem(outclassDraftKey);
    const saved = raw ? savedOnboardingSchema.safeParse(JSON.parse(raw)).data : undefined;
    return saved && saved.expiresAt > Date.now() ? saved : undefined;
  } catch {
    return undefined;
  }
}

function storedImport() {
  try {
    return importSlugSchema.safeParse(localStorage.getItem("true-grade-level-result-slug")).data;
  } catch {
    return undefined;
  }
}

function onboardingDraft(draft: OnboardingDraft, preset: OnboardingPreset, subjects: readonly SubjectOption<OutclassSubjectId>[]) {
  const available = new Set(subjects.map(({ id }) => id));
  return withOnboardingPreset(
    { ...draft, focusSubjects: draft.focusSubjects.filter(id => available.has(id)) },
    { ...preset, focusSubjects: preset.focusSubjects?.filter(id => available.has(id)) },
  );
}

export function OnboardingFlow({
  brandedHost, configured, enrollment, guardianAttested, email, guardianState, importCandidate, notice, preset, initialRole, subjects,
}: {
  brandedHost: boolean; configured: boolean; enrollment: { guardian: boolean; apple: boolean; google: boolean; publicEmail: boolean };
  guardianAttested: boolean;
  email: string | null; guardianState: "none" | "pending" | "approved"; importCandidate?: string; notice?: string;
  preset: OnboardingPreset;
  initialRole?: "learner" | "guardian";
  subjects: readonly SubjectOption<OutclassSubjectId>[];
}) {
  const [role, setRole] = useState<"learner" | "guardian" | null>(initialRole ?? null);
  const [draft, setDraft] = useState(() => onboardingDraft(emptyDraft, preset, subjects));
  const [loaded, setLoaded] = useState(false);
  const [savedImport, setSavedImport] = useState<string>();
  const [direction, setDirection] = useState(1);
  const title = useRef<HTMLHeadingElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const saved = restoreDraft();
    const initial = onboardingDraft(saved?.draft ?? emptyDraft, preset, subjects);
    const furthestStep = !schoolStageComplete(initial) ? 1 : !initial.primaryGoal ? 2
      : !subjectChoicesSchema.safeParse(initial.focusSubjects).success ? 3 : 4;
    setDraft({ ...initial, step: Math.min(furthestStep, initial.step),
      useImport: notice === "import_unavailable" ? false : initial.useImport });
    setSavedImport(importCandidate || saved?.importSlug || storedImport());
    setLoaded(true);
    if (initialRole) setRole(initialRole);
    else if (saved?.draft.schoolStatus) setRole(current => current ?? "learner");
  }, [importCandidate, initialRole, notice, preset, subjects]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(outclassDraftKey, JSON.stringify({
        draft, importSlug: savedImport ?? null, expiresAt: Date.now() + 60 * 60 * 1000,
      }));
    } catch {
      // The current tab can still advance while storage is unavailable.
    }
  }, [draft, loaded, savedImport]);

  function update(changes: Partial<OnboardingDraft>) {
    setDraft(previous => ({ ...previous, ...changes }));
  }

  function stepTo(step: number) {
    if (!guardian) track("onboarding_step", { step_number: step, method: step > draft.step ? "forward" : "back" });
    setDirection(step > draft.step ? 1 : -1);
    update({ step });
  }

  const school = schoolOptions.find(option => option.value === draft.schoolStatus);
  const guardian = needsGuardian(draft.schoolStatus, draft.age);
  useEffect(() => {
    if (guardian || role === "guardian" || guardianState !== "none") window.dispatchEvent(new Event("outclass:private-session"));
  }, [guardian, role, guardianState]);
  const authUrl = outclassPath("/auth", brandedHost);
  const onboarding = outclassPath("/onboarding", brandedHost);
  const guardianUrl = outclassPath("/onboarding/guardian", brandedHost);
  const saveUrl = outclassPath("/onboarding/save", brandedHost);
  const signIn = outclassPath("/login", brandedHost) + "?next=%2Fonboarding";
  const slug = importCandidate || savedImport;
  const status = notice && Object.hasOwn(notices, notice) ? notices[notice] : undefined;
  const canAdvance = draft.step === 1 ? schoolStageComplete(draft)
    : draft.step === 2 ? !!draft.primaryGoal : subjectChoicesSchema.safeParse(draft.focusSubjects).success;

  if (guardianState === "pending" || (guardianState === "approved" && !email)) {
    const approved = guardianState === "approved";

    return (
      <main className="oc-account">
        <OutclassCard className="oc-account-card">
          <h1>{approved ? "Guardian approval recorded" : "Waiting for guardian approval"}</h1>
          <p>{approved
            ? "Your guardian can finish setup on the device where they opened the approval link."
            : "Ask your parent or guardian to check their inbox, open the link, and approve access. Learning activities become available after approval."}</p>
          {status && <p role="status" className="oc-auth-message">{status}</p>}
          {!approved && <>
            <TactileButton onClick={() => window.location.assign(onboarding)}>Check approval</TactileButton>
            {enrollment.guardian && (
              <details className="oc-auth-form">
                <summary>Send a new approval link</summary>
                <form action={guardianUrl} method="post" className="oc-auth-fields">
                  <label>Parent or guardian email<input name="email" type="email" maxLength={254} required /></label>
                  <TactileButton type="submit" variant="secondary">Send link</TactileButton>
                </form>
              </details>
            )}
          </>}
        </OutclassCard>
      </main>
    );
  }

  if (role === "guardian") return <GuardianOnboarding attested={guardianAttested} brandedHost={brandedHost} configured={configured}
    apple={enrollment.apple} google={enrollment.google} publicEmail={enrollment.publicEmail} email={email} status={status} onBack={() => setRole(null)} />;

  if (!role) return <main className="oc-onboarding">
    <CaptureAcquisition />
    <OutclassCard className="oc-onboarding-card">
      <OttoSpeechBubble mood="waving">Hi, I’m Otto. Are we making a map for you or for a learner in your care?</OttoSpeechBubble>
      <h1>How will you use Outclass?</h1>
      <div className="oc-choice-grid oc-role-choices">
        <Choice checked={false} onSelect={() => setRole("learner")}>
          <span className="oc-subject-art" data-subject="reading" aria-hidden="true" />
          <ArrowRight className="oc-role-arrow" size={20} aria-hidden="true" />
          <strong>I’m a Learner</strong><span>Build a skill map and find what to learn next.</span>
        </Choice>
        <Choice checked={false} onSelect={() => email ? setRole("guardian") : window.location.assign(outclassLoginPath(brandedHost, guardianOnboardingDestination))}>
          <ShieldCheck className="oc-guardian-emblem" size={38} aria-hidden="true" />
          <ArrowRight className="oc-role-arrow" size={20} aria-hidden="true" />
          <strong>I’m a Parent / Guardian</strong><span>Set up learner profiles and follow their progress.</span>
        </Choice>
      </div>
    </OutclassCard>
  </main>;

  return (
    <main className="oc-onboarding" data-account={email ? "" : undefined}>
      <CaptureAcquisition />
      <div className="oc-onboarding-progress">
        <span>Step {draft.step} of 4</span>
        <ProgressBar value={draft.step * 25} label="Onboarding progress" />
      </div>
      <OttoSpeechBubble mood={draft.step === 4 ? "welcome" : "idle"}>{[
        "Where are you learning these days? We can start there.", "What would you like to get out of your skill map?",
        "Choose up to three subjects you’d like to explore first.", "Take your time. You can pause along the way.",
      ][draft.step - 1]}</OttoSpeechBubble>
      <OutclassCard className="oc-onboarding-card">
        {notice === "sprint_unavailable" && <p role="status" className="oc-auth-message">{status}</p>}
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.section
            key={draft.step}
            custom={direction}
            variants={{
              enter: (motionDirection: number) => ({ opacity: 0, x: reduceMotion ? 0 : motionDirection * 26 }),
              current: { opacity: 1, x: 0 },
              exit: (motionDirection: number) => ({ opacity: 0, x: reduceMotion ? 0 : motionDirection * -26 }),
            }}
            initial="enter" animate="current" exit="exit"
            transition={reduceMotion ? { duration: 0 } : outclassSpring}
            onAnimationComplete={() => { if (document.activeElement === document.body) title.current?.focus(); }}
          >
            <h1 ref={title} tabIndex={-1}>{titles[draft.step - 1]}</h1>

            {draft.step === 1 && <>
              <p>We’ll use this as a starting point for your skill map.</p>
              <div className="oc-choice-grid oc-school-choices" role="group" aria-label="School status">
                {schoolOptions.map(option => (
                  <Choice key={option.value} checked={draft.schoolStatus === option.value}
                    onSelect={() => {
                      if (option.value !== draft.schoolStatus) update({ schoolStatus: option.value, currentGrade: null, age: null });
                    }}>
                    <strong>{option.title}</strong><span>{option.detail}</span>
                  </Choice>
                ))}
              </div>
              {!!school?.grades.length && (
                <div className="oc-onboarding-subsection">
                  <h2>{school.value === "college" ? "Which year?" : "Which grade?"}</h2>
                  <div className="oc-choice-inline" role="group" aria-label="Current grade or college year">
                    {school.grades.map(grade => (
                      <Choice key={grade} checked={grade === draft.currentGrade} onSelect={() => update({ currentGrade: grade })}>
                        {school.value === "college" ? `Year ${grade - FIRST_COLLEGE_GRADE + 1}`
                          : grade === 0 ? "K" : formatGradeEquivalent(grade)}
                      </Choice>
                    ))}
                  </div>
                </div>
              )}
              {school && !needsGuardian(school.value, null) && (
                <div className="oc-onboarding-subsection">
                  <h2>What’s your age range?</h2>
                  <div className="oc-choice-inline" role="group" aria-label="Age range">
                    <Choice checked={draft.age === "under_13"} onSelect={() => update({ age: "under_13" })}>Under 13</Choice>
                    <Choice checked={draft.age === "13_plus"} onSelect={() => update({ age: "13_plus" })}>13 or older</Choice>
                  </div>
                </div>
              )}
              {guardian && <p className="oc-onboarding-note">{enrollment.guardian
                ? "You can keep going. A parent or guardian will help finish account setup."
                : "You can explore setup. A parent or guardian will need to approve creating an account."}</p>}
            </>}

            {draft.step === 2 && <>
              <p>Pick the goal you want your first skill map to help with.</p>
              <div className="oc-choice-grid" role="group" aria-label="Primary goal">
                {goalOptions.map(goal => (
                  <Choice key={goal.value} checked={draft.primaryGoal === goal.value} onSelect={() => update({ primaryGoal: goal.value })}>
                    <strong>{goal.title}</strong><span>{goal.detail}</span>
                  </Choice>
                ))}
              </div>
            </>}

            {draft.step === 3 && <>
              <p>Pick one to three subjects. Your baseline gives your focus subjects more attention.</p>
              {subjects.length === 0 && <p role="status">Focus subjects are unavailable right now.</p>}
              <div className="oc-choice-grid oc-subject-grid" role="group" aria-label="Focus subjects">
                {subjects.map(({ id: subject, title: label }) => {
                  const selected = draft.focusSubjects.includes(subject);
                  return (
                    <Choice key={subject} checked={selected} disabled={!selected && draft.focusSubjects.length >= 3}
                      onSelect={() => setDraft(current => ({
                        ...current,
                        focusSubjects: selected ? current.focusSubjects.filter(item => item !== subject)
                          : [...current.focusSubjects, subject],
                      }))}>
                      <span className="oc-subject-art" data-subject={subject} aria-hidden="true" /><strong>{label}</strong>
                    </Choice>
                  );
                })}
              </div>
              <p className="oc-onboarding-note" aria-live="polite">{draft.focusSubjects.length} of 3 selected</p>
            </>}

            {draft.step === 4 && <>
              <p>Choose how much to cover on your first skill map. Times are estimates. There’s no time limit.</p>
              <div className="oc-choice-grid" role="group" aria-label="Estimated assessment time">
                {durationOptions.map(option => (
                  <Choice key={option.value} checked={draft.duration === option.value} onSelect={() => update({ duration: option.value })}>
                    <strong>{option.title} · About {option.value} min</strong><span>{option.detail}</span>
                  </Choice>
                ))}
              </div>
              {slug && (
                <label className="oc-onboarding-check">
                  <input type="checkbox" checked={draft.useImport} onChange={event => update({ useImport: event.target.checked })} />
                  <span>Use my True Grade Level result as a starting point for math, engineering, reading, and science.</span>
                </label>
              )}
              <div className="oc-onboarding-account">
                {status && <p role="status" className="oc-onboarding-note">{status}</p>}
                {guardian && guardianState !== "approved" && !enrollment.guardian ? (
                  <>
                    <h2>Parent or guardian approval</h2>
                    <p>Verified parent or guardian enrollment is currently unavailable. You can still explore the sample skill map.</p>
                    <Link className="oc-inline-link" href="/#mastery">Explore the sample map</Link>
                  </>
                ) : email && (!guardian || guardianState === "approved") ? (
                  <form action={saveUrl} method="post" className="oc-auth-fields">
                    <h2>Save your profile</h2>
                    <AcquisitionInput />
                    <p>Signed in as {email}.</p>
                    <input type="hidden" name="schoolStatus" value={draft.schoolStatus ?? ""} />
                    <input type="hidden" name="currentGrade" value={draft.currentGrade ?? ""} />
                    <input type="hidden" name="age" value={draft.age ?? ""} />
                    <input type="hidden" name="primaryGoal" value={draft.primaryGoal ?? ""} />
                    <input type="hidden" name="duration" value={draft.duration} />
                    {draft.focusSubjects.map(subject => <input key={subject} type="hidden" name="focusSubjects" value={subject} />)}
                    {slug && draft.useImport && <input type="hidden" name="importSlug" value={slug} />}
                    <TactileButton type="submit">Save and continue <ArrowRight size={17} aria-hidden="true" /></TactileButton>
                  </form>
                ) : guardian ? (
                  <form action={guardianUrl} method="post" className="oc-auth-fields">
                    <h2>Invite a parent or guardian</h2>
                    <p>We’ll email a private approval link to your parent or guardian. They can open it on any device.</p>
                    <label>Parent or guardian email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
                    <SignupLegalNotice />
                    <TactileButton type="submit" disabled={!configured}>Send parent link</TactileButton>
                  </form>
                ) : <>
                  <h2>Create your account</h2>
                  {enrollment.publicEmail && <form action={authUrl} method="post" className="oc-auth-fields">
                    <input type="hidden" name="mode" value="signup" />
                    <AcquisitionInput />
                    <input type="hidden" name="next" value="/onboarding" />
                    <input type="hidden" name="age" value="13_plus" />
                    <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
                    <label>Password<input name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
                    <SignupLegalNotice />
                    <TactileButton type="submit" disabled={!configured}>Create account</TactileButton>
                  </form>}
                  {enrollment.apple && <AppleAccountButton brandedHost={brandedHost} next="/onboarding" signup eligible={draft.age === "13_plus"} />}
                  {enrollment.google && <form action={authUrl} method="post" className="oc-auth-form">
                    <input type="hidden" name="mode" value="signup" />
                    <input type="hidden" name="next" value="/onboarding" />
                    <input type="hidden" name="age" value="13_plus" />
                    <input type="hidden" name="provider" value="google" />
                    <SignupLegalNotice />
                    <TactileButton type="submit" variant="secondary" disabled={!configured}>Continue with Google</TactileButton>
                  </form>}
                  {!enrollment.publicEmail && !enrollment.google && <p>{notices.email_unavailable}</p>}
                </>}
                {!email && (
                  <p>{configured ? <>Already have an account? <Link className="oc-inline-link" href={signIn}>Sign in</Link></>
                    : "Account setup is unavailable in this environment."}</p>
                )}
              </div>
            </>}

            <div className="oc-onboarding-nav">
              {(draft.step > 1 || guardianState === "none") && (
                <TactileButton variant="secondary" onClick={() => draft.step > 1 ? stepTo(draft.step - 1) : setRole(null)}>
                  <ArrowLeft size={16} aria-hidden="true" /> Back
                </TactileButton>
              )}
              {draft.step < 4 && (
                <TactileButton className="oc-next-step" disabled={!canAdvance} onClick={() => stepTo(draft.step + 1)}>
                  Continue <ArrowRight size={16} aria-hidden="true" />
                </TactileButton>
              )}
            </div>
          </motion.section>
        </AnimatePresence>
      </OutclassCard>
    </main>
  );
}
