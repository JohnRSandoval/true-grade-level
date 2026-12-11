import type { SupabaseClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import type { AdaptiveItem } from "./adaptive";
import { caseFeedback } from "./case-feedback";
import { choiceQuality } from "./choice-quality";
import { balancedQuestion, isUsableGeneratedQuestion, questionSchema, type Question } from "./generation/schemas";
import { promptKey } from "./option-order";
import { skillCases, type SkillProbe } from "./skill-cases";
import { skillCheckCompanions } from "./skill-check-companions";
import { strandFor } from "./strands";
import { exhibitFor } from "./study-exhibits";
import type { Database, OutclassItem, OutclassSkillNode, OutclassSubjectId } from "./types";

export type Skill = Omit<OutclassSkillNode, "title">;
type Row = Pick<OutclassItem, "id" | "generation_key" | "skill_node_id" | "difficulty" | "payload_json" | "is_selectable">;
export type BankItem = AdaptiveItem & {
  subject: OutclassSubjectId; payload: Question; generationKey?: string | null; draft?: boolean;
};

const caseKey = /^case-v[12]:([a-z0-9-]+):(-?\d+)(?::[a-f0-9]+)?$/;

export function diagnosticExhibit(key: string | null | undefined) {
  const match = key?.match(caseKey);
  return match ? exhibitFor(match[1], Number(match[2])) : undefined;
}

export function curriculumPosition(skill: Pick<Skill, "prerequisite_ids" | "slug">) {
  return { prerequisiteIds: skill.prerequisite_ids, strandId: strandFor(skill.slug).id };
}

function itemFor(skill: Skill, payload: Question, id: string, generationKey: string | null, difficulty: number) {
  return {
    id, generationKey, skillNodeId: skill.id, difficulty, subject: skill.subject_id, grade: skill.grade_equivalent,
    tier: skill.tier, payload, quality: choiceQuality(payload.options, payload.correctIndex), ...curriculumPosition(skill),
  };
}

// Rank authored cases alongside database questions before inserting anything.
// Disabled items remain unavailable even if a matching case also exists in code.
export function diagnosticBank(
  skills: readonly Skill[], rows: readonly Row[], mode: "diagnostic" | "sprint" = "diagnostic",
): BankItem[] {
  const byId = new Map(skills.map(skill => [skill.id, skill]));
  const occupied = new Set(rows.map(row => row.generation_key));
  const blocked = new Set<string>();
  const blockedCases = new Set<string>();
  const known = new Set<string>();
  const items: BankItem[] = [];
  for (const row of rows) {
    const skill = byId.get(row.skill_node_id);
    const payload = questionSchema.safeParse(row.payload_json).data;
    if (!row.is_selectable) {
      if (payload) blocked.add(promptKey(payload.prompt));
      const match = row.generation_key?.match(caseKey);
      if (match) blockedCases.add(match[1] + ":" + match[2]);
      continue;
    }
    if (!skill || !payload || !isUsableGeneratedQuestion(payload)) continue;
    const match = row.generation_key?.match(caseKey);
    if (match) {
      const index = Number(match[2]);
      const current = index === -1 ? skillCheckCompanions[skill.slug] : skillCases[skill.slug]?.[index];
      // A revised option set must not be shadowed by the old prompt.
      if (!current || payload.prompt !== current[0] || payload.correctIndex !== 0
        || payload.options.some((text, i) => text !== current[i + 1])) continue;
    }
    const item = itemFor(skill, payload, row.id, row.generation_key, row.difficulty);
    if (item.quality < 0.5) continue;
    known.add(promptKey(payload.prompt));
    items.push(item);
  }

  for (const skill of skills) {
    const probes: [number, SkillProbe][] = [...(skillCases[skill.slug] ?? []).entries()];
    // The public runner cannot render exhibits. Companion questions keep
    // text-only alternatives available even at the K and college boundaries.
    const companion = skillCheckCompanions[skill.slug];
    if (mode === "sprint" && companion) probes.push([-1, companion]);
    for (const [index, probe] of probes) {
      const ref = skill.slug + ":" + index;
      if (blockedCases.has(ref) || known.has(promptKey(probe[0]))) continue;
      const payload = questionSchema.safeParse({
        prompt: probe[0], options: probe.slice(1), correctIndex: 0, estimatedSeconds: skill.grade_equivalent < 6 ? 25 : 45,
        explanation: caseFeedback(skill.slug, index, probe[1]), transferHook: "Try the same idea with a new example.",
        mentalMathOnly: ["math-addition-within-twenty", "math-equal-groups", "math-add-like-fractions"].includes(skill.slug),
      }).data;
      if (!payload || !isUsableGeneratedQuestion(payload)) continue;
      // A revised question gets a new identity. Old questions remain readable
      // for a learner returning to an assignment made before the revision.
      const key = occupied.has("case-v1:" + ref)
        ? "case-v2:" + ref + ":" + createHash("sha256").update(JSON.stringify(payload)).digest("hex").slice(0, 16)
        : "case-v1:" + ref;
      if (occupied.has(key)) continue;
      const item = itemFor(skill, payload, key, key, skill.irt_difficulty);
      if (item.quality >= 0.5) items.push({ ...item, draft: true });
    }
  }
  return items.filter(item => {
    if (mode === "sprint" && diagnosticExhibit(item.generationKey)) return false;
    const match = item.generationKey?.match(caseKey);
    return !blocked.has(promptKey(item.payload.prompt)) && !(match && blockedCases.has(match[1] + ":" + match[2]));
  });
}

// Resolve the winning draft to a real item ID only when needed. Both runners
// store that UUID, preserving Back, moderation, and imports into learner maps.
export async function materializeProbe(db: SupabaseClient<Database>, probe: BankItem): Promise<BankItem | null> {
  if (!probe.draft) return probe;
  const { data: inserted, error } = await db.from("outclass_item_bank").upsert({
    skill_node_id: probe.skillNodeId, item_type: "mcq", generation_key: probe.id,
    difficulty: probe.difficulty, is_ai_generated: false, payload_json: probe.payload,
  }, { onConflict: "generation_key", ignoreDuplicates: true }).select("id,is_selectable").maybeSingle();
  if (error) return null;
  if (inserted) return inserted.is_selectable ? { ...probe, id: inserted.id, draft: false } : null;

  // Another assignment may have inserted this case first. Use the stored
  // question and key for grading, and respect any intervening moderation.
  const { data } = await db.from("outclass_item_bank").select("id,difficulty,payload_json")
    .eq("generation_key", probe.id).eq("skill_node_id", probe.skillNodeId).eq("item_type", "mcq")
    .eq("is_selectable", true).maybeSingle();
  const payload = questionSchema.safeParse(data?.payload_json).data;
  if (!data || !payload || !balancedQuestion(payload) || promptKey(payload.prompt) !== promptKey(probe.payload.prompt)) return null;
  return { ...probe, id: data.id, difficulty: data.difficulty, payload, draft: false };
}

export function varyPresentation(
  items: readonly BankItem[], seed: string | undefined, prior: ReadonlySet<string>, recent: ReadonlySet<string>,
) {
  for (const item of items) {
    const answer = promptKey(item.payload.options[item.payload.correctIndex]);
    // Vary near-ties by session. A recent item can still be useful when
    // every alternative would leave the learner's current skill boundary.
    const tie = createHash("sha256").update(seed + ":" + (item.generationKey ?? item.id)).digest()[0] / 256;
    item.preference = 0.15 * tie - (prior.has(item.id) ? 2 : 0) - (recent.has(answer) ? 0.4 : 0);
  }
}
