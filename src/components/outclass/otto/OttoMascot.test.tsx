import React from "react";
import { existsSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { OttoMascot, type OttoMood } from "./OttoMascot";
import { OttoCelebration } from "./OttoCelebration";

describe("Otto’s reactions", () => {
  it("uses existing local poses and keeps the decorative art out of the accessibility tree", () => {
    const moods: OttoMood[] = [
      "idle", "waving", "welcome", "thinking", "celebrating", "encouraging", "focused", "surprised", "cheering", "curious",
    ];
    for (const mood of moods) {
      const html = renderToStaticMarkup(<OttoMascot mood={mood} />);
      expect(html).toContain('aria-hidden="true"');
      const images = [...html.matchAll(/<img[^>]+src="([^"]+)"/g)];
      expect(images.length).toBeGreaterThanOrEqual(2);
      for (const [, path] of images) {
        expect(path).toMatch(/^\/outclass\/otto\//);
        expect(existsSync("public" + path)).toBe(true);
      }
    }
  });

  it("announces an earned milestone politely without opening a modal or moving focus", () => {
    const html = renderToStaticMarkup(<OttoCelebration kind="streak" title="3-day streak" message="+8 XP earned" />);
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("3-day streak");
    expect(html).toContain("+8 XP earned");
    expect(html).toContain('aria-label="Dismiss celebration"');
    expect(html).not.toMatch(/<dialog|autofocus/i);
  });
});
