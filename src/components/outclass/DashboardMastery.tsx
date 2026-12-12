"use client";

import { Check, Circle, Dot, Play, TriangleAlert } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { coverageCheckPath } from "@/lib/outclass/skill-check-contract";
import { outclassPath } from "@/lib/outclass/routing";
import { assessmentLink } from "./diagnostic/SubjectPicker";
import styles from "./StudyLinks.module.css";
import { strandProgress, subjectCoverage } from "@/lib/outclass/learning-plan";
import { strandFor } from "@/lib/outclass/strands";
import "./learning-plan.css";
import { MasteryHexChart } from "./MasteryHexChart";
import { foundationPath } from "@/lib/outclass/mastery-graph";
import { SkillDetailDrawer } from "./SkillDetailDrawer";
import type { DashboardBridge, DashboardNode, SubjectGrades } from "@/lib/outclass/dashboard";
import { prerequisiteMastery } from "@/lib/outclass/mastery-graph";
import { playOutclassSound } from "@/lib/outclass/sound";
import { isAssessedSubject, outclassSubjectTitle, type SubjectOption } from "@/lib/outclass/subjects";
import type { OutclassSkillTier } from "@/lib/outclass/types";

const tiers = [
  { id: "elementary", title: "K–5", label: "Elementary" },
  { id: "middle_school", title: "6–8", label: "Middle school" },
  { id: "high_school", title: "9–12", label: "High school" },
  { id: "college", title: "College", label: "College Years 1–6" },
] as const;
const skillStates = {
  mastered: { icon: Check, label: "Mastered" },
  inferred_mastered: { icon: Check, label: "Likely mastered" },
  next: { icon: Play, label: "Up next" },
  gap: { icon: TriangleAlert, label: "Needs practice" },
  in_progress: { icon: Dot, label: "In progress" },
  unmapped: { icon: Circle, label: "Not assessed" },
} as const;

function startingTier(nodes: DashboardNode[], subject: string, bridges: DashboardBridge[], grade: number | null): OutclassSkillTier {
  const next = bridges.find(bridge => bridge.target.subject_id === subject);
  if (next) return next.target.tier;
  const skill = nodes.filter(node => node.subject_id === subject && node.status === "mastered").at(-1);
  if (skill) return skill.tier;
  if (grade !== null) return grade < 6 ? "elementary" : grade < 9 ? "middle_school" : grade < 13 ? "high_school" : "college";
  return tiers.find(tier => nodes.some(node => node.subject_id === subject && node.tier === tier.id))?.id ?? "elementary";
}

