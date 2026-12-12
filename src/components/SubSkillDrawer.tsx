"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, Circle, Minus } from "lucide-react";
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

const subjectArt = {
  quantitative_math: "math", systems_and_cs: "engineering",
  verbal_and_rhetoric: "reading", scientific_reasoning: "science",
} satisfies Record<DomainId, string>;

const TIERS: { id: TierId; label: string }[] = [
  { id: "middle_school", label: "Middle school topics" },
  { id: "high_school", label: "High school topics" },
  { id: "college", label: "College topics" },
];

const STATUS = {
  correct: {
    icon: Check, label: "Correct",
    mark: "bg-emerald-500",
    pill: "border-emerald-500/30 bg-emerald-400/10 text-emerald-800",
  },
  incorrect: {
    icon: Minus, label: "Missed",
    mark: "bg-amber-400",
    pill: "border-amber-500/30 bg-amber-400/10 text-amber-800",
  },
  untested: {
    icon: Circle, label: "Untested",
    mark: "bg-slate-200",
    pill: "border-dashed border-[#dce4f3] bg-slate-50 text-slate-600",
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
      <div className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1 text-xs text-slate-600">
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
    <button type="button" className={`${classes} transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 aria-pressed:ring-2 aria-pressed:ring-current`}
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
  const isSelected = selection?.domain === domain;
  const sampled = subject.skills.filter((skill) => skill.status !== "untested");

  return (
    <article className={`flex min-w-0 flex-col rounded-2xl border p-4 sm:p-5 ${isSelected
      ? "border-sky-400/60 bg-blue-50"
      : "border-[#dce4f3] bg-white"}`}>
      <div className="flex items-start gap-3">
        <span className="oc-subject-art w-11 shrink-0" data-subject={subjectArt[domain]} aria-hidden="true" />
        <div className="min-w-0">
          <h3 className="text-sm font-semibold leading-snug text-[#0e1c43]">{label}</h3>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-[#0e1c43] sm:text-[1.65rem]">
            {subject.estimatedGrade || "No estimate yet"}
          </p>
        </div>
        {strongest && (
          <span className="ml-auto rounded-full border border-emerald-500/25 bg-emerald-400/10 px-2 py-1 text-center text-[11px] font-medium leading-tight text-emerald-800">
            Top subject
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
            <span className="self-center text-xs text-slate-600">+{sampled.length - 3} more</span>
          )}
        </div>
      )}

      <div className="mt-auto pt-4">
        <button type="button" id={`subject-skills-${domain}-toggle`}
          aria-label={`${isSelected ? "Hide skills" : `View all ${subject.skills.length} skills`} in ${label}`}
          aria-expanded={isSelected} aria-controls="subject-skill-detail"
          onClick={() => onSelect(isSelected ? null : { domain })}
          className="inline-flex items-center gap-1.5 min-h-10 rounded text-sm font-semibold text-blue-700 transition-colors hover:text-sky-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">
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
      <h2 id="skill-evidence" className="text-3xl text-[#0e1c43] sm:text-4xl">Estimated levels by subject</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        {profileName ? `These sample results show which skills ${profileName} answered in each subject.`
          : "Each level is an early estimate. The bars show how many skills you tried in each subject."}
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 sm:gap-4">
        {evidence.map((row) => (
          <SubjectCard key={row.domain} subject={row} selection={selection} strongest={strongest === row.domain} onSelect={onSelect} />
        ))}
      </div>

      <div ref={detail} id="subject-skill-detail" hidden={!subject} className="mt-4 scroll-mt-20">
        {subject && (
          <section className="rounded-2xl border border-[#dce4f3] bg-white p-5 sm:p-6" aria-labelledby="subject-detail-title">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 ref={detailHeading} id="subject-detail-title" tabIndex={-1}
                  className="text-2xl text-[#0e1c43] outline-none sm:text-3xl">{DOMAIN_META[subject.domain].label} skills</h3>
                <p className="mt-1 text-xs text-slate-600">
                  {reviewAvailable
                    ? profileName ? `Select one of ${profileName}’s answered skills to review it.` : "Select an answered skill to review it."
                    : <a href="#answer-report" className="text-blue-700 underline underline-offset-2">See answer review options</a>}
                </p>
              </div>
              <button type="button" className="rounded-lg border border-[#dce4f3] px-3 py-2 text-xs font-semibold text-slate-600 hover:border-slate-500 hover:text-blue-800"
                onClick={() => {
                  onSelect(null);
                  document.getElementById(`subject-skills-${subject.domain}-toggle`)?.focus();
                }}>Close</button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-3 sm:gap-5">
              {TIERS.map(({ id, label }) => (
                <div key={id} className="min-w-0">
                  <h4 className="mb-2 text-xs font-semibold text-slate-600">{label}</h4>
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
              <div ref={review} className="mt-5 border-t border-[#dce4f3] pt-4" aria-live="polite" aria-atomic="true">
                <p className="text-sm font-semibold text-[#0e1c43]">{activeSkill.review.prompt}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                  <span className={activeSkill.status === "correct" ? "text-emerald-800" : "text-amber-800"}>{profileName || "You"} answered {activeSkill.review.selected}</span>
                  {activeSkill.status === "incorrect" && (
                    <>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                      <span className="text-emerald-800">Expected {activeSkill.review.answer}</span>
                    </>
                  )}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{activeSkill.review.explanation}</p>
              </div>
            )}

            {subject.domain === "quantitative_math" && lesson?.practice && (
              <div className="mt-5 rounded-xl border border-emerald-500/25 bg-emerald-50 px-4 py-3 text-sm">
                <p className="font-medium text-emerald-800">Lesson evidence · Linear relationships</p>
                <p className="mt-1 text-slate-600">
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
