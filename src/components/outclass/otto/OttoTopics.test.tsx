import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { OttoTopics } from "./OttoTopics";

function render(selected?: string, disabled = false) {
  return renderToStaticMarkup(<OttoTopics selected={selected} disabled={disabled} onChoose={() => {}} onStart={() => {}} onMore={() => {}}
    deck={{ more: true, choices: [
      { slug: "math-quadratics", title: "Quadratics", subject: "math", reason: "Try a parabola.", graph: true,
        game: { title: "Design a skate bowl", rounds: 3 } },
      { slug: "reading-theme", title: "Theme", subject: "reading", reason: "Find the message.", graph: false },
    ] }} />);
}

it("opens the first suggestion with all its actions immediately available", () => {
  const cards = render();
  expect(cards.match(/type="radio"/g)).toHaveLength(2);
  expect(cards.match(/checked=""/g)).toHaveLength(1);
  expect(cards).toContain("Try Quadratics");
  for (const name of ["Play game · 3 rounds", "Design a skate bowl", "Graph", "Lesson", "Plan", "Show more topics"])
    expect(cards).toContain(name);
  expect(cards.match(/data-kind="game"/g)).toHaveLength(1);
  expect(cards).not.toContain("Find the message.");
});

it("offers only applicable actions for the chosen topic and prevents duplicate requests while busy", () => {
  const cards = render("reading-theme", true);
  expect(cards).toContain("Try Theme");
  expect(cards).toContain("Find the message.");
  expect(cards).not.toMatch(/Graph|Try a parabola|skate bowl|3 rounds/);
  expect(cards).toContain("Game");
  expect(cards.match(/disabled=""/g)).toHaveLength(6);
});
