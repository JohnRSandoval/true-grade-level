import type { OutclassSkillNode } from "../types";
import type { LessonWidget } from "./schemas";

type Sandbox = Extract<LessonWidget, { variables: string[] }>;
type Exercise = Omit<Sandbox, "kind" | "title" | "language">;
type Simulation = Extract<LessonWidget, { visualType: string }>;
type Exhibit = Simulation extends infer T
  ? T extends Simulation ? Omit<T, "kind" | "title" | "slider" | "checkpoints"> : never
  : never;

const probability: Exercise = {
  scenario: "Each trial records a spinner color and a coin flip. The first test starts with red/head, blue/head, and three red/tail outcomes. Filtering out blue leaves one heads result and three tails results.",
  instructions: "Calculate the chance of heads among the red spins. The red group includes both heads and tails.",
  variables: ["redWithHeads", "redWithTails"],
  resultName: "chanceOfHeads",
  solutionExpression: "redWithHeads / (redWithHeads + redWithTails)",
  buggyExpression: "redWithTails / (redWithHeads + redWithTails)",
  hints: ["Add the two red counts to find the size of the filtered group.", "Divide the red-with-heads count by the total number of red spins."],
  testCases: [
    { label: "Four red spins", values: [1, 3], expectedOutput: 0.25 },
    { label: "Ten red spins", values: [7, 3], expectedOutput: 0.7 },
    { label: "No heads in the red group", values: [0, 5], expectedOutput: 0 },
    { label: "Every red spin followed by heads", values: [6, 0], expectedOutput: 1 },
  ],
};

const budget: Exercise = {
  scenario: "A model bridge uses two types of braces. Short braces cost 2 dollars each and long braces cost 5 dollars each.",
  instructions: "Check whether the design stays within its budget.",
  variables: ["shortBraces", "longBraces", "budgetDollars"],
  resultName: "withinBudget",
  solutionExpression: "shortBraces * 2 + longBraces * 5 <= budgetDollars",
  buggyExpression: "shortBraces * 2 + longBraces * 5 < budgetDollars",
  hints: ["Calculate each brace type’s cost before adding them.", "The total can equal the budget. That design still qualifies."],
  testCases: [
    { label: "Exactly on budget", values: [3, 2, 16], expectedOutput: true },
    { label: "Too expensive", values: [2, 4, 20], expectedOutput: false },
    { label: "Room in the budget", values: [4, 2, 22], expectedOutput: true },
  ],
};

const waterAlert: Exercise = {
  scenario: "A tank’s pump may run when the water is below the safe limit. It must stop as soon as the measured depth reaches the limit.",
  instructions: "Return whether the pump can run. Check the boundary case to isolate the defect.",
  variables: ["waterDepth", "safeLimit"],
  resultName: "pumpCanRun",
  solutionExpression: "waterDepth < safeLimit",
  buggyExpression: "waterDepth <= safeLimit",
  hints: ["Compare the measured depth with the limit.", "The pump must be off when the two depths are equal."],
  testCases: [
    { label: "Below the limit", values: [18, 20], expectedOutput: true },
    { label: "Right at the limit", values: [20, 20], expectedOutput: false },
    { label: "Above the limit", values: [23, 20], expectedOutput: false },
  ],
};

const force: Exercise = {
  scenario: "A cart moves along a track. The net force is measured in newtons and the cart’s mass is measured in kilograms.",
  instructions: "Use the net force and mass to calculate acceleration in metres per second squared.",
  variables: ["netForce", "massKg"],
  resultName: "acceleration",
  solutionExpression: "netForce / massKg",
  buggyExpression: "netForce * massKg",
  hints: ["Newton’s second law relates force, mass, and acceleration.", "For the same force, a heavier cart accelerates less."],
  testCases: [
    { label: "Light cart", values: [12, 2], expectedOutput: 6 },
    { label: "Heavy cart", values: [12, 4], expectedOutput: 3 },
    { label: "No net force", values: [0, 4], expectedOutput: 0 },
  ],
};

const energyTransfer: Exercise = {
  scenario: "In this model, a consumer gets one tenth of the energy available at the previous trophic level. The remaining energy is lost from the transfer.",
  instructions: "Calculate the energy transferred to the consumer.",
  variables: ["availableEnergy"],
  resultName: "transferredEnergy",
  solutionExpression: "availableEnergy / 10",
  buggyExpression: "availableEnergy / 100",
  hints: ["The input represents all the available energy.", "Ten percent is one tenth of that amount."],
  testCases: [
    { label: "Plants to herbivores", values: [1000], expectedOutput: 100 },
    { label: "Herbivores to predators", values: [100], expectedOutput: 10 },
    { label: "Smaller food supply", values: [350], expectedOutput: 35 },
  ],
};

const ratio: Exercise = {
  scenario: "Paint recipes give two quantities in millilitres. To compare their colors, calculate the fraction of the mixture that comes from the first pigment.",
  instructions: "Compute the first pigment’s share of the mixture.",
  variables: ["blueMl", "goldMl"],
  resultName: "blueShare",
  solutionExpression: "blueMl / (blueMl + goldMl)",
  buggyExpression: "goldMl / (blueMl + goldMl)",
  hints: ["Use the total amount of paint as the denominator.", "Only the amount of blue paint belongs in the numerator."],
  testCases: [
    { label: "Mostly blue", values: [30, 10], expectedOutput: 0.75 },
    { label: "Mostly gold", values: [10, 30], expectedOutput: 0.25 },
    { label: "Equal amounts", values: [20, 20], expectedOutput: 0.5 },
  ],
};

