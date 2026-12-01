import Link from "next/link";
import { getOutclassHost } from "@/lib/outclass/auth";
import { isOutclassAuthConfigured } from "@/lib/outclass/auth-client";
import { outclassPath, safeOutclassDestination } from "@/lib/outclass/routing";
import { OutclassCard } from "./ui/OutclassCard";
import { TactileButton } from "./ui/TactileButton";

const notices: Record<string, string> = {
  config: "Account access requires a configured Supabase project.",
  credentials: "Check your email and password. If you just signed up, confirm your email first.",
  password: "Choose a password with at least 8 characters.",
  signup: "We couldn’t create the account. Check your email and password and try again.",
  confirm: "Check your inbox for a confirmation link to finish setting up your account.",
  callback: "We couldn’t verify this sign-in. Try again from this browser.",
  google: "We couldn’t start Google sign-in. Try again or use your email.",
};

export type OutclassAuthSearch = Promise<{ next?: string; notice?: string }>;

export async function OutclassAuthForm({
  mode,
  searchParams,
}: {
  mode: "login" | "signup";
  searchParams: OutclassAuthSearch;
}) {
  const brandedHost = await getOutclassHost();
  const { next, notice } = await searchParams;
  const destination = safeOutclassDestination(next);
  const isSignup = mode === "signup";
  const configured = isOutclassAuthConfigured();
  const validNotice = notice && Object.hasOwn(notices, notice) ? notices[notice] : undefined;
  const message = configured ? validNotice : notices.config;
  const switchHref = outclassPath(isSignup ? "/login" : "/onboarding", brandedHost)
    + "?" + new URLSearchParams({ next: destination });
  const authUrl = outclassPath("/auth", brandedHost);

  return (
    <main className="oc-account">
      <OutclassCard className="oc-account-card">
        <h1>{isSignup ? "Create your account" : "Sign in to Outclass"}</h1>
        <p>{isSignup ? "Save a place for your skill map and learning progress." : "Pick up where you left off."}</p>
        {message && (
          <p role="status" className={notice === "confirm" && configured ? "oc-auth-success" : "oc-auth-message"}>
            {message}
          </p>
        )}
        <form action={authUrl} method="post" className="oc-auth-fields">
          <input type="hidden" name="mode" value={mode} />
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
              autoComplete={isSignup ? "new-password" : "current-password"}
              minLength={isSignup ? 8 : undefined}
              required
            />
          </label>
          <TactileButton disabled={!configured} type="submit">{isSignup ? "Create account" : "Sign in"}</TactileButton>
        </form>
        <form action={authUrl} method="post" className="oc-auth-form">
          <input type="hidden" name="mode" value={mode} />
          <input type="hidden" name="next" value={destination} />
          <input type="hidden" name="provider" value="google" />
          <TactileButton disabled={!configured} type="submit" variant="secondary">Continue with Google</TactileButton>
        </form>
        <p className="oc-account-switch">
          {isSignup ? "Already have an account? " : "New to Outclass? "}
          <Link className="oc-inline-link" href={switchHref}>{isSignup ? "Sign in" : "Create an account"}</Link>
        </p>
      </OutclassCard>
    </main>
  );
}
