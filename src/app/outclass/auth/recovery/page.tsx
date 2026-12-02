import type { Metadata } from "next";
import Link from "next/link";
import { OutclassCard } from "@/components/outclass/ui/OutclassCard";
import { TactileButton } from "@/components/outclass/ui/TactileButton";
import { getOutclassAuthClient, getOutclassHost, hasOutclassRecovery } from "@/lib/outclass/auth";
import { outclassEnrollment } from "@/lib/outclass/enrollment";
import { outclassPath } from "@/lib/outclass/routing";

export const metadata: Metadata = {
  title: "Reset your password", robots: { index: false, follow: false }, referrer: "strict-origin",
};

const notices: Record<string, string> = {
  callback: "This link couldn’t be verified. Request a fresh password reset link.",
  credentials: "Enter a valid email address.",
  recovery_sent: "If an account uses that address, an email with a reset link will arrive shortly.",
  email_unavailable: "Password reset is currently unavailable.",
  password_failed: "Choose a different password with at least 8 characters.",
};

export default async function OutclassRecovery({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const brandedHost = await getOutclassHost();
  const { notice } = await searchParams;
  const supabase = await getOutclassAuthClient(brandedHost);
  const claims = await supabase?.auth.getClaims();
  const verified = !claims?.error && await hasOutclassRecovery(brandedHost, claims?.data?.claims.session_id);
  const status = notice && Object.hasOwn(notices, notice) ? notices[notice] : null;
  const enabled = outclassEnrollment().publicEmail && !!supabase;

  return (
    <main className="oc-account">
      <OutclassCard className="oc-account-card">
        <h1>{verified ? "Set a new password" : "Reset your password"}</h1>
        {status && <p role="status" className="oc-auth-message">{status}</p>}
        {verified ? <form className="oc-auth-fields" method="post" action={outclassPath("/auth/recovery/finish", brandedHost)}>
          <label>New password<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
          <TactileButton type="submit">Update password</TactileButton>
        </form> : enabled ? <form className="oc-auth-fields" method="post" action={outclassPath("/auth", brandedHost)}>
          <p>Enter the email address you use for Outclass.</p>
          <input type="hidden" name="mode" value="recover" />
          <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
          <TactileButton type="submit">Send reset link</TactileButton>
        </form> : <p>{notices.email_unavailable}</p>}
        <p className="oc-account-switch"><Link className="oc-inline-link" href={outclassPath("/login", brandedHost)}>Back to sign in</Link></p>
      </OutclassCard>
    </main>
  );
}
