import React from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import styles from "./OttoMarkdown.module.css";

// Read delimiters in one pass so examples in code, escaped dollars, and the
// contents of a matched equation cannot be rewritten as another equation.
const mathTokens = new RegExp([
  /(?<code>`+|~{3,})[\s\S]*?\k<code>/,
  /\\[$\\]/,
  /\$\$[\s\S]*?\$\$/,
  /\\\[[\s\S]*?\\\]/,
  /\\\([\s\S]*?\\\)/,
  // A closing dollar cannot start a price, e.g. "$5 + $2 = $7".
  /\$(?![\s$])(?:\\.|[^\\$\n])+?(?<!\s)\$(?!\d)/,
  /\$/,
].map(token => token.source).join("|"), "g");

function normalizeMath(text: string) {
  return text.replace(mathTokens, token => {
    if (token === "$") return "\\$";
    if (token.startsWith("\\(")) return "$" + token.slice(2, -2).trim() + "$";
    if (token.startsWith("$$") || token.startsWith("\\[")) {
      // remark-math needs display delimiters on their own lines.
      return "\n\n$$\n" + token.slice(2, -2).trim() + "\n$$\n\n";
    }
    return token;
  });
}

const components: Components = {
  h1: "h3",
  h2: "h3",
  table: ({ children }) => <div className={styles.table} tabIndex={0} role="region" aria-label="Table">
    <table>{children}</table>
  </div>,
};

export const OttoMarkdown = React.memo(function OttoMarkdown({ text }: { text: string }) {
  return <div className={styles.content}>
    <Markdown skipHtml disallowedElements={["a", "img"]} unwrapDisallowed components={components}
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[[rehypeKatex, { trust: false, maxExpand: 250, maxSize: 12, strict: "ignore" }]]}>
      {normalizeMath(text)}
    </Markdown>
  </div>;
});
