import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { diagnosticBudgets, mapSubjects } from "@/lib/outclass/adaptive";
import type { DiagnosticView } from "@/lib/outclass/diagnostic-contract";
import { starterSubjects } from "@/lib/outclass/subjects";
import { DiagnosticRunner } from "./DiagnosticRunner";

beforeEach(() => { vi.stubGlobal("React", React); });
afterEach(() => { vi.unstubAllGlobals(); });

const view: DiagnosticView = {
  id: "session", revision: 10, duration: 10, budget: diagnosticBudgets(10, []),
  counts: mapSubjects(id => id === "math" ? 1 : 0), reportedGrade: 6,
  elapsedMs: 3_725_900, remainingMs: 0, running: true, breakRemainingMs: null,
  completed: false, result: null,
  question: { id: "item", subject: "math", prompt: "What is 2 + 2?", options: ["3", "4", "5", "6"], rising: false },
};

function screen(initial: DiagnosticView | null) {
  return renderToStaticMarkup(<DiagnosticRunner initial={initial} duration={10} subjects={starterSubjects}
    diagnosticPath="/diagnostic" endpoint="/diagnostic/session" dashboard="/dashboard" brandedHost />);
}

it("shows an estimate before starting and a count-up clock from zero", () => {
  expect(screen(null)).toContain("no time limit");
  expect(screen({ ...view, elapsedMs: 0, remainingMs: 600_000 })).toContain("Active time 0:00");
});

it("keeps the answer, skip and workpad controls available past the estimate", () => {
  const html = screen(view);
  expect(html).toContain("Active time 1:02:05");
  expect(html).toContain("What is 2 + 2?");
  expect(html).toContain("Skip this question");
  expect(html).toContain("oc-workpad-trigger");
  const question = html.slice(html.indexOf("<section"), html.indexOf("</section>"));
  expect(question).toContain("Skip this question");
  expect(question).not.toMatch(/<button[^>]* disabled/);
  expect(html).not.toMatch(/time remaining/i);
});

it("lets learners continue immediately from previously timed breaks", () => {
  const html = screen({ ...view, running: false, breakRemainingMs: 55_000 });
  expect(html).toContain("Active time 1:02:05");
  expect(html).toContain("Continue assessment");
  expect(html).not.toMatch(/<button[^>]* disabled[^>]*>Continue assessment|What is 2/);
});

const completed = (nextSteps?: NonNullable<DiagnosticView["result"]>["nextSteps"]): DiagnosticView => ({
  ...view, running: false, completed: true, question: null,
  result: {
    velocity: 2, nextSteps,
    scores: mapSubjects(subject => ({
      theta: 0, standard_error: 1, grade_equivalent: subject === "arts" ? null : 6,
      observed_count: 3, answered_count: subject === "arts" ? 0 : 3, correct_count: subject === "math" ? 1 : 3,
    })),
  },
});
const math = {
  subject: "math", slug: "math-linear-graphs", id: "math-skill", title: "Graph a line", kind: "practice", graph: true,
} as const;
const reading = {
  subject: "reading", slug: "reading-theme", id: "reading-skill", title: "Identify a theme", kind: "check", graph: false,
} as const;

it("shows the missed skill first, with subject choice and direct practice after a mixed assessment", () => {
  const html = screen(completed([reading, math, { ...math, subject: "arts" }]));
  expect(html).toContain("What to try next");
  expect(html).toContain("Graph a line");
  expect(html).toContain("Choose a subject for your next step");
  expect(html).toContain('value="reading"');
  expect(html).not.toContain('value="arts"');
  expect(html).toContain('href="/learn/check/math-skill?mode=practice"');
  expect(html).toContain("game, graph, lesson or study plan");
  expect(html.match(/Ask Otto<\/button>/g)).toHaveLength(1);
  expect(html).toContain("Continue to dashboard");
});

it.each(["check", "challenge"] as const)("keeps a single-subject %s focused on the right skill and host", kind => {
  const initial = completed([math, { ...reading, kind }]);
  initial.budget = diagnosticBudgets(10, [], ["reading"], "reading");
  const html = renderToStaticMarkup(<DiagnosticRunner initial={initial} duration={10} subjects={starterSubjects}
    diagnosticPath="/outclass/diagnostic" endpoint="/outclass/diagnostic/session" dashboard="/outclass/dashboard" brandedHost={false} />);
  expect(html).toContain("Your Reading results");
  expect(html).toContain("Identify a theme");
  expect(html).toContain(kind === "check" ? "Check this skill" : "Test yourself");
  expect(html).toContain('href="/outclass/learn/check/reading-skill"');
  expect(html).not.toMatch(/Choose a subject for your next step|Graph a line|game, graph|Start practice/);
  expect(html).toContain("Explore Reading skills");
});

it("preserves result actions on old assessments and omits suggestions for skipped subjects", () => {
  for (const initial of [completed(), completed([{ ...math, subject: "arts" }])]) {
    const html = screen(initial);
    expect(html).not.toContain("What to try next");
    expect(html).toContain("Ask Otto");
    expect(html).toContain("Continue to dashboard");
  }
});
