import { useState } from "react";
import { appleWebConfigured } from "@/lib/outclass/apple-web";
import { AppleAccountButton } from "./AppleAccountButton";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { guardianOnboardingDestination } from "@/lib/outclass/family-forms";
import { outclassLoginPath, outclassPath } from "@/lib/outclass/routing";
import { AcquisitionInput } from "./marketing/Acquisition";
import { SignupLegalNotice } from "./marketing/SignupLegalNotice";
import { OutclassCard } from "./ui/OutclassCard";
import { TactileButton } from "./ui/TactileButton";

import { GuardianPin } from "./GuardianPin";
import { DeleteAccount } from "./profile/DeleteAccount";
import { OttoSpeechBubble } from "./otto/OttoSpeechBubble";

export function GuardianOnboarding({ attested, brandedHost, configured, publicEmail, apple, google, email, status, onBack }: {
  attested: boolean; brandedHost: boolean; configured: boolean; publicEmail: boolean; apple: boolean; google: boolean; email: string | null;
  status?: string; onBack: () => void;
}) {
  const canSignUp = publicEmail || google || (apple && appleWebConfigured);
  const [adult, setAdult] = useState(false);
  return <main className="oc-onboarding" data-account={email ? "" : undefined}>
    <OutclassCard className="oc-onboarding-card oc-guardian-onboarding">
      <OttoSpeechBubble mood="welcome">{email ? "Your PIN keeps family settings in your hands." : "One guardian account can guide up to three learners."}</OttoSpeechBubble>
      <h1>{email ? "Set your guardian PIN" : "Set up a guardian account"}</h1>
      <p>Create learner profiles and follow each learner’s progress by subject.</p>
      {status && <p role="status" className="oc-onboarding-note">{status}</p>}
      {email ? <form method="post" action={outclassPath("/onboarding/family", brandedHost)} className="oc-auth-fields">
        <p>Signed in as {email}.</p>
        <GuardianPin setup label="New PIN" />
        <GuardianPin setup confirm name="confirmPin" label="Confirm PIN" />
        <input type="hidden" name="adult" value="on" />
        {!attested && <p>By opening the guardian dashboard, you confirm you’re at least 18 and setting up Outclass for learners in your care.</p>}
        <SignupLegalNotice />
        <TactileButton type="submit">Open guardian dashboard <ArrowRight size={16} aria-hidden="true" /></TactileButton>
      </form> : <>
        {canSignUp && <label className="oc-onboarding-check"><input type="checkbox" checked={adult} onChange={e => setAdult(e.target.checked)} />
          <span>I’m at least 18 and setting up Outclass for learners in my care.</span></label>}
        {publicEmail && <form method="post" action={outclassPath("/auth", brandedHost)} className="oc-auth-fields">
          <input type="hidden" name="mode" value="signup" />
          <input type="hidden" name="next" value={guardianOnboardingDestination} />
          <input type="hidden" name="age" value="13_plus" />
          <AcquisitionInput />
          <input type="hidden" name="adult" value={adult ? "on" : ""} />
          <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
          <label>Password<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
          <SignupLegalNotice />
          <TactileButton type="submit" disabled={!configured || !adult}>Create guardian account</TactileButton>
        </form>}
        {apple && <AppleAccountButton brandedHost={brandedHost} next={guardianOnboardingDestination} signup eligible={adult} />}
        {google && <form method="post" action={outclassPath("/auth", brandedHost)}>
          <input type="hidden" name="mode" value="signup" /><input type="hidden" name="provider" value="google" />
          <input type="hidden" name="next" value={guardianOnboardingDestination} /><input type="hidden" name="age" value="13_plus" />
          <input type="hidden" name="adult" value={adult ? "on" : ""} />
          <TactileButton type="submit" variant="secondary" disabled={!configured || !adult}>Continue with Google</TactileButton>
        </form>}
        {configured ? <p>{publicEmail ? "Already have an account? " : "Public email signup is currently unavailable. "}
          <Link className="oc-inline-link" href={outclassLoginPath(brandedHost, guardianOnboardingDestination)}>Sign in</Link>
        </p> : <p>Account setup is unavailable in this environment.</p>}
      </>}
      {email && <DeleteAccount brandedHost={brandedHost} />}
      <TactileButton variant="secondary" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" /> Back</TactileButton>
    </OutclassCard>
  </main>;
}
