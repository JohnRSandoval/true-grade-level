import type { GuidedProbe } from "./contract";
import type { StudyExhibit } from "../study-exhibits";

type Options = readonly [string | number, string | number, string | number, string | number];

function task(title: string, prompt: string, options: Options, hint: string, explanation: string,
  exhibit?: StudyExhibit, correctIndex = 0): GuidedProbe {
  return { title, prompt, options: options.map(String), hints: [hint], explanation, correctIndex, role: "challenge",
    ...(exhibit && { exhibit }) };
}

const tags = ["A", "B", "C", "D"] as const;
const days = ["Monday", "Tuesday", "Wednesday", "Thursday"] as const;

function plot(title: string, axis: string, labels: readonly string[], values: number[], kind: "line" | "bars" = "bars"): StudyExhibit {
  return { kind, title, axis, points: values.map((value, index) => ({ label: labels[index], value })) };
}

function marks(title: string, shapes: ("circle" | "square" | "triangle")[], values: number[],
  kind: "motif" | "composition" = "motif"): StudyExhibit {
  return { kind, title, axis: "size", points: shapes.map((shape, i) =>
    ({ label: String.fromCharCode(65 + i), shape, value: values[i], color: "#3557bb" })) };
}

// Rotate the underlying observations, independently of the option shuffle.
// A learner who remembers a day or model label still has to inspect the new data.
function rotate<T>(values: T[], by: number) {
  return [...values.slice(by), ...values.slice(0, by)];
}

