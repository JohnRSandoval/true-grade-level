import React from "react";

export function ActiveTime({ elapsedMs }: { elapsedMs: number }) {
  const seconds = Math.floor(Math.max(0, elapsedMs) / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  const time = hours ? `${hours}:${pad(minutes)}:${pad(seconds % 60)}` : `${minutes}:${pad(seconds % 60)}`;
  return <span className="oc-diagnostic-timer" role="timer">Active time {time}</span>;
}
