"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useSyncExternalStore } from "react";
import { isSoundEnabled, playOutclassSound, setSoundEnabled, subscribeToSound } from "@/lib/outclass/sound";

export function SoundToggle({ showLabel = false }: { showLabel?: boolean }) {
  const enabled = useSyncExternalStore(subscribeToSound, isSoundEnabled, () => false);
  const Icon = enabled ? Volume2 : VolumeX;

  return (
    <button
      className={showLabel ? "oc-sound oc-sound-labeled" : "oc-sound"}
      type="button"
      aria-label={showLabel ? undefined : "Sound effects"}
      aria-pressed={enabled}
      title={enabled ? "Mute sound effects" : "Enable sound effects"}
      onClick={() => {
        setSoundEnabled(!enabled);
        if (!enabled) void playOutclassSound("tap");
      }}
    >
      <Icon aria-hidden="true" size={18} />
      {showLabel && <span>Sound {enabled ? "on" : "off"}</span>}
    </button>
  );
}
