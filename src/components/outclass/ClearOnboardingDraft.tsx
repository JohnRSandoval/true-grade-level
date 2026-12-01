"use client";

import { useEffect } from "react";
import { outclassDraftKey } from "@/lib/outclass/onboarding";

export function ClearOnboardingDraft() {
  useEffect(() => {
    try {
      localStorage.removeItem(outclassDraftKey);
    } catch {
      // Storage may be unavailable in private or embedded browsers.
    }
  }, []);
  return null;
}
