"use client";

import { track as measure } from "@/lib/outclass/analytics";

import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { TactileLink } from "@/components/outclass/ui/TactileButton";

const skills = {
  equations: { name: "Linear equations", example: "Solve for an unknown, like finding the input that makes an output reach a target." },
  ratios: { name: "Ratios and percentages", example: "Compute a rate, scale a layout, or convert a fraction to a percentage." },
  functions: { name: "Functions and graphs", example: "Read slope and intercept, and predict how changing an input affects its output." },
  logs: { name: "Exponents and logarithms", example: "Explain why halving a search space takes about log₂(n) steps." },
  discrete: { name: "Logic and sets", example: "Use AND, OR, and NOT to filter a collection or express a condition." },
  probability: { name: "Probability", example: "Compare how likely an outcome is before and after you learn something new." },
  geometry: { name: "Coordinates and trigonometry", example: "Use angles and coordinates to place, rotate, or aim an object." },
  vectors: { name: "Vectors and dot products", example: "Use components to update a position and a dot product to compare directions." },
  linearAlgebra: { name: "Linear algebra", example: "Multiply a matrix by a vector and explain what the transformation does." },
  statistics: { name: "Descriptive statistics", example: "Explain how the mean, median, and spread summarize a dataset." },
  gradients: { name: "Derivatives and gradients", example: "Read a rate of change and choose a step that decreases a simple loss." },
} as const;

type Skill = keyof typeof skills;

const tracks = {
  web: {
    name: "Web / systems dev",
    skills: ["equations", "ratios", "functions", "logs", "discrete", "probability"],
  },
  games: {
    name: "Game dev & graphics",
    skills: ["equations", "geometry", "vectors", "linearAlgebra", "functions", "probability"],
  },
  ai: {
    name: "Machine learning & AI",
    skills: ["equations", "functions", "probability", "statistics", "linearAlgebra", "gradients", "logs"],
  },
} as const satisfies Record<string, { name: string; skills: readonly Skill[] }>;

type Track = keyof typeof tracks;
const trackKeys: Track[] = ["web", "games", "ai"];

export function MathReadinessTool({ nextHref }: { nextHref: string }) {
  const [track, setTrack] = useState<Track>("web");
  const [known, setKnown] = useState<Partial<Record<Skill, boolean>>>({});
  const selectedTrack = tracks[track];
  const count = selectedTrack.skills.filter(skill => known[skill]).length;
  const score = Math.round(count * 100 / selectedTrack.skills.length);
  const next = selectedTrack.skills.filter(skill => !known[skill]).slice(0, 3);

  return (
    <section className="oc-math-check" aria-label="Math readiness self-check">
      <fieldset className="oc-tool-tracks">
        <legend>Choose a track</legend>
        <div>
          {trackKeys.map(key => (
            <label key={key}>
              <input type="radio" name="math-track" checked={track === key} onChange={() => { setTrack(key); measure("tool_interaction", { method: key }); }} />
              <span>{tracks[key].name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="oc-math-check-panels">
        <fieldset className="oc-math-skill-list">
          <legend>Skills you can already use</legend>
          {selectedTrack.skills.map(skill => (
            <label key={skill}>
              <input
                type="checkbox"
                checked={known[skill] ?? false}
                onChange={event => {
                  const checked = event.currentTarget.checked;
                  measure("tool_interaction", { method: "try" });
                  setKnown(previous => ({ ...previous, [skill]: checked }));
                }}
                aria-labelledby={`math-skill-name-${skill}`}
                aria-describedby={`math-skill-${skill}`}
              />
              <span>
                <strong id={`math-skill-name-${skill}`}>{skills[skill].name}</strong>
                <span id={`math-skill-${skill}`}>{skills[skill].example}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <section className="oc-math-results" aria-labelledby="oc-math-results-heading">
          <h2 id="oc-math-results-heading">Readiness score</h2>
          <p className="oc-math-score" aria-live="polite">
            <strong>{score}%</strong>
            <span>{count} of {selectedTrack.skills.length} skills checked</span>
          </p>
          <progress value={count} max={selectedTrack.skills.length} aria-labelledby="oc-math-results-heading" />
          <p className="oc-math-results-note">Based on your self-check for {selectedTrack.name}.</p>
          {next.length ? (
            <>
              <h3>What to practice next</h3>
              <ol>{next.map(skill => <li key={skill}>{skills[skill].name}</li>)}</ol>
            </>
          ) : (
            <p>You’ve checked all the prerequisites for this track. Try another track or put these skills to work.</p>
          )}
          <TactileLink href={nextHref}>
            {next.length ? "Close these gaps with Coding-to-Math bridges" : "Try a Coding-to-Math bridge"}
            <ArrowRight size={18} aria-hidden="true" />
          </TactileLink>
        </section>
      </div>
    </section>
  );
}
