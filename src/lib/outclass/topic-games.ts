import { usableActivity, type OttoActivityData } from "./otto-activity";
import { artsMissions } from "./topic-games-arts";
import { literacyMissions } from "./topic-games-literacy";
import { mathMissions } from "./topic-games-math";
import { scienceMissions } from "./topic-games-science";
import { algebraRetries } from "./topic-retry-algebra";
import { numberRetries } from "./topic-retry-numbers";

type Game = Extract<OttoActivityData, { kind: "game" }>;
export type AuthoredRound = [prompt: string, answer: string, distractor1: string, distractor2: string, distractor3: string, explanation: string];

export type TopicGamePreview = { title: string; rounds: number };
type RoundSet = [AuthoredRound, AuthoredRound, AuthoredRound];
export type TopicMissions = Record<string, { title: string; rounds: RoundSet; retries: RoundSet }>;

// Original practice scenarios. The first choice is the key only in this authoring format.
const presets: Record<string, { title: string; rounds: RoundSet; retries?: RoundSet }> = {
  ...artsMissions,
  ...literacyMissions,
  ...mathMissions,
  ...scienceMissions,
  "math-quadratics": {
    title: "Design a skate bowl",
    rounds: [
      [
        "Your bowl follows $h(x)=(x-5)^2+2$. One light sits at $x=3$. Where should its twin go on the opposite wall at the same height?",
        "$x=7$", "$x=6$", "$x=8$", "$x=9$",
        "The bowl is symmetric about $x=5$. The first light is two units to the left. Go two units to the right to reach $x=7$. Both lights sit at height 6.",
      ],
      [
        "A rail spans the bowl $h(x)=(x-5)^2+2$ at height 11. Which two horizontal positions touch the rail?",
        "2 and 8", "3 and 7", "1 and 9", "4 and 6",
        "Set the height to 11. Subtracting 2 gives $(x-5)^2=9$, so the rail meets the walls three units to either side of 5.",
      ],
      [
        "Move the whole bowl $h(x)=(x-5)^2+2$ two units right and one unit down. Pick the new design.",
        "$(x-7)^2+1$", "$(x-3)^2+1$", "$(x-7)^2+3$", "$(x-3)^2+3$",
        "The lowest point moves from $(5,2)$ to $(7,1)$. The square must vanish at $x=7$, and the height there must be 1.",
      ],
    ],
  },
  "math-logarithms": {
    title: "Tune the sound mixer",
    rounds: [
      [
        "A virtual mixer displays $d=\\log_2(g)$ for a gain factor $g$. What does the dial show when $g=64$?",
        "6", "5", "8", "32",
        "The dial tells you the exponent. Starting at 1, double six times to reach 64. That makes $2^6=64$.",
      ],
      [
        "The dial reads $\\log_2(g)=-3$. Pick the gain factor that will restore this setting.",
        "$1/8$", "$-8$", "$1/6$", "$-6$",
        "Rewrite the dial reading as $g=2^{-3}$. Three steps below zero mean dividing 1 by 2 three times. The gain stays positive.",
      ],
      [
        "The mixer displays $d=\\log_2(g)$. A boost multiplies the current positive gain by 4. What happens to the dial?",
        "It rises by 2.", "It rises by 4.", "It falls by 2.", "It falls by 4.",
        "Multiplying by 4 is two doublings. If the old gain was $2^d$, the new gain is $2^d\\times 2^2=2^{d+2}$.",
      ],
    ],
  },
  "math-equations": {
    title: "Unlock the arcade",
    rounds: [
      [
        "Each arcade lock hides a different number. The first lock shows $4x-7=29$. Which number opens it?",
        "9", "7", "8", "11",
        "Restore the 7 first. That leaves $4x=36$. Four equal groups of 9 make 36, and $4(9)-7=29$.",
      ],
      [
        "The next lock shows $3(x-4)=2x+5$. Which line correctly opens the parentheses?",
        "$3x-12=2x+5$", "$3x-4=2x+5$", "$3x+12=2x+5$", "$3x-12=6x+15$",
        "Each of the three groups contains $x-4$. Together they give $3x-12$. Only the left side had parentheses to expand.",
      ],
      [
        "The jackpot lock checks both sides of $5x+6=3x+32$. Which number makes the two displays match?",
        "13", "19", "26", "16",
        "Remove $3x$ from each display, then remove 6. That leaves $2x=26$, so $x=13$. Both original displays show 71.",
      ],
    ],
  },
  "math-slope": {
    title: "Route the cable car",
    rounds: [
      [
        "A straight cable runs from $(-4,14)$ to $(2,5)$ on a grid. Which slope should you enter in the route planner?",
        "$-3/2$", "$3/2$", "$-2/3$", "$2/3$",
        "Traveling right, the cable drops 9 units over a run of 6. Divide the vertical change by the horizontal change to get $-9/6=-3/2$.",
      ],
      [
        "Place a marker on the straight cable from $(-4,14)$ to $(2,5)$. At $x=-2$, what height should it have?",
        "11", "12", "13", "17",
        "From the left endpoint, move two units right. With slope $-3/2$, that takes you three units down from 14 to 11.",
      ],
      [
        "Build a parallel cable through $(4,6)$ with slope $-3/2$. Which anchor keeps that slope?",
        "$(6,3)$", "$(6,9)$", "$(7,4)$", "$(7,8)$",
        "A run of 2 must come with a drop of 3. Add 2 to the first coordinate and subtract 3 from the second to reach $(6,3)$.",
      ],
    ],
  },
  "math-linear-graphs": {
    title: "Power the glow rink",
    rounds: [
      [
        "The rink uses 18 watts with 2 light panels and 33 watts with 5. Which rule gives total watts $w$ for $p$ panels?",
        "$w=5p+8$", "$w=8p+2$", "$w=3p+12$", "$w=5p+18$",
        "Three more panels add 15 watts, so each panel adds 5. The first two panels account for 10 of the 18 watts. The remaining 8 are the controller’s starting load.",
      ],
      [
        "Your power meter follows $w=5p+8$ for $p$ panels. At what panel count does the graph reach the 48-watt limit?",
        "8", "9", "10", "11",
        "Reserve 8 watts for the controller. The remaining 40 watts power eight panels at 5 watts each. The point $(8,48)$ lies on the line.",
      ],
      [
        "Upgrade the rink from $w=5p+8$. The controller now uses 4 fewer watts, and each panel uses 1 extra watt. Pick the new line.",
        "$w=6p+4$", "$w=4p+4$", "$w=6p+12$", "$w=4p+12$",
        "The slope rises from 5 to 6 watts per panel. The vertical intercept falls from 8 to 4 watts, the power used with zero panels.",
      ],
    ],
  },
  "math-linear-systems": {
    title: "String the band’s instruments",
    rounds: [
      [
        "The band has 14 instruments with 74 strings. Each guitar has 6 strings and each bass has 4. If $g+b=14$ counts guitars and basses, which equation counts strings?",
        "$6g+4b=74$", "$4g+6b=74$", "$6g+4b=14$", "$4g+6b=14$",
        "Each guitar contributes six strings, giving $6g$. The basses contribute $4b$. Those two string counts must add to 74.",
      ],
      [
        "Pack the cases. Which combination satisfies both $g+b=14$ and $6g+4b=74$?",
        "9 guitars, 5 basses", "5 guitars, 9 basses", "8 guitars, 6 basses", "6 guitars, 8 basses",
        "Fourteen basses would have 56 strings. Each guitar replacing a bass adds two strings. The extra 18 strings require nine guitars, leaving five basses.",
      ],
      [
        "The next band brings 17 instruments with 82 strings. Guitars still have 6 strings and basses have 4. How many bass cases do you need?",
        "10", "7", "9", "12",
        "Imagine 17 guitars. That would be 102 strings. Each switch to a bass removes two strings, so the 20-string difference requires ten basses.",
      ],
    ],
  },
  "math-exponential-growth": {
    title: "Race the pixel murals",
    rounds: [
      [
        "Your mural starts with 5 bright pixels at turn 0. The number doubles each turn. How many pixels glow at turn 3?",
        "40", "20", "30", "80",
        "Start at 5 before any turns. The next three totals are 10, 20 and 40. Counting the starting picture as a turn would leave you one doubling short.",
      ],
      [
        "A rival starts with 3 bright pixels at turn 0 and triples the count each turn. Which rule tracks that mural at turn $n$?",
        "$3\\times 3^n$", "$3+3n$", "$3^n$", "$3\\times 2^n$",
        "Turn 0 needs a starting factor of 3. Each new turn multiplies the last value by another 3. Check turn 2 to see $3\\times 3^2=27$.",
      ],
      [
        "Your count is $5\\times2^n$ and the rival’s is $3\\times3^n$. At which whole turn does the rival first pull ahead?",
        "Turn 2", "Turn 1", "Turn 3", "Turn 4",
        "At turn 0 you lead 5 to 3. At turn 1 you still lead 10 to 9. At turn 2 the rival reaches 27 while you have 20.",
      ],
    ],
  },
  "math-factoring": {
    title: "Fit the mosaic tiles",
    rounds: [
      [
        "A rectangular mosaic has area $x^2+11x+24$. Which pair of side lengths gives this area for positive $x$?",
        "$x+3$ and $x+8$", "$x+4$ and $x+6$", "$x+2$ and $x+9$", "$x+1$ and $x+10$",
        "The two extra lengths must multiply to 24 for the corner and add to 11 for the two strips. Only 3 and 8 do both.",
      ],
      [
        "A second panel has area $x^2+4x-45$ for $x>10$. Which pair of side lengths fits it?",
        "$x+9$ and $x-5$", "$x-9$ and $x+5$", "$x+9$ and $x+5$", "$x-9$ and $x-5$",
        "A negative constant needs opposite signs. The larger number must be positive because the middle term is positive. That gives $9-5=4$ and $9(-5)=-45$.",
      ],
      [
        "A damaged label still shows area $x^2-2x-35$ and width $x-7$, with $x>7$. Restore the missing length.",
        "$x+5$", "$x-5$", "$x+7$", "$x-7$",
        "The width contributes $-7$. Pair it with 5 to get product $-35$ and sum $-2$. Check by expanding $(x-7)(x+5)$.",
      ],
    ],
  },
  "math-fractions": {
    title: "Race the paper boats",
    rounds: [
      [
        "Four boats started together on the same course. Which fraction of the course puts a boat in the lead?",
        "$2/3$", "$5/8$", "$7/12$", "$1/2$",
        "Mark the course in 24 equal parts. The leader covers $2/3=16/24$. The closest rival covers $5/8=15/24$, just one part behind.",
      ],
      [
        "Drop a buoy strictly between the halfway point and the three-quarter mark. Which spot works?",
        "$5/8$", "$3/8$", "$4/8$", "$6/8$",
        "Halfway is $4/8$ and three quarters is $6/8$. A buoy at $5/8$ sits between them. A buoy at either endpoint would sit on a mark.",
      ],
      [
        "One boat has covered $7/10$ of the course. A rival is at $3/4$. How far ahead is the leading boat?",
        "$1/20$", "$2/20$", "$3/20$", "$4/20$",
        "Split the course into 20 equal pieces. The first boat is at piece 14 and the rival is at piece 15. The gap is one piece out of 20.",
      ],
    ],
  },
  "math-ratios": {
    title: "Mix a sunset mural",
    rounds: [
      [
        "Your sunset orange needs 3 parts yellow paint for every 2 parts red. You want 35 mL of paint. How much red goes in?",
        "14 mL", "21 mL", "12 mL", "18 mL",
        "There are five equal parts in a full batch, so each is 7 mL. Red takes two parts, or 14 mL.",
      ],
      [
        "Keep the mix at 3 parts yellow to 2 parts red. If you add 6 mL of red to a perfect batch, how much yellow must you add?",
        "9 mL", "4 mL", "6 mL", "8 mL",
        "Six milliliters of red is three groups of 2 mL. Add three groups of 3 mL of yellow to keep the shade unchanged.",
      ],
      [
        "A teammate mixed 24 mL yellow and 20 mL red. Restore the 3-to-2 ratio of yellow to red by adding only yellow. How much?",
        "6 mL", "4 mL", "8 mL", "10 mL",
        "The 20 mL of red makes ten groups of 2. Those groups need 30 mL of yellow altogether. You already have 24 mL, so add 6 mL.",
      ],
    ],
  },
  "math-percents": {
    title: "Run the gem shop",
    rounds: [
      [
        "A cape costs 80 gems. You put it on sale for 25% off. How many gems should appear on the new price tag?",
        "60 gems", "20 gems", "55 gems", "65 gems",
        "A quarter of 80 is 20. That is the amount saved. Subtract the savings from 80 to get the new price of 60 gems.",
      ],
      [
        "A shopper adds a custom badge that costs 10% of the cape’s sale price of 60 gems. What is the total with the badge?",
        "66 gems", "68 gems", "70 gems", "54 gems",
        "Ten percent of the current price is 6 gems. Add that fee to the 60-gem cape to get 66.",
      ],
      [
        "A new cloak starts at 80 gems. You raise its price by 25%, then cut that new price by 25%. Where does the price land?",
        "75 gems", "80 gems", "60 gems", "85 gems",
        "The first change adds 20 gems to reach 100. The second change removes 25 gems because it uses 100 as its base. That leaves 75 gems.",
      ],
    ],
  },
  "math-simple-probability": {
    title: "Balance the treasure bag",
    rounds: [
      [
        "The bag holds 5 blue, 3 gold and 2 silver tokens. Each token is equally likely to come out. What is the chance of drawing gold or silver?",
        "$5/10$", "$3/10$", "$2/10$", "$6/10$",
        "Three gold and two silver tokens make five winning tokens among ten. Each winning token counts once.",
      ],
      [
        "You start with 5 blue, 3 gold and 2 silver tokens. You draw one gold and leave it out. What is the chance of gold on the next random draw?",
        "$2/9$", "$3/9$", "$2/10$", "$3/10$",
        "Taking one gold out changes both counts. Two gold tokens remain among nine total tokens.",
      ],
      [
        "A new bag holds 4 green, 3 gold and 5 blue tokens. Add only gold to make the chance of gold exactly one half. How many do you add?",
        "6", "3", "5", "9",
        "The nine tokens of other colors stay in the bag. To make gold half the total, you need nine gold tokens too. You have three, so add six.",
      ],
    ],
  },
};

