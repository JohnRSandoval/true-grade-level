import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { guardianOnboardingDestination } from "@/lib/outclass/family-forms";
import { outclassLoginPath, outclassPath } from "@/lib/outclass/routing";
import { AcquisitionInput } from "./marketing/Acquisition";
import { SignupLegalNotice } from "./marketing/SignupLegalNotice";
import { OutclassCard } from "./ui/OutclassCard";
import { TactileButton } from "./ui/TactileButton";

export function GuardianOnboarding({ brandedHost, configured, publicEmail, email, status, onBack }: {
  brandedHost: boolean; configured: boolean; publicEmail: boolean; email: string | null;
  status?: string; onBack: () => void;
}) {
  return <main className="oc-onboarding" data-account={email ? "" : undefined}>
    <OutclassCard className="oc-onboarding-card oc-guardian-onboarding">
      <h1>Set up a guardian account</h1>
      <p>Create learner profiles and follow each learner’s progress across all six subjects.</p>
      {status && <p role="status" className="oc-onboarding-note">{status}</p>}
      {email ? <form method="post" action={outclassPath("/onboarding/family", brandedHost)} className="oc-auth-fields">
        <p>Signed in as {email}.</p>
        <label>Guardian PIN<input name="pin" type="password" inputMode="numeric" pattern="[0-9]{4}"
          minLength={4} maxLength={4} autoComplete="new-password" aria-describedby="guardian-pin-hint" required /></label>
        <p id="guardian-pin-hint">Choose a four-digit PIN for returning from child mode.</p>
        <label>Confirm PIN<input name="confirmPin" type="password" inputMode="numeric" pattern="[0-9]{4}"
          minLength={4} maxLength={4} autoComplete="new-password" required /></label>
        <label className="oc-onboarding-check"><input type="checkbox" name="adult" required />
          <span>I’m at least 18 and setting up Outclass for learners in my care.</span></label>
        <SignupLegalNotice />
        <TactileButton type="submit">Open guardian dashboard <ArrowRight size={16} aria-hidden="true" /></TactileButton>
      </form> : <>
        {publicEmail && <form method="post" action={outclassPath("/auth", brandedHost)} className="oc-auth-fields">
          <input type="hidden" name="mode" value="signup" />
          <input type="hidden" name="next" value={guardianOnboardingDestination} />
          <input type="hidden" name="age" value="13_plus" />
          <AcquisitionInput />
          <label className="oc-onboarding-check"><input type="checkbox" name="adult" required />
            <span>I’m at least 18 and setting up Outclass for learners in my care.</span></label>
          <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
          <label>Password<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
          <SignupLegalNotice />
          <TactileButton type="submit" disabled={!configured}>Create guardian account</TactileButton>
        </form>}
        {configured ? <p>{publicEmail ? "Already have an account? " : "Public email signup is currently unavailable. "}
          <Link className="oc-inline-link" href={outclassLoginPath(brandedHost, guardianOnboardingDestination)}>Sign in</Link>
        </p> : <p>Account setup is unavailable in this environment.</p>}
      </>}
      <TactileButton variant="secondary" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" /> Back</TactileButton>
    </OutclassCard>
  </main>;
}
