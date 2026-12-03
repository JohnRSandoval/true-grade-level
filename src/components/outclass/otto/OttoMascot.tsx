"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import "./otto.css";

export type OttoMood = "idle" | "waving" | "welcome" | "thinking" | "celebrating" | "encouraging";
const frames = [1, 2, 3, 4];
const durations = [2760, 340, 440, 460];

export function OttoMascot({ mood = "idle", size = 64 }: { mood?: OttoMood; size?: number }) {
  const reduced = useReducedMotion();
  const wave = mood === "idle" || mood === "waving";
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (!wave || reduced) return;
    let index = mood === "waving" ? 1 : 0;
    let timer: number;
    function advance() {
      setFrame(index);
      timer = window.setTimeout(() => { index = (index + 1) % frames.length; advance(); }, durations[index]);
    }
    advance();
    return () => window.clearTimeout(timer);
  }, [mood, reduced, wave]);

  return <span aria-hidden="true" className="oc-otto" style={{ width: size, height: size }}>
    <motion.img alt="" draggable={false} src="/outclass/otto/ground-shadow.png"
      style={{ inset: "auto", left: "17.5%", top: "86.3%", width: "65%", height: "11%" }}
      animate={wave && !reduced ? { scaleX: [1, .78, 1], opacity: [1, .74, 1] } : {}}
      transition={{ duration: 2.2, ease: "easeInOut", repeat: Infinity }} />
    <motion.span key={mood} style={{ position: "absolute", inset: 0 }}
    initial={wave || reduced ? false : { scale: .84 }}
    animate={wave && !reduced ? { y: [0, -6, 0] } : { scale: 1 }}
    transition={wave ? { duration: 2.2, ease: "easeInOut", repeat: Infinity } : { type: "spring", stiffness: 400, damping: 18 }}>
    {(wave ? frames.map(n => "idle_" + n) : [mood]).map((pose, i) =>
      <img key={pose} alt="" draggable={false} src={"/outclass/otto/" + pose + ".png"}
        style={{ visibility: !wave || (reduced ? i === 0 : frame === i) ? "visible" : "hidden" }} />)}
  </motion.span></span>;
}
