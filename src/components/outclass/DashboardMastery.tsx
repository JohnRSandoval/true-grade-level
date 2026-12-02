"use client";

import { ArrowRight, Check, Circle, Dot, LockKeyhole, Play, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { MasteryHexChart } from "./MasteryHexChart";
import { TactileLink } from "./ui/TactileButton";
import { dashboardLessonPath, type DashboardBridge, type DashboardNode, type SubjectGrades } from "@/lib/outclass/dashboard";
import { subjectIds } from "@/lib/outclass/generation/schemas";
import { formatGradeEquivalent } from "@/lib/outclass/grades";
import { subjectLabels } from "@/lib/outclass/onboarding";
import { playOutclassSound } from "@/lib/outclass/sound";
import type { OutclassSkillTier, OutclassSubjectId } from "@/lib/outclass/types";

const tiers = [
  { id: "elementary", title: "K–5", label: "Elementary" },
  { id: "middle_school", title: "6–8", label: "Middle school" },
  { id: "high_school", title: "9–12", label: "High school" },
  { id: "college", title: "College", label: "College Years 1–6" },
] as const;
const skillStates = {
  mastered: { icon: Check, label: "Mastered" },
  next: { icon: Play, label: "Up next" },
  gap: { icon: TriangleAlert, label: "Micro-gap" },
  in_progress: { icon: Dot, label: "In progress" },
  unmapped: { icon: LockKeyhole, label: "Unmapped" },
} as const;
const routePositions = [10, 22, 34, 25, 13, 20, 31, 19];

function startingTier(nodes: DashboardNode[], subject: OutclassSubjectId, bridges: DashboardBridge[], grade: number | null): OutclassSkillTier {
  const next = bridges.find(bridge => bridge.target.subject_id === subject);
  if (next) return next.target.tier;
  const skill = nodes.filter(node => node.subject_id === subject && node.status === "mastered").at(-1);
  if (skill) return skill.tier;
  if (grade !== null) return grade < 6 ? "elementary" : grade < 9 ? "middle_school" : grade < 13 ? "high_school" : "college";
  return tiers.find(tier => nodes.some(node => node.subject_id === subject && node.tier === tier.id))?.id ?? "elementary";
}

export function DashboardMastery({ brandedHost, grades, nodes, bridges, initialSubject, grade, share }: {
  brandedHost: boolean;
  grades: SubjectGrades;
  nodes: DashboardNode[];
  bridges: DashboardBridge[];
  initialSubject?: OutclassSubjectId;
  grade: number | null;
  share?: ReactNode;
}) {
  const first = initialSubject ?? bridges[0]?.target.subject_id ?? subjectIds[0];
  const [selected, setSelected] = useState<OutclassSubjectId>(first);
  const [tier, setTier] = useState(() => startingTier(nodes, first, bridges, grade));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const skillFocus = useRef<HTMLDivElement>(null);
  const subject = nodes.filter(node => node.subject_id === selected);
  const visible = subject.filter(node => node.tier === tier);
  const next = bridges.find(bridge => bridge.target.subject_id === selected && bridge.target.tier === tier && bridge.target.status !== "gap");
  const active = selectedId ? visible.find(node => node.id === selectedId) : null;
  const activeBridge = active ? bridges.find(bridge => bridge.target.id === active.id) : null;
  const points = visible.map((_, index) => routePositions[index % routePositions.length] + "," + (index + 0.5) * 10).join(" ");
  const mastered = subject.filter(node => node.status === "mastered").length;

  useEffect(() => {
    if (selectedId) skillFocus.current?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  return (
    <section className="oc-app-panel oc-map-panel" aria-labelledby="oc-map-heading">
      <h1 id="oc-map-heading">Map</h1>
      {share}
      <div className="oc-mastery-layout">
        <section className="oc-mastery-card" aria-labelledby="oc-mastery-heading">
          <h2 id="oc-mastery-heading">Mastery graph</h2>
          <MasteryHexChart grades={grades} selected={selected} onSelect={subjectId => {
            setSelected(subjectId);
            setTier(startingTier(nodes, subjectId, bridges, grade));
            setSelectedId(null);
            void playOutclassSound("tap");
          }} />
          <p className="oc-mastery-ring-legend">Grade rings · K–5, 6–8, 9–12, college</p>
        </section>

        <section className="oc-skill-path" aria-labelledby="oc-skill-path-heading">
          <header>
            <h2 id="oc-skill-path-heading">{subjectLabels[selected]} skill path</h2>
            <p aria-live="polite">{mastered} of {subject.length} skills mastered</p>
          </header>
          <div className="oc-path-tiers" role="group" aria-label="School tier">
            {tiers.map(option => (
              <button key={option.id} type="button" aria-pressed={tier === option.id} aria-label={option.label}
                disabled={!subject.some(node => node.tier === option.id)}
                onClick={() => { setTier(option.id); setSelectedId(null); void playOutclassSound("tap"); }}>
                {option.title}
              </button>
            ))}
          </div>
          {visible.length > 0 ? (
            <div className="oc-skill-route">
              <svg className="oc-skill-track" viewBox={"0 0 100 " + visible.length * 10}
                preserveAspectRatio="none" aria-hidden="true">
                <polyline points={points} vectorEffect="non-scaling-stroke" />
              </svg>
              <ol aria-label={tiers.find(option => option.id === tier)?.label + " skills"}>
                {visible.map((node, index) => {
                  const state = node.id === next?.target.id ? "next" : node.status;
                  const { icon: Icon, label } = skillStates[state];
                  return (
                    <li key={node.id} style={{ "--step-x": routePositions[index % routePositions.length] + "%" } as CSSProperties}>
                      <button type="button" className="oc-skill-step" data-skill-state={state}
                        aria-pressed={selectedId === node.id} aria-controls="oc-skill-focus"
                        onClick={() => { setSelectedId(node.id); void playOutclassSound("tap"); }}>
                        <span className="oc-skill-marker"><Icon size={18} aria-hidden="true" /></span>
                        <span className="oc-skill-label"><strong>{node.title}</strong><small>{label}</small></span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : <p className="oc-review-unavailable"><Circle size={14} aria-hidden="true" /> No skills are available in this tier.</p>}
          <div id="oc-skill-focus" ref={skillFocus} hidden={!active} className="oc-skill-focus">
            {active && <>
              <div><strong>{active.title}</strong><span className="oc-grade-chip">{formatGradeEquivalent(active.grade_equivalent)}</span></div>
              {activeBridge && <>
                <p>{activeBridge.concept}</p>
                <TactileLink href={dashboardLessonPath(activeBridge, brandedHost)}>
                  Practice from {subjectLabels[activeBridge.source.subject_id]} <ArrowRight size={16} aria-hidden="true" />
                </TactileLink>
              </>}
            </>}
          </div>
        </section>
      </div>
    </section>
  );
}
