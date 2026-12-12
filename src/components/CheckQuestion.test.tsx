import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { CheckQuestion } from "./CheckQuestion";

it.each([[0, "0:00"], [181, "3:01"], [86_405, "24:00:05"]] as const)(
  "shows %i elapsed seconds and keeps the current question available",
  (seconds, expected) => {
    const html = renderToStaticMarkup(
      <CheckQuestion id="one" subject="Math" prompt="Pick an even number." options={["2", "3"]}
        sampled={4} total={12} fixedLength seconds={seconds} busy={false}
        onAnswer={() => {}} onBack={() => {}} />,
    );
    expect(html).toContain('role="timer"');
    expect(html).toContain("Elapsed " + expected);
    expect(html).toContain("Question 5 of 12");
    expect(html).toContain("Pick an even number.");
    expect(html).not.toContain("disabled");
  },
);
