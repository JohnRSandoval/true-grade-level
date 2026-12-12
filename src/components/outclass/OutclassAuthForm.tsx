import { photoReturn, photoSignup } from "@/lib/outclass/work-review/handoff";
import Link from "next/link";
import Image from "next/image";
import { AppleAccountButton } from "./AppleAccountButton";
import { getOutclassHost } from "@/lib/outclass/auth";
import { isOutclassAuthConfigured } from "@/lib/outclass/auth-client";
import { outclassEnrollment } from "@/lib/outclass/enrollment";
import { outclassPath, safeOutclassDestination } from "@/lib/outclass/routing";
import { SignupLegalNotice } from "./marketing/SignupLegalNotice";
import { OutclassCard } from "./ui/OutclassCard";
import { TactileButton } from "./ui/TactileButton";

const notices: Record<string, string> = {
  config: "Account access requires a configured Supabase project.",
  credentials: "Check your email and password. If you just signed up, confirm your email first.",
  callback: "We couldn’t verify this sign-in. Try again from this browser.",
  google: "We couldn’t start Google sign-in. Try again or use your email.",
  guardian_required: "Learners under 13 need guardian approval to get started.",
  password_updated: "Password updated. Sign in with your new password.",
};

export type OutclassAuthSearch = Promise<{ next?: string; notice?: string }>;

export async function OutclassAuthForm({
  searchParams,
}: {
  searchParams: OutclassAuthSearch;
}) {
  const brandedHost = await getOutclassHost();
  const { next, notice } = await searchParams;
  const destination = safeOutclassDestination(next);
  const configured = isOutclassAuthConfigured();
  const enrollment = outclassEnrollment();
  const validNotice = notice && Object.hasOwn(notices, notice) ? notices[notice] : undefined;
  const message = configured ? validNotice : notices.config;
  const guardian = destination === "/guardian" || destination === "/onboarding?role=guardian";
  const photos = photoReturn(destination);
  const signupUrl = outclassPath(photos ? photoSignup(photos) : guardian ? "/onboarding?role=guardian" : "/onboarding", brandedHost);
  const authUrl = outclassPath("/auth", brandedHost);

  return (
    <main className="oc-account" data-photo-login={photos ? true : undefined}>
      <OutclassCard className="oc-account-card oc-login-card">
        <Image src="/outclass/otto/welcome.png" alt="" width={106} height={106} className="oc-login-otto" priority />
        <h1>{guardian ? "Guardian login" : "Sign in to Outclass"}</h1>
        <p>{guardian ? "Sign in to manage your family’s learner profiles." : photos ? "Sign in to review the photos you chose in this browser." : "Pick up where you left off."}</p>
        {message && (
          <p role="status" className="oc-auth-message">
            {message}
          </p>
        )}
        <form action={authUrl} method="post" className="oc-auth-fields">
          <input type="hidden" name="mode" value="login" />
          <input type="hidden" name="next" value={destination} />
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required maxLength={254} />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <TactileButton disabled={!configured} type="submit">Sign in</TactileButton>
        </form>
        {enrollment.publicEmail && <p className="oc-account-switch">
          <Link className="oc-inline-link" href={outclassPath("/auth/recovery", brandedHost)}>Forgot password?</Link>
        </p>}
        {enrollment.apple && <AppleAccountButton brandedHost={brandedHost} next={destination} />}
        {enrollment.google && <form action={authUrl} method="post" className="oc-auth-form oc-auth-fields">
          <input type="hidden" name="mode" value="login" />
          <input type="hidden" name="next" value={destination} />
          <input type="hidden" name="provider" value="google" />
          <label className="oc-auth-age">
            <input type="checkbox" name="age" value="13_plus" required />
            <span>I’m 13 or older.</span>
          </label>
          <SignupLegalNotice />
          <TactileButton disabled={!configured} type="submit" variant="secondary">Continue with Google</TactileButton>
        </form>}
        <p className="oc-account-switch">
          New to Outclass? <Link className="oc-inline-link" href={signupUrl}>{guardian ? "Create a guardian account" : "Create an account"}</Link>
        </p>
      </OutclassCard>
    </main>
  );
}
