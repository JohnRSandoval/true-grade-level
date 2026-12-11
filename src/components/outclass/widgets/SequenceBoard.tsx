"use client";

import { Plus, RotateCcw } from "lucide-react";
import { useState } from "react";
import type { VisualPair } from "@/lib/outclass/lessons/checks";
import { TactileButton } from "../ui/TactileButton";
import styles from "./SequenceBoard.module.css";

type Props = {
  title: string;
  pairs: VisualPair[];
  order: number[];
  busy: boolean;
  onPass: (mapping: number[], visited: number[]) => void;
};

export function SequenceBoard({ title, pairs, order, busy, onPass }: Props) {
  const [sequence, setSequence] = useState<number[]>([]);
  const next = pairs[sequence.length];

  function toggle(id: number) {
    setSequence(list => list.includes(id) ? list.filter(item => item !== id) : [...list, id]);
  }

  return <div className="oc-lesson-widget">
    <h2>{title}</h2>
    <p>Choose the pieces in order. Select a piece again to remove it.</p>
    <div className={styles.status} role="status">
      <strong>{next ? "Step " + (sequence.length + 1) + " of " + pairs.length + " · " + next.cue : "Ready to check"}</strong>
      <button type="button" disabled={busy || !sequence.length} onClick={() => setSequence([])}>
        <RotateCcw size={15} aria-hidden="true" /> Reset
      </button>
    </div>
    <div className={styles.pieces} role="group" aria-label="Solution pieces">
      {order.map(id => {
        const index = sequence.indexOf(id);
        const selected = index >= 0;
        return <button key={id} type="button" disabled={busy} aria-pressed={selected}
          onClick={() => toggle(id)}>
          <span aria-hidden="true">{selected ? index + 1 : <Plus size={18} />}</span>
          <span>
            {selected && <strong><span className="sr-only">Step {index + 1}. </span>{pairs[index].cue}</strong>}
            {pairs[id].observation}
          </span>
        </button>;
      })}
    </div>
    <TactileButton disabled={busy || !!next} onClick={() => onPass(sequence, sequence)}>
      {busy ? "Checking…" : "Check my order"}
    </TactileButton>
  </div>;
}
