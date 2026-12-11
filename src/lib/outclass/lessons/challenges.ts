import type { GuidedProbe } from "./contract";
import { fieldChallenge } from "./field-challenges";
import type { StudyExhibit } from "../study-exhibits";

function chart(title: string, axis: string, labels: string[], values: number[], kind: "line" | "bars" = "bars"): StudyExhibit {
  return { kind, title, axis, points: labels.map((label, i) => ({ label, value: values[i] })) };
}

// Each problem changes which quantity is missing. Persist the generated problem on
// the run rather than regenerating the numbers when a learner refreshes.
export function challengeFor(slug: string, variant: number): GuidedProbe | undefined {
  const n = 3 + variant % 4;
  const make = (prompt: string, values: (number | string)[], hint: string, explanation: string, exhibit?: StudyExhibit): GuidedProbe => ({
    role: "challenge", title: "Solve a new challenge", prompt, options: values.map(String), correctIndex: 0,
    hints: [hint], explanation, ...(exhibit && { exhibit }),
  });
  switch (slug) {
    case "math-subtraction":
      return make(`A painter sets out 18 brushes. She puts 5 away, then puts away ${n} more. How many stay out?`,
        [13 - n, 18 - n, 12 - n, 13 + n], "Cross off one group at a time.",
        `After the first 5 go away, 13 remain. Taking ${n} from 13 leaves ${13 - n}.`);
    case "math-place-value":
      return make(`A box holds ${n} hundreds, 12 tens and 7 ones. What number does that make?`,
        [100 * n + 127, 100 * n + 27, 100 * n + 217, 100 * n + 19], "Trade ten tens for a hundred.",
        `Twelve tens give one more hundred and two tens. That makes ${n + 1} hundreds, 2 tens and 7 ones.`);
    case "math-regrouping":
      return make(`A jar holds ${10 * n + 2} blue beads and 29 red beads. How many beads are there?`,
        [10 * n + 31, 10 * n + 21, 10 * n + 30, 10 * n + 32], "Bundle the ones before you count the tens.",
        `Two plus nine makes 11 ones. A new ten joins the ${n + 2} tens, with one bead left over.`);
    case "math-division":
      return make(`A baker made ${6 * n + 2} rolls. She sets aside two and packs the rest equally in six bags. How many go in each?`,
        [n, n + 2, n - 1, n + 1], "Find how many rolls go into the bags in all.",
        `Set aside two to leave ${6 * n}. Each bag gets ${n} because 6 × ${n} = ${6 * n}.`);
    case "math-factors":
      return make(`Use all ${3 * n} silver and ${5 * n} gold beads to make identical bracelets. What is the greatest number of bracelets possible?`,
        [n, 2 * n, 3 * n, n - 1], "List the divisors that both counts share.",
        `Both counts divide by ${n}, giving 3 silver and 5 gold per bracelet. Since 3 and 5 share no factor above 1, ${n} is the greatest common factor.`);
    case "math-fraction-units":
      return make(`A strip has ${n + 3} equal parts. Cut off two. What fraction of the original strip remains?`,
        [`${n + 1}/${n + 3}`, `2/${n + 3}`, `${n + 1}/${n + 2}`, `${n}/${n + 3}`], "Keep the original number of parts as the denominator.",
        `Two parts are gone, leaving ${n + 1} of the original ${n + 3} parts.`);
    case "math-unlike-fractions":
      return make(`Water fills 1/${n} of a jug. Another 1/${2 * n} of the jug is poured in. What fraction is full?`,
        [`3/${2 * n}`, `2/${3 * n}`, `2/${2 * n}`, `3/${n}`], "Split each larger piece into two smaller pieces.",
        `Rewrite 1/${n} as 2/${2 * n}. One more piece makes 3/${2 * n}.`);
    case "math-fraction-products":
      return make(`A patch covers ${n}/8 of a garden. One third of the patch is planted with mint. What fraction of the garden is mint?`,
        [`${n}/24`, `${n}/11`, `${n + 1}/24`, `${n}/8`], "Divide each eighth into three equal pieces.",
        `The garden has 24 of the smaller pieces. Mint takes one piece from each of the ${n} planted eighths.`);
    case "math-decimals":
      return make(`A grid shows 0.${n} of a whole. Shade seven more hundredths. What decimal is shaded now?`,
        [`0.${n}7`, `0.7${n}`, `0.${n + 1}7`, `0.${n}07`], "Count the shaded cells out of one hundred.",
        `${n} tenths equals ${10 * n} hundredths. Seven more gives ${10 * n + 7} hundredths, or 0.${n}7.`);
    case "math-percents":
      return make(`A ticket costs $${20 * n} before a 15% student discount. How many dollars do you save?`,
        [3 * n, 2 * n, n, 17 * n], "Combine 10% and half of 10%.",
        `Ten percent is $${2 * n} and five percent is $${n}. The total discount is $${3 * n}.`);
    case "math-signed-numbers":
      return make(`A game score starts at −${n}. You earn 10 points, then lose 2. What is the final score?`,
        [8 - n, 12 - n, 8 + n, n - 8], "Move right for a gain and left for a loss.",
        `The net change is +8. Starting at −${n} and moving eight right gives ${8 - n}.`);
    case "math-order-of-operations":
      return make(`Evaluate 4 × (${n + 2} − 2) + 12 ÷ 3.`,
        [4 * n + 4, 4 * n + 10, 4 * n + 12, 4 * n + 2], "Finish the parentheses before multiplying.",
        `The group becomes ${n}. Multiply by four to get ${4 * n}, then add 12 ÷ 3 to reach ${4 * n + 4}.`);
    case "math-powers":
      return make(`A solid cube has ${n} unit cubes along each edge. How many unit cubes fill the whole solid?`,
        [n ** 3, n ** 2, n ** 3 - n, n ** 2 + n], "Find one layer first, then count the layers.",
        `Each layer contains ${n}² = ${n ** 2} cubes. With ${n} layers the total is ${n}³ = ${n ** 3}.`);
    case "math-inequalities":
      return make(`A delivery costs $2 per item plus a $5 fee. How many items can you order at most with $${2 * n + 6}?`,
        [n, n + 1, n + 3, n - 1], "Set aside the fixed fee. You can order only whole items.",
        `After paying the fee, $${2 * n + 1} remains. Buy ${n} items and keep $1. Another item would exceed the budget.`);
    case "math-slope":
      return make(`A candle is ${4 * n + 2} cm tall at hour 1 and 2 cm tall at hour 5. What is the average slope in cm per hour?`,
        [-n, n, -4 * n, 4 * n], "Use the same time order for both changes.",
        `The change in height is −${4 * n} cm over four hours. Dividing by 4 gives −${n} cm per hour.`,
        chart("Candle height", "cm", ["1 h", "3 h", "5 h"], [4 * n + 2, 2 * n + 2, 2], "line"));
    case "math-factoring":
      return make(`Factor x² + ${n + 2}x + ${2 * n}.`,
        [`(x + 2)(x + ${n})`, `(x − 2)(x − ${n})`, `(x + 2)(x − ${n})`, `(x + 1)(x + ${2 * n})`],
        "Find two numbers that add to the middle coefficient and multiply to the constant.",
        `The pair is 2 and ${n}. Their sum is ${n + 2} and their product is ${2 * n}.`);
    case "math-exponential-growth":
      return make(`A branching pattern starts with ${n} tips. Each tip becomes two tips per round. How many tips are there after four rounds?`,
        [16 * n, 8 * n, 4 * n, 32 * n], "Record the initial count as round zero.",
        `Multiply by two four times. The count becomes ${n} × 2⁴ = ${16 * n}.`);
    case "math-logarithms":
      return make(`What exponent x solves 3 × 2ˣ = ${3 * 2 ** n}?`,
        [n, n - 1, n + 1, 2 ** n], "Isolate the power of two before finding its logarithm.",
        `Divide both sides by 3. The base-two logarithm of ${2 ** n} is ${n}, so x = ${n}.`);
    case "math-perimeter":
      return make(`A rectangular courtyard has a perimeter of ${4 * n + 4} m. One side is ${n + 2} m. How long is the adjacent side in meters?`,
        [n, n + 2, 2 * n, 3 * n + 2], "Half the perimeter includes one length and one width.",
        `Halfway around is ${2 * n + 2} m. Subtract ${n + 2} m for the known side to leave ${n} m.`);
    case "math-rectangle-area":
      return make(`A mural is ${n} tiles tall and 8 tiles wide. Two full columns are removed. How many tiles remain?`,
        [6 * n, 8 * n - 2, 8 * n, 2 * n], "A column extends the whole height of the mural.",
        `Six columns remain. With ${n} tiles per column, that makes ${6 * n} tiles.`);
    case "math-volume":
      return make(`A box has a base measuring 3 cm by 4 cm. Its volume is ${12 * n} cm³. How tall is it in centimeters?`,
        [n, 3 * n, 4 * n, n + 1], "Count the cubes that fit in one layer.",
        `A layer covers 12 square centimeters. Dividing ${12 * n} by 12 gives ${n} layers of height 1 cm.`);
    case "math-angles":
      return make(`Three adjacent angles fill a straight angle. One is 90° and another is ${10 * n + 3}°. What is the remaining angle in degrees?`,
        [87 - 10 * n, 177 - 10 * n, 90 - 10 * n, 93 - 10 * n], "Remove the right angle from the straight angle first.",
        `A straight angle is 180°. After setting aside 90°, subtract ${10 * n + 3}° from the remaining 90° to get ${87 - 10 * n}°.`);
    case "math-triangle-area":
      return make(`A diagonal divides a rectangle measuring ${n * 2} cm by 7 cm into two triangles. What is the area of one triangle in square centimeters?`,
        [7 * n, 14 * n, 7 * n - 1, 7 * n + 1], "The diagonal creates two matching halves.",
        `The rectangle covers ${14 * n} square centimeters. Each triangle has half that area, or ${7 * n} square centimeters.`);
    case "math-pythagorean-theorem":
      return make(`A rectangular field has a diagonal of ${5 * n} m and a width of ${3 * n} m. How long is the field in meters?`,
        [4 * n, 2 * n, 8 * n, 3 * n], "The diagonal is the longest side of the right triangle.",
        `The unknown side squared is ${5 * n}² − ${3 * n}² = ${16 * n * n}. The positive square root is ${4 * n}.`);
    case "math-similarity":
      return make(`A projection enlarges a 4 cm by 7 cm card so its shorter side measures ${4 * n} cm. How long is the other side in centimeters?`,
        [7 * n, 4 * n + 3, 7 + n, 7 * n - 1], "Find the scale factor from matching short sides.",
        `The short side grows by a factor of ${n}. Multiply 7 by the same factor to get ${7 * n} cm.`);
    case "math-mean":
      return make(`Four rounds average ${n + 4} points. The first three scores are ${n}, ${n + 2} and ${n + 6}. What is the final score?`,
        [n + 8, n + 4, n + 6, n + 10], "Work from the mean back to the total across all rounds.",
        `Four rounds total ${4 * (n + 4)} points. The first three add to ${3 * n + 8}, leaving ${n + 8}.`);
    case "math-median":
      return make(`The four wait times in minutes are ${n + 7}, ${n}, ${n + 3} and ${n + 1}. What is the median?`,
        [n + 2, n + 1, n + 3, n + 7], "Sort the values, then locate the two middle times.",
        `The middle times are ${n + 1} and ${n + 3} minutes. Their average is ${n + 2} minutes.`,
        chart("Wait times", "min", ["A", "B", "C", "D"], [n + 7, n, n + 3, n + 1]));
    case "math-simple-probability":
      return make(`A bowl holds ${n} striped and 7 plain counters. You add 2 striped counters. What is the probability of drawing a striped counter at random now?`,
        [`${n + 2}/${n + 9}`, `${n}/${n + 9}`, `${n + 2}/${n + 7}`, `${n}/${n + 7}`],
        "Update both the number of striped counters and the total.",
        `There are now ${n + 2} striped counters out of ${n + 9} counters in all.`);
    case "math-integrals":
      return make(`Find the definite integral of 2x − 2 from 0 to ${n}.`,
        [n * (n - 2), n * n, n * (n - 2) + 2, (n - 1) ** 2], "The area from 0 to 1 contributes a negative amount.",
        `An antiderivative is x² − 2x. Its value at ${n} is ${n * n} − ${2 * n} = ${n * (n - 2)}. The lower endpoint contributes zero.`);
    case "math-vectors":
      return make(`Let u = (${n}, 2) and v = (1, −3). What is 2u − v?`,
        [`(${2 * n - 1}, 7)`, `(${2 * n + 1}, 1)`, `(${2 * n - 1}, 1)`, `(${2 * n + 1}, 7)`],
        "Double both components of u. Remember that subtracting a negative adds its opposite.",
        `The doubled vector is (${2 * n}, 4). Subtract 1 from its first component and −3 from its second.`);
    case "arts-beat":
      return make(`Tap ${n} beats. Clap twice on the first beat and once on each remaining beat. How many claps do you make?`,
        [n + 1, n, 2 * n, n - 1], "The first beat carries one extra clap.",
        `One clap per beat makes ${n} claps. Add one more on the first beat to reach ${n + 1}.`);
    case "arts-meter":
      return make(`A song in 3/4 lasts ${n} full measures. A singer rests for the first two beats. How many quarter-note beats remain?`,
        [3 * n - 2, 3 * n, 3 * (n - 2), 3 * n - 1], "Each measure takes three beats, including rests.",
        `There are ${3 * n} beats altogether. Subtract two beats of rest to get ${3 * n - 2}.`);
    case "science-density":
      return make(`A stone of mass ${5 * n} g raises water from 18 mL to 23 mL when submerged. What is its density in grams per milliliter?`,
        [n, 5 * n, n + 1, n - 1], "Use the rise in the water level for volume.",
        `The water rises by 5 mL. Divide ${5 * n} g by 5 mL for a density of ${n} g/mL.`,
        chart("Water level", "mL", ["Before", "After"], [18, 23]));
    case "engineering-loops":
      return make(`A loop starts at 2 and adds 4 each turn. It stops as soon as the value reaches or exceeds ${4 * n + 1}. How many turns run?`,
        [n, n + 1, n - 1, 4 * n], "Count the updates separately from the starting value.",
        `After ${n - 1} turns the value is ${4 * n - 2}, still below the limit. Turn ${n} reaches ${4 * n + 2}, so the loop stops.`);
    case "engineering-binary":
      return make(`A four-bit unsigned display reads ${(8 + n).toString(2)}. Its leftmost bit switches off. What decimal value remains?`,
        [n, n + 8, n - 1, n + 1], "The leftmost position is worth eight.",
        `The original code represents ${8 + n}. Removing the eights place leaves ${n}.`);
    case "math-addition-within-twenty":
      return make(`You have ${n} red beads and 8 blue beads. A friend gives you two more. How many beads do you have now?`,
        [n + 10, n + 8, n + 9, n + 6], "Put the last two beads with the blue ones first.",
        `Eight and two make ten. Ten and ${n} make ${n + 10} beads.`,
        chart("Beads", "beads", ["Red", "Blue", "New"], [n, 8, 2]));
    case "math-multiplication-arrays":
    case "math-equal-groups":
      return make(`A tray has ${n} rows of 4 muffins. One whole row sells. How many muffins are left?`,
        [4 * (n - 1), 4 * n, 4 * n - 1, n - 1], "How many full rows are left?",
        `There are ${n - 1} rows left with four muffins in each row. That makes ${4 * (n - 1)} muffins.`);
    case "math-add-like-fractions":
      return make(`You finish ${n}/12 of a mural before lunch and 3/12 after lunch. What fraction did you finish today?`,
        [`${n + 3}/12`, `${n + 3}/24`, `${n + 2}/12`, `${n + 1}/12`], "Count the twelfths in both parts.",
        `The pieces are all twelfths. You covered ${n} + 3 of them, which is ${n + 3}/12 of the mural.`);
    case "math-ratios":
      return make(`A print shop charges $${n * 3} for three posters. At this rate, how many posters can you buy for $${n * (n + 4)}?`,
        [n + 4, n + 1, 3, n * (n + 4)], "Find the cost of one poster, then count how many fit the budget.",
        `One poster costs $${n * 3} ÷ 3 = $${n}. Dividing $${n * (n + 4)} by $${n} gives ${n + 4} posters.`);
    case "math-equations":
      return make(`A game charges 4 tokens at entry and 3 per round. You spent ${3 * n + 4} tokens. How many rounds did you play?`,
        [n, n + 4, 3 * n, n + 1], "Remove the entry cost before counting equal groups.",
        `Take 4 from ${3 * n + 4} to leave ${3 * n} tokens. At 3 tokens per round, that buys ${n} rounds.`);
    case "math-linear-graphs":
      return make(`A robot starts at 2 m and reaches ${2 + 2 * n} m at 2 s. It moves at a constant speed. What is its position at 5 s?`,
        [2 + 5 * n, 5 * n, 2 + 3 * n, 2 + 10 * n], "Compute the distance per second. Remember the starting position.",
        `The robot moves ${2 * n} m in 2 s. At ${n} m/s, its position at 5 s is 2 + 5 × ${n} = ${2 + 5 * n} m.`,
        chart("Robot position", "m", ["0 s", "1 s", "2 s"], [2, 2 + n, 2 + 2 * n], "line"));
    case "math-linear-systems":
      return make(`Rink A charges $${2 * n} plus $3 an hour. Rink B charges $5 an hour. At how many hours are the prices equal?`,
        [n, 2 * n, n + 1, 3 * n], "How quickly does the price difference shrink?",
        `The gap starts at $${2 * n} and shrinks by $2 each hour. After ${n} hours, both cost $${n * 5}.`);
    case "math-quadratics":
      return make(`An arch has height h(x) = ${n + 5} − (x − ${n})². At which x is the arch tallest?`,
        [n, -n, n + 5, 0], "The squared quantity can be zero but cannot be negative.",
        `At x = ${n}, the square is zero. Every other x subtracts a positive number from ${n + 5}.`);
    case "math-probability":
      return make(`A box contains ${n} striped red, 2 plain red, and 5 striped blue buttons. One is picked at random. Given it is red, what is the chance it is striped?`,
        [`${n}/${n + 2}`, `${n}/${n + 7}`, `2/${n + 2}`, `${n + 5}/${n + 7}`],
        "Set aside every button that cannot be picked once you know the color.",
        `Only the ${n + 2} red buttons remain possible. Of these, ${n} have stripes, so the chance is ${n}/${n + 2}.`,
        chart("Button collection", "buttons", ["Red stripes", "Plain red", "Blue stripes"], [n, 2, 5]));
    case "science-forces":
      return make(`A ${n} kg cart must accelerate at 2 m/s². Friction pushes back with 3 N. What forward force in newtons is needed?`,
        [2 * n + 3, 2 * n, 2 * n - 3, 3 * n + 3], "Find the net force first. Which way does friction act?",
        `The net force must be ${n} × 2 = ${2 * n} N. Add 3 N to balance friction, for a forward push of ${2 * n + 3} N.`);
    default:
      return fieldChallenge(slug, variant);
  }
}
