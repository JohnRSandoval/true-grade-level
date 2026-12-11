"use client";

import { ArrowRight, BookOpen, Check, FlaskConical, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { dashboardLessonPath, type DashboardBridge, type DashboardNode, type SubjectGrades } from "@/lib/outclass/dashboard";
import { formatGradeEquivalent } from "@/lib/outclass/grades";
import type { MapEvidence } from "@/lib/outclass/mastery-graph";
import { skillCheckPath } from "@/lib/outclass/skill-check-contract";
import { skillPracticeSteps } from "@/lib/outclass/skill-practice-steps";
import { TactileLink } from "./ui/TactileButton";
import "./skill-drawer.css";

import { OttoCompanionDrawer } from "./otto/OttoCompanionDrawer";

export function SkillDetailDrawer({ node, foundation, evidence, bridge, brandedHost, grades, onClose }: {
  node: DashboardNode;
  foundation: { id: string; title: string }[];
  evidence: MapEvidence;
  bridge?: DashboardBridge;
  brandedHost: boolean;
  grades: SubjectGrades;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const practice = bridge ? dashboardLessonPath(bridge, brandedHost) : skillCheckPath(node.id, brandedHost, -1);
  const status = evidence.status;
  const proved = status === "mastered" || status === "inferred_mastered";
  const detail = status === "inferred_mastered" ? "Likely mastered based on " + evidence.source.title
    : status === "mastered" ? "Mastered" : status === "gap" ? "Needs practice"
      : status === "in_progress" ? "In progress" : "Not assessed";

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return <dialog id="oc-skill-drawer" ref={dialog} aria-labelledby={title} className="oc-skill-drawer" onClose={onClose}>
    <div className="oc-skill-drawer-inner">
      <header>
        <p>{formatGradeEquivalent(node.grade_equivalent)}</p>
        <button className="oc-skill-drawer-close" type="button" aria-label="Close skill details" autoFocus
          onClick={() => dialog.current?.close()}><X size={21} aria-hidden="true" /></button>
        <h2 id={title}>{node.title}</h2>
        <p className="oc-skill-evidence" data-evidence={status}>
          {proved && <Check size={17} aria-hidden="true" />}{detail}
        </p>
      </header>
      {node.missedPrompts?.length ? <section><h3>What to revisit</h3><ul>{node.missedPrompts.map(p => <li key={p}>{p}</li>)}</ul></section> : null}
      {foundation.length > 0 && <section><h3>Practice this first</h3><p>{foundation.map(s => s.title).join(" → ")}</p>
        <a className="oc-inline-link" href={skillCheckPath(foundation[0].id, brandedHost, -1)}>Practice {foundation[0].title}</a></section>}
      <div className="oc-skill-drawer-actions">
        <TactileLink href={skillCheckPath(node.id, brandedHost)}>
          <FlaskConical size={17} aria-hidden="true" /> Skill check · 4 questions
        </TactileLink>
        <TactileLink href={practice} variant="secondary">
          <BookOpen size={17} aria-hidden="true" /> {bridge ? "Open lesson" : "Guided practice"}
        </TactileLink>
      </div>
      <OttoCompanionDrawer brandedHost={brandedHost} grades={grades} skillId={node.id} title={node.title} stage="example" material={bridge?.concept ?? node.title} />
      {bridge && <p className="oc-skill-drawer-concept">{bridge.concept}</p>}
      <section className="oc-skill-subskills" aria-label="Skills to practice">
        <h3>Break down the skill</h3>
        <ul>
          {skillPracticeSteps(node).map((step, index) => <li key={step}>
            <span>{step}</span>
            <a className="oc-inline-link" href={skillCheckPath(node.id, brandedHost, index)}
              aria-label={"Practice this step, " + step}>
              Practice this step <ArrowRight size={16} aria-hidden="true" />
            </a>
          </li>)}
        </ul>
      </section>
    </div>
  </dialog>;
}
