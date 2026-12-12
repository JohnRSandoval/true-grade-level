import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { learningPlan } from "@/lib/outclass/learning-plan";
import { starterSubjects } from "@/lib/outclass/subjects";
import type { DashboardBridge, DashboardNode } from "@/lib/outclass/dashboard";
import { LearnPanel } from "./LearnPanel";

beforeEach(() => { vi.stubGlobal("React", React); });
afterEach(() => { vi.unstubAllGlobals(); });

type Goal = NonNullable<React.ComponentProps<typeof LearnPanel>["goal"]>;
const source: DashboardNode = {
  id: "source", slug: "reading-theme", title: "Story themes", grade_equivalent: 6, subject_id: "reading",
  prerequisite_ids: [], tier: "middle_school", irt_difficulty: 0, status: "mastered", masteryProbability: 1,
};
const bridge: DashboardBridge = {
  source, target: { ...source, id: "target", slug: "reading-plot", title: "Plot structure", status: "unmapped" },
  concept: "", widget: "visual_bridge",
};
const goal: Goal = {
  title: "Quadratics", mastered: 0, total: 4, complete: false, weeklyMinutes: 40, basicsHref: "/learn/check/first",
  step: { id: "square", title: "Square numbers", kind: "check", shortcut: true, minutes: 4,
    href: "/learn/check/square", reason: "A foundation for quadratics" },
};

function render(saved: Goal | null, path: DashboardBridge[] = [], hasBaseline = false) {
  return renderToStaticMarkup(<LearnPanel goal={saved} path={path} bridges={path} grades={{}} brandedHost
    plan={learningPlan([], {}, [])} subjects={starterSubjects} points={null} review={null} dailyGoal={null}
    hasBaseline={hasBaseline} />);
}

it("prioritizes a saved step and keeps the foundation, assessment and unrelated lessons available", () => {
  const html = render(goal, [bridge]);
  expect(html).toContain('id="oc-learn-hero-title">Square numbers');
  expect(html).toContain("Check my starting point");
  expect(html).toContain('href="/learn/check/square"');
  expect(html).toContain('href="/learn/check/first"');
  expect(html).toContain("Choose an assessment");
  expect(html).toContain("Explore lessons");
  expect(html).toContain("Plot structure");
  expect(html).not.toContain("10+ XP");
});

it("lists the featured lesson once and keeps the other lesson visible", () => {
  const other = { ...bridge, target: { ...bridge.target, id: "other", title: "Word choice" } };
  const html = render({ ...goal, title: "Write a story", basicsHref: undefined, step: { ...goal.step!, id: bridge.target.id,
    title: bridge.target.title, shortcut: false, kind: "lesson", href: "/learn/lesson" } }, [other, bridge]);
  expect(html.match(/Plot structure/g)).toHaveLength(1);
  expect(html).toContain("Word choice");
  expect(html).toContain("Open lesson");
});

it("keeps due path reviews actionable without reporting that reviews are caught up", () => {
  const html = render({ ...goal, mastered: 4, complete: true, basicsHref: undefined,
    step: { ...goal.step!, minutes: 2, kind: "review", shortcut: false, href: "/review/square" } }, [], true);
  expect(html).toContain('href="/review/square"');
  expect(html).toContain("Start review");
  expect(html).not.toMatch(/caught up on reviews|Check my starting point|Start from basics/);
});

it("preserves the regular entry points when a path has no more work or has never been set", () => {
  expect(render(null)).toContain("Find your starting point");
  const html = render({ ...goal, mastered: 4, complete: true, step: undefined, basicsHref: undefined }, [bridge]);
  expect(html).toContain('id="oc-learn-hero-title">Plot structure');
  expect(html).toContain("Goal reached");
  expect(html).not.toContain("Explore lessons");
});
