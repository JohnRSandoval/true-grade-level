import type { TopicChoice, TopicRequest } from "../topic-chat";
import { labForSkill, labs, type Lab } from "./catalog";

type LabRequest = TopicRequest & { kind: "lab" | "labs" };
const names: ReadonlyMap<string, Lab["skills"][number]> = new Map([
  ["fraction", "math-fractions"], ["fractions", "math-fractions"], ["equivalent fractions", "math-equivalent-fractions"],
  ["area", "math-rectangle-area"], ["perimeter", "math-perimeter"], ["garden", "math-rectangle-area"],
  ["slope", "math-slope"], ["linear graph", "math-linear-graphs"], ["line", "math-linear-graphs"],
  ["equation", "math-equations"], ["equations", "math-equations"], ["balance", "math-equations"],
  ["spinner", "math-simple-probability"], ["probability", "math-simple-probability"],
  ["data", "math-mean"], ["mean", "math-mean"], ["median", "math-median"],
]);

// Match whole commands only. Keep lab reports, requests for explanations
// and questions about the current model in regular tutoring.
export function labIntent(question: string, current?: TopicChoice, menu?: TopicChoice[]): LabRequest | undefined {
  if (question.length > 120) return;
  const command = question.trim().toLowerCase().replace(/[’']/g, "").replace(/\s+/g, " ")
    .replace(/^(?:otto,? )?(?:(?:can|could|would) (?:we|you) |lets )?(?:please )?/, "")
    .replace(/(?:,? please)?[.?!]*$/, "");
  const target = command.replace(/^(?:explore|show(?: me)?|try|open|start|launch|do|play) /, "")
    .replace(/^(?:the|a|an|this|all) /, "");
  if (/^(?:math )?labs$/.test(target)) return { kind: "labs" };
  if (/^(?:math )?lab$/.test(target)) {
    if (current?.subject === "math" && labForSkill(current.slug)) return { kind: "lab", slug: current.slug };
    if (target === "math lab" || !current) return { kind: "labs" };
    return;
  }
  const named = labs.find(lab => target === lab.title.toLowerCase());
  if (named && (menu || command !== target)) {
    const match = [current, ...(menu ?? [])].find(c => c?.subject === "math" && labForSkill(c.slug) === named.key);
    return { kind: "lab", slug: match?.slug ?? named.skills[0] };
  }
  const alias = target.match(/^(.+) lab$/)?.[1] ?? target.match(/^lab (?:on|for) (.+)$/)?.[1];
  const slug = alias && names.get(alias);
  if (slug) return { kind: "lab", slug };
}
