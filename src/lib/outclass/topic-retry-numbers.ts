import type { AuthoredRound } from "./topic-games";

export const numberRetries = {
  "math-exponential-growth": [
    [
      "At beat 0, three fireflies light up on a game screen. The number glowing doubles each beat. How many glow at beat 4?",
      "48", "24", "12", "96",
      "The three fireflies are already there before the music starts. Count four doublings with the beat to get 6, 12, 24 and finally 48.",
    ],
    [
      "A bubble animation starts with 5 bubbles at frame 0. Each bubble splits into 3 in the next frame. Which rule gives the bubble count at frame $n$?",
      "$5\\times 3^n$", "$3\\times 5^n$", "$5+3n$", "$5\\times 2^n$",
      "Frame 0 needs 5 bubbles. Each frame triples that count, so frame 1 has 15 and frame 2 has 45. The 5 starts the pattern and the 3 repeats as a factor.",
    ],
    [
      "At beat $n$, the blue stage has $8\\times 2^n$ lights and the pink stage has $3\\times 3^n$. Starting at beat 0, when does pink first have more lights than blue?",
      "Beat 3", "Beat 1", "Beat 2", "Beat 4",
      "Blue starts ahead, 8 to 3. Blue still leads 16 to 9 at beat 1 and 32 to 27 at beat 2. At beat 3, pink jumps to 81 while blue reaches 64.",
    ],
  ],
  "math-factoring": [
    [
      "A rectangular rooftop garden has area $x^2+13x+36$ for $x>0$. Which two side lengths fit the plan?",
      "$x+4$ and $x+9$", "$x+6$ and $x+7$", "$x+3$ and $x+12$", "$x+5$ and $x+8$",
      "Picture a square of side $x$ with two strips and a little corner plot. Strip widths 4 and 9 add to 13 and give that corner an area of $4\\times 9=36$.",
    ],
    [
      "A stage crew needs a rectangular dance floor with area $x^2+5x-24$ for $x>8$. Which pair of dimensions should they mark out?",
      "$x+8$ and $x-3$", "$x-8$ and $x+3$", "$x+8$ and $x+3$", "$x-8$ and $x-3$",
      "The corner term is negative, so the signs must differ. Try 8 and 3. The middle term needs $8x-3x=5x$, which puts the plus sign on 8.",
    ],
    [
      "A theater banner has area $x^2-5x-36$ and height $x-9$, where $x>9$. The width label fell off. Which label belongs there?",
      "$x+4$", "$x-4$", "$x+9$", "$x-9$",
      "The height already supplies $-9$. To make $-36$ you need a factor of 4. The middle terms check out too, since $4x-9x=-5x$.",
    ],
  ],
  "math-fractions": [
    [
      "Four climbers are on the same wall. Their badges show the fraction of the wall each has climbed. Which badge belongs to the highest climber?",
      "$4/5$", "$3/4$", "$7/10$", "$2/5$",
      "Imagine 20 equal steps up the wall. The climber at $4/5$ has reached step 16, one step above $3/4$. The other two climbers are on steps 14 and 8.",
    ],
    [
      "Place a star strictly between the one-third mark and the halfway mark on a trail. Which fraction of the trail works?",
      "$5/12$", "$4/12$", "$6/12$", "$7/12$",
      "Split the trail into 12 equal stretches. One third ends at $4/12$ and half ends at $6/12$. The star at $5/12$ sits inside that gap.",
    ],
    [
      "One skater has finished $5/6$ of a lap. Another has finished $7/12$ of the same lap. What fraction of a lap separates them?",
      "$3/12$", "$2/12$", "$4/12$", "$5/12$",
      "Mark the rink in twelfths. Five sixths is ten twelfths, so the skaters are at marks 10 and 7. The gap is $3/12$ of a lap, or one quarter.",
    ],
  ],
  "math-ratios": [
    [
      "A fruit punch uses 5 parts mango juice for every 3 parts lime juice. How much lime juice goes into a 64 mL sample?",
      "24 mL", "40 mL", "16 mL", "32 mL",
      "The sample fills eight equal scoops, five mango and three lime. Each scoop holds $64/8=8$ mL. The three lime scoops hold 24 mL.",
    ],
    [
      "A bead pattern has 5 silver beads for every 3 blue beads. You add 12 blue beads. How many silver beads must you add to keep the ratio?",
      "20 beads", "15 beads", "12 beads", "18 beads",
      "The 12 blue beads make four groups of 3. Each group needs 5 silver partners, so thread on $4\\times 5=20$ silver beads.",
    ],
    [
      "A snack cart has 35 apple packs and 27 pear packs. How many apple packs must you add to get 5 apple packs for every 3 pear packs?",
      "10 packs", "8 packs", "9 packs", "12 packs",
      "Line up the pears in nine groups of 3 packs. Matching them takes nine groups of 5 apple packs, or 45 packs. The cart already has 35, leaving 10 to add.",
    ],
  ],
  "math-percents": [
    [
      "A neon skateboard costs 90 tickets at the prize booth. The booth drops the price by 20%. How many tickets do you hand over?",
      "72 tickets", "18 tickets", "70 tickets", "81 tickets",
      "Ten percent of 90 is 9 tickets. Double that to save 18 tickets, then take 18 off the original 90. You pay 72.",
    ],
    [
      "A game avatar costs 80 coins. A custom trail adds 15% of that price. How many coins do the avatar and trail cost together?",
      "92 coins", "95 coins", "88 coins", "68 coins",
      "Ten percent costs 8 coins and another 5% costs 4. The trail adds 12 coins to the 80-coin avatar, bringing the total to 92.",
    ],
    [
      "A dragon egg sells for 100 coins. Its price rises by 20%, then falls by 20% of the higher price. What is the final price?",
      "96 coins", "100 coins", "80 coins", "104 coins",
      "The rise adds 20 coins, bringing the egg to 120. The drop takes a fifth of 120, or 24 coins. That bigger drop leaves the price at 96 coins.",
    ],
  ],
  "math-simple-probability": [
    [
      "A spinner has 4 green, 5 pink and 3 blue equal sections. On a fair spin, what is the chance of landing on pink or blue?",
      "$8/12$", "$5/12$", "$3/12$", "$7/12$",
      "There are 12 equal landing spots. The 5 pink spots and 3 blue spots give you 8 ways to win, so the chance is $8/12$.",
    ],
    [
      "A jar holds 12 stickers showing 5 stars, 4 moons and 3 suns. You take out one star and keep it. What is the chance of a star on your next random pick?",
      "$4/11$", "$5/11$", "$4/12$", "$5/12$",
      "One star is on your notebook now. That leaves 4 stars in a jar of 11 stickers. Both the winning count and the total went down by one.",
    ],
    [
      "A deck has 5 owl cards, 3 fox cards and 4 cat cards. How many cat cards must you add so a random draw has a one-half chance of being a cat?",
      "4", "8", "2", "6",
      "The owls and foxes make a team of 8 cards. Cats need an equally big team to fill half the deck. Four more cats bring their count to 8 out of 16.",
    ],
  ],
} satisfies Record<string, [AuthoredRound, AuthoredRound, AuthoredRound]>;
