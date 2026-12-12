import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PhotoLesson } from "@/lib/outclass/work-review/lesson-contract";
import { WorkReview } from "./WorkReview";
import PhotoLessonPlayer from "./PhotoLessonPlayer";
import { PhotoRecall } from "./PhotoRecall";
import { PhotoChoices } from "./PhotoChoices";
import PhotoLessons from "./PhotoLessons";
import { compressPages } from "./photo";

vi.mock("../otto/OttoMascot", () => ({ OttoMascot: () => null }));

describe("Photo study", () => {
  it("offers only on-paper practice when disabled, including with a direct lesson link", () => {
    const html = renderToStaticMarkup(<WorkReview brandedHost enabled={false} initialMode="lesson" />);
    expect(html).toContain("Check your work on paper");
    expect(html).not.toMatch(/type="file"|<textarea|OpenAI/);
  });

  it.each([
    ["review", "Show your steps", "Send for review"],
    ["lesson", "Choose pages to study", "Send and build lesson"],
  ] as const)("opens %s with a local file picker and disabled submission", (initialMode, heading, action) => {
    const html = renderToStaticMarkup(<WorkReview brandedHost enabled initialMode={initialMode} />);
    expect(html).toContain(heading);
    expect(html).toContain('capture="environment"');
    expect(html).toContain('type="file"');
    expect(html).toContain("Otto’s AI service");
    expect(html).not.toContain("OpenAI");
    expect(html).toContain("multiple");
    expect(html).not.toContain("checked=");
    expect(html).toMatch(/<button[^>]*disabled[^>]*><span aria-live="polite">/);
    expect(html).toContain(action);
  });

  const images = ["data:image/jpeg;base64,/9j/AAAA", "data:image/jpeg;base64,/9j/BBBB", "data:image/jpeg;base64,/9j/CCCC"];

  it("shows pending pages without automatically sharing them and distinguishes review scope", () => {
    for (const initialMode of ["review", "lesson"] as const) {
      const html = renderToStaticMarkup(<WorkReview brandedHost enabled initialPhotos={images} initialMode={initialMode} />);
      expect(html).toContain("Page 1 of 3");
      expect(html).toContain(initialMode === "review" ? "only page 1" : "all 3 pages");
      expect(html).not.toContain("checked=");
      expect(html).toMatch(/<button[^>]*disabled[^>]*><span aria-live="polite">/);
    }
  });

  it("keeps small images in order and rejects oversized batches and remote URLs before decoding", async () => {
    expect(await compressPages(images)).toEqual(images);
    await expect(compressPages([...images, ...images])).rejects.toThrow();
    await expect(compressPages(["https://example.test/page.jpg"])).rejects.toThrow();
  });

  const recallPart = {
    title: "Find a unit price", explanation: "PRIVATE_EXPLANATION", example: "HIDDEN_EXAMPLE",
    prompt: "What does one pack cost?", options: ["RIGHT_OPTION", "A", "B", "C"], correctIndex: 0, feedback: "HIDDEN_FEEDBACK",
  };

  it("opens a recall card with the original part number and no answer cues or chat", () => {
    const html = renderToStaticMarkup(<PhotoRecall card={{ source: 3, part: recallPart }} position={1} count={2}
      next={vi.fn()} exit={vi.fn()} record={vi.fn()} />);
    expect(html).toContain("Recall 2 of 2");
    expect(html).toContain("Part 4");
    expect(html).toContain(recallPart.prompt);
    expect(html).toContain("Show choices");
    expect(html).toContain("Show worked example");
    expect(html).toContain("Back to recap");
    expect(html).toContain("Only your choice is checked");
    expect(html).not.toMatch(/HIDDEN_|PRIVATE_|RIGHT_OPTION|type="radio"|Ask Otto|<form/);
  });

  it("keeps the first miss locked without marking the right choice until a final answer", () => {
    const render = (final: number | null) => renderToStaticMarkup(<PhotoChoices
      part={recallPart} choice={null} select={vi.fn()} promptId="prompt" answer={{ first: 2, final }} />);
    const retry = render(null);
    expect(retry.match(/ disabled=""/g)).toHaveLength(1);
    expect(retry).toContain('data-outcome="miss"');
    expect(retry).not.toContain('data-outcome="right"');
    const corrected = render(0);
    expect(corrected.match(/ disabled=""/g)).toHaveLength(4);
    expect(corrected.match(/ checked=""/g)).toHaveLength(1);
    expect(corrected.match(/data-outcome="right"/g)).toHaveLength(1);
    expect(render(3).match(/data-outcome="miss"/g)).toHaveLength(2);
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
      images={["data:image/jpeg;base64,AA=="]} pages={[1]} edit={vi.fn()} restart={vi.fn()} complete={vi.fn()} />);
    expect(html).toContain("<strong>prices</strong>");
    expect(html).toContain('class="katex"');
    expect(html).toContain("Equivalent ratios");
    expect(html).toContain("Add a correction");
    expect(html).toContain("Start lesson");
    expect(html).not.toContain(part.prompt);
    const grouped = renderToStaticMarkup(<PhotoLessons brandedHost images={images} edit={vi.fn()} restart={vi.fn()}
      lessons={[{ lesson, subject: "Math", pages: [1] }, { lesson, subject: "Science", pages: [3] }]}
      unreadablePages={[2]} />);
    expect(grouped).toContain("Math · Page 1");
    expect(grouped).toContain("Science · Page 3");
    expect(grouped).toContain("couldn’t read page 2");
    expect(grouped).toContain("Fix photos");
    expect(grouped).not.toContain(part.prompt);
  });
});