function shuffledRound([prompt, answer, a, b, c, explanation]: AuthoredRound) {
  const options = [answer, a, b, c];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { prompt, explanation, options, correctIndex: options.indexOf(answer) };
}

// Browsing a card should neither shuffle a game nor send its questions or keys.
export function topicGamePreview(slug: string): TopicGamePreview | undefined {
  if (!Object.hasOwn(presets, slug)) return;
  const { title, rounds } = presets[slug];
  return { title, rounds: rounds.length };
}

export function topicGame(slug: string): Game | undefined {
  if (!Object.hasOwn(presets, slug)) return;
  const { title, rounds } = presets[slug];
  return { kind: "game", title, rounds: rounds.map(shuffledRound) };
}

const retries: Record<string, AuthoredRound[]> = { ...algebraRetries, ...numberRetries };

// Only ship the requested game's parallel questions. Each index tests the
// same idea with different values. If the pair is incomplete, use the
// original game's normal retry behavior instead.
export function topicRetryRounds(slug: string, game: Game) {
  if (!Object.hasOwn(presets, slug)) return;
  const rounds = presets[slug].retries ?? retries[slug];
  if (rounds?.length !== game.rounds.length) return;
  const parallel = usableActivity({ ...game, rounds: rounds.map(shuffledRound) });
  if (parallel?.kind === "game") return parallel.rounds;
}
