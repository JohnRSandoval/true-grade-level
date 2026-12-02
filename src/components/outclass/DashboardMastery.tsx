"use client";

import { ArrowRight, ChevronDown } from "lucide-react";
import { useState } from "react";
import { MasteryHexChart } from "./MasteryHexChart";
import { OutclassCard } from "./ui/OutclassCard";
import { TactileLink } from "./ui/TactileButton";
import type { DashboardBridge, DashboardNode, SubjectGrades } from "@/lib/outclass/dashboard";
import { subjectIds } from "@/lib/outclass/generation/schemas";
import { formatGradeEquivalent } from "@/lib/outclass/grades";
import { lessonRouteId } from "@/lib/outclass/lessons/route-id";
import { durationOptions, subjectLabels } from "@/lib/outclass/onboarding";
import { outclassPath } from "@/lib/outclass/routing";
import { playOutclassSound } from "@/lib/outclass/sound";
import type { OutclassMasteryStatus, OutclassSkillTier, OutclassSubjectId } from "@/lib/outclass/types";

const tierLabels: Record<OutclassSkillTier, string> = {
  elementary: "Elementary · K–5", middle_school: "Middle school · 6–8",
  high_school: "High school · 9–12", college: "College · Years 1–6",
};
const tiers = ["elementary", "middle_school", "high_school", "college"] as const;
const statusLabels: Record<OutclassMasteryStatus, string> = {
  mastered: "Mastered", in_progress: "In progress", gap: "Micro-gap", unmapped: "Unmapped",
};

function lessonHref(bridge: DashboardBridge, brandedHost: boolean) {
  return outclassPath("/learn/" + lessonRouteId(bridge.source.id, bridge.target.id, bridge.widget), brandedHost);
}

export function DashboardMastery({
  brandedHost, grades, nodes, bridges, initialSubject,
}: {
  brandedHost: boolean;
  grades: SubjectGrades;
  nodes: DashboardNode[];
  bridges: DashboardBridge[];
  initialSubject?: OutclassSubjectId;
}) {
  const recommendation = bridges[0];
  const [selected, setSelected] = useState<OutclassSubjectId>(initialSubject ?? recommendation?.target.subject_id ?? subjectIds[0]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const bridgeByTarget = new Map(bridges.map(bridge => [bridge.target.id, bridge]));
  const subject = nodes.filter(node => node.subject_id === selected);

  return (
    <>
      <div className="oc-mastery-layout">
        <OutclassCard className="oc-mastery-card">
          <h2>Mastery graph</h2>
          <p>Select a subject to explore its skills.</p>
          <MasteryHexChart grades={grades} selected={selected} onSelect={next => {
            setSelected(next);
            setExpanded(null);
            void playOutclassSound("tap");
          }} />
          <div className="oc-mastery-ring-legend" aria-label="Grade rings, from inside to outside">
            {Object.values(tierLabels).map(label => <span key={label}>{label}</span>)}
          </div>
        </OutclassCard>
        <div className="oc-mastery-rail">
          <OutclassCard className="oc-mastery-card">
            <h2>Recommended bridge</h2>
            {recommendation ? (
              <>
                <p>Use <strong>{recommendation.source.title}</strong> to practice <strong>{recommendation.target.title}</strong>.</p>
                <p>{recommendation.concept}</p>
                <TactileLink href={lessonHref(recommendation, brandedHost)}>Start lesson <ArrowRight size={16} aria-hidden="true" /></TactileLink>
              </>
            ) : <p>A bridge will appear here after the diagnostic identifies a strength that connects to a skill you can practice.</p>}
          </OutclassCard>
          <OutclassCard className="oc-mastery-card">
            <h2>Diagnostic</h2>
            <div className="oc-mastery-durations">
              {durationOptions.map(option => <TactileLink key={option.value} variant="secondary"
                href={outclassPath(`/diagnostic?duration=${option.value}`, brandedHost)}>
                {option.value} min <span>{option.title}</span>
              </TactileLink>)}
            </div>
          </OutclassCard>
        </div>
      </div>
      <OutclassCard className="oc-mastery-card oc-skill-tree">
        <h2>{subjectLabels[selected]} skill tree</h2>
        <p aria-live="polite">{subject.filter(node => node.status === "mastered").length} of {subject.length} skills mastered</p>
        {tiers.map(tier => {
          const available = subject.filter(node => node.tier === tier);
          if (!available.length) return null;
          return <section key={tier} className="oc-skill-tier" aria-label={tierLabels[tier]}>
            <h3>{tierLabels[tier]}</h3>
            <ul>
              {available.map(node => {
                const bridge = bridgeByTarget.get(node.id);
                const open = expanded === node.id;
                return <li key={node.id}>
                  <button className="oc-skill-node" type="button" aria-expanded={open}
                    onClick={() => setExpanded(open ? null : node.id)}>
                    <span>{node.title}</span>
                    <small data-status={node.status}>{statusLabels[node.status]}</small>
                    <ChevronDown size={16} aria-hidden="true" />
                  </button>
                  {open && <div className="oc-skill-details">
                    <p>{formatGradeEquivalent(node.grade_equivalent)}</p>
                    {bridge && <>
                      <p>{bridge.concept}</p>
                      <TactileLink href={lessonHref(bridge, brandedHost)}>Practice from {subjectLabels[bridge.source.subject_id]}</TactileLink>
                    </>}
                  </div>}
                </li>;
              })}
            </ul>
          </section>;
        })}
      </OutclassCard>
    </>
  );
}
