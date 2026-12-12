import type { OttoActivityData } from "./otto-activity";

type Graph = Extract<OttoActivityData, { kind: "graph" }> & { goalY: number };

function plot(
  title: string, instruction: string,
  curve: Graph["curve"], [a, b, c]: [number, number, number],
  [xMin, xMax]: [number, number], goalY: number,
): Graph {
  return { kind: "graph", title, instruction, curve, a, b, c, xMin, xMax, step: 1, goalY };
}

// Each graph must teach the selected skill with one curve and a movable point.
// Keep the keys exact so an unrelated topic never falls back to a generic plot.
export function topicGraph(slug: string): Graph | undefined {
  switch (slug) {
    case "math-quadratics":
      return plot("Two crossings, one turning point",
        "Slide to an x-axis crossing and pin it. Find the other crossing. Predict the x-coordinate of the lowest point from those two numbers, then check it.",
        "quadratic", [1, -2, -3], [-3, 5], 0);
    case "math-factoring":
      return plot("Read the factors from the roots",
        "Pin one point where y is zero and find the second. For each root r, write a factor (x − r). Multiply the factors to check the middle term.",
        "quadratic", [1, -5, 4], [-1, 6], 0);
    case "math-logarithms":
      return plot("How many doublings?",
        "Start at x = 1 and pin the point. Double x at each stop until y reaches 3. How does each doubling change y? Write your final point as a power of 2.",
        "logarithmic", [1, 2, 0], [1, 16], 3);
    case "math-exponential-growth":
      return plot("A growing light show",
        "Start with three lights in round zero. The number of lit bulbs doubles each round. Find the first round with 24 lights. Pin it and move one round forward. How many lights switched on in that round?",
        "exponential", [3, 2, 0], [0, 5], 24);
    case "math-powers":
      return plot("Fold a strip of paper",
        "Start with one layer at x = 0. Each fold doubles the layers. Move one fold at a time until you reach 32 layers. What does the exponent count in this model?",
        "exponential", [1, 2, 0], [0, 6], 32);
    case "math-linear-graphs":
      return plot("Read a bike rental bill",
        "Pin the starting cost at zero hours. Slide to a total of 19 dollars. How many hours did the ride last? Use the change in cost and hours to find the hourly rate.",
        "linear", [2, 5, 0], [0, 9], 19);
    case "math-slope":
      return plot("Measure a downhill slope",
        "Pin the point at x = 1. Slide right until the line crosses the x-axis. Divide Δy by Δx. Why does the sign make sense for this line?",
        "linear", [-2, 8, 0], [-2, 6], 0);
    case "math-equations":
      return plot("Undo a number trick",
        "A friend multiplies a number by 4, subtracts 7 and gets 13. Predict the starting number by undoing the steps. Move x to test it.",
        "linear", [4, -7, 0], [-2, 8], 13);
    case "math-inequalities":
      return plot("Stay within the ticket budget",
        "A booking costs 4 dollars plus 3 dollars per ticket. Find where the total reaches 22 dollars. Check one ticket fewer and one more. Which whole ticket counts satisfy 3x + 4 ≤ 22?",
        "linear", [3, 4, 0], [0, 9], 22);
    case "math-linear-systems":
      return plot("When do the plans cost the same?",
        "Plan A costs 5x + 2 dollars and plan B costs 2x + 11 for x visits. The graph shows A minus B. Find where the difference is zero, then check the cost in both plans. Which is cheaper one visit later?",
        "linear", [3, -9, 0], [0, 9], 0);
    case "math-ratios":
      return plot("Set up the banquet",
        "Each table seats the same number of people. Check x = 1 to find the seats per table. Predict how many tables seat 32 people, then slide to check.",
        "linear", [4, 0, 0], [0, 10], 32);
    case "math-percents":
      return plot("Set a savings goal",
        "You save 25% of the money you earn. Slide the dollars earned, x, until your savings reach 3 dollars. Pin that point. What happens to savings if you halve your earnings?",
        "linear", [0.25, 0, 0], [0, 16], 3);
    case "math-rectangle-area":
      return plot("Tile a kitchen wall",
        "Each row takes 4 square tiles. Slide x to add whole rows until the wall has 28 tiles. Pin that point and add another row. How many more tiles do you need?",
        "linear", [4, 0, 0], [1, 9], 28);
    case "math-perimeter":
      return plot("Frame a postcard",
        "A rectangular postcard is 3 cm tall and x cm wide. Move the width until the frame measures 14 cm around. Pin it and add 1 cm of width. Which sides grew?",
        "linear", [2, 6, 0], [1, 10], 14);
    case "math-angles":
      return plot("Split a square corner",
        "A line splits a 90° corner into angles x and y. Move x until the second angle is 52°. Pin it, then increase x by 5°. How does y keep the corner square?",
        "linear", [-1, 90, 0], [30, 50], 52);
    case "math-triangle-area":
      return plot("Raise a triangular sail",
        "The sail has a 6 m base. Slide the perpendicular height x until its area is 18 m². Pin that point and add a meter of height. Why is the extra area half of a 6 m by 1 m strip?",
        "linear", [3, 0, 0], [1, 8], 18);
    case "math-volume":
      return plot("Build a square-bottomed box",
        "A box is 2 cm tall with a square base of side x cm. Find the side length that gives a volume of 50 cm³. Compare x = 2 and x = 4. Why does doubling the side more than double the volume?",
        "quadratic", [2, 0, 0], [1, 6], 50);
    case "math-pythagorean-theorem":
      return plot("Find the missing leg",
        "A right triangle has legs 3 and x. The graph shows the square of the hypotenuse. For a hypotenuse of 5, slide until y reaches 25. Check the two leg squares add to 25.",
        "quadratic", [1, 0, 9], [1, 6], 25);
    case "math-similarity":
      return plot("Enlarge a blueprint",
        "Compare a side of length x on the original with its length y on the enlargement. Pin x = 2, then find the side that enlarges to 12. Compare y ÷ x at both points. What stays fixed?",
        "linear", [1.5, 0, 0], [1, 10], 12);
    case "math-derivatives":
      return plot("Where does the cart turn?",
        "The graph tracks position in meters against time in seconds. Find the lowest position and pin it. Move one second left, then one second right. Compare the signs of Δy ÷ Δx. What is the instantaneous velocity at the turn?",
        "quadratic", [1, -6, 10], [0, 8], 1);
    case "math-integrals":
      return plot("Balance the signed areas",
        "The line gives velocity in meters per second. Find the time when velocity changes sign. From 0 to 4 seconds, compare the two triangular areas. How does net displacement differ from distance traveled?",
        "linear", [2, -4, 0], [0, 5], 0);
    case "science-density":
      return plot("Weigh a mystery material",
        "Slide the volume x in cm³ until the mass reaches 24 g. Pin it and increase the volume by 1 cm³. How does the added mass compare with the total mass divided by volume?",
        "linear", [3, 0, 0], [1, 10], 24);
    case "science-forces":
      return plot("Reverse the push",
        "A cart has a mass of 2 kg. Slide the net force x in newtons until the acceleration is 3 m/s². Pin it, then reverse the force with the same strength. What changes about the acceleration?",
        "linear", [0.5, 0, 0], [-8, 8], 3);
    case "engineering-loops":
      return plot("Trace a loop counter",
        "A counter starts at 2. Each pass adds 3. Slide the number of passes until the counter reads 17. How can you tell the starting value from the graph?",
        "linear", [3, 2, 0], [0, 8], 17);
    case "engineering-binary":
      return plot("Fill every bit",
        "Each of x bits is set to 1. Slide the bit count until the unsigned value is 31. Pin it, then add a bit. Why is the new maximum one more than twice the old maximum?",
        "exponential", [1, 2, -1], [1, 7], 31);
    case "engineering-complexity":
      return plot("Compare every pair",
        "An algorithm compares each distinct pair of items once. Slide the item count x until there are 28 comparisons. Pin it and add one item. Why does the extra work depend on the old item count?",
        "quadratic", [0.5, -0.5, 0], [1, 11], 28);
    case "engineering-optimization":
      return plot("Maximize the test area",
        "A rectangular test space has 24 m of fencing on all four sides. Its dimensions are x and 12 − x meters. Find the largest area you can enclose. Pin it and compare widths one meter to either side.",
        "quadratic", [-1, 12, 0], [1, 11], 36);
  }
}