export function fieldChallenge(slug: string, variant: number): GuidedProbe | undefined {
  const i = variant % 4;
  const n = 3 + i;
  switch (slug) {
    case "science-sort-by-observation": {
      const shapes = (["circle", "triangle", "square", "circle"] as const);
      const group = shapes[i], odd = shapes[(i + (i === 3 ? 2 : 1)) % 4];
      const out = [2, 0, 3, 1][i];
      return task("Sort the stamps", `On sheet ${i + 1}, find the stamp that is not a ${group}. Which letter goes with it?`,
        tags, "Trace each edge with your finger.", `The stamp at ${tags[out]} is a ${odd}. The other three are ${group}s.`,
        marks("Four stamps", tags.map((_, index) => index === out ? odd : group), [1, 2, 1, 2]), out);
    }
    case "science-weather-records": {
      const rain = rotate([n, n + 4, n - 2, n + 1], i);
      const wet = i % 2 === 0;
      const amount = wet ? Math.max(...rain) : Math.min(...rain);
      const key = rain.indexOf(amount);
      return task("Read a rain gauge", `In week ${i + 1}, which day had the ${wet ? "most" : "least"} rain? Add its reading to your weather diary.`,
        days, "Check each day’s bar before choosing.", `${days[key]} had ${amount} mm. That is the ${wet ? "highest" : "lowest"} reading.`,
        plot("Rain this week", "mm", days, rain), key);
    }
    case "science-states-of-matter": {
      const liquid = ["syrup", "water", "milk", "juice"][i];
      const solid = ["a wooden cube", "a glass bead", "a metal coin", "a toy brick"][i];
      const key = i % 2;
      return task("Move the objects", `Look at ${key ? liquid + " and " + solid : solid + " and " + liquid}. If you move each into a wide bowl, which keeps its own shape?`,
        ["The first one", "The second one", "Both of them", "Neither of them"],
        "Imagine moving both to a taller cup.", `The solid stays the same shape. The ${liquid} spreads to fit the bowl.`, undefined, key);
    }
    case "science-food-chains": {
      const [plant, grazer, hunter, predator] = [
        ["grass", "grasshopper", "frog", "heron"], ["wheat", "mouse", "snake", "hawk"],
        ["oak leaf", "caterpillar", "robin", "falcon"], ["algae", "tiny shrimp", "minnow", "trout"],
      ][i];
      const key = [1, 2, 0, 1][i];
      const chain = [plant, grazer, hunter, predator] as const;
      return task("Trace a meal", `Draw this food chain with arrows from food to eater. A ${predator} eats a ${hunter}. The ${hunter} eats a ${grazer}. The ${grazer} eats the ${plant}. Where does the arrow pointing to the ${chain[key + 1]} start?`,
        chain, "An arrow shows where the energy goes.", `The ${chain[key + 1]} eats the ${chain[key]}, so energy moves from the ${chain[key]} to the ${chain[key + 1]}.`, undefined, key);
    }
    case "science-water-cycle": {
      const [scene, reason] = [
        ["A patch of wet pavement dries in the sun without water draining away.", "Water leaves the pavement as invisible vapor."],
        ["A thin cloud forms as moist air rises and cools.", "Vapor cools and forms droplets in the air."],
        ["Snowflakes fall from a cloud into a valley.", "Water falls from clouds as snow, rain or other forms."],
        ["After a storm, water runs downhill across a field into a stream.", "Water moves over the land toward a stream."],
      ][i];
      return task("Follow a drop", scene + " Which process would you label on a water cycle diagram?",
        ["Evaporation", "Condensation", "Precipitation", "Surface runoff"], "Track where the water starts and finishes.", reason, undefined, i);
    }
    case "science-measurements": {
      const lengths = rotate([2 * n + 7, n + 1, n + 4, n], i);
      const short = Math.min(...lengths), long = Math.max(...lengths);
      const middle = [...lengths].sort((a,b) => a - b)[2];
      return task("Compare ribbons", `For craft kit ${n}, cut the longest ribbon to match the second longest. How many centimeters come off?`,
        [long - middle, long - short, middle, long], "Find the two tallest bars and compare their endpoints.",
        `The two longest ribbons measure ${long} and ${middle} cm. Their difference is ${long - middle} cm.`,
        plot("Ribbon lengths", "cm", tags, lengths));
    }
    case "science-motion-and-energy": {
      const distance = [2 * n, 4 * n + 1, 7 * n];
      return task("Compare pushes", `A toy sled starts in the same place on the same floor. In trial ${i + 1}, how many centimeters farther did it travel after a firm push than after a gentle push?`,
        [distance[2] - distance[0], distance[2], distance[1], distance[2] - distance[1]],
        "Compare the start and end of the two runs.", `The firm push sent the sled ${distance[2]} cm and the gentle push sent it ${distance[0]} cm. That is ${5 * n} cm farther.`,
        plot(`Sled trial ${i + 1}`, "cm", ["Gentle", "Medium", "Firm"], distance));
    }
    case "science-repeated-measurements": {
      const readings = rotate([2 * n, 2 * n + 1, 2 * n + 9, 2 * n - 1], i);
      const key = readings.indexOf(2 * n + 9);
      return task("Check the measuring tape", `Four teams measure the same ribbon in centimeters. Which reading deserves a repeat before the class reports a length near ${2 * n} cm?`,
        tags, "Find the cluster of readings and check how far each one lies from it.",
        `Three readings fall between ${2 * n - 1} and ${2 * n + 1} cm. Team ${tags[key]} recorded ${readings[key]} cm, so repeat that measurement before deciding what happened.`,
        plot("Measurements by team", "cm", tags, readings), key);
    }
    case "science-observations": {
      const counts = rotate([n, n + 5, n + 1, n + 3], i);
      const peak = counts.indexOf(n + 5);
      return task("Keep a field journal", `Your class counts birds for five minutes each morning in week ${i + 1}. Which field note matches the record and only reports what was observed?`,
        [`The count peaked on ${days[peak]}.`, `The count peaked on ${days[(peak + 1) % 4]}.`,
          `The birds came for extra food on ${days[peak]}.`, `The birds stayed away due to wind on ${days[(peak + 2) % 4]}.`],
        "Check the day and whether the note makes a claim about cause.",
        `The highest count was ${n + 5} on ${days[peak]}. The chart records counts and days, so food and wind remain possible explanations to test.`,
        plot("Morning bird count", "birds", days, counts));
    }
    case "science-controlled-test": {
      const trials = ["10 cm, smooth", "20 cm, smooth", "10 cm, rough", "20 cm, rough"] as const;
      const key = [1, 3, 0, 2][i];
      const varyHeight = i % 2 === 0;
      const start = key ^ (varyHeight ? 1 : 2);
      return task("Build a fair comparison", `Your first ramp is ${trials[start]}. Change only the ${varyHeight ? "height" : "surface"} to test its effect on rolling distance. Which ramp belongs beside it?`,
        trials, "One setting must stay fixed, and the other must change.",
        `Pair ${trials[start]} with ${trials[key]}. This keeps the ${varyHeight ? "surface" : "height"} fixed while you change the ${varyHeight ? "height" : "surface"}.`,
        undefined, key);
    }
    case "science-matter": {
      const start = 2 * n;
      return task("Sketch the particles", `A closed model holds ${start} gas particles in 2 equal grid squares. The same gas spreads through 6 squares. How many particles per square should your second sketch show on average? Give an exact fraction if needed.`,
        [`${start}/6`, n, start, start * 3], "Keep track of how many particles can enter or leave the model.",
        `There are still ${start} particles. Sharing them across six squares gives ${start}/6 per square on average.`,
        plot("Space available", "squares", ["Before", "After"], [2, 6]));
    }
    case "science-evidence": {
      const values = rotate([n + 6, n, n + 2, n + 1], i);
      const key = values.indexOf(n);
      return task("Evaluate a shade claim", `Four covers were tested on identical pavement. Which cover kept the temperature rise under ${n + 1}°C in this test?`,
        tags, "Compare each rise with the threshold. Pay attention to the word “under.”",
        `Cover ${tags[key]} allowed a rise of ${n}°C. A rise of exactly ${n + 1}°C misses the strict cutoff.`,
        plot("Pavement temperature rise", "°C", tags, values), key);
    }
    case "science-reactions": {
      const before = n * 8 + 5, solid = n * 4, liquid = 5;
      return task("Account for the mass", `A closed model starts with ${before} g of reactants. After the reaction the products are ${solid} g of solid, ${liquid} g of liquid and some gas. What is the gas mass in grams?`,
        [4 * n, before - solid, before - liquid, before], "Write a mass balance that includes every product.",
        `The full mass stays in the closed model. Subtract both measured products to find ${before} − ${solid} − ${liquid} = ${4 * n} g of gas.`,
        plot("Mass readings", "g", ["Start", "Solid", "Liquid"], [before, solid, liquid]));
    }
    case "science-ecosystems": {
      const energy = n * 100;
      return task("Follow the energy", `In a model meadow, plants store ${energy} energy units. Grazers receive 20% of those units. Predators receive 10% of the grazer energy. How many units reach predators?`,
        [2 * n, 10 * n, 20 * n, 30 * n], "Apply each transfer fraction to the level directly below it.",
        `Grazers receive ${20 * n} units. One tenth of that amount reaches predators, or ${2 * n} units.`,
        plot("Transfer into each level", "%", ["Grazers", "Predators"], [20, 10]));
    }
    case "science-uncertainty": {
      const values = [40 + n, 41, 40 - n, 39];
      return task("Estimate a measurement spread", `In run ${n} the lab reports the midpoint of its readings with an uncertainty equal to half the range. What number in millimeters belongs after ±?`,
        [n, 2 * n, 40, n - 1], "Use the extreme readings to find the width of the interval.",
        `The range is ${40 + n} − ${40 - n} = ${2 * n} mm. Half of that is ${n} mm, so the reading is 40 ± ${n} mm.`,
        plot("Measured diameter", "mm", tags, values));
    }
    case "science-kinetics": {
      const increments = rotate([n + 1, 2, n + 6, 1], i);
      const values = [0];
      for (const gain of increments) values.push(values.at(-1)! + gain);
      const key = increments.indexOf(n + 6);
      return task("Find the fastest interval", `Use the product curve from run ${n}. During which two-second interval was the average formation rate highest?`,
        ["0–2 s", "2–4 s", "4–6 s", "6–8 s"], "Compare changes in the reading over equal spans of time.",
        `Product rose from ${values[key]} to ${values[key + 1]} mmol in two seconds. That gain of ${n + 6} mmol was the largest in any interval.`,
        plot("Product formed over time", "mmol", ["0 s", "2 s", "4 s", "6 s", "8 s"], values, "line"), key);
    }
    case "science-model-sensitivity": {
      const values = rotate([48, 51 + n, 44 - n, 50 + n], i);
      const key = values.indexOf(44 - n);
      return task("Stress-test a forecast", `A forecast starts at 50 units. Each trial increases just one input by ${n}%. Which input causes the largest absolute change?`,
        tags, "Compare the distance of each forecast from the same baseline.",
        `Input ${tags[key]} shifts the forecast by ${6 + n} units below 50. That is a larger change than the biggest increase of ${n + 1} units.`,
        plot("Forecast by changed input", "units", tags, values), key);
    }
    case "science-experimental-design": {
      const key = [2, 1, 3, 0][i];
      const shifts = rotate([4, 2, 1, 3], (4 - key) % 4);
      return task("Separate two predictions", `Two models of light loss disagree. Each proposed filter gives a different gap between their predictions. If the same measurement error of ±${n} units applies to each prediction, which filter gives the largest separation?`,
        tags, "Think about how wide the gap needs to be compared with the measurement error.",
        `The gap for ${tags[key]} is ${4 * n} units. After allowing ${n} units of error on both sides, it still leaves the widest separation.`,
        plot("Difference between model predictions", "units", tags, shifts.map(shift => shift * n)), key);
    }
    case "engineering-tools-and-tasks": {
      const [goal, reason] = [
        ["Draw a circle with a fixed center.", "One leg holds the center while the other swings around it."],
        ["Check whether a small shelf is level.", "The bubble centers when the shelf lies flat."],
        ["Measure around a round toy drum.", "A flexible strip bends around a curved edge."],
        ["Draw a straight edge on a card.", "A rigid edge guides the pencil in one direction."],
      ][i];
      return task("Pack the tool tray", goal + " Which tool fits this job best?",
        ["Drawing compass", "Bubble level", "Measuring tape", "Straightedge"],
        "Imagine the motion you need the tool to make.", reason, undefined, i);
    }
    case "engineering-build-from-pictures": {
      const heights = rotate([1, 3, 2, 4], i);
      const column = [2, 0, 3, 1][i];
      return task("Copy a block plan", `Stack blocks to match the plan. How many blocks belong in stack ${tags[column]}?`,
        [1, 2, 3, 4], "Choose the letter of your stack, then check how high it goes.",
        `Stack ${tags[column]} needs ${heights[column]} blocks. Each unit on the chart stands for one block.`,
        plot("Block towers", "blocks", tags, heights), heights[column] - 1);
    }
    case "engineering-stable-structures": {
      const angles = rotate([n + 10, n + 17, n + 2, n + 8], i);
      const key = angles.indexOf(n + 17);
      return task("Test four towers", `A model floor tilts until a tower tips. Which tower stayed upright through a tilt of ${n + 12} degrees?`,
        tags, "A larger tipping angle means the tower withstood more tilt.",
        `Tower ${tags[key]} tipped at ${n + 17} degrees. Each other tower tipped before the test angle.`,
        plot("Angle when each tower tipped", "degrees", tags, angles), key);
    }
    case "engineering-ordered-instructions": {
      const [steps, goal] = ([
        [["Fold the card", "Write inside", "Close the card", "Seal the envelope"], "a greeting card"],
        [["Trace a star", "Color the star", "Cut it out", "Hang the star"], "a paper decoration"],
        [["Join the base", "Fit the wheels", "Add the top", "Test the cart"], "a toy cart"],
        [["Mark the slots", "Fold the tabs", "Join the sides", "Pack the box"], "a gift box"],
      ] as const)[i];
      return task("Order the work", `Your plan for ${goal} says “${steps[1]}” comes just before “${steps[2]}”. “${steps[0]}” comes first and “${steps[3]}” comes last. What is the ${i % 2 ? "third" : "second"} step?`,
        steps, "Use the first position, then fill the two linked steps.", `The middle steps are “${steps[1]}” followed by “${steps[2]}”.`, undefined, 1 + i % 2);
    }
    case "engineering-material-choices": {
      const loads = rotate([n - 1, n + 1, n + 2, n], i);
      const weights = rotate([4, 7, 9, 5], i);
      const key = loads.indexOf(n);
      return task("Choose a shelf material", `A model shelf must hold at least ${n} toy cars. Which qualifying strip has the lowest mass?`,
        tags, "Cross out strips that fall short before comparing masses.",
        `Strip ${tags[key]} holds ${n} cars and weighs 5 g. The lighter strip holds only ${n - 1} cars.`,
        plot("Cars supported by each strip", "cars", tags.map((tag, j) => `${tag} · ${weights[j]} g`), loads), key);
    }
    case "engineering-constraints": {
      const sizes = rotate([n + 1, n + 2, n, n - 1], i);
      const prices = rotate([9, 5, 6, 4], i);
      const key = sizes.indexOf(n);
      return task("Fit a display case", `Your case must fit a figure exactly ${n} cm tall, cost at most $6 and have an inner height no greater than ${n + 1} cm. Which case works?`,
        tags, "Check the price and both bounds on height.",
        `Case ${tags[key]} has ${n} cm of room and costs $6. The cheaper cases are either too tall or too short.`,
        plot("Inside height by case", "cm", tags.map((tag, j) => `${tag} · $${prices[j]}`), sizes), key);
    }
    case "engineering-decomposition": {
      const jobs = ["counting the passing runners", "saving past lap times", "calculating average lap time", "showing the final ranking"];
      const parts = ["Lap sensor", "Data store", "Calculator", "Scoreboard"] as const;
      return task("Split the race timer", `Your club builds a race timer. Assign one component the job of ${jobs[i]}. Which component should own it?`,
        parts, "Separate collecting, storing, processing and displaying information.",
        `The ${parts[i].toLowerCase()} handles ${jobs[i]}. The remaining components can be tested separately.`,
        undefined, i);
    }
    case "engineering-prototype": {
      const [goal, part] = [
        ["whether a new lid clears a handle", "the lid’s full swing and handle position"],
        ["whether the labels are readable at arm’s length", "the printed text at its planned size"],
        ["whether four pens fit in a slot", "the interior dimensions of the slot"],
        ["whether a dial can turn with gloves on", "the dial’s grip and clearance around it"],
      ][i];
      return task("Prototype one feature", `A desk organizer is still on paper. You need to test ${goal}. What should your first mock-up reproduce accurately?`,
        ["Hinge path and handle spacing", "Label size and contrast", "Slot width and depth", "Dial surface and spacing"],
        "Name the physical feature that would make the test succeed or fail.",
        `Reproduce ${part}. Other parts can stay as simple sketches for this test.`, undefined, i);
    }
    case "engineering-test": {
      const times = rotate([n + 5, n + 1, n + 4, n + 7], i);
      const key = times.indexOf(n + 7);
      return task("Find the failed trial", `A sorter must finish every batch within ${n + 5} seconds. Which trial needs investigation?`,
        tags, "A run exactly at the limit still passes.",
        `Trial ${tags[key]} took ${n + 7} seconds, two seconds over the maximum. The remaining runs meet the limit.`,
        plot("Sorting times", "seconds", tags, times), key);
    }
    case "engineering-algorithms": {
      const values = rotate([n, n + 2, n - 1, n + 4], i);
      return task("Trace a scoring rule", `Start at zero. Read each score. If it is greater than ${n}, add ${n} points. Otherwise subtract one. What is the final total?`,
        [2 * n - 2, 2 * n, 3 * n - 1, 4 * n], "Make a mark for every addition and every subtraction, including ties.",
        `Two readings exceed ${n} and two do not. Two gains of ${n} and two losses of 1 leave a total of ${2 * n - 2}.`,
        plot("Score log", "points", tags, values));
    }
    case "engineering-debugging": {
      const threshold = n + 8;
      return task("Catch a boundary bug", `A puzzle game should show a bonus when points exceed ${threshold}. Its rule currently reads “points ≥ ${threshold}”. Which score exposes the bug?`,
        [threshold, threshold - 1, threshold + 1, threshold + 2], "Try scores below, on and above the boundary.",
        `At ${threshold} points the current rule awards the bonus a point early. Both rules agree above and below that score.`);
    }
    case "engineering-tradeoffs": {
      const cost = rotate([9, 10, 13, 15], i);
      const charge = rotate([n - 1, n, n + 1, n + 2], i);
      const key = cost.indexOf(13);
      return task("Pick a battery pack", `A toy needs more than ${n} hours of play per charge. Which suitable pack costs least?`,
        tags, "Choose the packs that exceed the runtime, then compare prices.",
        `Pack ${tags[key]} runs for ${n + 1} hours and costs $13. The $10 pack only reaches ${n} hours.`,
        plot("Tested play time", "hours", tags.map((tag, j) => `${tag} · $${cost[j]}`), charge), key);
    }
    case "engineering-feedback": {
      const target = 20 + i, reading = target - n;
      return task("Tune a model controller", `A model room has a target of ${target}°C. Each cycle the controller adds half the gap between the current reading and the target. What temperature does it predict after one cycle?`,
        [reading + n / 2, target, reading - n / 2, n / 2], "Compute the signed error, then apply only the specified fraction.",
        `The reading is ${reading}°C. Half the gap is ${n / 2}°C, so the next reading is ${reading + n / 2}°C.`,
        plot("Room simulation", "°C", ["Reading", "Target"], [reading, target]));
    }
    case "engineering-complexity": {
      const count = n + 3;
      return task("Predict work at scale", `Each cell in a square board of side ${count} is inspected exactly once. If the side triples, how many cells will the program inspect?`,
        [9 * count ** 2, 3 * count ** 2, 3 * count, count ** 2], "Both the row count and the column count change.",
        `The new side is ${3 * count}. The total is ${3 * count} × ${3 * count} = ${9 * count ** 2} inspections.`,
        plot("Current and planned board", "cells per side", ["Current", "Planned"], [count, 3 * count]));
    }
    case "engineering-failure-modes": {
      const rates = rotate([n + 6, n, n + 4, n + 1], i);
      const key = rates.indexOf(n);
      return task("Find the bottleneck", `Every order passes through stations A to D. The line receives ${n + 1} orders per minute. At which station will a queue keep growing?`,
        tags, "Compare arrival rate with each station’s maximum throughput.",
        `Station ${tags[key]} can serve only ${n} orders per minute. Every earlier station can keep up, so one order joins its queue each minute.`,
        plot("Station capacities", "orders per minute", tags, rates), key);
    }
    case "engineering-optimization": {
      const capacities = rotate([n + 3, n + 2, n + 8, n + 4], i);
      const costs = rotate([4, 3, 7, 5], i);
      const key = capacities.indexOf(n + 4);
      return task("Choose a storage module", `Your team has $${5 * n} to buy exactly ${n} identical modules. Which model maximizes total storage within budget?`,
        tags, "Convert the total budget to a per-module limit before comparing capacities.",
        `Each module can cost at most $5. Model ${tags[key]} gives ${n + 4} GB per module, or ${n * (n + 4)} GB in total.`,
        plot("Storage per module", "GB", tags.map((tag, j) => `${tag} · $${costs[j]}`), capacities), key);
    }
    case "engineering-verification": {
      const limit = 10 * n;
      return task("Plan a boundary test", `A photo album accepts at most ${limit} images. Pick the closest pair of counts that tests both sides of the cutoff.`,
        [`${limit} and ${limit + 1}`, `${limit - 1} and ${limit}`, `${limit - 1} and ${limit + 1}`, `${limit + 1} and ${limit + 2}`],
        "Find the largest valid input and the smallest invalid one.",
        `An album with ${limit} images must pass. Adding one more is the smallest change that should fail.`);
    }
    case "engineering-distributed-systems": {
      const replicas = 2 * n + 1;
      return task("Keep a catalog available", `A shared catalog requires acknowledgments from a strict majority of its ${replicas} replicas. How many replicas can be unavailable while a write still succeeds if every remaining replica responds?`,
        [n, n + 1, n - 1, replicas - 1], "Find the minimum number of responses first, then count how many can be missing.",
        `A majority needs ${n + 1} responses. That leaves ${replicas} − ${n + 1} = ${n} replicas that can be offline.`);
    }
    case "engineering-reliability-models": {
      const loss = 10 * i + 10;
      return task("Check shared dependencies", `Two display panels share one power supply. The supply works ${100 - loss}% of the time. Given power, each panel works independently with probability 0.9. What percent of the time does at least one panel work?`,
        [(100 - loss) * 99 / 100, 99, 100 - loss, (100 - loss) * 9 / 10],
        "Separate the shared power event from the chance that both panels fail given power.",
        `Given power, the chance of both failing is 0.1 × 0.1 = 0.01. Multiply the remaining 0.99 by ${100 - loss}% to get ${(100 - loss) * 99 / 100}%.`);
    }
    case "reading-rhyming-words": {
      const [word, rhyme, similar, other, distractor] = [
        ["kite", "light", "kit", "cat", "coat"], ["pear", "chair", "pea", "pen", "pie"],
        ["blue", "shoe", "blow", "ball", "book"], ["tree", "bee", "train", "toy", "tray"],
      ][i];
      return task("Finish a rhyme", `Say “${word}” aloud. Which word would rhyme with it at the end of a song?`,
        [rhyme, similar, other, distractor], "Listen from the vowel to the end of each word.",
        `Say “${word}” and “${rhyme}” together. The beginnings change, but the words end with the same sound.`);
    }
    case "reading-sound-out-words": {
      const [word, start, middle, end, change, newWord, distractor] = [
        ["sat", "s", "ă", "t", "p", "pat", "sap"], ["log", "l", "ŏ", "g", "d", "dog", "dot"],
        ["pin", "p", "ĭ", "n", "f", "fin", "fit"], ["rug", "r", "ŭ", "g", "b", "bug", "bun"],
      ][i];
      return task("Swap a sound", `Say /${start}/ /${middle}/ /${end}/. Change only the first sound to /${change}/. What word do you hear?`,
        [newWord, word, distractor, ["pit", "dig", "fan", "bag"][i]], "Hold the last two sounds together as you change the first.",
        `The first word is “${word}”. Blend /${change}/ /${middle}/ /${end}/ to make “${newWord}”.`);
    }
    case "reading-prefixes": {
      const [word, phrase, key, first, second, third] = [
        ["repaint", "the fence", "Paint it again", "Paint it early", "Paint it badly", "Paint it less"],
        ["preheat", "the oven in a recipe", "Heat it beforehand", "Heat it a second time", "Heat it unevenly", "Heat it very slowly"],
        ["misplace", "a library card", "Put it in the wrong spot", "Put it back in its spot", "Put it inside a folder", "Put it on the top shelf"],
        ["untie", "a knot", "Undo the knot", "Tighten the knot", "Tie a second knot", "Make a large knot"],
      ][i];
      return task("Decode an instruction", `What does it mean to ${word} ${phrase}?`, [key, first, second, third],
        "Cover the beginning of the word, read the base word, then uncover the prefix.",
        `“${word}” begins with a prefix meaning “${["again", "before", "wrongly", "reverse an action"][i]}.” That changes the instruction to “${key.toLowerCase()}.”`);
    }
    case "reading-story-sequence": {
      const [opening, second, third, ending] = [
        ["picked a book", "found a seat", "read a page", "closed the book"],
        ["packed lunch", "boarded a bus", "met a friend", "shared a snack"],
        ["chose a song", "tuned a guitar", "played a note", "sang a verse"],
        ["made a kite", "tied the string", "ran up a hill", "flew the kite"],
      ][i];
      const key = [1, 2, 0, 3][i], before = key < 2;
      const events = [opening, second, third, ending] as const;
      return task("Rebuild the story", `Before Sam ${third}, Sam ${second}. First Sam ${opening}. Last Sam ${ending}. What did Sam do just ${before ? "before" : "after"} the moment Sam ${events[key + (before ? 1 : -1)]}?`,
        events, "Put the first and last events at the ends of a line. Fill in the middle.",
        `Sam ${opening}, ${second}, ${third}, then ${ending}. The event you need is “${events[key]}”.`, undefined, key);
    }
    case "reading-character-feelings": {
      const [scene, reason] = [
        ["At the sound of her name, Bea tucked her chin into her scarf and shuffled behind her friend.", "Trying to hide when attention turns to her suggests discomfort."],
        ["When the coach called his number, Luis punched the air and raced onto the field.", "The quick run and raised fist show eagerness to play."],
        ["After the missing puppy trotted home, Nia let out a long breath and relaxed her shoulders.", "The change from tension to calm suggests the worry has passed."],
        ["Jo scanned the empty stands, lowered the welcome sign and slowly folded it away.", "Jo hoped to welcome someone. The empty seats and lowered sign suggest a letdown."],
      ][i];
      return task("Read the body language", scene + " Which feeling best fits the action?",
        ["Embarrassment", "Excitement", "Relief", "Disappointment"],
        "Act out the movement. Think about what changes in the scene.", reason, undefined, i);
    }
    case "reading-text-structure": {
      const [line, reason] = [
        ["The gate froze overnight, so the ferry crew used the side entrance.", "The frozen gate explains the crew’s decision."],
        ["Both ferries carry bikes, but only one has a roof over the bike racks.", "The author sets a shared feature beside a difference."],
        ["First buy a pass, then show it to the deckhand. Finally, step aboard.", "The order words guide passengers through each action."],
        ["The ferry has been crowded. The captain proposes a second morning trip to ease the squeeze.", "Crowding is the difficulty. A proposed extra trip would address it."],
      ][i];
      return task("Map the paragraph", `“${line}” Which organizer best fits these ideas?`,
        ["Cause and effect", "Compare and contrast", "Steps in sequence", "Problem and solution"],
        "Look for the relationship between the ideas. The ferry is just the topic.", reason, undefined, i);
    }
    case "reading-context-clues": {
      const [line, word, meaning, b, c, d, clue] = [
        ["Rain left the trail slick. Jo slid twice before reaching the gate.", "slick", "slippery", "crooked", "dusty", "narrow", "Jo slid on the wet trail"],
        ["The room was sparse. One stool stood in a corner, and the shelves were empty.", "sparse", "bare", "bright", "tidy", "cramped", "One stool and empty shelves point to very few furnishings"],
        ["Even the faintest whisper carried in the hushed gallery. I held my breath.", "hushed", "quiet", "hidden", "dusty", "dim", "A whisper stands out when there is little background noise"],
        ["Without a map we took a circuitous route, looping through three neighborhoods to reach the next block.", "circuitous", "indirect", "hurried", "familiar", "dangerous", "The long loop replaces a short direct path"],
      ][i];
      return task("Try a replacement word", `“${line}” Which word could replace “${word}” here?`, [meaning, b, c, d],
        "Reread the surrounding details with each possible meaning.", `${clue}. Here “${word}” means “${meaning}.”`);
    }
    case "reading-figurative-language": {
      const [line, idea, a, b, c, why] = [
        ["The scoreboard blinked awake, and the crowd stood up.", "The display came on.", "The game came to a tie.", "The board went dark.", "The timer ran out.", "Waking up describes the screen switching on."],
        ["By noon the quiet kitchen was a beehive.", "People bustled about.", "Someone spotted a bee.", "The room fell silent.", "The lamps turned gold.", "The comparison draws on the busy movement inside a hive."],
        ["A ribbon of road curled around the cliff.", "A narrow road wound along it.", "A road ended at a gift shop.", "A road crossed a broad field.", "A rough road had torn apart.", "A ribbon suggests a thin, winding shape."],
        ["The old stairs complained with every step.", "The steps made a creaking sound.", "The stairs were hard to climb.", "The steps became more slippery.", "Someone complained from below.", "Giving the stairs a voice evokes noise underfoot."],
      ][i];
      return task("Translate a word picture", `“${line}” What does the image suggest?`, [idea, a, b, c],
        "Ask what the comparison helps you see or hear.", why);
    }
    case "reading-main-idea": {
      const [passage, main, a, b, c, link] = [
        ["Coral reefs slow waves as they approach land. The calmer water can reduce damage on shore.",
          "Reefs help protect coastlines.", "Reefs grow near busy cities.", "Waves shape the ocean floor.", "Coastlines provide coral food.", "Both sentences connect slower waves with protection on shore."],
        ["The town put tool lockers at three parks. People can borrow a rake for an hour and return it nearby.",
          "Shared tools make park work easier.", "Park crews need stronger rakes.", "Lockers protect tools from rain.", "New parks need longer open hours.", "The lockers and borrowing rules give people access to tools near the work."],
        ["A camel can close its nostrils during a dust storm. Long lashes help keep blowing sand out of its eyes.",
          "Camels have defenses against sand.", "Camels travel long distances.", "Camels seek shelter during storms.", "Camels find water by smell.", "The two features protect different parts of a camel’s face from sand."],
        ["Museum visitors can feel raised outlines of paintings. Spoken descriptions explain the colors and setting.",
          "The museum offers several ways to explore art.", "The museum teaches visitors how to paint.", "The museum highlights its oldest landscapes.", "The museum records interviews with painters.", "Touch and sound are two ways to experience the paintings."],
      ][i];
      return task("Write a headline", `“${passage}” Pick the headline that captures both sentences.`, [main, a, b, c],
        "A good headline should cover both details without adding a new claim.", link);
    }
    case "reading-text-evidence": {
      const [subject, claim, detail, a, b, c, why] = [
        ["Leo", "has visited this theater many times", "He found his usual seat in the dark.", "He bought a ticket at the counter.", "He checked the time on his watch.", "He carried a program down the aisle.", "The word “usual” implies earlier visits."],
        ["Sol", "expected rain before leaving home", "They packed a raincoat before breakfast.", "They watched puddles form at noon.", "They stood outside under an awning.", "They saw a wet umbrella in the hall.", "Packing a raincoat early shows preparation before the weather changed."],
        ["Iris", "is saving a seat for someone", "She waved people away from the empty chair.", "She set a paper cup beside her notebook.", "She read the program behind the stage.", "She chose a chair near the open door.", "Keeping others from sitting in the empty chair suggests it is reserved."],
        ["Noah", "has rehearsed his speech", "He recited the next page without looking.", "He stepped up to the microphone.", "He took a deep breath before speaking.", "He adjusted a stack of printed pages.", "Knowing the next words without reading them suggests prior practice."],
      ][i];
      return task("Choose a supporting line", `An editor thinks ${subject} ${claim}. Which line from the draft gives the strongest support?`,
        [detail, a, b, c], "Choose the detail that would be hardest to explain if the editor were wrong.", why);
    }
    case "reading-perspective": {
      const [event, first, second, key, a, b, c, why] = [
        ["street parade", "Finally, a whole afternoon of music!", "Another afternoon of rattling windows.",
          "The sound delights one and bothers the other.", "One hears singing and the other hears drums.", "The speakers disagree about the starting time.", "One plans to march and the other will watch.", "The two speakers give the noise opposite emotional meanings."],
        ["snowfall", "A blank page for my skis.", "Another hour clearing the steps.",
          "One sees an opportunity and one sees work.", "One sees bright sunlight and one sees fog.", "One likes to travel and one prefers staying in.", "One sees a hazard and one expects a delay.", "The same snow invites play for one speaker and creates a chore for the other."],
        ["new bridge", "My trip to class just got shorter.", "There goes my view of the river.",
          "One values access and one values the view.", "One expects a toll and one expects free travel.", "One values quiet and one values tourism.", "One expects a delay and one fears a closure.", "The comments weigh travel convenience against scenery."],
        ["empty stage", "So many possibilities for the set!", "How can we finish before opening night?",
          "One sees creative freedom and one feels pressure.", "One wants fewer actors and one wants more time.", "One values lighting and one cares about costume.", "One prefers comedy and one prefers a tragedy.", "The first speaker imagines choices while the second focuses on the deadline."],
      ][i];
      return task("Read two viewpoints", `Two people describe the same ${event}. “${first}” “${second}” How do their perspectives differ?`,
        [key, a, b, c], "Trace each viewpoint to a phrase in its own quotation.", why);
    }
    case "reading-argument": {
      const [place, change, outcome, evidence] = [
        ["pool", "extend evening hours", "more workers could swim", "32 workers requested a late session"],
        ["library", "add quiet desks", "more students could study", "28 students waited for desks on Friday"],
        ["school", "add cycle stands", "more riders could park", "18 riders found no space on Tuesday"],
        ["theater", "offer captions", "more guests could follow the dialogue", "51 audience members requested captions"],
      ][i];
      const lines = [`The ${place} should ${change}.`, `That way, ${outcome}.`, `Last week, ${evidence}.`, `What do you think?`] as const;
      const key = [2, 0, 1, 2][i];
      const role = ["the recommendation", "a predicted benefit", "the supporting observation"][key];
      return task("Label the argument", `Number these sentences in order. “${lines.join(" ")}” Which sentence gives ${role}?`,
        ["Sentence 1", "Sentence 2", "Sentence 3", "Sentence 4"], "Distinguish a proposal, a forecast, a recorded fact and an invitation to respond.",
        `“${lines[key]}” gives ${role}.`, undefined, key);
    }
    case "reading-synthesis": {
      const [topic, sample, metric] = [
        ["museum", "tours", "visitors"], ["library", "branches", "borrowers"],
        ["theater", "shows", "guests"], ["garden", "workshops", "participants"],
      ][i];
      const key = [1, 0, 3, 2][i], counts = rotate([12, 21, 18, 29], i);
      const threshold = counts[key];
      const other = counts.findIndex((amount, j) => j !== key && amount < threshold);
      const first = other < 0 ? (key + 1) % 4 : other;
      const limit = (counts[first] + threshold) / 2;
      const qualifier = threshold > limit ? "more" : "fewer";
      return task("Combine the records", `A ${topic} report lists four ${sample}. A second report says only ${tags[first]} and ${tags[key]} offered a weekend session. Which entry offered a weekend session and drew ${qualifier} than ${limit} ${metric}?`,
        tags, "Filter by schedule first, then check the attendance figures for the remaining entries.",
        `The two weekend entries recorded ${counts[first]} and ${threshold} ${metric}. Only ${tags[key]} satisfies both conditions.`,
        plot("Attendance report", metric, tags, counts), key);
    }
    case "writing-agreement": {
      const [subject, tail, correct, other] = [
        ["The jar of marbles", "on the shelf.", "sits", "sit"],
        ["The leaves on the tree", "in the breeze.", "dance", "dances"],
        ["Each of the actors", "a blue hat.", "wears", "wear"],
        ["The lights above the door", "after dark.", "glow", "glows"],
      ][i];
      return task("Edit a caption", `Choose the simple present verb. “${subject} ___ ${tail}”`,
        [correct, other, ["sat", "danced", "wore", "glowed"][i], ["sitting", "dancing", "wearing", "glowing"][i]],
        "Cover the phrase after the main subject and read the sentence again.",
        `“${subject} ${correct} ${tail}” The verb agrees with “${["jar", "leaves", "each", "lights"][i]}.”`);
    }
    case "writing-dialogue": {
      const line = ["The bus is here", "I found your glove", "We can start now", "The door is open"][i];
      const name = ["Lina", "Ben", "Zoe", "Jai"][i];
      return task("Edit a line of dialogue", `Use American punctuation to add “${name} said” after the spoken statement “${line}.”`,
        [`“${line},” ${name} said.`, `“${line}”. ${name} said.`, `“${line}” ${name} said.`, `“${line}.” ${name} said.`],
        "Check the punctuation that connects the quote and the speaker tag.",
        `The statement and the tag form one sentence. The comma goes before the closing quotation mark in “${line},” ${name} said.`);
    }
    case "writing-transitions": {
      const [first, second, reason] = [
        ["The lights failed.", "the performance was delayed.", "The delayed performance is a consequence of the power failure."],
        ["The route is longer.", "it takes less time.", "Taking less time goes against what a reader expects from a longer route."],
        ["The park offers free lessons.", "it lends equipment.", "The two services are parallel benefits."],
        ["Many materials absorb sound.", "a thick rug softens footsteps.", "The rug illustrates the general statement about materials."],
      ][i];
      return task("Connect two sentences", `Choose the most precise transition. “${first} ___, ${second}”`,
        ["As a result", "Even so", "In addition", "For example"], "Describe the relationship before choosing a linking phrase.",
        reason, undefined, i);
    }
    case "writing-revision": {
      const [sender, receiver, object] = [
        ["Ali", "Sam", "a sketch"], ["Lee", "Max", "a plan"], ["Kai", "Jo", "a draft"], ["Ari", "Pat", "a map"],
      ][i];
      return task("Clear up a pronoun", `“${sender} sent ${receiver} ${object} after they finished it.” Revise the sentence so the sender clearly made and sent the work.`,
        [`After finishing ${object}, ${sender} sent it to ${receiver}.`, `After finishing ${object}, ${receiver} sent it to ${sender}.`,
          `${sender} sent ${object} after ${receiver} finished it.`, `${receiver} sent ${object} after ${sender} finished it.`],
        "Check who performs each action, including the one in the opening phrase.",
        `The phrase “After finishing ${object}” describes the subject immediately after the comma. Naming ${sender} there makes the maker and sender the same person.`);
    }
    case "writing-explain-from-notes": {
      const [name, unit] = [["reading club", "books"], ["piano class", "songs"], ["garden club", "flowers"], ["dance class", "steps"]][i];
      const start = n + 4, end = 2 * n + 5;
      return task("Write from a chart", `Your ${name} kept a weekly record. Which sentence accurately describes the change?`,
        [`The total rose by ${end - start} ${unit}.`, `The total fell by ${end - start} ${unit}.`,
          `The total rose by ${end} ${unit}.`, `The total fell to ${start} ${unit}.`],
        "Distinguish the amount of change from the final count.",
        `The count grew from ${start} to ${end}. That is a gain of ${end - start} ${unit}.`,
        plot("Weekly totals", unit, ["Week 1", "Week 2"], [start, end]));
    }
    case "writing-evidence-limitations": {
      const [place, sample] = [["station", "weekday riders"], ["campus", "first-year students"],
        ["park", "evening visitors"], ["museum", "weekend guests"]][i];
      return task("Narrow a survey claim", `At a ${place}, a volunteer asked 40 ${sample} about a new sign. ${5 * n} liked it. Which phrase can you use after “${5 * n} of 40” without extending the sample?`,
        [`${sample} surveyed liked it.`, `regular users of the ${place} liked it.`, `nearby residents surveyed liked it.`, `people chosen at random liked it.`],
        "Check which group actually answered and how they were selected.",
        `The survey describes the 40 ${sample} who answered. It does not establish where they live, how often they visit or random selection.`,
        plot("Responses to the new sign", "people", ["Liked it", "Other answers"], [5 * n, 40 - 5 * n]));
    }
    case "arts-repeat-shapes": {
      const shapes = (["circle", "square", "triangle", "square"] as const);
      const a = shapes[i], b = shapes[(i + 1) % 4];
      return task("Finish the print", `Copy border ${i + 1}. Draw the next two stamps. Which pair continues the pattern?`,
        [`${a}, ${b}`, `${b}, ${a}`, `${a}, ${a}`, `${b}, ${b}`],
        "Look for the pair that keeps coming back.", `The repeating pair is ${a} then ${b}. It appears twice already.`,
        marks("Stamp border", [a, b, a, b], [2, 2, 2, 2]));
    }
    case "arts-patterning": {
      const [a, b, c] = rotate<"circle" | "square" | "triangle">(["circle", "square", "triangle"], i % 3);
      const unit = i === 3 ? [a, a, c] : [a, b, c];
      return task("Make a repeating tile", `Read pattern ${i + 1} from left to right. What is the shortest strip you could repeat to make this border?`,
        [unit.join(", "), [unit[1], unit[2], unit[0]].join(", "), [unit[2], unit[0], unit[1]].join(", "), [unit[0], unit[2], unit[2]].join(", ")],
        "Begin at the left edge and test the same strip twice.", `Two copies of “${unit.join(", ")}” fill the whole border in order.`,
        marks("Tile border", [...unit, ...unit], [1, 1, 1, 1, 1, 1]));
    }
    case "arts-value-contrast": {
      const values = rotate([12, 38, 64, 90], i);
      const ground = [23, 70, 41, 85][i];
      const differences = values.map(value => Math.abs(value - ground));
      const key = differences.indexOf(Math.max(...differences));
      return task("Design a sign", `The background has a gray value of ${ground} on a scale from 0 to 100. Which lettering sample gives the largest difference in value?`,
        tags, "Measure how far each sample lies from the background on the same scale.",
        `Sample ${tags[key]} has value ${values[key]}, a distance of ${differences[key]} from ${ground}. That is the largest separation.`,
        { kind: "palette", title: "Lettering samples", axis: "gray value", points: values.map((value, j) => ({
          label: tags[j], value, color: "#" + Math.round(value * 2.55).toString(16).padStart(2, "0").repeat(3),
        })) }, key);
    }
    case "arts-composition": {
      const sizes = rotate([1, 1, 4, 1], i);
      const key = sizes.indexOf(4);
      return task("Move the focal point", `Thumbnail ${i + 1} uses only size to emphasize one mark. Which mark would you shrink to remove this size contrast?`,
        tags, "Compare the scale of the shapes while ignoring where they sit.",
        `Mark ${tags[key]} is larger than the other three. Shrinking it to their size removes that cue.`,
        marks("Poster layout", ["circle", "circle", "circle", "circle"], sizes, "composition"), key);
    }
    case "arts-rhythm": {
      const pattern = rotate([3, 1, 1, 2], i);
      const sizes = [...pattern, ...pattern];
      return task("Tap the visual rhythm", `Tap once per mark in print ${i + 1}. Accent the largest mark in each group of four. On which beats do the accents fall?`,
        ["1 and 5", "2 and 6", "3 and 7", "4 and 8"], "Count from one at the left edge. Let size determine emphasis.",
        `The largest stamp occurs on beat ${pattern.indexOf(3) + 1}, then four beats later.`,
        marks("Repeating print", sizes.map(() => "circle"), sizes), pattern.indexOf(3));
    }
    case "arts-interactive-systems": {
      const readings = [[6, 3, 11, 4], [3, 8, 9, 10], [8, 11, 4, 3], [4, 10, 1, 12]][i];
      const threshold = n + 2;
      return task("Run the installation", `An artwork flashes when a dancer’s hand rises from at or below ${threshold} cm to above it. The hand starts at zero. How many flashes occur during this sequence?`,
        [1, 2, 3, 4], "Trace the height from left to right. Count only upward crossings.",
        `The upward crossings happen at ${["A and C", "B", "A", "B and D"][i]}. Remaining above the threshold does not trigger another flash.`,
        plot("Hand height by moment", "cm", tags, readings, "line"), [1, 0, 0, 1][i]);
    }
  }
}
