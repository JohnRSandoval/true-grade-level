import type { AuthoredRound } from "./topic-games";

export const algebraRetries = {
  "math-quadratics": [
    [
      "A stage arch follows $h(x)=25-(x-6)^2$. A star hangs on the arch at $x=9$. Where should its twin hang on the opposite side at the same height?",
      "$x=3$", "$x=2$", "$x=4$", "$x=5$",
      "Imagine folding the arch along $x=6$. The star at 9 is three units to the right, so its twin belongs three units to the left at 3. Both stars sit at height 16.",
    ],
    [
      "A fountain jet traces $h(x)=36-(x-7)^2$. Where should you place two sensors to catch the water as it rises and falls through height 20?",
      "3 and 11", "4 and 10", "2 and 12", "1 and 13",
      "The water is 16 units below the peak, so $(x-7)^2=16$. The two distances from the center are four units left and four units right. Put the sensors at 3 and 11.",
    ],
    [
      "A roller coaster dips along $y=(x-13)^2+4$. Slide the track three units left and lift it two units. Which rule draws the new dip?",
      "$(x-10)^2+6$", "$(x-16)^2+6$", "$(x-10)^2+2$", "$(x-16)^2+2$",
      "Follow the lowest point. It moves from $(13,4)$ to $(10,6)$. At $x=10$ the square should be zero, leaving a height of 6.",
    ],
  ],
  "math-logarithms": [
    [
      "A game camera labels its zoom factor $z$ with the level $L=\\log_3(z)$. Which level appears when you zoom to $z=81$?",
      "4", "3", "5", "9",
      "Start at a zoom factor of 1. Four taps that triple the zoom take you through 3, 9, 27 and 81. That makes $3^4=81$, so the level is 4.",
    ],
    [
      "A map editor displays $\\log_4(s)=-2$, where $s$ is the scale factor. Which factor shrinks the map to that scale?",
      "$1/16$", "$1/8$", "$-16$", "$-8$",
      "The reading gives the exponent in $s=4^{-2}$. Start at 1 and divide by 4 twice. The map ends up at $1/16$ of its original scale.",
    ],
    [
      "The stage lights have positive brightness $b$. A meter shows $L=\\log_2(b)$. You dim the lights to one eighth of their brightness. How does the reading change?",
      "It falls by 3.", "It rises by 3.", "It falls by 8.", "It rises by 8.",
      "Each halving takes one step down the base-two scale. Reaching one eighth takes three halvings, so the reading drops from $L$ to $L-3$.",
    ],
  ],
  "math-equations": [
    [
      "A dance robot repeats a move five times and holds a final pose for 15 beats. The routine fills 75 beats. Solve $5x+15=75$ for the beats in one move.",
      "12", "15", "18", "14",
      "Set aside the 15 beats for the pose. Split the remaining 60 beats across five repeats. At 12 beats each, the robot finishes right on beat 75.",
    ],
    [
      "A rhythm game checks whether two tracks line up using $4(x+5)=2x+36$. Which line correctly expands the parentheses?",
      "$4x+20=2x+36$", "$4x+5=2x+36$", "$4x-20=2x+36$", "$4x+20=8x+36$",
      "Each of the four loops plays $x$ beats and then five more. That makes $4x+20$ beats. The other track stays at $2x+36$.",
    ],
    [
      "Two players want a tie. Their scores after $x$ turns are $7x-4$ and $5x+30$. After how many turns do the scores match?",
      "17", "13", "15", "34",
      "The first player starts 34 points behind and gains two points on the other player each turn. After $34/2=17$ turns, both scores are 115.",
    ],
  ],
  "math-slope": [
    [
      "A map shows a straight ski lift running from $(-3,4)$ to $(5,10)$. What slope should you put on its route sign?",
      "$3/4$", "$4/3$", "$-3/4$", "$-4/3$",
      "Moving right, the lift climbs $10-4=6$ units. The run crosses zero, so it covers $5-(-3)=8$ units. The slope is $6/8=3/4$.",
    ],
    [
      "A bike ramp follows a straight line from $(1,8)$ to $(13,16)$. You want a flag on the ramp at $x=10$. What height should you mark?",
      "14", "12", "15", "17",
      "The ramp rises 8 units over a run of 12. That’s two up for every three right. From 1 to 10 is three such runs, so the flag sits at $8+6=14$.",
    ],
    [
      "A game artist draws two parallel rails. The first has slope $2/3$. The second starts at $(2,6)$. Which point belongs on the second rail?",
      "$(5,8)$", "$(5,4)$", "$(4,9)$", "$(4,3)$",
      "Parallel rails have the same slope. From $(2,6)$ move three units right and two units up. The new point is $(5,8)$.",
    ],
  ],
  "math-linear-graphs": [
    [
      "A badge machine takes 13 seconds for 2 badges and 25 seconds for 6. Which line gives the total time $t$ in seconds for $n$ badges?",
      "$t=3n+7$", "$t=4n+5$", "$t=5n+3$", "$t=2n+9$",
      "Four extra badges take 12 extra seconds, or 3 each. The first two take 6 seconds of printing, leaving 7 of the original 13 seconds for setup.",
    ],
    [
      "A photo booth takes $t=6n+12$ seconds to print $n$ pictures. How many pictures are in an order that takes exactly 84 seconds?",
      "12", "10", "14", "16",
      "The graph starts at 12 seconds for setup. That leaves 72 seconds for printing. At 6 seconds each, 12 pictures put the point $(12,84)$ on the line.",
    ],
    [
      "A sticker printer takes $t=4n+6$ seconds for $n$ stickers. A new setting adds 3 seconds to setup but saves 1 second per sticker. Which line fits it?",
      "$t=3n+9$", "$t=5n+9$", "$t=3n+3$", "$t=5n+3$",
      "Setup moves the starting point from 6 to 9 seconds. Faster printing drops the slope from 4 seconds per sticker to 3. Together they give $t=3n+9$.",
    ],
  ],
  "math-linear-systems": [
    [
      "A marina has 18 boats with 52 seats. Each canoe seats 2 and each rowboat seats 4. If $c+r=18$ counts canoes and rowboats, which equation counts seats?",
      "$2c+4r=52$", "$4c+2r=52$", "$2c+4r=18$", "$4c+2r=18$",
      "Give each of the $c$ canoes two seats and each of the $r$ rowboats four. Adding those seat counts gives $2c+4r=52$.",
    ],
    [
      "A dock rents two-seat canoes and five-seat boats. Which fleet fits both the craft count $c+b=19$ and the seat count $2c+5b=62$?",
      "11 canoes, 8 boats", "8 canoes, 11 boats", "10 canoes, 9 boats", "9 canoes, 10 boats",
      "Nineteen canoes would seat 38 people. Each switch to a five-seat boat adds three seats. The extra 24 seats take eight switches, leaving eleven canoes.",
    ],
    [
      "A rental stand has 22 vehicles with 72 wheels in total. Each scooter has 2 wheels and each pedal cart has 4. How many scooters are there?",
      "8", "14", "6", "16",
      "Picture 22 carts lined up with 88 wheels. Each swap to a scooter removes two wheels. To lose 16 wheels you need eight scooters, leaving fourteen carts.",
    ],
  ],
} satisfies Record<string, [AuthoredRound, AuthoredRound, AuthoredRound]>;
