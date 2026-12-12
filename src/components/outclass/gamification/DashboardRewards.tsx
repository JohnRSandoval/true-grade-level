"use client";

import { AnimatePresence } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ProgressCelebration as Reward } from "@/lib/outclass/achievements";
import { playOutclassSound } from "@/lib/outclass/sound";
import { RewardToast } from "../ui/RewardToast";
import { OttoCelebration } from "../otto/OttoCelebration";
import { ProgressCelebration } from "./ProgressCelebration";

export function DashboardRewards({ event, onBadges }: { event: Reward; onBadges: () => void }) {
  const [phase, setPhase] = useState<"celebrate" | "toast" | null>(null);
  const seen = useRef(false);
  const advanced = event.upgrades.length > 0 || event.gradeUpSubjects.length > 0;
  const detail = Boolean(event.badgeIds.length || event.feedback);
  const hasToast = detail || (!advanced && Boolean(event.xp || event.streakAdvanced));

  useEffect(() => {
    if (seen.current || (!advanced && !hasToast)) return;
    seen.current = true;
    try {
      const key = "outclass.celebrated." + event.key;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "yes");
    } catch {
      // The current render can still present the reward.
    }
    setPhase(advanced ? "celebrate" : "toast");
    void playOutclassSound(advanced || event.badgeIds.length ? "levelUp" : event.streakAdvanced ? "streak" : "tap");
  }, [advanced, event, hasToast]);

  const dismissToast = useCallback(() => setPhase(null), []);

  return <>
    {phase === "celebrate" && <ProgressCelebration event={event} onContinue={() => setPhase(hasToast ? "toast" : null)} />}
    <AnimatePresence>
      {phase === "toast" && !detail && (
        <OttoCelebration kind={event.streakAdvanced ? "streak" : "xp"} onDismiss={dismissToast}
          title={event.streakAdvanced ? event.streak + "-day streak" : "+" + event.xp + " XP"}
          message={event.streakAdvanced && event.xp ? "+" + event.xp + " XP earned" : undefined} />
      )}
      {phase === "toast" && detail && (
        <RewardToast xp={event.xp} badgeCount={event.badgeIds.length} feedback={event.feedback}
          onDismiss={dismissToast} onBadges={() => { dismissToast(); onBadges(); }} />
      )}
    </AnimatePresence>
  </>;
}
