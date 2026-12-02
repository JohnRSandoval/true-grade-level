"use client";

import { useEffect, useState } from "react";
import { rememberAcquisition } from "@/lib/outclass/attribution";

export function CaptureAcquisition() {
  useEffect(() => { rememberAcquisition(); }, []);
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
