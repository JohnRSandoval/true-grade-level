"use client";

import Script from "next/script";
import { useId, useRef, useState } from "react";
import { outclassPath } from "@/lib/outclass/routing";
import { TactileButton } from "../ui/TactileButton";
import "./delete-account.css";

import { appleScript, appleWebConfigured, authorizeApple } from "@/lib/outclass/apple-web";

export function DeleteAccount({ brandedHost }: { brandedHost: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const [busy, setBusy] = useState(false);
  const [apple, setApple] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      let apple_code: string | undefined;
      if (apple) apple_code = (await authorizeApple()).code;
      const response = await fetch(outclassPath("/mobile/account/delete", brandedHost), {
        method: "POST", headers: { "Content-Type": "application/json", "X-Outclass-Client": "web" },
        body: JSON.stringify({ confirm: true, apple_code }),
      });
      const body = await response.json();
      if (response.status === 409 && body.apple_authorization_required) { setApple(true); return; }
      if (!response.ok || body.deleted !== true) throw new Error(body.error || "Deletion couldn’t be confirmed. Try again.");
      window.location.replace(outclassPath("/", brandedHost));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Verification didn’t finish. Try again when you’re ready.");
    } finally { setBusy(false); }
  }

  return <div className="oc-delete-account">
    <button type="button" className="oc-delete-link" onClick={() => { setError(""); setApple(false); dialog.current?.showModal(); }}>Delete account</button>
    <dialog ref={dialog} className="oc-delete-dialog" aria-labelledby={heading} onCancel={e => { if (busy) e.preventDefault(); }}>
      <h2 id={heading}>Permanently delete your account?</h2>
      <p>This deletes your Outclass account across web and iOS, your progress, and every learner profile you manage. This action is permanent.</p>
      {apple && <p>{appleWebConfigured ? "Confirm with your linked Apple account to revoke access and finish deletion."
        : "This account is linked to Apple. Open Profile in the Outclass iOS app to verify with Apple and finish deletion."}</p>}
      {apple && appleWebConfigured && <Script src={appleScript}
        onReady={() => setReady(true)} onError={() => setError("Apple verification couldn’t load. Reopen this page to retry.")} />}
      {error && <p role="alert">{error}</p>}
      <div><TactileButton variant="secondary" disabled={busy} onClick={() => dialog.current?.close()}>Cancel</TactileButton>
        <TactileButton className="oc-delete-confirm" disabled={busy || (apple && !(appleWebConfigured && ready))} onClick={() => void remove()}>
          {busy ? "Working…" : apple ? "Verify with Apple" : "Permanently delete account"}
        </TactileButton></div>
    </dialog>
  </div>;
}
