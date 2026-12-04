"use client";

import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { formatGradeEquivalent } from "@/lib/outclass/grades";
import { goalOptions, needsGuardian, schoolOptions } from "@/lib/outclass/onboarding";
import { outclassLoginPath, outclassPath } from "@/lib/outclass/routing";
import { SignupLegalNotice } from "./marketing/SignupLegalNotice";
import { OutclassCard } from "./ui/OutclassCard";
import { TactileButton } from "./ui/TactileButton";

const messages: Record<string, string> = {
  callback: "This email link couldn’t be verified. Open a fresh link in the browser where you took the check.",
  confirm: "Check your email. Open the confirmation link in this browser to save your map.",
  credentials: "Use a valid email address and password.",
  email_unavailable: "Email signup is currently unavailable.",
  family_unavailable: "We couldn’t load the learner account. Please sign in again.",
  google: "Google sign-in could not start. Try another sign-in option.",
  guardian_required: "A parent or guardian needs to help with your account.",
  invalid_profile: "Choose your grade or year, goal, and age range.",
  password: "Use a password with at least eight characters.",
  profile_config: "Account setup is unavailable here.",
  profile_failed: "We couldn’t save your sprint map. Your result is still available. Please try again.",
  signup: "We couldn’t create that account. Try signing in if you already have one.",
  sprint_claimed: "This map is already linked to an account, or this account already has a sprint map.",
  sprint_ineligible: "This account can’t import a private sprint map. Open your Outclass account to continue.",
  sprint_unavailable: "We couldn’t reopen this sprint result. Use the browser where you took the check.",
  config: "Account setup is unavailable here.",
};

export function SprintImportSetup({
  id, peak, startingGrade, missed, brandedHost, configured, enrollment, email, existingProfile, notice,
}: {
  id: string; peak: { title: string; grade: number } | null; startingGrade: number; missed: number;
  brandedHost: boolean; configured: boolean; enrollment: { publicEmail: boolean; google: boolean };
  email: string | null; existingProfile: boolean; notice?: string;
}) {
  const [grade, setGrade] = useState(String(startingGrade));
  const [age, setAge] = useState("");
  const needsProfile = !existingProfile;
  const school = schoolOptions.find(option => (option.grades as readonly number[]).includes(Number(grade)));
  const guardian = needsProfile && (age === "under_13" || (grade !== "" && needsGuardian(school?.value ?? null, null)));
  const onboarding = outclassPath("/onboarding", brandedHost);
  const ownResult = "/r/" + id;
  const next = "/onboarding?" + new URLSearchParams({ import: id, ref: "3min-check" });
  const action = outclassPath(email ? "/onboarding/import" : "/auth", brandedHost);
  const signIn = outclassLoginPath(brandedHost, next);
  const message = notice ? messages[notice] : undefined;
  const emailAvailable = enrollment.publicEmail;

  return (
    <main className="oc-onboarding oc-sprint-setup">
      <div className="oc-sprint-import-banner">
        <Check size={19} aria-hidden="true" />
        <span>Importing your 3-minute skill map{peak && <> <small>Peak: {peak.title} · {formatGradeEquivalent(peak.grade)}</small></>}</span>
      </div>
      <OutclassCard className="oc-onboarding-card oc-sprint-setup-card">
        <h1>{email ? "Save your sprint baseline" : "Save your map"}</h1>
        <p>{email ? "Add your sprint results to this Outclass account."
          : "Create a free Outclass account to keep your sprint results and go straight to your skill map."}</p>
        {message && <p className="oc-auth-message" role="status">{message}</p>}
        {notice !== "confirm" && <>
          <form action={action} method="post" className="oc-auth-fields oc-sprint-setup-form">
            <input type="hidden" name="sprintImport" value={id} />
            {!email && <input type="hidden" name="mode" value="signup" />}
            {needsProfile && <fieldset className="oc-sprint-fields oc-sprint-profile-fields">
              <legend>Your starting point</legend>
              <label>Current grade or year
                <select name="sprintGrade" value={grade} onChange={event => setGrade(event.target.value)} required>
                  <option value="">Choose a grade</option>
                  {schoolOptions.filter(option => option.grades.length).map(option => (
                    <optgroup label={option.title} key={option.value}>
                      {option.grades.map(value => <option value={value} key={value}>{formatGradeEquivalent(value)}</option>)}
                    </optgroup>
                  ))}
                  <option value="independent">Out of school</option>
                </select>
              </label>
              <label>Age range
                <select name="age" value={age} onChange={event => setAge(event.target.value)} required>
                  <option value="">Choose an age range</option>
                  <option value="13_plus">13 or older</option>
                  <option value="under_13">Under 13</option>
                </select>
              </label>
              <label className="oc-sprint-goal">Learning goal
                <select name="primaryGoal" defaultValue={missed ? "fill_gaps" : "accelerate"} required>
                  {goalOptions.map(goal => <option key={goal.value} value={goal.value}>{goal.title}</option>)}
                </select>
              </label>
            </fieldset>}
            {guardian ? <div className="oc-sprint-guardian">
              <p>A parent or guardian needs to set up Outclass for you. Your sprint result stays available in this browser.</p>
              <Link className="oc-inline-link" href={onboarding + "?role=guardian"}>Continue with a parent or guardian</Link>
            </div> : <>
              {!email && emailAvailable && <fieldset className="oc-sprint-fields">
                <legend>Your account</legend>
                <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
                <label>Password<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
              </fieldset>}
              {email
                ? <TactileButton type="submit">Open my skill map <ArrowRight size={17} aria-hidden="true" /></TactileButton>
                : <>
                  {(emailAvailable || enrollment.google) && <SignupLegalNotice />}
                  {emailAvailable && <TactileButton type="submit" disabled={!configured}>
                    Create free account <ArrowRight size={17} aria-hidden="true" />
                  </TactileButton>}
                  {enrollment.google && <TactileButton type="submit" name="provider" value="google"
                    formNoValidate disabled={!configured || !grade || !age} variant={emailAvailable ? "secondary" : "primary"}>
                    Continue with Google
                  </TactileButton>}
                  {!emailAvailable && !enrollment.google && <p>Account creation is currently unavailable.</p>}
                </>}
            </>}
          </form>
          {!email && <p>Already have an account? <Link className="oc-inline-link" href={signIn}>Sign in</Link></p>}
        </>}
        <div className="oc-sprint-setup-links">
          <Link className="oc-inline-link" href={ownResult}>Back to my result</Link>
          {notice === "confirm" && !email && <Link className="oc-inline-link" href={signIn}>Already confirmed? Sign in</Link>}
          {notice === "confirm"
            ? <Link className="oc-inline-link" href={outclassPath(next, brandedHost)}>Use another email</Link>
            : <Link className="oc-inline-link" href={email && existingProfile ? outclassPath("/dashboard", brandedHost) : onboarding}>Continue without importing</Link>}
        </div>
      </OutclassCard>
    </main>
  );
}
