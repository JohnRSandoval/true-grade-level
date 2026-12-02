"use client";

import { Flag } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { itemFlagNoteLimit, type ItemFlagReason, type ItemFlagTarget } from "@/lib/outclass/item-flags";
import styles from "./FlagItemButton.module.css";

const reasons = [
  ["wrong_answer", "Wrong answer"],
  ["ambiguous", "Unclear question"],
  ["wrong_grade_level", "Wrong grade level"],
  ["broken_widget", "Broken widget"],
] as const;

export function FlagItemButton({ endpoint, target }: { endpoint: string; target: ItemFlagTarget }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const wrapper = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const firstReason = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    firstReason.current?.focus();
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  async function submit(reason: ItemFlagReason) {
    if (pending.current || saved) return;
    pending.current = true;
    setBusy(true);
    setError("");
    launcher.current?.focus({ preventScroll: true });
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, reason, note }),
      });
      const result = await response.json().catch(() => null) as { ok?: true; error?: string } | null;
      if (!response.ok || !result?.ok) throw new Error(result?.error || "Couldn’t send your report. Try again.");
      setSaved(true);
      setOpen(false);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn’t send your report. Try again.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <div className={styles.wrapper} ref={wrapper} data-outclass-item-flag onKeyDown={event => {
      if (event.key !== "Escape" || !open) return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      launcher.current?.focus();
    }}>
      <button ref={launcher} type="button" className={styles.launcher} aria-expanded={open} aria-controls={panelId}
        aria-disabled={saved || undefined} onClick={() => { if (!saved) setOpen(!open); }}>
        <Flag size={14} aria-hidden="true" /> Report issue
      </button>
      <span role="status" className={saved ? styles.toast : undefined}>{saved && "Thanks — logged for review"}</span>
      {open && <form id={panelId} className={styles.panel} aria-label="Report an issue" onSubmit={event => {
        event.preventDefault();
        void submit("other");
      }}>
        <label className={styles.note}>
          Optional note
          <input type="text" value={note} maxLength={itemFlagNoteLimit} disabled={busy}
            onChange={event => setNote(event.target.value)} />
        </label>
        <fieldset disabled={busy}>
          <legend>Choose a reason to send your report.</legend>
          <div className={styles.reasons}>
            {reasons.map(([reason, label], index) => (
              <button key={reason} ref={index === 0 ? firstReason : undefined} type="button"
                onClick={() => void submit(reason)}>{label}</button>
            ))}
          </div>
        </fieldset>
        {error && <span className={styles.error} role="alert">{error}</span>}
        <button type="submit" className={styles.submit} disabled={busy} aria-label="Submit a general report">
          {busy ? "Sending…" : "Submit"}
        </button>
      </form>}
    </div>
  );
}
