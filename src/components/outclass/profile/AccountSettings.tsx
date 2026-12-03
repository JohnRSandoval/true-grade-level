"use client";

import { CircleCheck, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { maxDisplayNameLength, maxPasswordLength, minPasswordLength, newPasswordError } from "@/lib/outclass/profile";
import { outclassPath } from "@/lib/outclass/routing";
import { TactileButton } from "../ui/TactileButton";
import { DeleteAccount } from "./DeleteAccount";
import "./profile-details.css";

type Action = "display-name" | "password";

export function AccountSettings({ displayName, passwordAvailable, brandedHost }: {
  displayName: string | null;
  passwordAvailable: boolean;
  brandedHost: boolean;
}) {
  const router = useRouter();
  const nameNoticeId = useId();
  const passwordNoticeId = useId();
  const [name, setName] = useState(displayName ?? "");
  const [editingPassword, setEditingPassword] = useState(false);
  const [saving, setSaving] = useState<Action | null>(null);
  const [problem, setProblem] = useState<{ action: Action; message: string } | null>(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 5000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  async function submit(event: FormEvent<HTMLFormElement>, action: Action) {
    event.preventDefault();
    if (saving) return;
    setProblem(null);
    setToast("");
    const form = event.currentTarget;
    const data = new FormData(form);
    if (action === "password") {
      const current = String(data.get("currentPassword") ?? "");
      const password = String(data.get("newPassword") ?? "");
      const confirmation = String(data.get("confirmPassword") ?? "");
      const problem = !current ? "Enter your current password." : newPasswordError(password, confirmation);
      if (problem) {
        setProblem({ action, message: problem });
        return;
      }
    }

    setSaving(action);
    data.set("action", action);
    try {
      const result = await fetch(outclassPath("/dashboard/profile/account", brandedHost), { method: "POST", body: data });
      const response = await result.json().catch(() => null);
      if (result.redirected) throw new Error("Sign in again to update your account.");
      if (!result.ok || !response) throw new Error(response?.error ?? "Your changes couldn’t be saved. Try again.");
      if (action === "display-name") {
        setName(response.displayName ?? "");
        setToast("Display name saved.");
        router.refresh();
      } else {
        form.reset();
        setEditingPassword(false);
        setToast("Password updated.");
      }
    } catch (error) {
      setProblem({ action, message: error instanceof Error ? error.message : "Your changes couldn’t be saved. Try again." });
    } finally {
      setSaving(null);
    }
  }

  return (
    <section className="oc-profile-security" aria-labelledby="oc-profile-security-heading">
      <h2 id="oc-profile-security-heading">Account security</h2>
      <form className="oc-profile-name-form" onSubmit={event => void submit(event, "display-name")}>
        <label>Display name
          <input name="displayName" value={name} maxLength={maxDisplayNameLength} autoComplete="nickname"
            aria-describedby={problem?.action === "display-name" ? nameNoticeId : undefined}
            onChange={event => {
              setName(event.target.value);
              if (problem?.action === "display-name") setProblem(null);
            }} />
        </label>
        <TactileButton type="submit" variant="secondary" disabled={saving !== null || name.trim() === (displayName ?? "")}>
          {saving === "display-name" ? "Saving…" : "Save display name"}
        </TactileButton>
        {problem?.action === "display-name" && <p className="oc-profile-update-error" id={nameNoticeId} role="alert">{problem.message}</p>}
      </form>
      <div className="oc-profile-password">
        <h3>Password</h3>
        {!passwordAvailable ? <p>Your sign-in provider manages your password.</p>
          : !editingPassword ? (
            <TactileButton type="button" variant="secondary" onClick={() => setEditingPassword(true)}>Change password</TactileButton>
          ) : (
            <form className="oc-profile-password-form" noValidate onSubmit={event => void submit(event, "password")}
              aria-describedby={problem?.action === "password" ? passwordNoticeId : undefined}>
              <label>Current password
                <input name="currentPassword" type="password" autoComplete="current-password" maxLength={maxPasswordLength} required />
              </label>
              <label>New password
                <input name="newPassword" type="password" autoComplete="new-password"
                  minLength={minPasswordLength} maxLength={maxPasswordLength} required />
              </label>
              <label>Confirm new password
                <input name="confirmPassword" type="password" autoComplete="new-password"
                  minLength={minPasswordLength} maxLength={maxPasswordLength} required />
              </label>
              {problem?.action === "password" && <p id={passwordNoticeId} className="oc-profile-update-error" role="alert">{problem.message}</p>}
              <div>
                <TactileButton type="submit" disabled={saving !== null}>{saving === "password" ? "Updating…" : "Update password"}</TactileButton>
                <TactileButton variant="secondary" disabled={saving === "password"} onClick={() => {
                  setEditingPassword(false);
                  if (problem?.action === "password") setProblem(null);
                }}>Cancel</TactileButton>
              </div>
            </form>
          )}
      </div>
      <DeleteAccount brandedHost={brandedHost} />
      {toast && createPortal(
        <aside className="oc-account-confirmation">
          <CircleCheck size={19} aria-hidden="true" />
          <span role="status">{toast}</span>
          <button type="button" aria-label="Dismiss confirmation" onClick={() => setToast("")}><X size={16} aria-hidden="true" /></button>
        </aside>, document.body,
      )}
    </section>
  );
}
