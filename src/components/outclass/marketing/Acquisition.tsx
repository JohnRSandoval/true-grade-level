"use client";

import { useEffect, useState } from "react";
import { rememberAcquisition } from "@/lib/outclass/attribution";
import { trueGradeLevelPath } from "@/lib/outclass/marketing";

export function CaptureAcquisition() {
  useEffect(() => {
    // Fragments on old example links are only visible in the browser.
    if (location.pathname === "/" && location.hash === "#example-map") {
      location.replace(trueGradeLevelPath + location.search + location.hash);
      return;
    }
    rememberAcquisition();
  }, []);
  return null;
}

export function AcquisitionInput() {
  const [value, setValue] = useState("");
  useEffect(() => {
    const touch = rememberAcquisition();
    if (touch) setValue(JSON.stringify(touch));
  }, []);
  return <input name="acquisition" type="hidden" value={value} />;
}
