"use client";

import { useEffect, useState } from "react";
import { safeAcquisitionLabel } from "@/lib/outclass/attribution";
import { marketingPath } from "@/lib/outclass/marketing";

const handoffKey = "outclass-pilot-return";

export function RememberPilotHandoff({ referrer }: { referrer: string }) {
  useEffect(() => {
    try { sessionStorage.setItem(handoffKey, referrer); } catch { /* The check still works. */ }
  }, [referrer]);
  return null;
}

export function PilotHandoff({ attemptId }: { attemptId: string }) {
  const [href, setHref] = useState("");
  useEffect(() => {
    try {
      const ref = safeAcquisitionLabel(sessionStorage.getItem(handoffKey));
      if (ref) setHref(marketingPath("/onboarding?" + new URLSearchParams({ ref, import: attemptId })));
    } catch { /* Visitors can open Outclass without carrying a result. */ }
  }, [attemptId]);

  return href ? <a href={href}
    className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-sky-300 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-200">
    Continue in Outclass with this result
  </a> : null;
}
