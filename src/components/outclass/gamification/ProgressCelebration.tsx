"use client";

import confetti from "canvas-confetti";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { ArrowRight, ChevronDown, Flame } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import type { ProgressCelebration as Celebration } from "@/lib/outclass/achievements";
import { subjectIds } from "@/lib/outclass/generation/schemas";
import { formatGradeEquivalent } from "@/lib/outclass/grades";
import { subjectLabels } from "@/lib/outclass/onboarding";
import type { OutclassSubjectId } from "@/lib/outclass/types";
import { TactileButton } from "../ui/TactileButton";

import { OttoMascot } from "../otto/OttoMascot";

function UpgradeConstellation({ subjects }: { subjects: OutclassSubjectId[] }) {
  const vertices = subjectIds.map((subject, index) => {
    const angle = index * Math.PI / 3 - Math.PI / 2;
    return { subject, x: 48 + Math.cos(angle) * 31, y: 48 + Math.sin(angle) * 31 };
  });
  const points = vertices.map(({ x, y }) => x + "," + y).join(" ");

  return (
    <svg className="oc-mini-graph" viewBox="0 0 96 96" role="img"
      aria-label={"Advanced in " + subjects.map(subject => subjectLabels[subject]).join(", ")}>
      <circle cx="48" cy="48" r="45" className="oc-emblem-halo" />
      <polygon points={points} className="oc-emblem-rim" />
      <polygon points={points} className="oc-emblem-inner" transform="translate(18 18) scale(.625)" />
      {vertices.map(({ subject, x, y }) => (
        <g key={subject} className={subjects.includes(subject) ? "oc-mini-graph-active" : undefined}>
          <line x1={48} y1={48} x2={x} y2={y} />
          <circle cx={x} cy={y} r={subjects.includes(subject) ? 4 : 2.5} />
        </g>
      ))}
      <circle cx="48" cy="48" r="4" className="oc-emblem-center" />
    </svg>
  );
}

function HighlightList({ skills }: { skills: Celebration["upgrades"] }) {
  return (
    <ul className="oc-upgrade-highlights">
      {skills.map(skill => (
        <li key={skill.id}>
          <div><strong>{skill.title}</strong><small>{subjectLabels[skill.subject]}</small></div>
          <span className="oc-grade-chip">{formatGradeEquivalent(skill.grade)}</span>
        </li>
      ))}
    </ul>
  );
}

export function ProgressCelebration({ event, onContinue }: { event: Celebration; onContinue: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const headingId = useId();
  const reduceMotion = useReducedMotion();
  const xp = useMotionValue(reduceMotion ? event.xp : 0);
  const xpText = useTransform(xp, value => "+" + Math.round(value) + " XP");
  const skills = [...event.upgrades].sort((a, b) => b.grade - a.grade || a.title.localeCompare(b.title));
  const subjects = [...new Set([...skills.map(skill => skill.subject), ...event.gradeUpSubjects])];

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) {
      element.showModal();
      heading.current?.focus({ preventScroll: true });
    }
    if (reduceMotion || !canvas.current) return;
    const launch = confetti.create(canvas.current, { resize: true });
    const frame = window.requestAnimationFrame(() => {
      void launch({ particleCount: 60, spread: 76, origin: { x: 0.5, y: 0.25 },
        colors: ["#86b7ff", "#58d8af", "#ffc66e", "#f4f7ff"], disableForReducedMotion: true });
    });
    return () => {
      window.cancelAnimationFrame(frame);
      launch.reset();
    };
  }, [reduceMotion]);

  useEffect(() => {
    if (reduceMotion) {
      xp.set(event.xp);
      return;
    }
    const animation = animate(xp, event.xp, { duration: 0.55 });
    return () => animation.stop();
  }, [event.xp, reduceMotion, xp]);

  return (
    <dialog ref={dialog} onClose={onContinue} className="oc-upgrade-dialog" aria-labelledby={headingId}>
      <canvas ref={canvas} className="oc-upgrade-confetti" aria-hidden="true" />
      <header className="oc-upgrade-hero">
        <motion.div initial={reduceMotion ? false : { scale: .68, opacity: .4 }}
          animate={{ scale: 1, opacity: 1 }} className="oc-upgrade-emblem">
          <OttoMascot mood="celebrating" size={80} />
          <UpgradeConstellation subjects={subjects} />
        </motion.div>
        <h2 id={headingId} ref={heading} tabIndex={-1}>{skills.length > 1 ? skills.length + " skills upgraded!" : "Level up!"}</h2>
        <div className="oc-upgrade-stats" aria-label="Rewards">
          <motion.span className="oc-upgrade-pill oc-upgrade-xp" aria-label={"+" + event.xp + " XP"}>{xpText}</motion.span>
          <span className="oc-upgrade-pill oc-upgrade-streak">
            <Flame size={14} aria-hidden="true" /> {event.streak}-day streak
          </span>
          {event.peak !== null && <span className="oc-upgrade-pill oc-upgrade-peak">
            <span>Peak</span> {formatGradeEquivalent(event.peak)}
          </span>}
        </div>
      </header>

      <div className="oc-upgrade-scroll">
        {skills.length > 0 ? (
          <>
            <HighlightList skills={skills.slice(0, 3)} />
            {skills.length > 3 && (
              <details className="oc-upgrade-more">
                <summary>+{skills.length - 3} more {skills.length === 4 ? "skill" : "skills"} updated
                  <ChevronDown size={16} aria-hidden="true" />
                </summary>
                <HighlightList skills={skills.slice(3)} />
              </details>
            )}
          </>
        ) : (
          <p className="oc-upgrade-summary">Grade advanced in {subjects.map(subject => subjectLabels[subject]).join(", ")}.</p>
        )}
      </div>
      <footer className="oc-upgrade-footer">
        <TactileButton onClick={() => dialog.current?.close()}>Continue <ArrowRight size={19} aria-hidden="true" /></TactileButton>
      </footer>
    </dialog>
  );
}
