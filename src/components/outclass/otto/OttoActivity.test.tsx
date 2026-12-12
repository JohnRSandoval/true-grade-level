import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { graphPrediction } from "@/lib/outclass/graph-predictions";
import { topicGraph } from "@/lib/outclass/topic-graphs";
import { usableActivity, type OttoActivityData } from "@/lib/outclass/otto-activity";
import { OttoActivity } from "./OttoActivity";

const question = { prompt: "What is $2+3$?", options: ["4", "5", "6"], correctIndex: 1, explanation: "Count three steps past two." };

function render(activity: OttoActivityData) {
  const validated = usableActivity(activity);
  if (!validated) throw new Error("Invalid activity");
  return renderToStaticMarkup(<OttoActivity activity={validated} onTellOtto={() => undefined} />);
}

describe("Otto interactive practice", () => {
  for (const curve of ["linear", "quadratic", "exponential", "logarithmic"] as const) {
    it("renders an accessible " + curve + " plot", () => {
      const html = render({ kind: "graph", title: "Test graph", instruction: "Slide the point", curve,
        a: 1, b: 2, c: 0, xMin: 1, xMax: 4, step: 0.25, goalY: curve === "linear" ? 4 : null });
      expect(html).toContain("<polyline");
      expect(html).toContain('aria-label="x coordinate"');
      expect(html).toContain("Pin point to compare");
      expect(html).not.toMatch(/Check point|Check answer|Make a prediction/);
      expect(html).not.toMatch(/NaN|Infinity/);
      if (curve === "linear") expect(html).toContain("Goal y = 4");
    });
  }
  it("hides the prediction, hint and solution until the target points are checked", () => {
    const prediction = graphPrediction("math-quadratics")!;
    const html = renderToStaticMarkup(<OttoActivity activity={topicGraph("math-quadratics")!}
      prediction={prediction} onTellOtto={() => undefined} />);
    expect(html).toContain("Find both crossings");
    expect(html).toContain(">Check point</button>");
    for (const text of [prediction.prompt, prediction.hint, prediction.explanation, "Make a prediction", "Check answer"])
      expect(html).not.toContain(text);
  });

  it("keeps future questions, answer markers and explanations hidden", () => {
    const html = render({ kind: "game", title: "Add it up", rounds: [question, { ...question, prompt: "Next question" }] });
    expect(html).toContain("Round 1 of 2");
    expect(html).toContain("katex");
    expect(html).not.toMatch(/data-mark|Count three steps|Next question/);
  });
  it("keeps retry content and actions hidden during the first round", () => {
    const game: OttoActivityData = { kind: "game", title: "Add", rounds: [question, { ...question, prompt: "Next" }] };
    const html = renderToStaticMarkup(<OttoActivity activity={game}
      retryRounds={[{ ...question, prompt: "First retry" }, { ...question, prompt: "Second retry" }]}
      onTellOtto={() => undefined} />);
    expect(html).toContain("Round 1 of 2");
    expect(html).not.toMatch(/retry|Review|Replay|Count three steps/i);
  });

  it("offers navigation for an unchecked lesson step and escapes the title", () => {
    const html = render({ kind: "lesson", title: "<script>Oops</script>", steps: [
      { heading: "Start here", body: "Draw an array.", check: null },
      { heading: "Then add", body: "Sum your rows.", check: question },
    ] });
    expect(html).toContain("Next");
    expect(html).toContain("Start here");
    expect(html).not.toMatch(/<script>|Then add/);
  });
});