export function DashboardMastery({ brandedHost, grades, subjects, nodes, bridges, initialSubject, grade, share, canReviewWork }: {
  brandedHost: boolean;
  grades: SubjectGrades;
  subjects: readonly SubjectOption[];
  nodes: DashboardNode[];
  bridges: DashboardBridge[];
  initialSubject?: string;
  grade: number | null;
  share?: ReactNode;
  canReviewWork?: boolean;
}) {
  const requested = initialSubject ?? bridges[0]?.target.subject_id;
  const first = subjects.find(({ id }) => id === requested)?.id ?? subjects[0]?.id;
  const [selection, setSelected] = useState(first);
  const selected = subjects.some(({ id }) => id === selection) ? selection : first;
  const [tier, setTier] = useState(() => first ? startingTier(nodes, first, bridges, grade) : "elementary");
  const [topic, setTopic] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const evidence = useMemo(() => prerequisiteMastery(nodes), [nodes]);
  const subject = nodes.filter(node => node.subject_id === selected).sort((a, b) => a.grade_equivalent - b.grade_equivalent);
  const topics = strandProgress(subject, evidence);
  const coverage = subjectCoverage(nodes, selected, grades[selected] ?? grade);
  const group = topics.find(entry => entry.id === topic);
  const visible = subject.filter(node => group ? strandFor(node.slug).id === group.id
    : topic === "gaps" ? node.status === "gap" : topic === "untested" ? node.status === "unmapped" : node.tier === tier);
  const next = bridges.find(bridge => visible.some(n => n.id === bridge.target.id)
    && bridge.target.status !== "gap" && evidence.get(bridge.target.id)?.status !== "inferred_mastered");
  const active = selectedId ? visible.find(node => node.id === selectedId) : null;
  const activeBridge = active ? bridges.find(bridge => bridge.target.id === active.id) : undefined;
  const mastered = subject.filter(node => node.status === "mastered").length;
  const inferred = subject.filter(node => evidence.get(node.id)?.status === "inferred_mastered").length;
  const mapped = subjects.filter(({ id }) => grades[id] != null).length;

  return (
    <section className="oc-app-panel oc-map-panel" aria-labelledby="oc-map-heading">
      <header className="oc-map-heading"><h1 id="oc-map-heading">Skill map</h1>{share}</header>
      <div className="oc-mastery-layout">
        <section className="oc-mastery-card" aria-labelledby="oc-mastery-heading">
          <h2 id="oc-mastery-heading">Subject levels</h2>
          <p>Choose a subject to see its skills and practice options.</p>
          <MasteryHexChart grades={grades} subjects={subjects} selected={selected} onSelect={subjectId => {
            setSelected(subjectId);
            setTopic("");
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
            <p aria-live="polite">{mastered} of {subject.length} skills mastered
              {inferred > 0 && <> · {inferred} likely mastered</>}</p>
            {coverage.total > 0 && <p>{coverage.checked} of {coverage.total} checked directly</p>}
            {(coverage.next || isAssessedSubject(selected)) && <nav className={styles.subject} aria-label="Subject checks">
              {coverage.next && <a href={coverageCheckPath(coverage.next.id, brandedHost)}
                title={coverage.next.title}>Check next skill</a>}
              {isAssessedSubject(selected) && <a href={assessmentLink(outclassPath("/diagnostic", brandedHost), undefined, selected)}>
                {outclassSubjectTitle(subjects, selected)} assessment
              </a>}
            </nav>}
          </header>
          <label className="oc-topic-picker">
            Browse skills
            <select value={topic} onChange={event => { setTopic(event.target.value); setSelectedId(null); }}>
              <option value="">By grade level</option>
              <option value="gaps">Needs practice ({subject.filter(n => n.status === "gap").length})</option>
              <option value="untested">Not directly tested ({subject.filter(n => n.status === "unmapped").length})</option>
              <optgroup label="By topic · all grades">{topics.map(entry =>
                <option key={entry.id} value={entry.id}>{entry.title} ({entry.assessed}/{entry.total} checked)</option>)}</optgroup>
            </select>
          </label>
          {group && <p className="oc-topic-progress" aria-live="polite">
            {group.mastered} mastered · {group.inProgress} in progress · {group.gaps} need practice · {group.untested} not directly tested
          </p>}
          {!topic && <div className="oc-path-tiers" role="group" aria-label="School tier">
            {tiers.map(option => (
              <button key={option.id} type="button" aria-pressed={tier === option.id} aria-label={option.title + ", " + option.label}
                disabled={!subject.some(node => node.tier === option.id)}
                onClick={() => { setTier(option.id); setSelectedId(null); void playOutclassSound("tap"); }}>
                {option.title}
              </button>
            ))}
          </div>}
          {visible.length > 0 ? (
            <div className="oc-skill-route">
              <ol aria-label={(group?.title ?? (topic || tiers.find(option => option.id === tier)?.label)) + " skills"}>
                {visible.map(node => {
                  const proof = evidence.get(node.id);
                  const state = node.id === next?.target.id ? "next" : proof?.status ?? node.status;
                  const { icon: Icon, label } = skillStates[state];
                  const explanation = proof?.status === "inferred_mastered" ? "Based on " + proof.source.title : undefined;
                  return (
                    <li key={node.id}>
                      <button type="button" className="oc-skill-step" data-skill-state={state} title={explanation}
                        aria-haspopup="dialog" aria-expanded={selectedId === node.id}
                        onClick={() => { setSelectedId(node.id); void playOutclassSound("tap"); }}>
                        <span className="oc-skill-marker"><Icon size={18} aria-hidden="true" /></span>
                        <span className="oc-skill-label"><strong>{node.title}</strong><small>{label} · {group ? tiers.find(t => t.id === node.tier)?.label : strandFor(node.slug).title}</small></span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : <p className="oc-review-unavailable"><Circle size={14} aria-hidden="true" /> {topic === "gaps" ? "No gaps confirmed yet." : topic === "untested" ? "You’ve checked every skill in this subject." : "No skills are available in this tier."}</p>}
          {active && <SkillDetailDrawer grades={grades} foundation={foundationPath(nodes, active.id)} node={active} bridge={activeBridge} brandedHost={brandedHost} canReviewWork={canReviewWork}
            evidence={evidence.get(active.id) ?? { status: active.status }} onClose={() => setSelectedId(null)} />}
        </section>}
      </div>
    </section>
  );
}
