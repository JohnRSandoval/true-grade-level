"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CircleCheck, RotateCcw, Trophy, X, Zap } from "lucide-react";
import { useEffect } from "react";

import { OttoMascot } from "../otto/OttoMascot";

type Props = {
  xp: number;
  badgeCount: number;
  feedback?: { passed: boolean; explanation: string };
  onBadges: () => void;
  onDismiss: () => void;
};

export function RewardToast({ xp, badgeCount, feedback, onBadges, onDismiss }: Props) {
  const reduceMotion = useReducedMotion();
  const Icon = badgeCount ? Trophy : feedback ? feedback.passed ? CircleCheck : RotateCcw : Zap;
  const unlocked = badgeCount + (badgeCount === 1 ? " achievement unlocked" : " achievements unlocked");
  const title = feedback ? feedback.passed ? "Review complete" : "Review scheduled for tomorrow"
    : badgeCount ? unlocked : "XP earned";

  useEffect(() => {
    const timer = window.setTimeout(onDismiss, 4000);
    return () => window.clearTimeout(timer);
  }, [onDismiss]);

  return (
    <motion.aside className="oc-reward-toast" aria-label="Reward notification"
      initial={reduceMotion ? false : { opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}>
      {badgeCount || feedback ? <OttoMascot mood={feedback?.passed === false ? "encouraging" : "celebrating"} size={42} /> : <Icon size={23} aria-hidden="true" />}
      <div role="status" className="oc-reward-message">
        <div><strong>{title}</strong>{xp > 0 && <span className="oc-nowrap">+{xp} XP</span>}</div>
        {feedback && <p>{feedback.explanation}{badgeCount > 0 && <> {unlocked}.</>}</p>}
      </div>
      {badgeCount > 0 && <button type="button" className="oc-reward-open" onClick={onBadges}>View badges</button>}
      <button type="button" className="oc-reward-dismiss" aria-label="Dismiss reward" onClick={onDismiss}>
        <X size={17} aria-hidden="true" />
      </button>
    </motion.aside>
  );
}
