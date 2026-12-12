import type { TopicMissions } from "./topic-games";

export const mathMissions: TopicMissions = {
  "math-signed-numbers": {
    title: "Pilot the reef rover",
    rounds: [
      [
        "On your reef map, sea level is 0. The rover starts at −11 meters and rises 7 meters. Where does the tracker stop?",
        "−4 m", "4 m", "−18 m", "18 m",
        "Rising moves the tracker toward zero. Seven steps from −11 leave the rover four meters below the surface.",
      ],
      [
        "The rover drops from −3 meters to −12 meters. What signed change should the log show?",
        "−9 m", "9 m", "−15 m", "15 m",
        "Subtract the starting reading from the ending reading. That gives −12 − (−3) = −12 + 3 = −9. The negative sign records the drop.",
      ],
      [
        "The rover starts at −8 meters, dives 6 meters, then rises to −5 meters. How far did it rise on that last leg?",
        "9 m", "3 m", "11 m", "19 m",
        "The dive takes the rover to −14. Count forward from −14 to −5 or subtract −5 − (−14). The last leg is 9 meters up.",
      ],
    ],
    retries: [
      [
        "A game elevator starts on floor −6 and goes up 10 floors. The building includes floor 0. Which floor lights up?",
        "4", "−4", "16", "−16",
        "Six floors bring the elevator to zero. Four more take it above zero to floor 4.",
      ],
      [
        "A temperature display changes from −8°C to 5°C. Which signed change belongs on the chart?",
        "+13°C", "−13°C", "+3°C", "−3°C",
        "The temperature rises by 8 degrees to zero and another 5 beyond it. The full change is 5 − (−8) = +13.",
      ],
      [
        "A player has −5 points and loses 8 more. How many points must they earn to reach a score of 2?",
        "15", "11", "5", "9",
        "After the loss the score is −13. Recover 13 points to reach zero, then earn 2 more for a total gain of 15.",
      ],
    ],
  },
  "math-powers": {
    title: "Grow a crystal cave",
    rounds: [
      [
        "A crystal splits into 3 new crystals each turn, replacing the old one. Starting with one crystal, how many do you have after 3 turns?",
        "27", "9", "6", "18",
        "Each turn multiplies the count by 3. The sequence goes 1, 3, 9, 27, so the third turn gives $3^3$ crystals.",
      ],
      [
        "Two cave rooms glow. The blue room holds $2^5$ crystals and the red room holds $5^2$. How many more are in the blue room?",
        "7", "0", "10", "12",
        "Five factors of 2 make 32. Two factors of 5 make 25. The base and exponent have different jobs, and the difference is 7.",
      ],
      [
        "A tiny crystal branches into 4 tips. Every new tip branches into 4 on the next turn. Starting with 1 tip, how many turns give exactly 256 tips?",
        "4", "3", "5", "6",
        "Multiply by 4 once per turn. The counts are 4, 16, 64 and 256. That last count is $4^4$.",
      ],
    ],
    retries: [
      [
        "A gallery wall has 5 rows of 5 frames. Each frame holds 5 photos. How many photos fill the wall?",
        "125", "25", "75", "15",
        "The three factors of 5 count rows, frames and photos. Their product is $5^3=125$.",
      ],
      [
        "One server has $3^4$ slots and another has $4^3$. How many more slots does the first one have?",
        "17", "12", "0", "27",
        "Four factors of 3 give 81, while three factors of 4 give 64. Subtract 64 from 81 to get 17.",
      ],
      [
        "Starting with one tile, a designer doubles the number of tiles each turn. How many turns make 128 tiles?",
        "7", "6", "8", "9",
        "After six doublings there are 64 tiles. Doubling once more gives 128, so $2^7=128$.",
      ],
    ],
  },
  "math-inequalities": {
    title: "Book the band’s tour",
    rounds: [
      [
        "A studio charges 18 credits to book and 7 per hour. You have 60 credits. How many whole hours can you book at most?",
        "6 hours", "5 hours", "7 hours", "8 hours",
        "After the booking fee, 42 credits remain. Six hours cost exactly 42. Spending the full budget is allowed.",
      ],
      [
        "A concert costs 90 credits to stage. Each ticket brings in 6 credits. What is the smallest number of tickets you must sell to make a profit greater than 30 credits?",
        "21", "20", "19", "16",
        "The ticket revenue must exceed 120. Selling 20 tickets earns exactly 120. The first whole count that goes above it is 21.",
      ],
      [
        "The band has 50 credits and spends 4 per stop. You need at least 14 credits left. Which rule gives every allowed nonnegative whole number of stops $s$?",
        "$s\\le 9$", "$s<9$", "$s\\ge 9$", "$s>9$",
        "Start with $50-4s\\ge 14$. Subtract 50 and divide by −4, reversing the inequality. At 9 stops you keep 14 credits. At 10 you keep only 10.",
      ],
    ],
    retries: [
      [
        "A robot cart can carry up to 53 kg. Its basket weighs 8 kg. How many identical 5 kg parcels can it carry at most in that basket?",
        "9", "8", "10", "11",
        "The basket leaves 45 kg for parcels. Nine parcels use all 45 kg and still meet the limit.",
      ],
      [
        "A team starts with 12 points and gains 4 per win. How many wins does it need to beat a record of 40 points?",
        "8", "7", "6", "10",
        "Seven wins add 28 points and tie the record. An eighth win takes the team past 40.",
      ],
      [
        "A tank starts with 72 liters and supplies 6 liters per cycle. You must keep more than 12 liters in reserve. Which rule describes the allowed nonnegative cycle counts $c$?",
        "$c<10$", "$c\\le 10$", "$c>10$", "$c\\ge 10$",
        "From $72-6c>12$, subtract 72 to get $-6c>-60$. Divide by −6 and flip the sign. Ten cycles would leave exactly 12 liters.",
      ],
    ],
  },
  "math-triangle-area": {
    title: "Cut sails for the regatta",
    rounds: [
      [
        "A triangular sail has a base of 8 m, a perpendicular height of 5 m and a sloping edge of 7 m. How much fabric covers it before seams?",
        "20 m²", "28 m²", "40 m²", "35 m²",
        "Two copies of the triangle make a parallelogram. Use half the base times the perpendicular height, giving 8 × 5 ÷ 2 = 20 square meters.",
      ],
      [
        "A triangular pennant has an area of 54 cm² and a 12 cm base. What perpendicular height should you mark?",
        "9 cm", "4.5 cm", "6 cm", "18 cm",
        "Double the area to get the matching parallelogram’s area of 108 cm². Divide by the base of 12 cm to find a height of 9 cm.",
      ],
      [
        "A triangular flag has a base of 10 cm and a height of 6 cm. Slide the tip sideways, keeping it 6 cm above the base line. Its perpendicular now lands outside the flag. What is the new area?",
        "30 cm²", "60 cm²", "16 cm²", "24 cm²",
        "Height measures distance to the line through the base, even beyond its ends. Both dimensions stay the same, so the area stays 10 × 6 ÷ 2.",
      ],
    ],
    retries: [
      [
        "A triangular tile has a 14 cm base, a slanted side of 10 cm and a perpendicular height of 8 cm. Find its area.",
        "56 cm²", "70 cm²", "112 cm²", "40 cm²",
        "The perpendicular height pairs with the base. Half of 14 × 8 gives 56 square centimeters.",
      ],
      [
        "A triangular pane needs 42 cm² of glass. If the perpendicular height is 7 cm, how long is the base?",
        "12 cm", "6 cm", "14 cm", "21 cm",
        "Twice the area is 84 cm². Divide by the height of 7 cm to get a 12 cm base.",
      ],
      [
        "A triangle has a 9 cm base. Its tip is 8 cm above the extended base line and 3 cm past the right endpoint. What area does the triangle cover?",
        "36 cm²", "48 cm²", "72 cm²", "24 cm²",
        "The 3 cm offset shifts the tip but leaves the base at 9 cm. The perpendicular height is 8 cm, so the area is 9 × 8 ÷ 2.",
      ],
    ],
  },
  "math-pythagorean-theorem": {
    title: "Plot a park shortcut",
    rounds: [
      [
        "A path goes 9 meters east and then 12 meters north. How long is a straight shortcut between the same endpoints?",
        "15 m", "21 m", "18 m", "13 m",
        "The two paths form perpendicular legs. The square of the shortcut is $9^2+12^2=225$. Its positive square root is 15.",
      ],
      [
        "A rectangular garden has a 20 m diagonal and a width of 12 m. Find the length of the other side.",
        "16 m", "8 m", "18 m", "14 m",
        "The diagonal is the longest side of the right triangle. The missing side squared is $20^2-12^2=256$, so it measures 16 m.",
      ],
      [
        "On a park grid, a tree is at $(-3,2)$ and a bench at $(9,7)$. One grid unit is 2 meters. How long is the straight path between them?",
        "26 m", "13 m", "34 m", "20 m",
        "The horizontal and vertical changes are 12 and 5. The diagonal is 13 grid units because $12^2+5^2=169$. Double it to convert to meters.",
      ],
    ],
    retries: [
      [
        "A screen is 24 cm wide and 10 cm tall. How long is its diagonal?",
        "26 cm", "34 cm", "28 cm", "22 cm",
        "The squared diagonal is $24^2+10^2=676$. Taking the square root gives 26 cm.",
      ],
      [
        "A right triangle in a mural has a longest side of 25 cm and a leg of 7 cm. What is the other leg?",
        "24 cm", "18 cm", "26 cm", "21 cm",
        "Subtract the known leg’s square from the longest side’s square. That leaves $625-49=576$, the square of 24.",
      ],
      [
        "On a map, two stations sit at $(1,-2)$ and $(9,4)$. Each grid unit is 3 km. What is their straight-line distance?",
        "30 km", "10 km", "42 km", "24 km",
        "The stations are 8 units apart horizontally and 6 vertically. The diagonal is $\\sqrt{64+36}=10$ units, which represents 30 km.",
      ],
    ],
  },
  "math-similarity": {
    title: "Build a miniature skyline",
    rounds: [
      [
        "A 12 m tower is 3 cm tall in your scale model. A second tower is 20 m tall. How tall should its model be at the same scale?",
        "5 cm", "8 cm", "4 cm", "11 cm",
        "Each centimeter represents 4 meters. Divide 20 by 4 to find the model height.",
      ],
      [
        "Two similar rooftops are shaped like triangles. Their bases measure 6 cm and 15 cm. The smaller roof has a sloping side of 8 cm. Find its match on the larger roof.",
        "20 cm", "17 cm", "18 cm", "24 cm",
        "The ratio of corresponding bases is 15 ÷ 6 = 2.5. Multiply the sloping side by the same scale factor to get 20 cm.",
      ],
      [
        "A model doorway measures 3 cm by 8 cm. You turn a similar doorway sideways so its longer edge runs horizontally and measures 20 cm. How tall is it now?",
        "7.5 cm", "15 cm", "2.5 cm", "5 cm",
        "Match long edge to long edge even after a turn. Scale 8 to 20 by multiplying by 2.5, then scale 3 to 7.5.",
      ],
    ],
    retries: [
      [
        "A map shows 18 km as 6 cm. How many centimeters show 27 km at the same scale?",
        "9 cm", "12 cm", "8 cm", "15 cm",
        "Each map centimeter stands for 3 km. The 27 km route takes 9 of those lengths.",
      ],
      [
        "A badge grows from 8 cm to 14 cm wide. It was 12 cm high. If its shape stays similar, what is the new height?",
        "21 cm", "18 cm", "20 cm", "24 cm",
        "The width scale factor is 14 ÷ 8 = 1.75. Multiply 12 by 1.75 to get 21 cm.",
      ],
      [
        "A portrait print measures 10 cm across and 16 cm tall. A similar copy is rotated sideways and is now 24 cm across. How tall is the rotated copy?",
        "15 cm", "18 cm", "12 cm", "20 cm",
        "The 16 cm edge becomes the width. Scaling it to 24 multiplies both dimensions by 1.5, so the other edge is 15 cm.",
      ],
    ],
  },
  "math-mean": {
    title: "Stock the juice stands",
    rounds: [
      [
        "Three stands have 12, 8 and 16 bottles. After sharing equally, how many bottles does each stand have?",
        "12", "10", "14", "18",
        "Combine the 36 bottles and split them across three stands. Each gets 12, which is the mean.",
      ],
      [
        "Four stands average 15 bottles each. Three stands hold 10, 16 and 14. How many bottles are at the fourth?",
        "20", "15", "25", "10",
        "Four groups of 15 require 60 bottles. The three known amounts add to 40, leaving 20 at the fourth stand.",
      ],
      [
        "Five stands average 18 bottles. A sixth stand joins with 30 bottles. What is the new mean?",
        "20", "24", "22", "21",
        "The first five stands hold 90 altogether. The new total is 120 bottles across six stands, so the mean is 20.",
      ],
    ],
    retries: [
      [
        "Four players score 7, 13, 16 and 8 stars. If the stars are pooled and divided equally, how many does each player get?",
        "11", "10", "12", "14",
        "The four scores add to 44 stars. An equal share is 44 ÷ 4 = 11.",
      ],
      [
        "Three podcast episodes have a mean length of 22 minutes. Two run for 19 and 21 minutes. How long is the third?",
        "26 min", "20 min", "24 min", "22 min",
        "The three episodes need 66 minutes altogether. Remove the 40 known minutes to find 26 minutes for the last one.",
      ],
      [
        "Four packages have a mean mass of 7 kg. A fifth weighs 12 kg. What is the mean mass of the five packages?",
        "8 kg", "9.5 kg", "10 kg", "7.5 kg",
        "The original total is 4 × 7 = 28 kg. Add 12 kg and divide the new 40 kg total by 5.",
      ],
    ],
  },
  "math-median": {
    title: "Run the timing tent",
    rounds: [
      [
        "Runners finish in 19, 12, 23, 16 and 10 minutes. What median time should you report?",
        "16 min", "19 min", "12 min", "23 min",
        "Order the times as 10, 12, 16, 19, 23. The third value has two times on each side.",
      ],
      [
        "The timer shows laps of 32, 24, 36 and 28 seconds. What is the median?",
        "30 s", "28 s", "32 s", "34 s",
        "Sort to get 24, 28, 32, 36. Average the two middle times, 28 and 32, to find 30 seconds.",
      ],
      [
        "Five ordered race times are 8, 10, 11, 14 and 18 minutes. A late entry took 9 minutes. What is the median of all six times?",
        "10.5 min", "11 min", "12.5 min", "9.5 min",
        "Insert 9 between 8 and 10. The central pair is now 10 and 11. Halfway between them is 10.5.",
      ],
    ],
    retries: [
      [
        "Five arcade scores are 70, 35, 90, 55 and 40. Which score is the median?",
        "55", "70", "40", "90",
        "Sort to get 35, 40, 55, 70, 90. The third score is 55.",
      ],
      [
        "Four books have 80, 56, 64 and 72 pages. What is the median page count?",
        "68", "64", "72", "76",
        "The ordered counts are 56, 64, 72 and 80. The middle pair averages to 68.",
      ],
      [
        "Five jump lengths are 5, 6, 8, 10 and 12 meters. A sixth jumper records 11 meters. What is the new median?",
        "9 m", "8 m", "10 m", "9.5 m",
        "Insert 11 just before 12. The third and fourth lengths are 8 and 10, whose average is 9.",
      ],
    ],
  },
};
