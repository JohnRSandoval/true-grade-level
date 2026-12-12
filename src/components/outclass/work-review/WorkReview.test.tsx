import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PhotoLesson } from "@/lib/outclass/work-review/lesson-contract";
import { WorkReview } from "./WorkReview";
import PhotoLessonPlayer from "./PhotoLessonPlayer";

vi.mock("../otto/OttoMascot", () => ({ OttoMascot: () => null }));

describe("Photo study", () => {
  it("offers only on-paper practice when disabled, including with a direct lesson link", () => {
    const html = renderToStaticMarkup(<WorkReview brandedHost enabled={false} initialMode="lesson" />);
    expect(html).toContain("Check your work on paper");
    expect(html).not.toMatch(/type="file"|<textarea|OpenAI/);
  });

  it.each([
    ["review", "Show your steps", "Send for review"],
    ["lesson", "Choose a page to study", "Send and build lesson"],
  ] as const)("opens %s with a local file picker and disabled submission", (initialMode, heading, action) => {
    const html = renderToStaticMarkup(<WorkReview brandedHost enabled initialMode={initialMode} />);
    expect(html).toContain(heading);
    expect(html).toContain('capture="environment"');
    expect(html).toContain('type="file"');
    expect(html).toContain("OpenAI");
    expect(html).not.toContain("checked=");
    expect(html).toMatch(/<button[^>]*disabled[^>]*><span role="status">/);
    expect(html).toContain(action);
  });

  it("shows the reading and a correction option before the practice questions", () => {
    const part = {
      title: "Find a unit price", explanation: "Compare equal quantities.", example: "Twelve dollars buys two packs.",
      prompt: "What does one pack cost?", options: ["$4", "$5", "$6", "$7"], correctIndex: 2, feedback: "Divide by two.",
    };
    const lesson: PhotoLesson = {
      title: "Unit rates", reading: "We’re comparing **prices** with $y=mx$.", topics: ["Equivalent ratios"],
      skill_slug: null, parts: [part, { ...part, title: "Estimate the total" }],
    };
    const html = renderToStaticMarkup(<PhotoLessonPlayer lesson={lesson} brandedHost
      photo="data:image/jpeg;base64,AA==" edit={vi.fn()} restart={vi.fn()} />);
    expect(html).toContain("<strong>prices</strong>");
    expect(html).toContain('class="katex"');
    expect(html).toContain("Equivalent ratios");
    expect(html).toContain("Add a correction");
    expect(html).toContain("Start lesson");
    expect(html).not.toContain(part.prompt);
  });
});
