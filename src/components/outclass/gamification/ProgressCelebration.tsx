"use client";

import confetti from "canvas-confetti";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { Flame } from "lucide-react";
import { useEffect, useRef } from "react";
import type { ProgressCelebration as Celebration } from "@/lib/outclass/achievements";
import { subjectIds } from "@/lib/outclass/generation/schemas";
import { formatGradeEquivalent } from "@/lib/outclass/grades";
import { subjectLabels } from "@/lib/outclass/onboarding";
import { playOutclassSound } from "@/lib/outclass/sound";
import type { OutclassAchievement } from "@/lib/outclass/types";
import { TactileButton } from "../ui/TactileButton";

function UpgradeConstellation({ subjects }: { subjects: string[] }) {
  const vertices = subjectIds.map((subject, i) => {
    const angle = i * Math.PI / 3 - Math.PI / 2;
    return { subject, x: 55 + Math.cos(angle) * 38, y: 55 + Math.sin(angle) * 38 };
  });

  return (
    <svg className="oc-mini-graph" viewBox="0 0 110 110" role="img"
      aria-label={`Subjects advanced: ${subjects.map(subject => subjectLabels[subject as keyof typeof subjectLabels]).join(", ")}`}>
      <polygon points={vertices.map(({ x, y }) => `${x},${y}`).join(" ")} />
      {vertices.map(({ subject, x, y }) => (
        <g key={subject} className={subjects.includes(subject) ? "oc-mini-graph-active" : undefined}>
          <line x1={55} y1={55} x2={x} y2={y} />
          <circle cx={x} cy={y} r={subjects.includes(subject) ? 5 : 2.5} />
        </g>
      ))}
    </svg>
  );
}

export function ProgressCelebration({ event, badges }: { event: Celebration; badges: OutclassAchievement[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const xp = useMotionValue(0);
  const rounded = useTransform(xp, Math.round);
  const reduceMotion = useReducedMotion();
  const advanced = event.upgrades.length > 0 || event.gradeUpSubjects.length > 0;
  const subjects = [...new Set([...event.upgrades.map(skill => skill.subject), ...event.gradeUpSubjects])];

  useEffect(() => {
    if (!advanced && !event.streakAdvanced && !badges.length) return;
    try {
      const key = `outclass.celebrated.${event.key}`;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "yes");
    } catch {
      // The result is still visible without browser storage.
    }

    if (advanced) {
      dialog.current?.showModal();
      if (!reduceMotion) void confetti({ particleCount: 65, spread: 66, origin: { y: 0.64 }, disableForReducedMotion: true });
    }
    void playOutclassSound(advanced || badges.length ? "levelUp" : "streak");
  }, [advanced, badges.length, event.key, event.streakAdvanced, reduceMotion]);

  useEffect(() => {
    if (reduceMotion) {
      xp.set(event.xp);
      return;
    }
    const animation = animate(xp, event.xp, { duration: 0.55 });
    return () => animation.stop();
  }, [event.xp, reduceMotion, xp]);

  return (
    <>
      <div className="oc-progress-receipt" role="status">
        <strong>{event.feedback ? event.feedback.passed ? "Review complete" : "Review scheduled for tomorrow" : "Progress saved"}</strong>
        <span>+{event.xp} XP</span>
        {event.feedback && <p>{event.feedback.explanation}</p>}
      </div>
      {!!badges.length && (
        <motion.ul className="oc-badge-toast" aria-label="New achievements" role="status"
          initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          {badges.map(badge => <li key={badge.id}>Unlocked <strong>{badge.title}</strong></li>)}
        </motion.ul>
      )}
      {advanced && (
        <dialog ref={dialog} className="oc-upgrade-dialog" aria-labelledby="outclass-upgrade-heading">
          <h2 id="outclass-upgrade-heading">Skill upgrade</h2>
          <UpgradeConstellation subjects={subjects} />
          <div className="oc-upgrade-numbers">
            <strong>+<motion.span>{rounded}</motion.span> XP</strong>
            <span><Flame size={18} aria-hidden="true" /> {event.streak}-day streak</span>
          </div>
          {!!event.upgrades.length && <ul>
            {event.upgrades.map(skill => (
              <li key={skill.id}>{skill.title} <span>· {formatGradeEquivalent(skill.grade)}</span></li>
            ))}
          </ul>}
          {event.gradeUpSubjects.length > 0 && (
            <p>Grade advance in {event.gradeUpSubjects.map(subject => subjectLabels[subject]).join(", ")}.</p>
          )}
          <TactileButton onClick={() => dialog.current?.close()}>Continue</TactileButton>
        </dialog>
      )}
    </>
  );
}
