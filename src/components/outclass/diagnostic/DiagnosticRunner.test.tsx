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
