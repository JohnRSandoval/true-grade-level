import type { OutclassSkillNode } from "./types";

type PracticeSteps = readonly [string, string, string];
export const starterPracticeSteps: Record<string, PracticeSteps | undefined> = {
  "math-subtraction": [
    "Count the starting set",
    "Slide away the pieces that leave",
    "Add the pieces back to check your count",
  ],
  "math-place-value": [
    "Build a bundle of ten ones",
    "Trade ten bundles for one hundred",
    "Read each digit by its place",
  ],
  "math-regrouping": [
    "Line up tens with tens and ones with ones",
    "Trade one ten for ten ones or bundle ten ones into a ten",
    "Check the total with the inverse operation",
  ],
  "math-division": [
    "Draw one circle for each group",
    "Deal one item to each circle until the groups are full",
    "Multiply the group size by the group count to check",
  ],
  "math-factors": [
    "Arrange the total in equal rows",
    "Record each pair of row and column counts",
    "Circle the factors found in both lists",
  ],
  "math-fraction-units": [
    "Choose one whole strip of paper",
    "Fold it into equal parts and count the sections",
    "Count how many sections you marked",
  ],
  "math-unlike-fractions": [
    "Draw two fraction strips of the same length",
    "Split both into a common size of piece",
    "Add the piece counts and simplify",
  ],
  "math-fraction-products": [
    "Shade one fraction of a rectangle in rows",
    "Mark the other fraction across columns",
    "Count the overlap out of all the equal cells",
  ],
  "math-decimals": [
    "Make a grid with 100 cells",
    "Trade a row of ten cells for one tenth",
    "Compare both amounts in hundredths",
  ],
  "math-percents": [
    "Mark the whole amount as 100%",
    "Scale it to 10% or 1%",
    "Combine those parts to reach the requested percent",
  ],
  "math-signed-numbers": [
    "Draw zero at the center of a number line",
    "Mark the starting point and trace the signed change",
    "Reverse your steps to verify the start",
  ],
  "math-order-of-operations": [
    "Circle each grouping and work inside it first",
    "Do multiplication and division from left to right",
    "Finish addition and subtraction from left to right",
  ],
  "math-powers": [
    "Identify the base and exponent",
    "Write one copy of the base for each factor",
    "Multiply the factors and check the grouping",
  ],
  "math-inequalities": [
    "Mark the boundary where both sides are equal",
    "Reverse the inequality when dividing by a negative",
    "Test a value on each side of the boundary",
  ],
  "math-slope": [
    "Mark two points on a line",
    "Find the vertical and horizontal changes in the same direction",
    "Divide the rise by the run and check its sign",
  ],
  "math-factoring": [
    "Find two integers whose product is the constant",
    "Check that their sum equals the coefficient of x",
    "Multiply the two binomials to verify",
  ],
  "math-exponential-growth": [
    "Mark the initial value at time zero",
    "Convert the percent increase to a growth factor",
    "Raise the factor to the number of periods",
  ],
  "math-logarithms": [
    "Identify the exponential base and output",
    "Rewrite the logarithm as an exponential equation",
    "Substitute the exponent back into the power",
  ],
  "math-perimeter": [
    "Trace the outside edge with a finger",
    "Label each side length once",
    "Add side lengths in the same unit",
  ],
  "math-rectangle-area": [
    "Cover one row with unit squares",
    "Count the number of equal rows",
    "Multiply and label the area in square units",
  ],
  "math-volume": [
    "Tile the bottom face with unit squares",
    "Count how many layers of cubes fit",
    "Multiply the base area by the height in matching units",
  ],
  "math-angles": [
    "Trace the whole turn with a pencil",
    "Mark a right turn as 90° and a straight turn as 180°",
    "Subtract the known angles from the whole",
  ],
  "math-triangle-area": [
    "Choose one side to use as the base",
    "Draw a perpendicular from the opposite vertex",
    "Double the triangle to see why its area is half the base times height",
  ],
  "math-pythagorean-theorem": [
    "Mark the side opposite the right angle",
    "Set the sum of the squared legs equal to the squared hypotenuse",
    "Take the positive square root and compare side lengths",
  ],
  "math-similarity": [
    "Match vertices with equal angles",
    "Divide a new length by its matching original length",
    "Scale each corresponding side by the same factor",
  ],
  "math-mean": [
    "Stack one pile of counters per data value",
    "Move counters from taller piles until all piles match",
    "Divide the original total by the number of piles to check",
  ],
  "math-median": [
    "Put each value on a card and sort the cards",
    "Remove a lowest and a highest card together",
    "Read the middle card or average the final pair",
  ],
  "math-simple-probability": [
    "List all equally likely results",
    "Mark each result that counts as a success",
    "Divide the number of marked results by the total",
  ],
  "math-integrals": [
    "Shade the region between the graph and the horizontal axis",
    "Subtract areas below the axis from areas above",
    "Verify with the change in an antiderivative",
  ],
  "math-vectors": [
    "Draw the second arrow from the tip of the first",
    "Add horizontal components and vertical components separately",
    "Check the resultant length with the Pythagorean theorem",
  ],
  "science-food-chains": [
    "Draw the plant that captures energy from sunlight",
    "Point each arrow from food to eater",
    "Follow the arrows to find an indirect energy source",
  ],
  "science-water-cycle": [
    "Sketch water on the ground and a cloud above it",
    "Label each arrow with the change in state or location",
    "Trace a drop back to its starting point",
  ],
  "science-density": [
    "Record mass and volume in matching units for each sample",
    "Divide mass by volume to find density",
    "Compare equal volumes as a check",
  ],
  "reading-prefixes": [
    "Cover the first part of the word and read the base",
    "Uncover the prefix and say what it adds",
    "Try the new meaning in the sentence",
  ],
  "reading-figurative-language": [
    "Underline the surprising description",
    "Name a feature shared by the things being compared",
    "Check your interpretation against the surrounding action",
  ],
  "writing-agreement": [
    "Underline who or what performs the action",
    "Set aside extra words between subject and verb",
    "Choose the verb form for one subject or several",
  ],
  "writing-dialogue": [
    "Mark only the words the speaker says",
    "Decide whether the spoken words make a statement or a question",
    "Check the closing punctuation and the speaker tag",
  ],
  "engineering-loops": [
    "Write the starting state in the first row",
    "Run the body once for each turn",
    "Check the final value against the stopping condition",
  ],
  "engineering-binary": [
    "Label the places from right to left with powers of two",
    "Mark each place with a 1 when it contributes",
    "Add the marked place values to check your code",
  ],
  "arts-beat": [
    "Tap a foot at even intervals",
    "Clap different patterns over the same foot taps",
    "Keep the taps going through a rest",
  ],
  "arts-meter": [
    "Tap each beat at the same pace",
    "Clap the strongest beat in each repeated group",
    "Count the beats from one strong beat up to the next",
  ],
  "reading-rhyming-words": [
    "Listen for the last sound",
    "Group words by sound",
    "Say a new rhyme aloud",
  ],
  "reading-sound-out-words": [
    "Say each letter sound",
    "Blend the sounds in order",
    "Match the spoken word",
  ],
  "reading-story-sequence": [
    "Spot the opening event",
    "Find what happened next",
    "Use time clues to check the order",
  ],
  "reading-character-feelings": [
    "Find the character’s action",
    "Name a possible feeling",
    "Point to a clue that supports it",
  ],
  "reading-text-structure": [
    "Identify the cause",
    "Identify the result",
    "Check which event made the other happen",
  ],
  "reading-relevant-details": [
    "State the passage’s point",
    "Sort useful details from distractions",
    "Match each detail to the point",
  ],
  "reading-main-idea": [
    "Identify the repeated subject",
    "State what the passage says about it",
    "Check supporting details",
  ],
  "reading-context-clues": [
    "Locate a nearby clue",
    "Test a possible meaning in the sentence",
    "Check which meaning fits the rest of the paragraph",
  ],
  "reading-text-evidence": [
    "State the inference",
    "Choose a specific detail",
    "Explain how the detail supports it",
  ],
  "reading-theme": [
    "Identify a recurring conflict",
    "Trace the character’s changing response",
    "State the larger idea the events support",
  ],
  "reading-perspective": [
    "Identify who is telling each account",
    "Compare what each narrator notices",
    "Use wording to explain the difference",
  ],
  "reading-argument": [
    "Identify the position",
    "Separate the reason from its evidence",
    "Check whether the evidence supports the reason",
  ],
  "reading-rhetoric": [
    "Locate a deliberate word or image",
    "Describe the audience reaction it invites",
    "Explain how it supports the speaker’s purpose",
  ],
  "reading-source-reliability": [
    "Check author and publication date",
    "Compare evidence with the claim",
    "Look for interests and independent confirmation",
  ],
  "reading-synthesis": [
    "List what each source actually shows",
    "Identify the agreement and the conflict",
    "Explain a condition that could reconcile the findings",
  ],
  "reading-close-reading": [
    "Notice an unusual word choice",
    "Compare its effect across nearby lines",
    "Test an interpretation against the phrasing",
  ],
  "reading-scholarly-claims": [
    "Identify the scale of the claim",
    "Compare the sample with the population",
    "Distinguish a finding from an extrapolation",
  ],
  "reading-competing-readings": [
    "State each interpretation fairly",
    "Check evidence each one explains",
    "Look for details that challenge both",
  ],
  "reading-compare-methods": [
    "Compare the groups studied",
    "Compare measures and controls",
    "Connect design differences to the disagreement",
  ],
  "reading-theoretical-lenses": [
    "Identify the assumptions each lens adds",
    "Compare which evidence each foregrounds",
    "Explain each lens’s useful limits",
  ],
  "reading-scholarship-review": [
    "Trace a claim to its original study",
    "Check where evidence is reused",
    "Audit how the review handles conflicting results",
  ],

  "writing-picture-story": [
    "Choose a beginning picture",
    "Pick the action that follows",
    "Check that the final picture makes sense",
  ],
  "writing-complete-sentence": [
    "Name who or what acts",
    "Add the action",
    "Read the whole idea aloud",
  ],
  "writing-specific-detail": [
    "Choose a sense or measurement",
    "Replace a vague word with that detail",
    "Check that the detail fits the sentence",
  ],
  "writing-narrative-order": [
    "Name the first event",
    "Connect events with time words",
    "Reread for a clear ending",
  ],
  "writing-explain-from-notes": [
    "Find the core fact in a note",
    "Make the relationship clear in a sentence",
    "Check that the note’s meaning stays intact",
  ],
  "writing-group-ideas": [
    "Sort notes by theme",
    "Give each group a useful heading",
    "Move any note that fits elsewhere",
  ],
  "writing-topic-sentence": [
    "State the paragraph’s focus",
    "Keep the claim narrow enough to support",
    "Check that every detail fits it",
  ],
  "writing-paragraph": [
    "Start with a clear point",
    "Choose details that serve the point",
    "Explain how the details support the point",
  ],
  "writing-transitions": [
    "Name the link between two ideas",
    "Choose a transition that matches",
    "Read both sentences together",
  ],
  "writing-revision": [
    "Spot words that repeat a meaning",
    "Choose a direct verb",
    "Check that the revision keeps the original idea",
  ],
  "writing-thesis": [
    "Pick a specific question",
    "State a position someone could debate",
    "Check that the essay can support it",
  ],
  "writing-evidence": [
    "Introduce a relevant source",
    "Quote or summarize accurately",
    "Explain how the evidence supports the claim",
  ],
  "writing-counterargument": [
    "State the strongest reasonable objection",
    "Concede a real limitation where appropriate",
    "Respond with evidence or a practical adjustment",
  ],
  "writing-structure": [
    "Map each paragraph’s main job",
    "Choose an order readers can follow",
    "Check that the transitions match the new order",
  ],
  "writing-sources": [
    "Group source ideas under a claim",
    "Mark which source supports each detail",
    "Explain how the sources fit together",
  ],
  "writing-audience": [
    "Identify the reader’s likely knowledge",
    "Explain terms the reader may not know",
    "Match tone and format to the reader",
  ],
  "writing-research-argument": [
    "Make a claim the evidence can support",
    "Name a competing explanation",
    "Qualify what readers can infer",
  ],
  "writing-peer-revision": [
    "Group feedback by the underlying problem",
    "Prioritize changes that affect the argument",
    "Check the draft against the original goal",
  ],
  "writing-evidence-limitations": [
    "Name the limits of the sample or measure",
    "Describe how the limits affect the claim",
    "State what better evidence would require",
  ],
  "writing-methods-justification": [
    "Connect the research question to a method",
    "Compare the method with a feasible alternative",
    "Explain the main trade-off",
  ],
  "writing-research-proposal": [
    "Write one answerable question",
    "Choose measurements the method will produce",
    "Explain what would count as evidence",
  ],

  "math-count-and-compare": [
    "Match one number to each object",
    "Compare the final counts",
    "Say how many more are in the larger group",
  ],
  "math-addition-within-twenty": [
    "Count on from the larger number",
    "Build a group of ten",
    "Check the sum with a second method",
  ],
  "math-equal-groups": [
    "Find the number of groups",
    "Find how many items are in each group",
    "Check the total by repeated addition",
  ],
  "math-multiplication-arrays": [
    "Count the rows",
    "Count the objects in each row",
    "Turn the array and compare totals",
  ],
  "math-equivalent-fractions": [
    "Name equal-sized pieces",
    "Partition each piece the same way",
    "Compare the shaded area",
  ],
  "math-add-like-fractions": [
    "Keep the unit fraction fixed",
    "Add the number of pieces",
    "Check whether the answer can be simplified",
  ],
  "math-fractions": [
    "Draw two same-sized wholes",
    "Compare pieces using a common unit",
    "Check that the larger fraction shades more",
  ],
  "math-ratios": [
    "Label the quantities and units",
    "Divide by the number of units",
    "Scale the ratio to a different amount",
  ],
  "math-equations": [
    "Isolate the unknown with inverse operations",
    "Keep both sides balanced",
    "Substitute the solution to verify it",
  ],
  "math-linear-graphs": [
    "Read the vertical intercept",
    "Find rise over run",
    "Use the slope to predict a value",
  ],
  "math-linear-systems": [
    "Find where two constraints meet",
    "Substitute or eliminate a variable",
    "Verify both equations with the solution",
  ],
  "math-quadratics": [
    "Read the vertex from vertex form",
    "Locate zeros by factoring",
    "Use the discriminant to tell how many real roots exist",
  ],
  "math-trig": [
    "Identify sides relative to the angle",
    "Choose sine, cosine, or tangent",
    "Check whether the ratio is in a reasonable range",
  ],
  "math-probability": [
    "Define the conditioning event",
    "Count outcomes inside that event",
    "Divide successes by the restricted total",
  ],
  "math-limits": [
    "Read values approaching from the left",
    "Read values approaching from the right",
    "Distinguish the limit from the function value",
  ],
  "math-derivatives": [
    "Compare secant slopes near a point",
    "Interpret a tangent’s slope",
    "Attach meaningful rate units",
  ],
  "math-linear-algebra": [
    "Read the image of each basis vector",
    "Combine the basis images with weights",
    "Check the resulting vector’s dimension",
  ],
  "math-inference": [
    "Describe the sample and population",
    "Identify how sampling can bias an estimate",
    "Communicate uncertainty in the result",
  ],
  "math-graph-theory": [
    "Model each connection as an edge",
    "Find alternate paths between vertices",
    "Test whether removing an edge disconnects the network",
  ],
  "math-stochastic-models": [
    "Read the transition probabilities",
    "Follow probability mass one step",
    "Check whether a distribution is stationary",
  ],
  "math-proof-audit": [
    "State the claim’s assumptions",
    "Test a boundary case",
    "Find a counterexample outside the pattern",
  ],

  "science-sort-by-observation": [
    "Choose a property you can observe",
    "Apply the same sorting rule to every object",
    "Check that each object belongs in a group",
  ],
  "science-weather-records": [
    "Describe weather with the same categories",
    "Record when the observation was made",
    "Compare two days using the records",
  ],
  "science-states-of-matter": [
    "Observe whether a shape stays fixed",
    "Watch what happens after changing containers",
    "Classify the material from its behavior",
  ],
  "science-measurements": [
    "Choose one measuring unit",
    "Compare the readings",
    "Check units before stating the difference",
  ],
  "science-motion-and-energy": [
    "Identify the direction of a push",
    "Observe a change in speed or direction",
    "Connect the change to the push",
  ],
  "science-repeated-measurements": [
    "Repeat the measurement with the same method",
    "Identify the usual range",
    "Check whether the comparison holds across trials",
  ],
  "science-observations": [
    "Separate what you measured from your interpretation",
    "Check whether someone could repeat the observation",
    "State an inference supported by the observation",
  ],
  "science-controlled-test": [
    "Name the factor you want to change",
    "Hold other conditions steady",
    "Choose an outcome you can compare",
  ],
  "science-matter": [
    "Represent particles in each state",
    "Predict how spacing changes",
    "Distinguish particle movement from particle size",
  ],
  "science-evidence": [
    "State the scientific claim",
    "Find an observation that tests the claim",
    "Explain why the observation is relevant",
  ],
  "science-forces": [
    "Assign directions to the forces",
    "Add forces to find the net force",
    "Check how the net force changes motion",
  ],
  "science-reactions": [
    "Count atoms before and after",
    "Change coefficients while keeping substances fixed",
    "Check each element separately",
  ],
  "science-inheritance": [
    "List possible alleles from each parent",
    "Combine the alleles in a cross",
    "Count genotypes or phenotypes separately",
  ],
  "science-ecosystems": [
    "Trace energy from producers to consumers",
    "Compare energy available at each step",
    "Check where energy is used or dissipated",
  ],
  "science-uncertainty": [
    "Repeat a measurement",
    "Summarize the spread",
    "Report a range that matches the evidence",
  ],
  "science-kinetics": [
    "Identify the factor that affects collision rate",
    "Keep other conditions fixed in a comparison",
    "Use the observed rate to assess the explanation",
  ],
  "science-populations": [
    "Calculate allele frequencies from counts",
    "Compare frequencies across samples",
    "Identify a process that could explain a shift",
  ],
  "science-experimental-design": [
    "State competing explanations",
    "Predict a different observation from each",
    "Pick a test that could separate the predictions",
  ],
  "science-complex-systems": [
    "Trace a chain of effects until it loops",
    "Classify whether the loop amplifies or counters change",
    "Check your explanation after one repetition",
  ],
  "science-model-sensitivity": [
    "Set a baseline set of model inputs",
    "Vary one assumption over a plausible range",
    "Compare output changes across inputs",
  ],
  "science-reproducibility": [
    "Specify the original measurement protocol",
    "Make the materials and analysis repeatable",
    "Compare independent outcomes with a stated tolerance",
  ],

  "engineering-tools-and-tasks": [
    "Name what the tool must do",
    "Compare how candidate tools work",
    "Choose a tool that fits the material",
  ],
  "engineering-build-from-pictures": [
    "Identify the first part in the pictures",
    "Align pieces with the picture marks",
    "Compare the finished model with the plan",
  ],
  "engineering-stable-structures": [
    "Compare the width of the bases",
    "Check where the mass sits",
    "Try the same small disturbance on each model",
  ],
  "engineering-ordered-instructions": [
    "Find steps that need earlier parts",
    "Put those dependencies in order",
    "Try the instructions on a new build",
  ],
  "engineering-material-choices": [
    "Name the property the job requires",
    "Compare a pair of materials for that property",
    "Explain one trade-off in your choice",
  ],
  "engineering-model-improvement": [
    "Record what the first model did",
    "Pick one change that could help",
    "Retest using the same load or conditions",
  ],
  "engineering-constraints": [
    "State what success should look like",
    "List limits on time, cost, or materials",
    "Check each candidate against the limits",
  ],
  "engineering-decomposition": [
    "Name the system’s overall purpose",
    "Assign distinct jobs to parts",
    "Trace how the parts pass work along",
  ],
  "engineering-prototype": [
    "Identify the most important unknown",
    "Build the simplest model that tests it",
    "Record what the model cannot tell you",
  ],
  "engineering-test": [
    "Define a pass condition",
    "Test under repeatable conditions",
    "Revise the design based on the result",
  ],
  "engineering-algorithms": [
    "Define the input and output",
    "Trace both branches of a condition",
    "Follow one iteration at a time",
  ],
  "engineering-debugging": [
    "Reproduce the failure with a small example",
    "Compare expected and observed state",
    "Change one cause and rerun the test",
  ],
  "engineering-tradeoffs": [
    "Name the criteria that conflict",
    "Compare the candidates using the same measures",
    "Justify which criterion matters most here",
  ],
  "engineering-feedback": [
    "Identify the output you measure",
    "Show how the output changes the next input",
    "Predict whether the loop dampens change",
  ],
  "engineering-complexity": [
    "Count how often core work runs",
    "Compare the count as inputs grow",
    "Identify the term that dominates",
  ],
  "engineering-failure-modes": [
    "List one credible failure per component",
    "Trace how a failure affects the whole system",
    "Decide where detection or mitigation helps",
  ],
  "engineering-optimization": [
    "State the objective and constraints",
    "Rule out designs that violate constraints",
    "Compare the feasible designs on the objective",
  ],
  "engineering-verification": [
    "Turn each requirement into a specific check",
    "Write the expected observation",
    "Make it possible to repeat the check",
  ],
  "engineering-distributed-systems": [
    "Identify how replicas serve requests",
    "Trace where a request goes during an outage",
    "Consider freshness and availability separately",
  ],
  "engineering-reliability-models": [
    "Identify components that could fail together",
    "Check which independence assumptions matter",
    "Compare outcomes under alternate failure assumptions",
  ],
  "engineering-resilient-design": [
    "State behavior expected during a failure",
    "Describe which consistency requirement matters",
    "Use observable recovery tests to compare trade-offs",
  ],

  "arts-repeat-shapes": [
    "Find the part that repeats",
    "Say or draw the next shape",
    "Check the next full repeat",
  ],
  "arts-expressive-lines": [
    "Notice how fast or slowly a line seems to move",
    "Compare sharp turns and curves",
    "Pick a line to match the feeling",
  ],
  "arts-patterning": [
    "Mark where the pattern restarts",
    "Pick the shortest complete repeating group",
    "Test that the group predicts the next part",
  ],
  "arts-value-contrast": [
    "Identify the light and dark values",
    "Place contrasting values next to the focus",
    "Check whether the focus still reads without color",
  ],
  "arts-picture-depth": [
    "Use overlap to show what sits in front",
    "Adjust the size of near and far objects",
    "Check which edges show the foreground clearly",
  ],
  "arts-sketch-feedback": [
    "Restate the comment in specific terms",
    "Choose a change that responds to it",
    "Compare the original and revised drawing",
  ],
  "arts-line-shape": [
    "Identify which shapes should lead the eye",
    "Use lines to connect or separate shapes",
    "Check whether the arrangement supports the intent",
  ],
  "arts-color-mixture": [
    "Name the starting pigments",
    "Mix them in measured proportions",
    "Compare the hue and lightness after each change",
  ],
  "arts-composition": [
    "Name the main point of attention",
    "Arrange other elements around that point",
    "Test where a viewer’s eye goes first",
  ],
  "arts-critique": [
    "Describe a visible detail precisely",
    "Connect it to an interpretation",
    "Check whether other details support your reading",
  ],
  "arts-perspective": [
    "Locate the horizon line",
    "Aim receding edges at a vanishing point",
    "Check how size changes with depth",
  ],
  "arts-rhythm": [
    "Identify a recurring visual element",
    "Vary size or spacing intentionally",
    "Check how the variation changes visual pace",
  ],
  "arts-iteration": [
    "Choose the critique that relates to your intent",
    "Test a specific visual change",
    "Compare each version against the same criterion",
  ],
  "arts-context": [
    "Identify a relevant time and place",
    "Link an art choice to contextual evidence",
    "Check what the context adds to interpretation",
  ],
  "arts-medium": [
    "Name the effect the artwork should create",
    "Compare material properties for the effect",
    "Explain a practical or expressive trade-off",
  ],
  "arts-visual-analysis": [
    "Describe form and materials in both works",
    "Relate the forms to where the works were displayed",
    "Compare the interpretations supported by each",
  ],
  "arts-series": [
    "Define a visual rule that connects works",
    "Change one element to explore variations",
    "Select examples that develop the shared idea",
  ],
  "arts-portfolio": [
    "Name the purpose of the portfolio",
    "Choose pieces that demonstrate the right abilities",
    "Explain why each piece earns its place",
  ],
  "arts-interactive-systems": [
    "Define the participant action the work senses",
    "Design a meaningful response to the action",
    "Check the interaction over repeated actions",
  ],
  "arts-research-practice": [
    "Name what variable the creative experiment changes",
    "Hold the other design choices steady",
    "Compare specific responses to each version",
  ],
  "arts-exhibition-evaluation": [
    "State the exhibition’s artistic aim",
    "Choose an observable change tied to that aim",
    "Compare audience evidence before and after viewing",
  ],
};

export function skillPracticeSteps({ slug, title }: Pick<OutclassSkillNode, "slug" | "title">): PracticeSteps {
  return starterPracticeSteps[slug] ?? [
    `Identify the main idea behind “${title}”`,
    "Apply the idea to a new example",
    "Check the result and explain it",
  ];
}
