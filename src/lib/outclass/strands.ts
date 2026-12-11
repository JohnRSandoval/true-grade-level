import type { OutclassSubjectId } from "./types";

export type Strand = { id: string; title: string };

// Use stable, subject-scoped keys. Skills keep their database IDs, prerequisites
// and historical evidence when a strand is split or renamed.
const bySlug = new Map<string, Strand>();
function strand(subject: OutclassSubjectId, key: string, title: string, skills: string) {
  const group = { id: subject + "/" + key, title };
  for (const skill of skills.split(" ")) {
    const slug = subject + "-" + skill;
    if (bySlug.has(slug)) throw new Error("Duplicate strand for " + slug);
    bySlug.set(slug, group);
  }
}

strand("math", "number", "Number sense & place value", "count-and-compare place-value signed-numbers");
strand("math", "add", "Addition & subtraction", "addition-within-twenty subtraction regrouping");
strand("math", "multiply", "Multiplication & division", "equal-groups multiplication-arrays division factors");
strand("math", "fractions", "Fractions", "fraction-units equivalent-fractions add-like-fractions unlike-fractions fraction-products fractions");
strand("math", "ratios", "Decimals, ratios & percents", "decimals percents ratios");
strand("math", "algebra", "Expressions & equations", "order-of-operations equations inequalities powers");
strand("math", "linear", "Linear functions & systems", "slope linear-graphs linear-systems");
strand("math", "nonlinear", "Polynomials & exponential functions", "factoring quadratics exponential-growth logarithms");
strand("math", "measure", "Area, perimeter & volume", "perimeter rectangle-area triangle-area volume");
strand("math", "geometry", "Geometry & trigonometry", "angles pythagorean-theorem similarity trig");
strand("math", "statistics", "Data & statistics", "mean median inference");
strand("math", "probability", "Probability & random processes", "simple-probability probability stochastic-models");
strand("math", "calculus", "Calculus", "limits derivatives integrals");
strand("math", "vectors", "Vectors & linear algebra", "vectors linear-algebra");
strand("math", "discrete", "Discrete math & proof", "graph-theory proof-audit");

strand("reading", "words", "Phonics & vocabulary", "rhyming-words sound-out-words prefixes context-clues");
strand("reading", "structure", "Sequence & comprehension", "story-sequence text-structure relevant-details main-idea");
strand("reading", "literature", "Literature & interpretation", "character-feelings figurative-language theme perspective close-reading competing-readings theoretical-lenses");
strand("reading", "argument", "Evidence & rhetoric", "text-evidence argument rhetoric scholarly-claims");
strand("reading", "research", "Research & source evaluation", "source-reliability synthesis compare-methods scholarship-review");
strand("writing", "narrative", "Storytelling", "picture-story specific-detail narrative-order dialogue");
strand("writing", "sentences", "Sentences & grammar", "complete-sentence agreement transitions");
strand("writing", "structure", "Explanations & organization", "explain-from-notes group-ideas topic-sentence paragraph structure");
strand("writing", "argument", "Argument & evidence", "thesis evidence counterargument research-argument");
strand("writing", "revision", "Audience & revision", "revision audience peer-revision");
strand("writing", "research", "Research writing", "sources evidence-limitations methods-justification research-proposal");
strand("science", "measurement", "Observation & measurement", "sort-by-observation observations measurements repeated-measurements uncertainty");
strand("science", "earth", "Earth & weather", "weather-records water-cycle");
strand("science", "biology", "Biology & ecology", "food-chains inheritance ecosystems populations");
strand("science", "physics", "Physics", "forces motion-and-energy density");
strand("science", "chemistry", "Matter & chemistry", "states-of-matter matter reactions kinetics");
strand("science", "experiments", "Experiments & modeling", "controlled-test evidence experimental-design complex-systems model-sensitivity reproducibility");
strand("engineering", "design", "Structures & materials", "tools-and-tasks build-from-pictures stable-structures material-choices prototype");
strand("engineering", "systems", "Systems design", "constraints decomposition tradeoffs feedback distributed-systems");
strand("engineering", "programming", "Computing & algorithms", "ordered-instructions algorithms debugging loops binary complexity");
strand("engineering", "testing", "Testing & reliability", "test verification failure-modes reliability-models resilient-design");
strand("engineering", "optimization", "Iteration & optimization", "model-improvement optimization");
strand("arts", "drawing", "Drawing & perspective", "expressive-lines line-shape picture-depth perspective");
strand("arts", "design", "Color & composition", "repeat-shapes patterning value-contrast color-mixture composition");
strand("arts", "music", "Music & rhythm", "beat meter rhythm");
strand("arts", "critique", "Art analysis & critique", "sketch-feedback critique context visual-analysis exhibition-evaluation");
strand("arts", "studio", "Studio practice & media", "iteration medium series portfolio interactive-systems research-practice");

export function strandFor(slug: string): Strand {
  return bySlug.get(slug) ?? { id: slug.split("-")[0] + "/other", title: "Other skills" };
}
