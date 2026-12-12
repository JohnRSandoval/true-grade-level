import type { GraphPrediction } from "./graph-predictions";

export const geometryPredictions = {
  "math-percents": {
    prompt: "At the goal you save 3 dollars. If you earn half as much and still save 25%, how many cents will you save?",
    unit: "cents",
    answer: 150,
    hint: "With the same savings rate, halving your earnings halves your savings. Change the 3 dollars into cents before you divide.",
    explanation: "The goal takes 12 dollars of earnings. Half of that is 6 dollars, or 600 cents. Saving 25% means keeping a quarter of those 600 cents, which is 150 cents.",
  },
  "math-rectangle-area": {
    prompt: "A wider wall has as many rows as the 28-tile wall. Each row now fits 6 tiles. How many tiles cover the wider wall?",
    unit: "tiles",
    answer: 42,
    hint: "The first wall fits 4 tiles in each row. Find how many rows make 28 tiles, then use that row count for the wider wall.",
    explanation: "The first wall has 28 ÷ 4 = 7 rows. The wider wall still has 7 rows, but each row needs 6 tiles. That makes 7 × 6 = 42 tiles.",
  },
  "math-perimeter": {
    prompt: "Your frame measures 14 cm around. If the postcard gets 2 cm wider and 1 cm taller, how long must the new frame be?",
    unit: "cm",
    answer: 20,
    hint: "Trace the whole frame. The extra width affects the top and bottom. Which two edges get the extra height?",
    explanation: "The top and bottom each grow by 2 cm. The left and right edges each grow by 1 cm. The new perimeter is 14 + 2 + 2 + 1 + 1 = 20 cm.",
  },
  "math-angles": {
    prompt: "Keep x at the goal setting where y is 52°. Open the 90° corner into a straight angle of 180°. How large is y now?",
    unit: "°",
    answer: 142,
    hint: "Find x by subtracting the original y from 90°. Keep x fixed and subtract it from the new total angle.",
    explanation: "At the goal, x is 90° − 52° = 38°. The two angles now fill a straight line, so the new y is 180° − 38° = 142°.",
  },
  "math-triangle-area": {
    prompt: "Take the triangular sail with area 18 m². Raise its perpendicular height by 2 m and shorten its base to 4 m. What is the new area?",
    unit: "m²",
    answer: 16,
    hint: "Use the goal point to find the original height. A triangle takes up half a rectangle with the same base and height.",
    explanation: "The original 6 m base and 6 m height give 18 m². The new height is 8 m. With the shorter base, the area is 4 × 8 ÷ 2 = 16 m².",
  },
  "math-volume": {
    prompt: "Double the side length of the square base of the 50 cm³ box. Keep its height at 2 cm. What is the new volume?",
    unit: "cm³",
    answer: 200,
    hint: "Both the length and width of the base double. Work out the new base area before multiplying by the unchanged height.",
    explanation: "The original base is 5 cm by 5 cm. Doubling each side makes it 10 cm by 10 cm. The box now holds 10 × 10 × 2 = 200 cm³, four times the original volume.",
  },
  "math-pythagorean-theorem": {
    prompt: "Triple both legs of the right triangle you found at y = 25. How long is the new hypotenuse?",
    unit: "",
    answer: 15,
    hint: "The graph shows the square of the hypotenuse. Triple each leg, add the squares of those new legs, then take the square root.",
    explanation: "The original legs are 3 and 4. Tripling them gives 9 and 12. The new hypotenuse squared is 9² + 12² = 225. Its length is √225 = 15.",
  },
  "math-similarity": {
    prompt: "Enlarge an 8 cm by 4 cm rectangle using the scale on this graph. What is the area of the enlarged rectangle?",
    unit: "cm²",
    answer: 72,
    hint: "Use the graph to enlarge each side length separately. Then multiply the two new lengths to find the area.",
    explanation: "The scale factor is 12 ÷ 8 = 1.5. The width grows from 8 to 12 cm and the height from 4 to 6 cm. The enlarged area is 12 × 6 = 72 cm².",
  },
  "math-derivatives": {
    prompt: "What is the cart’s instantaneous velocity one second before it turns? Include the sign to show direction.",
    unit: "m/s",
    answer: -2,
    hint: "Read the time of the lowest point. Differentiate the position rule and evaluate it one second earlier.",
    explanation: "The cart turns at 3 seconds. The derivative of x² − 6x + 10 is 2x − 6. At 2 seconds, the velocity is 2 × 2 − 6 = −2 m/s. The cart is moving toward smaller positions.",
  },
  "math-integrals": {
    prompt: "From 0 to 4 seconds, how far does the object travel in total? Count the distance on both sides of the turn.",
    unit: "m",
    answer: 8,
    hint: "Each triangle on the velocity graph represents part of the trip. Use a positive area for each direction when finding distance.",
    explanation: "Velocity changes sign at 2 seconds. Each triangle has base 2 s and height 4 m/s, giving 2 × 4 ÷ 2 = 4 m. The displacements cancel, but the distances add to 8 m.",
  },
} satisfies Record<string, GraphPrediction>;
