"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Flame, RefreshCw, Star, X, Zap } from "lucide-react";
import { OttoMascot } from "./OttoMascot";
import "./celebration.css";

const icons = { milestone: Star, recovery: RefreshCw, xp: Zap, streak: Flame };
type Props = {
  title: string;
  message?: string;
  kind?: keyof typeof icons;
  onDismiss?: () => void;
};

// Mount once per milestone. This is a short, non-blocking acknowledgement,
// so it never takes focus or gates the next activity.
export function OttoCelebration({ title, message, kind = "milestone", onDismiss }: Props) {
  const [visible, setVisible] = useState(true);
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const callback = useRef(onDismiss);
  const closed = useRef(false);
  const Icon = icons[kind];

  useEffect(() => { callback.current = onDismiss; }, [onDismiss]);
  const dismiss = useCallback(() => {
    if (closed.current) return;
    closed.current = true;
    setVisible(false);
    callback.current?.();
  }, []);

  useEffect(() => {
    if (!visible || focused || hovered) return;
    const id = window.setTimeout(dismiss, 4400);
    return () => window.clearTimeout(id);
  }, [visible, focused, hovered, dismiss]);

  useEffect(() => {
    if (!visible) return;
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector("dialog[open]")) dismiss();
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [visible, dismiss]);

  if (!visible) return null;
  return <aside className="oc-otto-award" data-kind={kind} aria-label="Progress update"
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
    <div className="oc-otto-medallion">
      <OttoMascot size={59} mood={kind === "xp" ? "celebrating" : "cheering"} />
      <Icon size={21} aria-hidden="true" />
    </div>
    <div role="status" aria-live="polite" aria-atomic="true">
      <strong>{title}</strong>
      {message && <span>{message}</span>}
    </div>
    <button type="button" aria-label="Dismiss celebration" onClick={dismiss}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}><X size={19} aria-hidden="true" /></button>
  </aside>;
}
