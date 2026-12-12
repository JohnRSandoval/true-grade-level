"use client";

import React, { useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import type { DiagnosticNextStep, DiagnosticView } from "@/lib/outclass/diagnostic-contract";
import { formatGradeEquivalent } from "@/lib/outclass/grades";
import { skillCheckPath } from "@/lib/outclass/skill-check-contract";
import type { SubjectOption } from "@/lib/outclass/subjects";
import type { OutclassSubjectId } from "@/lib/outclass/types";
import { OttoCompanionDrawer } from "../otto/OttoCompanionDrawer";
import { TactileLink } from "../ui/TactileButton";

const activities = {
  practice: { action: "Start practice", reason: "You missed a question on this skill. Work through it step by step, then try again." },
  check: { action: "Check this skill", reason: "You got this right. Try a few more questions to see if it sticks." },
  challenge: { action: "Test yourself", reason: "You showed strength here. See if you can use this skill on your own." },
};

type Result = NonNullable<DiagnosticView["result"]>;
type ResultPick = DiagnosticNextStep & { subjectTitle: string };

export function resultSummary(subjectTitle: string, score: Result["scores"][OutclassSubjectId]) {
  const band = score.grade_range && [...new Set(score.grade_range.map(formatGradeEquivalent))].join(" to ");
  return subjectTitle + " assessment. " + score.correct_count + " correct from " + score.answered_count + " answered."
    + (band ? " Estimated range " + band + "." : "")
    + (score.sampled_strands !== undefined && score.available_strands
      ? " Checked " + score.sampled_strands + " of " + score.available_strands + " topics." : "");
}

export function resultPicks(result: Result, subjects: readonly SubjectOption<OutclassSubjectId>[]): ResultPick[] {
  return subjects.flatMap(({ id, title }) => {
    const step = result.nextSteps?.find(candidate => candidate.subject === id);
    return step && result.scores[id].answered_count > 0 ? [{ ...step, subjectTitle: title }] : [];
  });
}

export function DiagnosticNext({ picks, result, brandedHost }: {
  picks: ResultPick[];
  result: Result;
  brandedHost: boolean;
}) {
  const [selected, select] = useState("");
  const step = picks.find(p => p.subject === selected) ?? picks.find(p => p.kind === "practice")
    ?? picks.find(p => p.kind === "check") ?? picks[0];
  if (!step) return null;
  const { subject, subjectTitle, id, title, kind, slug, graph } = step;
  const { action, reason } = activities[kind];
  const score = result.scores[subject];
  const href = skillCheckPath(id, brandedHost, kind === "practice" ? -1 : undefined);

  return <section className="oc-result-next" aria-label="Next steps from this assessment">
    <div className="oc-result-next-heading">
      <strong>What to try next</strong>
      {picks.length > 1 ? <label>
        <select aria-label="Choose a subject for your next step" value={subject} onChange={e => select(e.target.value)}>
          {picks.map(p => <option key={p.subject} value={p.subject}>{p.subjectTitle}</option>)}
        </select>
        <ChevronDown aria-hidden size={17} />
      </label> : <span>{subjectTitle}</span>}
    </div>
    <div className="oc-result-next-skill" aria-live="polite" aria-atomic="true">
      <span className="oc-subject-art" data-subject={subject} aria-hidden />
      <div><h2>{title}</h2><p>{reason}</p></div>
    </div>
    <div className="oc-result-next-actions">
      <TactileLink href={href}>{action} <ArrowRight aria-hidden size={17} /></TactileLink>
      <OttoCompanionDrawer key={id} stage="result" title={subjectTitle + " assessment"} skillId={id}
        brandedHost={brandedHost} resultTopic={{ subject, title, slug, graph, reason, game: step.game }}
        material={resultSummary(subjectTitle, score) + " Next, work on " + title + ". " + reason} />
    </div>
    <p className="oc-result-next-hint">Ask Otto for a game, {graph && "graph, "}lesson or study plan.</p>
  </section>;
}
