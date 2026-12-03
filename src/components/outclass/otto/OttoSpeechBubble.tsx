import type { ReactNode } from "react";
import { OttoMascot, type OttoMood } from "./OttoMascot";

export function OttoSpeechBubble({ children, mood = "idle", size = 62 }: {
  children: ReactNode; mood?: OttoMood; size?: number;
}) {
  return <div className="oc-otto-guidance">
    <OttoMascot mood={mood} size={size} />
    <div className="oc-otto-bubble"><span className="sr-only">Otto says: </span>{children}</div>
  </div>;
}