const evidence: Exercise = {
  scenario: "An editor counts claims in a draft and checks how many are supported by details from the source.",
  instructions: "Calculate the share of claims backed up by source evidence.",
  variables: ["supportedClaims", "totalClaims"],
  resultName: "evidenceShare",
  solutionExpression: "supportedClaims / totalClaims",
  buggyExpression: "(totalClaims - supportedClaims) / totalClaims",
  hints: ["The denominator is the total number of claims.", "Use the number of supported claims in the numerator."],
  testCases: [
    { label: "First draft", values: [1, 4], expectedOutput: 0.25 },
    { label: "Revised draft", values: [3, 4], expectedOutput: 0.75 },
    { label: "Every claim checked", values: [5, 5], expectedOutput: 1 },
  ],
};

const codeSeeds: Partial<Record<string, Exercise>> = {
  "math-probability": probability,
  "math-ratios": ratio,
  "engineering-constraints": budget,
  "engineering-debugging": waterAlert,
  "science-forces": force,
  "science-motion-and-energy": force,
  "science-ecosystems": energyTransfer,
  "arts-color-mixture": ratio,
};
const subjectCodeSeeds: Record<OutclassSkillNode["subject_id"], Exercise> = {
  math: probability, science: force, engineering: waterAlert, arts: ratio, reading: evidence, writing: evidence,
};

export function seededSandbox(target: OutclassSkillNode): Sandbox {
  const exercise = codeSeeds[target.slug] ?? subjectCodeSeeds[target.subject_id] ?? evidence;
  return { kind: "code_sandbox", language: "javascript", title: target.title, ...exercise };
}

function visual(
  target: OutclassSkillNode, exhibit: Exhibit, label: string, stops: number[], observations: string[], step = 1,
): Simulation {
  return {
    ...exhibit,
    kind: "visual_bridge",
    title: target.title,
    slider: { label, min: stops[0], max: stops.at(-1)!, initial: stops[0], step },
    checkpoints: stops.map((value, index) => ({ value, observation: observations[index] })),
  };
}

export function seededVisual(target: OutclassSkillNode, concept: string, practice: string): Simulation {
  switch (target.slug) {
    case "arts-color-mixture":
    case "arts-value-contrast":
      return visual(target, {
        visualType: "pigment_mixer",
        instructions: "Drag to change the share of gold in the mix. Compare hue, saturation, and value against both starting pigments.",
        pigments: [{ label: "Ultramarine", hex: "#294f9c" }, { label: "Ochre", hex: "#d99a31" }],
      }, "Gold pigment (%)", [0, 50, 100], [
        "Only ultramarine is present. Its hue is cool and its value is dark.",
        "Equal quantities mute the hue as the two nearly complementary pigments mix.",
        "Only ochre is present. It has a warmer hue and higher value than ultramarine.",
      ]);
    case "math-ratios":
    case "math-linear-graphs":
      return visual(target, {
        visualType: "coordinate_plot", model: "slope", fixed: 0, target: 2,
        instructions: "Move the slider to change the amount of rise for each unit of run. Align the solid line with the dashed target.",
      }, "Slope", [0, 2, 4], [
        "A slope of zero keeps y constant as x increases.",
        "Each step of one along x adds two to y. The line matches the target.",
        "Each step of one along x adds four to y, so the line is steeper than the target.",
      ]);
    case "math-quadratics":
      return visual(target, {
        visualType: "coordinate_plot", model: "vertex", fixed: 0, target: 2,
        instructions: "Slide the vertex left or right until the turning point lines up with the dashed target.",
      }, "Vertex x", [-2, 2, 4], [
        "The squared term is zero at x = −2, so the curve turns there.",
        "The minimum is at x = 2, the same as the target.",
        "The minimum shifts to x = 4 without changing the height or shape of the parabola.",
      ]);
    case "math-multiplication-arrays":
    case "math-equal-groups":
      return visual(target, {
        visualType: "coordinate_plot", model: "area", fixed: 3, target: 4,
        instructions: "Grow an array of three rows by adding columns. Align the end of the array with the dashed target.",
      }, "Columns", [2, 4, 6], [
        "Three rows of two squares make 6 square units.",
        "Three rows of four squares make 12 square units and reach the target.",
        "The array covers 18 square units when each row has six squares.",
      ]);
    case "science-forces":
    case "science-motion-and-energy":
      return visual(target, {
        visualType: "system_flow", model: "force", fixed: 2, target: 8,
        instructions: "Change the net push on the two-kilogram cart. Compare the force arrow with the cart’s acceleration.",
      }, "Net force (N)", [0, 8, 16], [
        "Zero net force gives the cart zero acceleration.",
        "Eight newtons on a two-kilogram cart gives 4 m/s².",
        "Doubling the force to sixteen newtons doubles the acceleration to 8 m/s².",
      ]);
    case "engineering-distributed-systems":
    case "engineering-decomposition":
      return visual(target, {
        visualType: "system_flow", model: "throughput", fixed: 8, target: 8,
        instructions: "Increase the requests arriving each second. Compare incoming work, completed work, and work waiting in the queue.",
      }, "Incoming requests / s", [4, 8, 12], [
        "All four requests finish and some processing capacity remains unused.",
        "The service completes eight requests per second, exactly matching arrival.",
        "Eight requests finish and four more join the queue each second.",
      ]);
    default:
      return visual(target, {
        visualType: "evidence_board", labels: ["Skill connection", "What to check"],
        instructions: "Compare the skill connection with the check you would make in a new example.",
      }, "Evidence step", [1, 2], [concept, practice]);
  }
}
