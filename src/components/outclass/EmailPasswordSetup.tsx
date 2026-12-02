"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { readOutclassEmailLink } from "@/lib/outclass/email-link";
import { OutclassCard } from "./ui/OutclassCard";
import { TactileButton } from "./ui/TactileButton";

type EmailLink = NonNullable<ReturnType<typeof readOutclassEmailLink>>;

export function EmailPasswordSetup({ action, success, signIn }: { action: string; success: string; signIn: string }) {
  const [link, setLink] = useState<EmailLink | null>();
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const current = readOutclassEmailLink(window.location.hash);
    if (current) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    setLink(previous => previous === undefined ? current : previous);
  }, []);

  async function complete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!link || submitting) return;
    const form = new FormData(event.currentTarget);
    const password = form.get("password");
    if (password !== form.get("confirmation")) {
      setMessage("The passwords need to match.");
      return;
    }

    setMessage("");
    setSubmitting(true);
    try {
      const response = await fetch(action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessToken: link.accessToken, refreshToken: link.refreshToken, email: form.get("email"), password }),
      });
      if (response.ok) {
        window.location.replace(success);
        return;
      }
      const result = await response.json();
      if (typeof result.accessToken === "string" && typeof result.refreshToken === "string") {
        setLink({ ...link, accessToken: result.accessToken, refreshToken: result.refreshToken });
      }
      setMessage(typeof result.message === "string" ? result.message : "Password setup is temporarily unavailable. Try again.");
    } catch {
      setMessage("Password setup is temporarily unavailable. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="oc-account">
      <OutclassCard className="oc-account-card">
        <h1>Set your Outclass password</h1>
        {link === undefined && <p role="status">Reading your email link…</p>}
        {link === null && <p>Open your Outclass invitation or password reset link to continue.</p>}
        {link && (
          <>
            <p>Enter the email that received the link and choose a password with at least 8 characters.</p>
            <form className="oc-auth-fields" method="post" onSubmit={complete}>
              <label>Email<input name="email" type="email" autoComplete="username" maxLength={254} required /></label>
              <label>New password<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
              <label>Confirm password<input name="confirmation" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
              {message && <p className="oc-auth-message" role="alert">{message}</p>}
              <TactileButton type="submit" disabled={submitting}>{submitting ? "Saving…" : "Set password and continue"}</TactileButton>
            </form>
          </>
        )}
        <p className="oc-account-switch"><Link className="oc-inline-link" href={signIn}>Return to sign in</Link></p>
      </OutclassCard>
    </main>
  );
}
