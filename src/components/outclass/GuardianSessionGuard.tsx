"use client";

import { useEffect } from "react";

const navigationKey = "outclass.family.switched";

export function GuardianSessionGuard() {
  useEffect(() => {
    const dashboard = document.getElementById("outclass-guardian-dashboard");
    if (!dashboard) return;
    const conceal = () => { dashboard.hidden = true; };
    const refresh = () => { conceal(); window.location.reload(); };
    const restore = (event: PageTransitionEvent) => { if (event.persisted) refresh(); };
    const sync = (event: StorageEvent) => { if (event.key === navigationKey) refresh(); };
    window.addEventListener("pagehide", conceal);
    window.addEventListener("pageshow", restore);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("pagehide", conceal);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return null;
}

export function ChildModeSignal() {
  useEffect(() => {
    try { window.localStorage.setItem(navigationKey, String(Date.now())); }
    catch { /* Session protection also applies without local storage. */ }
  }, []);
  return null;
}
