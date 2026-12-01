"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, Circle, Cpu, FlaskConical, Minus, Quote, Sigma } from "lucide-react";
import { DOMAIN_META, type DomainId, type TierId } from "@/lib/domains";
import type { resultEvidence } from "@/lib/pilot-diagnostic";
import type { LessonProgress } from "@/lib/pilot-types";

type Evidence = ReturnType<typeof resultEvidence>;
type Subject = Evidence[number];
type Skill = Subject["skills"][number];

export interface SkillSelection {
  domain: DomainId;
  skillId?: string;
}

const SUBJECT_STYLES = {
  quantitative_math: { icon: Sigma, color: "bg-sky-400/10 text-sky-300 ring-sky-400/20" },
  systems_and_cs: { icon: Cpu, color: "bg-teal-400/10 text-teal-300 ring-teal-400/20" },
  verbal_and_rhetoric: { icon: Quote, color: "bg-indigo-400/10 text-indigo-300 ring-indigo-400/20" },
  scientific_reasoning: { icon: FlaskConical, color: "bg-amber-400/10 text-amber-300 ring-amber-400/20" },
} satisfies Record<DomainId, { icon: typeof Sigma; color: string }>;

const TIERS: { id: TierId; label: string }[] = [
  { id: "middle_school", label: "Middle school topics" },
  { id: "high_school", label: "High school topics" },
  { id: "college", label: "College topics" },
];

const STATUS = {
  correct: {
    icon: Check, label: "Correct",
    mark: "bg-emerald-300",
    pill: "border-emerald-500/30 bg-emerald-400/10 text-emerald-200",
  },
  incorrect: {
    icon: Minus, label: "Missed",
    mark: "bg-amber-300",
    pill: "border-amber-500/30 bg-amber-400/10 text-amber-200",
  },
  untested: {
    icon: Circle, label: "Untested",
    mark: "bg-slate-700",
    pill: "border-dashed border-slate-700 bg-slate-900/60 text-slate-400",
  },
} as const;

function Coverage({ subject }: { subject: Subject }) {
  const counts = {
    correct: subject.correct,
    incorrect: subject.answered - subject.correct,
    untested: subject.skills.length - subject.answered,
  };
  const order = ["correct", "incorrect", "untested"] as const;
  return (
    <div className="mt-4">
      <div className="flex h-2.5 gap-1" aria-hidden="true">
        {order.flatMap((status) =>
          Array.from({ length: counts[status] }, (_, index) => (
            <span key={`${status}-${index}`} className={`min-w-0 flex-1 rounded-sm ${STATUS[status].mark}`} />
          )),
        )}
      </div>
      <div className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1 text-xs text-slate-300">
        {order.map((status) => (
          <span key={status} className="inline-flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${STATUS[status].mark}`} aria-hidden="true" />
            {counts[status]} {STATUS[status].label.toLowerCase()}
          </span>
        ))}
      </div>
    </div>
  );
}

