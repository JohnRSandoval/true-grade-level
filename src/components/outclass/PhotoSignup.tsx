"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { goalOptions, schoolOptions } from "@/lib/outclass/onboarding";
import { outclassLoginPath, outclassPath } from "@/lib/outclass/routing";
import { photoSignup } from "@/lib/outclass/work-review/handoff";
import { discardPhotoDraft } from "@/lib/outclass/work-review/draft";
import { SignupLegalNotice } from "./marketing/SignupLegalNotice";
import { AcquisitionInput } from "./marketing/Acquisition";
import { OttoMascot } from "./otto/OttoMascot";
import { AppleAccountButton } from "./AppleAccountButton";
import { OutclassCard } from "./ui/OutclassCard";
import { TactileButton } from "./ui/TactileButton";

const messages: Record<string, string> = {
  confirm: "Check your email and open the confirmation link in this browser to continue.",
  credentials: "Check your email address and password.",
  google: "Google sign-in didn’t start. Try again or use email.",
  signup: "We couldn’t create your account. Already signed up? Try signing in.",
  password: "Use at least 8 characters for your password.",
  callback: "We couldn’t verify that link. Try signing in again.",
  profile_failed: "We couldn’t save your profile. Try again.",
  invalid_profile: "Check your learning level and subject.",
};

export function PhotoSignup({ id, brandedHost, signedIn, configured, enrollment, subjects, notice }: {
  id: string; brandedHost: boolean; signedIn: boolean; configured: boolean; notice?: string;
  enrollment: { publicEmail: boolean; apple: boolean; google: boolean };
  subjects: readonly { id: string; title: string }[];
}) {
  const [eligible, setEligible] = useState(false);
  const [grade, setGrade] = useState("");
  const status = grade === "independent" ? "out_of_school" : Number(grade) >= 13 ? "college" : "high_school";
  const auth = outclassPath("/auth", brandedHost);
  const next = photoSignup(id);
  const accountInput = <>
    <input type="hidden" name="mode" value="signup" />
    <input type="hidden" name="age" value={eligible ? "13_plus" : ""} />
    <input type="hidden" name="next" value={next} />
  </>;
  const available = configured && (enrollment.apple || enrollment.publicEmail || enrollment.google);
  const issue = notice && Object.hasOwn(messages, notice) ? messages[notice] : notice ? "Please check your details and try again." : "";
  return <main className="oc-account oc-photo-signup">
    <OutclassCard className="oc-account-card oc-login-card">
      <OttoMascot mood="welcome" size={68} />
      <h1>{signedIn ? "Tailor your lesson" : available ? "Create an account to build your lesson" : "Sign in to build your lesson"}</h1>
      <p>Continue in this browser within an hour. You’ll review your photos before sharing them with the AI tutor.</p>
      {issue && <p role="status" className="oc-auth-message">{issue}</p>}
      {!signedIn && <p className="oc-account-switch">{available && "Already have an account? "}<a className="oc-inline-link" href={outclassLoginPath(brandedHost, next)}>Sign in to continue</a></p>}
      {signedIn ? <form method="post" className="oc-auth-fields" action={outclassPath("/onboarding/save?photos=" + id, brandedHost)}>
        <AcquisitionInput />
        <input type="hidden" name="schoolStatus" value={status} />
        <input type="hidden" name="currentGrade" value={grade === "independent" ? "" : grade} />
        <input type="hidden" name="duration" value="15" />
        <label>Your current level
          <select required value={grade} onChange={e => setGrade(e.target.value)}>
            <option value="" disabled>Select a level</option>
            {schoolOptions.filter(s => s.value === "college" || s.value === "high_school").flatMap(s =>
              s.grades.map(g => <option key={g} value={g}>{g > 12 ? "College year " + (g - 12) : "Grade " + g}</option>))}
            <option value="independent">Out of school</option>
          </select>
        </label>
        <label>What are you working toward?
          <select name="primaryGoal" defaultValue="fill_gaps">{goalOptions.map(o => <option value={o.value} key={o.value}>{o.title}</option>)}</select>
        </label>
        <label>Which subject matters most to you?
          <select name="focusSubjects" required defaultValue=""><option value="" disabled>Choose a focus</option>
            {subjects.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}</select>
          <small>Otto will still check every subject in your photos.</small>
        </label>
        <label className="oc-auth-age"><input type="checkbox" name="age" value="13_plus" required />
          <span>I’m 13 or older and learning independently.</span>
        </label>
        <TactileButton type="submit">Review my photos <ArrowRight size={17} /></TactileButton>
      </form> : available ? <>
        <label className="oc-photo-age"><input type="checkbox" checked={eligible} onChange={e => setEligible(e.target.checked)} />
          <span>I’m 13 or older, in high school or beyond, and learning independently.</span>
        </label>
        {enrollment.publicEmail && <form method="post" action={auth} className="oc-auth-fields">
          {accountInput}<AcquisitionInput />
          <label>Email<input type="email" name="email" autoComplete="email" maxLength={254} required /></label>
          <label>Password<input type="password" name="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
          <SignupLegalNotice />
          <TactileButton disabled={!eligible} type="submit">Create account</TactileButton>
        </form>}
        {!enrollment.publicEmail && <SignupLegalNotice />}
        {enrollment.google && <form method="post" action={auth} className="oc-auth-form oc-auth-fields">
          {accountInput}<input type="hidden" name="provider" value="google" />
          <TactileButton variant="secondary" disabled={!eligible} type="submit">Continue with Google</TactileButton>
        </form>}
        {enrollment.apple && <AppleAccountButton brandedHost={brandedHost} next={next} signup eligible={eligible} />}
      </> : <p role="status">New accounts are temporarily unavailable. You can still try the sample lesson on the homepage.</p>}
      <p className="oc-account-switch"><button type="button" className="oc-inline-link" onClick={async () => {
        await discardPhotoDraft(id);
        window.location.assign(outclassPath("/", brandedHost));
      }}>Discard photos and leave</button></p>
    </OutclassCard>
  </main>;
}
