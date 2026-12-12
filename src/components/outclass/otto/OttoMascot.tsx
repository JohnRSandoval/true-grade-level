"use client";

import React from "react";
import "./otto.css";
import "./mascot.css";

const poses = {
  idle: "idle_1", waving: "idle_1", welcome: "welcome", thinking: "thinking",
  celebrating: "celebrating", encouraging: "encouraging", curious: "thinking",
  focused: "encouraging", surprised: "idle_1", cheering: "celebrating",
};

export type OttoMood = keyof typeof poses;

function Accents({ mood }: { mood: OttoMood }) {
  if (mood === "thinking") return <svg viewBox="0 0 100 100" className="oc-otto-effect" fill="#4266f7">
    <circle cx="27" cy="22" r="3.3" /><circle cx="39" cy="16" r="4" /><circle cx="53" cy="13" r="4.8" />
  </svg>;
  if (mood === "curious" || mood === "surprised") return <svg viewBox="0 0 100 100" className="oc-otto-effect">
    <path fill="none" stroke="#3459f5" strokeWidth="4.8" strokeLinecap="round"
      d={mood === "curious" ? "M54 11c1-10 16-9 15 0-.5 5-7 5-7 9" : "M62 6v14"} />
    <circle cx="62" cy="27" r="2.7" fill="#3459f5" />
  </svg>;
  if (mood === "focused") return <svg viewBox="0 0 100 100" className="oc-otto-effect">
    <path fill="#fff" d="M5 32h26v29H5z" />
    <path d="M5 40v-8h7m12 0h7v8m0 13v8h-7m-12 0H5v-8" strokeWidth="3" stroke="#3459f5" fill="none" strokeLinecap="round" />
    <path d="M11 41h14M11 46h9m-9 5h13" stroke="#b5c9fa" strokeWidth="2" />
    <path className="oc-otto-scan" d="M4 46h28" stroke="#06936e" strokeWidth="3" strokeLinecap="round" />
  </svg>;
  if (mood === "cheering" || mood === "celebrating") return <svg className="oc-otto-effect" viewBox="0 0 100 100">
    <path fill="#f4ae28" d="m10 8 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" />
    <path fill="#1bceb0" d="m85 5 2.5 7.5L95 15l-7.5 2.5L85 25l-2.5-7.5L75 15l7.5-2.5Z" />
    <path fill="#ffd778" d="m56 0 1.5 4.5L62 6l-4.5 1.5L56 12l-1.5-4.5L50 6l4.5-1.5Z" />
  </svg>;
  return null;
}

export function OttoMascot({ mood = "idle", size = 64 }: { mood?: OttoMood; size?: number }) {
  const waves = mood === "idle" || mood === "waving";
  return <span key={mood} aria-hidden="true" className="oc-otto" data-mood={mood} data-small={size < 40}
    style={{ width: size, height: size }}>
    <img alt="" className="oc-otto-shadow" draggable={false} src="/outclass/otto/ground-shadow.png" />
    <span className="oc-otto-pose">
      <img alt="" draggable={false} src={"/outclass/otto/" + poses[mood] + ".png"} />
      {waves && [2, 3, 4].map(frame =>
        <img key={frame} alt="" draggable={false} src={"/outclass/otto/idle_" + frame + ".png"} />)}
      {size >= 40 && <Accents mood={mood} />}
    </span>
  </span>;
}
