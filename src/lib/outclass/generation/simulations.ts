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
  "math-mean": {
    scenario: "A class tracks rainfall for three days. Design a display that shows the depth per day if all the water were shared equally.",
    instructions: "Combine the three depths in millimeters, then find the mean. Test a dry day as well as a rainy one.",
    variables: ["monday", "tuesday", "wednesday"],
    resultName: "meanDepth",
    solutionExpression: "(monday + tuesday + wednesday) / 3",
    buggyExpression: "monday + tuesday + wednesday / 3",
    hints: ["Include a zero reading in the count of days.", "Group the whole sum before you divide."],
    testCases: [
      { label: "One dry day", values: [9, 0, 6], expectedOutput: 5 },
      { label: "Same amount daily", values: [4, 4, 4], expectedOutput: 4 },
      { label: "Rain on the first day", values: [6, 0, 0], expectedOutput: 2 },
    ],
  },
  "science-density": {
    scenario: "A display compares blocks of different sizes. The scale reads grams and the water level rises by the volume of each submerged block in milliliters.",
    instructions: "Show the mass per milliliter. Test whether a larger block of the same material produces the same density.",
    variables: ["massGrams", "initialMl", "finalMl"],
    resultName: "density",
    solutionExpression: "massGrams / (finalMl - initialMl)",
    buggyExpression: "massGrams / finalMl",
    hints: ["Find how much the water level rose.", "Divide the mass by the change in volume."],
    testCases: [
      { label: "Small block", values: [20, 30, 40], expectedOutput: 2 },
      { label: "Larger block of the same material", values: [40, 30, 50], expectedOutput: 2 },
      { label: "Different material", values: [45, 10, 25], expectedOutput: 3 },
    ],
  },
  "math-integrals": {
    scenario: "A habitat accumulates energy in sunlight and loses energy in darkness. Both rates are positive magnitudes in joules per hour and stay constant during each interval.",
    instructions: "Compute the net change in stored energy over one cycle. Treat each interval as a signed rectangle.",
    variables: ["gainRate", "lightHours", "lossRate", "darkHours"],
    resultName: "netJoules",
    solutionExpression: "gainRate * lightHours - lossRate * darkHours",
    buggyExpression: "gainRate * lightHours + lossRate * darkHours",
    hints: ["Multiply each rate by the time it acts.", "The dark interval contributes a negative signed area."],
    testCases: [
      { label: "Long day", values: [3, 16, 2, 8], expectedOutput: 32 },
      { label: "Break even", values: [2, 12, 2, 12], expectedOutput: 0 },
      { label: "Long night", values: [3, 8, 2, 16], expectedOutput: -8 },
    ],
  },
  "engineering-loops": {
    scenario: "A mosaic builder places one row on each turn. Some tiles were on the board before the loop began.",
    instructions: "Predict the final tile count for any number of turns, including a loop that runs zero times.",
    variables: ["startTiles", "tilesPerRow", "turns"],
    resultName: "finalTiles",
    solutionExpression: "startTiles + tilesPerRow * turns",
    buggyExpression: "(startTiles + tilesPerRow) * turns",
    hints: ["The starting tiles count once.", "Each turn adds a full row. Multiply the row size by the number of turns."],
    testCases: [
      { label: "Empty board", values: [0, 5, 3], expectedOutput: 15 },
      { label: "Pattern already started", values: [2, 3, 4], expectedOutput: 14 },
      { label: "Zero turns", values: [7, 4, 0], expectedOutput: 7 },
    ],
  },
  "math-inequalities": {
    scenario: "A workshop pays a fixed setup fee of $6 plus $3 per kit. It can spend its full budget.",
    instructions: "Return true if the order fits the budget. Check what your rule does when there is no money left over.",
    variables: ["kits", "budgetDollars"],
    resultName: "affordable",
    solutionExpression: "6 + 3 * kits <= budgetDollars",
    buggyExpression: "6 + 3 * kits < budgetDollars",
    hints: ["Multiply only the per-kit charge by the kit count.", "The comparison must include equality."],
    testCases: [
      { label: "Money left over", values: [4, 20], expectedOutput: true },
      { label: "At the limit", values: [5, 21], expectedOutput: true },
      { label: "Over the limit", values: [6, 21], expectedOutput: false },
    ],
  },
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
    case "arts-beat":
      return visual(target, {
        visualType: "system_flow", model: "wave", fixed: 7, target: 2,
        instructions: "Use each peak as a beat. Tap once per peak and find the setting for two taps per second.",
      }, "Beats per second", [1, 2, 4], [
        "One peak in a second gives one slow tap.",
        "Two evenly spaced peaks give two taps each second.",
        "Four peaks fit in a second. Each gap is half as long as at two taps per second.",
      ]);
    case "math-division":
      return visual(target, {
        visualType: "coordinate_plot", model: "area", fixed: 3, target: 5,
        instructions: "Fit 15 square tiles into three equal rows. Move the right edge until every tile has a place.",
      }, "Tiles per row", [3, 5, 6], [
        "Three per row uses nine tiles, with six still waiting.",
        "Five in each row fits all fifteen tiles. Each row gets one third of the pile.",
        "Six per row would take eighteen tiles. That leaves three spaces empty.",
      ]);
    case "math-triangle-area":
      return visual(target, {
        visualType: "coordinate_plot", model: "area", fixed: 4, target: 5,
        instructions: "Imagine cutting this rectangle along a diagonal. Find the base that gives each triangle an area of 10 square units.",
      }, "Base", [2, 5, 6], [
        "A base of two and height of four make eight square units. Each half covers four.",
        "The rectangle covers twenty square units. Each triangle covers ten.",
        "A six-unit base gives each triangle twelve square units, two over the goal.",
      ]);
    case "math-slope":
      return visual(target, {
        visualType: "coordinate_plot", model: "slope", fixed: 1, target: -1,
        instructions: "Start at (0, 1). Slide the line until moving two units right takes you two units down. Compare the solid and dashed lines.",
      }, "Slope", [-2, -1, 0, 1], [
        "Moving two units right drops the line by four, twice the requested drop.",
        "The line drops two units over a run of two. Rise divided by run is −1.",
        "No change in height gives a slope of zero.",
        "The line rises by one for each step right. The sign determines the direction.",
      ]);
    case "math-perimeter":
      return visual(target, {
        visualType: "coordinate_plot", model: "area", fixed: 3, target: 5,
        instructions: "The rectangle is three units tall. Find the width that uses all 16 units of fencing. Trace all four sides to check.",
      }, "Width", [2, 5, 6], [
        "Two sides of three and two sides of two use ten units of fence.",
        "The boundary is 3 + 5 + 3 + 5 = 16. The enclosed area is 15 square units.",
        "The boundary needs eighteen units. One extra unit of width adds two units of fence.",
      ]);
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
    case "math-rectangle-area":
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
