"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, Check } from "lucide-react";
import type { DiagnosticResult, EvaluatedResponse } from "@/lib/irt";
import {
  DOMAIN_META,
  DOMAIN_ORDER,
  QUESTIONS_BY_DOMAIN,
  type CalibratedQuestion,
  type DomainId,
  type TierId,
} from "@/lib/questions";

interface SubSkillDrawerProps {
  result: DiagnosticResult;
  expandedDomain: DomainId | null;
  onToggleDomain: (domain: DomainId) => void;
}

const TIERS: Array<{ id: TierId; label: string }> = [
  { id: "middle_school", label: "Middle School" },
  { id: "high_school", label: "High School" },
  { id: "college", label: "College" },
];

type NodeStatus = "verified" | "gap" | "unmapped";

interface SubSkillNode {
  question: CalibratedQuestion;
  status: NodeStatus;
  response?: EvaluatedResponse;
}

export function SubSkillDrawer({
  result,
  expandedDomain,
  onToggleDomain,
}: SubSkillDrawerProps) {
  const [selectedGapId, setSelectedGapId] = useState<string | null>(null);

  const responseByQuestionId = useMemo(() => {
    const map = new Map<string, EvaluatedResponse>();
    for (const r of result.responses) {
      map.set(r.questionId, r);
    }
    return map;
  }, [result.responses]);

  const totalMapped = result.responses.length;
  const totalUnmapped = Math.max(0, 48 - totalMapped);

  return (
    <section id="axis-breakdown" className="pt-2">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Your 4-Axis Skill Breakdown
          </h2>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Tap any domain (or any vertex on the radar) to inspect verified skills,
            micro-gaps, and unmapped nodes.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-medium">
          <span className="text-blue-300">✓ Verified</span>
          <span className="text-amber-300">• Micro-Gap</span>
          <span className="text-slate-400">○ Unmapped</span>
        </div>
      </div>

      {/* 4-Row Expandable Dark Cards */}
      <div className="space-y-3">
        {DOMAIN_ORDER.map((domainId) => {
          const scoreObj = result.domainScores[domainId];
          const allDomainQuestions = QUESTIONS_BY_DOMAIN[domainId];
          const nodes: SubSkillNode[] = allDomainQuestions.map((q) => {
            const resp = responseByQuestionId.get(q.id);
            if (!resp) {
              return { question: q, status: "unmapped" };
            }
            return {
              question: q,
              status: resp.isCorrect ? "verified" : "gap",
              response: resp,
            };
          });

          const mappedCount = nodes.filter((n) => n.status !== "unmapped").length;
          const unmappedCount = nodes.length - mappedCount;
          const isOpen = expandedDomain === domainId;

          const activeGapNode =
            nodes.find(
              (n) => n.status === "gap" && n.question.id === selectedGapId,
            ) ||
            nodes.find((n) => n.status === "gap") ||
            null;

          let staggerCounter = 0;

          return (
            <div
              key={domainId}
              id={`axis-${domainId}`}
              className={`overflow-hidden rounded-2xl border transition ${
                isOpen
                  ? "border-blue-500/45 bg-[#101A2D]"
                  : "border-slate-800 bg-[#0D1525] hover:border-slate-700"
              }`}
            >
              {/* Trigger Row */}
              <button
                type="button"
                onClick={() => onToggleDomain(domainId)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between px-4 py-4 text-left sm:px-5"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-display text-base font-bold text-white">
                    {DOMAIN_META[domainId].label}
                  </span>
                  <span className="rounded-lg bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-300">
                    {scoreObj.gradeEquivalent}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden text-xs text-slate-400 sm:inline">
                    {mappedCount} of 12 sub-skills mapped
                  </span>
                  <span className="font-display text-sm font-bold text-white">
                    {scoreObj.score}
                    <span className="text-slate-500">/100</span>
                  </span>
                  <span
                    className={`text-slate-400 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  >
                    ▾
                  </span>
                </div>
              </button>

              {/* Expanded Drawer with 40ms Staggered Pills */}
              {isOpen ? (
                <div className="border-t border-slate-800/80 px-4 pb-4 pt-3 sm:px-5">
                  <div className="mb-2 text-xs text-slate-400 sm:hidden">
                    {mappedCount} of 12 sub-skills mapped
                  </div>

                  {TIERS.map((tier) => {
                    const tierNodes = nodes.filter(
                      (n) => n.question.tier === tier.id,
                    );
                    return (
                      <div
                        key={tier.id}
                        className="grid gap-2 py-2 sm:grid-cols-12 sm:items-center"
                      >
                        <div className="text-[11px] font-bold tracking-wider text-slate-400 uppercase sm:col-span-3">
                          {tier.label}
                        </div>

                        <div className="flex flex-wrap gap-2 sm:col-span-9">
                          {tierNodes.map((node) => {
                            const delayMs = staggerCounter * 40;
                            staggerCounter += 1;

                            if (node.status === "verified") {
                              return (
                                <span
                                  key={node.question.id}
                                  style={{ animationDelay: `${delayMs}ms` }}
                                  title={`Verified (${node.question.gradeEquivalent}): ${node.question.explanation}`}
                                  className="animate-pill-in pill-verified inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-semibold"
                                >
                                  <Check className="h-3.5 w-3.5 shrink-0" />
                                  {node.question.subSkill}
                                </span>
                              );
                            }

                            if (node.status === "gap") {
                              const isPicked = selectedGapId === node.question.id;
                              return (
                                <button
                                  key={node.question.id}
                                  type="button"
                                  style={{ animationDelay: `${delayMs}ms` }}
                                  onClick={() =>
                                    setSelectedGapId(
                                      isPicked ? null : node.question.id,
                                    )
                                  }
                                  title={node.question.explanation}
                                  className={`animate-pill-in pill-gap inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-semibold transition ${
                                    isPicked ? "ring-1 ring-amber-400" : ""
                                  }`}
                                >
                                  • {node.question.subSkill}
                                </button>
                              );
                            }

                            return (
                              <span
                                key={node.question.id}
                                style={{ animationDelay: `${delayMs}ms` }}
                                className="animate-pill-in pill-unmapped inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-medium"
                              >
                                {node.question.subSkill}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {/* Micro-Gap 1-line insight */}
                  {activeGapNode ? (
                    <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      <div>
                        <p className="font-semibold text-amber-200">
                          Micro-Gap · {activeGapNode.question.subSkill} (
                          {activeGapNode.question.gradeEquivalent})
                        </p>
                        <p className="mt-0.5 text-slate-200">
                          {activeGapNode.question.explanation}
                        </p>
                        <p className="mt-1 text-emerald-300">
                          Bridge: {activeGapNode.question.transferHook}
                        </p>
                      </div>
                    </div>
                  ) : null}

                  {/* 3-Min -> 9-Min Deep Dive Footer CTA */}
                  {unmappedCount > 0 ? (
                    <div className="mt-3 flex flex-col items-start justify-between gap-3 border-t border-slate-800/80 pt-3.5 sm:flex-row sm:items-center">
                      <span className="text-xs text-slate-400">
                        <strong className="text-slate-200">
                          {unmappedCount} sub-skills
                        </strong>{" "}
                        still unmapped in {DOMAIN_META[domainId].label}.
                      </span>
                      <Link
                        href={`/diagnostic?mode=deep&resume=${encodeURIComponent(result.slug)}`}
                        className="btn-secondary rounded-xl px-4 py-2 text-xs font-semibold text-blue-300"
                      >
                        Unlock all 12 {DOMAIN_META[domainId].shortLabel} sub-skills (9-min
                        Deep Dive) →
                      </Link>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Global 9-Min Deep Dive Strip */}
      {totalUnmapped > 0 ? (
        <div className="mt-4 flex flex-col items-start justify-between gap-4 rounded-2xl border border-blue-500/30 bg-blue-500/10 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold tracking-wider text-blue-300 uppercase">
              {totalMapped} of 48 Sub-Skills Mapped
            </p>
            <p className="mt-0.5 text-sm text-slate-200">
              Skip your first {totalMapped} answers and complete the remaining{" "}
              <strong className="text-white">{totalUnmapped}</strong> skills in a 9-minute
              Deep Dive.
            </p>
          </div>
          <Link
            href={`/diagnostic?mode=deep&resume=${encodeURIComponent(result.slug)}`}
            className="btn-primary shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold"
          >
            Map All 48 Sub-Skills →
          </Link>
        </div>
      ) : null}
    </section>
  );
}