function SkillPill({ skill, selected, onSelect }: {
  skill: Skill;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const { icon: Icon, label, pill } = STATUS[skill.status];
  const classes = `inline-flex max-w-full items-start gap-1.5 rounded-full border px-2.5 py-1.5 text-left text-xs leading-snug ${pill}`;
  const content: ReactNode = (
    <>
      <Icon className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{skill.label}<span className="sr-only">, {label}</span></span>
    </>
  );

  return onSelect && skill.review ? (
    <button type="button" className={`${classes} transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 aria-pressed:ring-2 aria-pressed:ring-current`}
      aria-pressed={selected} aria-controls="subject-skill-detail" onClick={onSelect}>{content}</button>
  ) : <span className={classes}>{content}</span>;
}

function SubjectCard({ subject, selection, strongest, onSelect }: {
  subject: Subject;
  selection: SkillSelection | null;
  strongest: boolean;
  onSelect: (selection: SkillSelection | null) => void;
}) {
  const domain = subject.domain;
  const label = DOMAIN_META[domain].label;
  const { icon: Icon, color } = SUBJECT_STYLES[domain];
  const isSelected = selection?.domain === domain;
  const sampled = subject.skills.filter((skill) => skill.status !== "untested");

  return (
    <article className={`flex min-w-0 flex-col rounded-2xl border p-4 sm:p-5 ${isSelected
      ? "border-sky-400/60 bg-slate-900"
      : "border-slate-800 bg-[#101929]"}`}>
      <div className="flex items-start gap-3">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ring-1 ring-inset ${color}`}>
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold leading-snug text-slate-200">{label}</h3>
          <p className="mt-1 font-display text-2xl font-semibold tracking-tight text-white sm:text-[1.65rem]">
            {subject.estimatedGrade || "Awaiting evidence"}
          </p>
        </div>
        {strongest && (
          <span className="ml-auto rounded-full border border-emerald-500/25 bg-emerald-400/10 px-2 py-1 text-center text-[11px] font-medium leading-tight text-emerald-200">
            Strongest signal
          </span>
        )}
      </div>

      <Coverage subject={subject} />

      {sampled.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {sampled.slice(0, 3).map((skill) => (
            <SkillPill key={skill.id} skill={skill} selected={isSelected && selection.skillId === skill.id}
              onSelect={() => onSelect({ domain, skillId: skill.id })} />
          ))}
          {sampled.length > 3 && (
            <span className="self-center text-xs text-slate-400">+{sampled.length - 3} more</span>
          )}
        </div>
      )}

      <div className="mt-auto pt-4">
        <button type="button" id={`subject-skills-${domain}-toggle`} aria-label={`${isSelected ? "Hide" : "View"} ${label} skills`}
          aria-expanded={isSelected} aria-controls="subject-skill-detail"
          onClick={() => onSelect(isSelected ? null : { domain })}
          className="inline-flex items-center gap-1.5 rounded text-xs font-semibold text-sky-300 transition-colors hover:text-sky-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300">
          {isSelected ? "Hide skills" : `View all ${subject.skills.length} skills`}
          <ChevronDown className={`h-3.5 w-3.5 ${isSelected ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

export function SubSkillDrawer({
  evidence, lesson, strongest, profileName, reviewAvailable = true, selection, onSelect,
}: {
  evidence: Evidence;
  lesson?: LessonProgress;
  strongest: DomainId | null;
  profileName?: string;
  reviewAvailable?: boolean;
  selection: SkillSelection | null;
  onSelect: (selection: SkillSelection | null) => void;
}) {
  const detail = useRef<HTMLDivElement>(null);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const review = useRef<HTMLDivElement>(null);
  const subject = evidence.find((row) => row.domain === selection?.domain);
  const activeSkill = subject?.skills.find((skill) => skill.id === selection?.skillId);

  useEffect(() => {
    if (!selection) return;
    if (selection.skillId) {
      review.current?.scrollIntoView({ block: "nearest" });
    } else {
      detailHeading.current?.focus({ preventScroll: true });
      detail.current?.scrollIntoView({ block: "nearest" });
    }
  }, [selection]);

  return (
    <section className="mt-8 sm:mt-10" aria-labelledby="skill-evidence">
      <h2 id="skill-evidence" className="font-serif-display text-3xl text-white sm:text-4xl">Estimated levels by subject</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
        {profileName ? `These sample results show which skills ${profileName} answered in each subject.`
          : "Each level is an early estimate. The bars show how many skills were sampled in each subject."}
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 sm:gap-4">
        {evidence.map((row) => (
          <SubjectCard key={row.domain} subject={row} selection={selection} strongest={strongest === row.domain} onSelect={onSelect} />
        ))}
      </div>

      <div ref={detail} id="subject-skill-detail" hidden={!subject} className="mt-4 scroll-mt-20">
        {subject && (
          <section className="rounded-2xl border border-slate-700 bg-[#0e1726] p-5 sm:p-6" aria-labelledby="subject-detail-title">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 ref={detailHeading} id="subject-detail-title" tabIndex={-1}
                  className="font-serif-display text-2xl text-white outline-none sm:text-3xl">{DOMAIN_META[subject.domain].label} skills</h3>
                <p className="mt-1 text-xs text-slate-400">
                  {reviewAvailable
                    ? profileName ? `Select one of ${profileName}’s answered skills to review it.` : "Select an answered skill to review it."
                    : <a href="#answer-report" className="text-blue-300 underline underline-offset-2">Unlock the answer breakdown</a>}
                </p>
              </div>
              <button type="button" className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-slate-500 hover:text-white"
                onClick={() => {
                  onSelect(null);
                  document.getElementById(`subject-skills-${subject.domain}-toggle`)?.focus();
                }}>Close</button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-3 sm:gap-5">
              {TIERS.map(({ id, label }) => (
                <div key={id} className="min-w-0">
                  <h4 className="mb-2 text-xs font-semibold text-slate-300">{label}</h4>
                  <div className="flex flex-wrap items-start gap-1.5">
                    {subject.skills.filter((skill) => skill.tier === id).map((skill) => (
                      <SkillPill key={skill.id} skill={skill} selected={activeSkill?.id === skill.id}
                        onSelect={skill.review ? () => onSelect({
                          domain: subject.domain, skillId: activeSkill?.id === skill.id ? undefined : skill.id,
                        }) : undefined} />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {activeSkill?.review && (
              <div ref={review} className="mt-5 border-t border-slate-700 pt-4" aria-live="polite" aria-atomic="true">
                <p className="text-sm font-semibold text-white">{activeSkill.review.prompt}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                  <span className={activeSkill.status === "correct" ? "text-emerald-200" : "text-amber-200"}>{profileName || "You"} answered {activeSkill.review.selected}</span>
                  {activeSkill.status === "incorrect" && (
                    <>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span className="text-emerald-200">Expected {activeSkill.review.answer}</span>
                    </>
                  )}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{activeSkill.review.explanation}</p>
              </div>
            )}

            {subject.domain === "quantitative_math" && lesson?.practice && (
              <div className="mt-5 rounded-xl border border-emerald-500/25 bg-emerald-950/25 px-4 py-3 text-sm">
                <p className="font-medium text-emerald-200">Lesson evidence · Linear relationships</p>
                <p className="mt-1 text-slate-300">
                  {lesson.practice.correct ? "Practice answered correctly." : "Practice attempted."}{" "}
                  {lesson.followUp
                    ? lesson.followUp.correct ? "Next-day problem answered correctly." : "Next-day problem needs more practice."
                    : "Next-day problem pending."}
                </p>
              </div>
            )}
          </section>
        )}
      </div>
    </section>
  );
}
