"use client";

import { photoReturn } from "@/lib/outclass/work-review/handoff";
import Script from "next/script";
import { useState } from "react";
import { appleScript, appleWebConfigured, authorizeApple } from "@/lib/outclass/apple-web";
import { outclassPath } from "@/lib/outclass/routing";
import { TactileButton } from "./ui/TactileButton";

export function AppleAccountButton({ brandedHost, next, signup = false, eligible = true }: {
  brandedHost: boolean; next: string; signup?: boolean; eligible?: boolean;
}) {
  const [nonce, setNonce] = useState<{ raw: string; hash: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!appleWebConfigured) return null;
  // Prepare before the click so the Apple popup keeps the browser's user activation.
  async function prepare() {
    const raw = crypto.randomUUID();
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw)));
    setNonce({ raw, hash: Array.from(digest, b => b.toString(16).padStart(2, "0")).join("") });
  }
  async function submit() {
    if (!nonce || busy || !eligible) return;
    setBusy(true); setError("");
    try {
      const { id_token } = await authorizeApple(nonce.hash);
      const form = new URLSearchParams({ token: id_token, nonce: nonce.raw, mode: signup ? "signup" : "login" });
      if (signup) form.set("age", "13_plus");
      const response = await fetch(outclassPath("/mobile/apple", brandedHost), { method: "POST", body: form });
      const body = await response.json();
      if (!response.ok || !body.verified) throw new Error(body.error || "Apple could not verify this sign-in.");
      const state = await fetch(outclassPath("/onboarding/mobile", brandedHost), { cache: "no-store" });
      const destination = state.ok ? (await state.json()).destination : null;
      const target = destination === "guardian" ? "/guardian" : destination === "home" && next.startsWith("/onboarding") && !photoReturn(next) ? "/dashboard" : next;
      window.location.assign(outclassPath(target, brandedHost));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Apple sign-in didn’t finish.");
      await prepare(); setBusy(false);
    }
  }
  return <div className="oc-auth-form"><Script src={appleScript} onReady={() => void prepare()}
    onError={() => setError("Apple sign-in couldn’t load.")} />
    <TactileButton variant="secondary" disabled={!eligible || !nonce || busy} onClick={() => void submit()}>Continue with Apple</TactileButton>
    {error && <p role="alert">{error}</p>}
  </div>;
}
