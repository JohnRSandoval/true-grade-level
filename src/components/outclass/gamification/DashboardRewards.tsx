"use client";

import { AnimatePresence } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ProgressCelebration as Reward } from "@/lib/outclass/achievements";
import { playOutclassSound } from "@/lib/outclass/sound";
import { RewardToast } from "../ui/RewardToast";
import { ProgressCelebration } from "./ProgressCelebration";

export function DashboardRewards({ event, onBadges }: { event: Reward; onBadges: () => void }) {
  const [phase, setPhase] = useState<"celebrate" | "toast" | null>(null);
  const seen = useRef(false);
  const advanced = event.upgrades.length > 0 || event.gradeUpSubjects.length > 0;
  const hasToast = Boolean(event.xp || event.badgeIds.length || event.feedback);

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
      {phase === "toast" && (
        <RewardToast xp={event.xp} badgeCount={event.badgeIds.length} feedback={event.feedback}
          onDismiss={dismissToast} onBadges={() => { dismissToast(); onBadges(); }} />
      )}
    </AnimatePresence>
  </>;
}
