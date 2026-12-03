"use client";

import { Check, Circle, Dot, Play, TriangleAlert } from "lucide-react";
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { MasteryHexChart } from "./MasteryHexChart";
import { foundationPath } from "@/lib/outclass/mastery-graph";
import { SkillDetailDrawer } from "./SkillDetailDrawer";
import type { DashboardBridge, DashboardNode, SubjectGrades } from "@/lib/outclass/dashboard";
import { prerequisiteMastery } from "@/lib/outclass/mastery-graph";
import { playOutclassSound } from "@/lib/outclass/sound";
import { outclassSubjectTitle, type SubjectOption } from "@/lib/outclass/subjects";
import type { OutclassSkillTier } from "@/lib/outclass/types";

const tiers = [
  { id: "elementary", title: "K–5", label: "Elementary" },
  { id: "middle_school", title: "6–8", label: "Middle school" },
  { id: "high_school", title: "9–12", label: "High school" },
  { id: "college", title: "College", label: "College Years 1–6" },
] as const;
const skillStates = {
  mastered: { icon: Check, label: "Mastered" },
  inferred_mastered: { icon: Check, label: "Inferred mastered" },
  next: { icon: Play, label: "Up next" },
  gap: { icon: TriangleAlert, label: "Micro-gap" },
  in_progress: { icon: Dot, label: "In progress" },
  unmapped: { icon: Circle, label: "Unmapped" },
} as const;
const routePositions = [10, 22, 34, 25, 13, 20, 31, 19];

function startingTier(nodes: DashboardNode[], subject: string, bridges: DashboardBridge[], grade: number | null): OutclassSkillTier {
  const next = bridges.find(bridge => bridge.target.subject_id === subject);
  if (next) return next.target.tier;
  const skill = nodes.filter(node => node.subject_id === subject && node.status === "mastered").at(-1);
  if (skill) return skill.tier;
  if (grade !== null) return grade < 6 ? "elementary" : grade < 9 ? "middle_school" : grade < 13 ? "high_school" : "college";
  return tiers.find(tier => nodes.some(node => node.subject_id === subject && node.tier === tier.id))?.id ?? "elementary";
}

export function DashboardMastery({ brandedHost, grades, subjects, nodes, bridges, initialSubject, grade, share }: {
  brandedHost: boolean;
  grades: SubjectGrades;
  subjects: readonly SubjectOption[];
  nodes: DashboardNode[];
  bridges: DashboardBridge[];
  initialSubject?: string;
  grade: number | null;
  share?: ReactNode;
}) {
  const requested = initialSubject ?? bridges[0]?.target.subject_id;
  const first = subjects.find(({ id }) => id === requested)?.id ?? subjects[0]?.id;
  const [selection, setSelected] = useState(first);
  const selected = subjects.some(({ id }) => id === selection) ? selection : first;
  const [tier, setTier] = useState(() => first ? startingTier(nodes, first, bridges, grade) : "elementary");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const evidence = useMemo(() => prerequisiteMastery(nodes), [nodes]);
  const subject = nodes.filter(node => node.subject_id === selected);
  const visible = subject.filter(node => node.tier === tier);
  const next = bridges.find(bridge => bridge.target.subject_id === selected && bridge.target.tier === tier
    && bridge.target.status !== "gap" && evidence.get(bridge.target.id)?.status !== "inferred_mastered");
  const active = selectedId ? visible.find(node => node.id === selectedId) : null;
  const activeBridge = active ? bridges.find(bridge => bridge.target.id === active.id) : undefined;
  const points = visible.map((_, index) => routePositions[index % routePositions.length] + "," + (index + 0.5) * 10).join(" ");
  const mastered = subject.filter(node => node.status === "mastered").length;
  const inferred = subject.filter(node => evidence.get(node.id)?.status === "inferred_mastered").length;
  const mapped = subjects.filter(({ id }) => grades[id] != null).length;

  return (
    <section className="oc-app-panel oc-map-panel" aria-labelledby="oc-map-heading">
      <h1 id="oc-map-heading">Map</h1>
      {share}
      <div className="oc-mastery-layout">
        <section className="oc-mastery-card" aria-labelledby="oc-mastery-heading">
          <h2 id="oc-mastery-heading">Mastery graph</h2>
          <MasteryHexChart grades={grades} subjects={subjects} selected={selected} onSelect={subjectId => {
            setSelected(subjectId);
            setTier(startingTier(nodes, subjectId, bridges, grade));
            setSelectedId(null);
            void playOutclassSound("tap");
          }} />
          {subjects.length > 0 && <p className="oc-mastery-ring-legend">
            {mapped} of {subjects.length} {subjects.length === 1 ? "subject" : "subjects"} mapped
            {subjects.length >= 3 && <> · Grade rings K–5, 6–8, 9–12, college</>}
          </p>}
        </section>

        {selected && <section className="oc-skill-path" aria-labelledby="oc-skill-path-heading">
          <header>
            <h2 id="oc-skill-path-heading">{outclassSubjectTitle(subjects, selected)} skill path</h2>
            <p aria-live="polite">{mastered} of {subject.length} directly mastered
              {inferred > 0 && <> · {inferred} inferred</>}</p>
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
                  const proof = evidence.get(node.id);
                  const state = node.id === next?.target.id ? "next" : proof?.status ?? node.status;
                  const { icon: Icon, label } = skillStates[state];
                  const explanation = proof?.status === "inferred_mastered" ? "Evidenced by " + proof.source.title : undefined;
                  return (
                    <li key={node.id} style={{ "--step-x": routePositions[index % routePositions.length] + "%" } as CSSProperties}>
                      <button type="button" className="oc-skill-step" data-skill-state={state} title={explanation}
                        aria-haspopup="dialog" aria-expanded={selectedId === node.id}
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
          {active && <SkillDetailDrawer grades={grades} foundation={foundationPath(nodes, active.id)} node={active} bridge={activeBridge} brandedHost={brandedHost}
            evidence={evidence.get(active.id) ?? { status: active.status }} onClose={() => setSelectedId(null)} />}
        </section>}
      </div>
    </section>
  );
}
