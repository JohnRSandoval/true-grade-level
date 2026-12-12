import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { OttoMarkdown } from "./OttoMarkdown";

function render(text: string) {
  return renderToStaticMarkup(<OttoMarkdown text={text} />);
}

describe("Otto’s replies", () => {
  it("formats worked explanations, hints, lists and tables", () => {
    const html = render([
      "## **Find the rate**", "", "1. Compare *equal* times.", "2. Check the units.", "",
      "- Try a shorter trip.", "", "> Keep the same speed.", "",
      "| Hours | Miles |", "| --- | ---: |", "| 2 | 60 |",
    ].join("\n"));
    expect(html).toContain("<h3><strong>Find the rate</strong></h3>");
    expect(html).toContain("<em>equal</em>");
    for (const tag of ["ol", "ul", "blockquote", "table"]) expect(html).toContain("<" + tag + ">");
    expect(html).toContain("text-align:right");
  });

  it("typesets both common inline and display delimiters, with accessible MathML", () => {
    const html = render(String.raw`Use $x^2$ or \(x \times x\).
$$\frac{1}{2}$$
\[
\sqrt{9} = 3
\]`);
    expect(html.match(/class="katex"/g)).toHaveLength(4);
    expect(html.match(/class="katex-display"/g)).toHaveLength(2);
    expect(html).toContain("<mfrac>");
    expect(html).toContain("<msqrt>");
    expect(html).not.toContain("katex-error");
  });

  it("keeps prices literal alongside actual math", () => {
    const html = render(String.raw`$5 + $2.50 = $7.50. Save \$3 or $4-$6. Solve $2x = 8$ for $x$.`);
    expect(html).toContain("$5 + $2.50 = $7.50. Save $3 or $4-$6.");
    expect(html.match(/class="katex"/g)).toHaveLength(2);
  });

  it("preserves typed code, including math punctuation and escaped characters", () => {
    const html = render("Try `$x$`.\n\n```js\nconst price = '$5'; // \\(x\\) $$2$$\n```");
    expect(html).toContain("<code>$x$</code>");
    expect(html).toContain("class=\"language-js\"");
    expect(html).toContain("\\(x\\) $$2$$");
    expect(html).not.toContain("katex");
  });

  it("retains link text without links, images, raw HTML or trusted math commands", () => {
    const html = render(String.raw`[**Keep this**](https://example.org) ![external](https://example.org/pic)
https://example.org
<img src="https://example.org" onerror="alert(1)">
<script>alert(1)</script>

$\href{https://example.org}{go}$ and $\includegraphics{https://example.org/a.jpg}$`);
    expect(html).toContain("<strong>Keep this</strong>");
    expect(html).toContain("katex");
    expect(html).not.toMatch(/<(a|img|script|iframe|link)\b|\sonerror=|\s(?:href|src)=/i);
  });

  it("shows text around a malformed expression without crashing", () => {
    expect(render("Before $\\frac{$ after.")).toContain("after.");
  });
});
