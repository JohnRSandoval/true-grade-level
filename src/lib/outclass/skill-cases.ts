// Independent applications and changes of context for each starter skill.
export type SkillProbe = readonly [prompt: string, correct: string, choice2: string, choice3: string, choice4: string];
export const skillCases: Record<string, readonly SkillProbe[] | undefined> = {
  "math-subtraction": [
    ["A bus starts with 16 riders. Seven get off. How many stay on?", "9", "8", "11", "10"],
    ["Ben has 12 shells. Ava has 8. How many more does Ben have?", "4", "3", "5", "6"],
    ["Which number belongs in 14 − □ = 8?", "6", "5", "7", "8"],
  ],
  "math-place-value": [
    ["A tray has 3 hundreds, 2 tens and 5 ones. What number is that?", "325", "352", "235", "523"],
    ["Which number has a 6 worth sixty?", "461", "416", "641", "614"],
    ["A box holds 8 tens and 12 ones. How many pieces in all?", "92", "82", "90", "81"],
  ],
  "math-regrouping": [
    ["A class reads 38 pages on Monday and 27 on Tuesday. How many pages did it read?", "65", "55", "56", "75"],
    ["Which way to split 63 lets you take away 8 ones in one step?", "5 tens and 13 ones", "6 tens and 13 ones", "5 tens and 3 ones", "4 tens and 13 ones"],
    ["Kim wrote 46 + 37 = 73. What is the correct sum?", "83", "82", "93", "84"],
  ],
  "math-division": [
    ["A baker shares 18 rolls equally among 3 baskets. How many go in each?", "6", "5", "7", "9"],
    ["Sam packs 35 apples in bags of 5. How many full bags can he make?", "7 bags", "5 bags", "6 bags", "8 bags"],
    ["Which missing factor checks 28 ÷ 7?", "7 × 4", "7 × 3", "7 × 5", "7 × 6"],
  ],
  "math-factors": [
    ["Which pair is a factor pair of 42?", "6 and 7", "5 and 8", "4 and 9", "3 and 12"],
    ["A gardener has 18 red and 30 white flowers. What is the largest number of identical bouquets she can make using every flower?", "6", "3", "9", "5"],
    ["Which number has exactly two positive factors?", "17", "21", "25", "27"],
  ],
  "math-fraction-units": [
    ["A strip has 5 equal sections. Lee shades 2. What fraction is shaded?", "2/5", "3/5", "2/3", "1/5"],
    ["A trail has four equal stages. One stage is finished. What fraction is left?", "3/4", "1/4", "2/4", "3/3"],
    ["How many one-sixth pieces fit together to make one whole?", "6", "5", "7", "3"],
  ],
  "math-unlike-fractions": [
    ["A recipe uses 1/2 cup of oats and 1/3 cup of seeds. What is their total volume before mixing?", "5/6 cup", "2/5 cup", "2/6 cup", "4/5 cup"],
    ["Which addition uses equal-sized pieces to show 2/3 + 1/6?", "4/6 + 1/6", "2/6 + 1/6", "3/6 + 1/6", "5/6 + 1/6"],
    ["A runner covers 3/4 km, then another 1/8 km. How far did she run?", "7/8 km", "4/12 km", "5/8 km", "4/8 km"],
  ],
  "math-fraction-products": [
    ["A tank is 3/5 full. Half the water is used. What fraction of the whole tank is used?", "3/10", "3/7", "2/5", "1/5"],
    ["A rug is 3/4 m wide and 2/5 m long. What is its area?", "6/20 m²", "5/20 m²", "6/9 m²", "5/9 m²"],
    ["What is 2/3 of 4/7?", "8/21", "6/10", "8/10", "6/21"],
  ],
  "math-decimals": [
    ["Which is the largest amount?", "0.82", "0.28", "0.80", "0.78"],
    ["A grid has 35 of its 100 squares shaded. What decimal part is shaded?", "0.35", "3.50", "0.53", "0.03"],
    ["What decimal is halfway between 0.4 and 0.5?", "0.45", "0.41", "0.49", "0.55"],
  ],
  "math-percents": [
    ["A $60 jacket is 25% off. What price do you pay before tax?", "$45", "$15", "$35", "$48"],
    ["A club grows from 40 to 50 members. What is the percent increase?", "25%", "20%", "10%", "40%"],
    ["A school has 250 seats. Ten percent are empty. How many are empty?", "25", "15", "35", "20"],
  ],
  "math-signed-numbers": [
    ["A diver is 5 m below sea level and descends 3 m. What is the new position relative to sea level?", "−8 m", "−2 m", "+2 m", "+8 m"],
    ["What is 4 − (−6)?", "10", "−2", "−10", "2"],
    ["A score changes from −8 to +5. What is the change?", "+13", "−13", "+3", "−3"],
  ],
  "math-order-of-operations": [
    ["A box has 4 packs of 6 pens and 3 loose pens. Which expression gives the total?", "4 × 6 + 3", "4 × (6 + 3)", "4 + 6 × 3", "(4 + 6) × 3"],
    ["Evaluate 24 ÷ 4 × 2.", "12", "3", "6", "8"],
    ["Which value equals 5 × (8 − 3) + 2?", "27", "39", "35", "23"],
  ],
  "math-powers": [
    ["An array has 5 layers of 5 rows of 5 cubes. Which expression counts all the cubes?", "5³", "3⁵", "5²", "3 × 5"],
    ["What value equals 2⁵ + 3?", "35", "13", "19", "64"],
    ["Which single power of 2 equals 2³ × 2⁴?", "2⁷", "2¹²", "2⁶", "2⁸"],
  ],
  "math-inequalities": [
    ["Tickets cost $6 each plus a $4 fee per order. For a budget of $40, what is the greatest possible ticket count?", "6", "5", "7", "8"],
    ["Find the solution to 5 − 2y ≥ 11.", "y ≤ −3", "y ≥ −3", "y ≤ 3", "y ≥ 3"],
    ["Which interval solves 2x + 1 < 9?", "x < 4", "x ≤ 4", "x > 4", "x ≥ 4"],
  ],
  "math-slope": [
    ["A tank holds 14 L at minute 1 and 8 L at minute 4. What is the average slope in liters per minute?", "−2", "2", "−6", "−1/2"],
    ["Find the slope of the line joining (−2, 4) and (3, 4).", "0", "1", "5", "Undefined"],
    ["A line has slope 3/2. Moving 8 units right, how far do you move vertically to stay on the line?", "12 up", "12 down", "6 up", "6 down"],
  ],
  "math-factoring": [
    ["Which pair factors x² − 5x + 6?", "(x − 2)(x − 3)", "(x + 2)(x + 3)", "(x − 1)(x − 6)", "(x − 2)(x + 3)"],
    ["What number fills the blank in x² + x − 12 = (x + 4)(x + □)?", "−3", "3", "−4", "−2"],
    ["A rectangle has area x² + 9x + 20 and width x + 5 for positive x. What is its length?", "x + 4", "x + 5", "x + 9", "x − 4"],
  ],
  "math-exponential-growth": [
    ["A pattern has 3, 9 and 27 tiles at steps 0, 1 and 2. Which rule fits exponential growth at step n?", "3 × 3ⁿ", "3 + 3n", "9 × 3ⁿ", "3 × 9ⁿ"],
    ["A collection grows by 8% each year. What number multiplies its current size to give the next size?", "1.08", "0.08", "1.80", "0.92"],
    ["A model starts at 200 and grows by 10% each month. What does it predict after two months?", "242", "240", "220", "244"],
  ],
  "math-logarithms": [
    ["An app triples its test count each round from a starting value of 4. Which expression gives the number of rounds needed to reach 324?", "log₃(81)", "log₃(324)", "log₄(81)", "log₄(324)"],
    ["If log₅(x) = −2, what is x?", "1/25", "−25", "1/10", "−10"],
    ["Which expression equals log₂(8) + log₂(4)?", "log₂(32)", "log₂(12)", "log₂(2)", "log₂(64)"],
  ],
  "math-perimeter": [
    ["A triangle has sides of 5 m, 6 m and 8 m. How much string covers its border?", "19 m", "30 m", "24 m", "18 m"],
    ["A square frame measures 9 cm on each side. How long is the outside edge all the way around?", "36 cm", "81 cm", "18 cm", "27 cm"],
    ["A rectangular pen has a perimeter of 26 m. Each of the two long sides is 8 m. How long is one short side?", "5 m", "9 m", "8 m", "10 m"],
  ],
  "math-rectangle-area": [
    ["A mural spans 5 rows of 8 square tiles. Each tile covers one square foot. What is the area?", "40 ft²", "26 ft²", "13 ft²", "32 ft²"],
    ["A rectangle covers 36 cm² and is 9 cm long. What is the width?", "4 cm", "6 cm", "8 cm", "3 cm"],
    ["Which rectangle has the greatest area?", "5 cm by 6 cm", "4 cm by 7 cm", "3 cm by 8 cm", "2 cm by 9 cm"],
  ],
  "math-volume": [
    ["A block has 4 layers with 8 cubes per layer. Each cube is one cubic inch. What is the volume?", "32 in³", "24 in³", "12 in³", "16 in³"],
    ["A rectangular tank has a base area of 15 m² and a volume of 90 m³. What is its height?", "6 m", "5 m", "9 m", "3 m"],
    ["Which box has the same volume as a 2 × 3 × 8 box, using the same units?", "3 × 4 × 4", "2 × 5 × 4", "2 × 6 × 3", "3 × 3 × 6"],
  ],
  "math-angles": [
    ["Two adjacent angles form a straight line. One measures 118°. What is the other?", "62°", "72°", "52°", "82°"],
    ["A dancer makes a full turn in two moves. The first move turns 225°. How large is the second move in the same direction?", "135°", "145°", "125°", "155°"],
    ["A right angle contains three smaller angles of 20°, 35° and x°. What is x?", "35", "45", "55", "25"],
  ],
  "math-triangle-area": [
    ["A flag is a right triangle with legs 9 cm and 12 cm and a sloping side of 15 cm. What is its area?", "54 cm²", "90 cm²", "108 cm²", "67.5 cm²"],
    ["A triangle has area 28 m² and base 8 m. How tall is it perpendicular to this base?", "7 m", "3.5 m", "14 m", "5 m"],
    ["Which triangle has area 24 square units, using perpendicular heights?", "Base 6, height 8", "Base 4, height 6", "Base 8, height 4", "Base 6, height 6"],
  ],
  "math-pythagorean-theorem": [
    ["A rectangle measures 5 m by 12 m. How long is its diagonal?", "13 m", "17 m", "15 m", "11 m"],
    ["A right triangle has a hypotenuse of 17 cm and one leg of 8 cm. Find the other leg.", "15 cm", "19 cm", "13 cm", "12 cm"],
    ["Which set of lengths makes a right triangle?", "9, 12, 15", "8, 12, 15", "9, 12, 16", "9, 11, 15"],
  ],
  "math-similarity": [
    ["At the same time on level ground a 2 m post casts a 3 m shadow. A tree casts a 12 m shadow. How tall is the tree?", "8 m", "6 m", "9 m", "18 m"],
    ["A 6 by 10 photo is reduced to width 3 from width 6. What height keeps the same shape?", "5", "7", "4", "8"],
    ["A map scale changes so each road segment is drawn three times as long. How does a park’s drawn area change?", "It grows by a factor of 9.", "It grows by a factor of 3.", "It grows by a factor of 6.", "It grows by a factor of 12."],
  ],
  "math-mean": [
    ["A student reads 4, 6 and 11 pages on three days. What is the mean daily page count?", "7", "6", "8", "9"],
    ["Four games have a mean score of 12. How many points were scored in total?", "48", "36", "42", "52"],
    ["The mean of 5, 8 and a missing number is 8. What is the missing number?", "11", "13", "10", "12"],
  ],
  "math-median": [
    ["Four wait times are 2, 10, 4 and 16 minutes. What is the median?", "7 min", "8 min", "6 min", "9 min"],
    ["The scores are 3, 3, 5, 8 and 9. The last score changes from 9 to 39. What is the new median?", "5", "8", "3", "9"],
    ["In an ordered list of 11 distances, which position gives the median?", "6th", "5th", "7th", "4th"],
  ],
  "math-simple-probability": [
    ["A spinner has 2 blue, 3 red and 5 gold equal sectors. What is the probability of landing on a color other than gold?", "1/2", "3/10", "1/5", "2/5"],
    ["A fair six-sided die is numbered 1 through 6. What is the probability of rolling above 4?", "1/3", "1/2", "2/3", "1/6"],
    ["A card is chosen at random from ten cards numbered 1 through 10. What is the probability of a multiple of 3?", "3/10", "4/10", "1/3", "3/7"],
  ],
  "math-integrals": [
    ["A speed graph rises linearly from 2 to 8 m/s over 3 seconds. How far does the object move?", "15 m", "18 m", "24 m", "12 m"],
    ["A rate is +4 L/min for 3 minutes and then −2 L/min for 2 minutes. What is the net volume change?", "+8 L", "+16 L", "+6 L", "−8 L"],
    ["If F is an antiderivative of f, F(2) = 7 and F(5) = 3, what is the integral of f from 2 to 5?", "−4", "+4", "−10", "+10"],
  ],
  "math-vectors": [
    ["A robot moves 4 units east and 7 north, then 6 west and 2 south. With east and north positive, what is the net displacement?", "(−2, 5)", "(2, 5)", "(−2, 9)", "(10, −5)"],
    ["For u = (2, −1) and v = (−3, 5), what is 2u + v?", "(1, 3)", "(−1, 4)", "(7, −7)", "(1, 7)"],
    ["What is the magnitude of (5, 2) + (−2, 2)?", "5", "7", "4", "3"],
  ],
  "science-food-chains": [
    ["A caterpillar eats leaves and a robin eats the caterpillar. Which diagram points in the direction energy moves?", "Leaves → caterpillar → robin", "Robin → caterpillar → leaves", "Caterpillar → leaves → robin", "Leaves → robin → caterpillar"],
    ["In algae → snail → fish → otter, which organism gets energy directly from the producer?", "Snail", "Fish", "Otter", "Algae"],
    ["A mouse eats seeds and an owl eats the mouse. Which event transfers energy to the owl?", "The owl eats the mouse.", "The mouse eats a seed.", "The plant makes a seed.", "The owl flies to a tree."],
  ],
  "science-water-cycle": [
    ["A cold glass is dry outside. Later, drops form on its outer surface. Where did they come from?", "Water vapor in the air cooled.", "Ice inside the glass melted.", "Water passed through the glass.", "Liquid water rose from the desk."],
    ["Which change turns water vapor into tiny liquid cloud droplets?", "Condensation", "Evaporation", "Precipitation", "Infiltration"],
    ["Which observation is an example of precipitation?", "Snow falls onto a field.", "Mist forms above a pond.", "A puddle dries in the sun.", "Water sinks into the soil."],
  ],
  "science-density": [
    ["Three samples occupy 5 cm³ each. A has mass 14 g, B has mass 21 g and C has mass 18 g. What is the order from least to most dense?", "A, C, B", "A, B, C", "B, C, A", "C, A, B"],
    ["A solid sample has density 4 g/cm³. What mass would 7 cm³ of that material have?", "28 g", "11 g", "21 g", "32 g"],
    ["Two samples of a uniform solid have volumes of 6 cm³ and 12 cm³. The smaller has density 5 g/cm³. What is the density of the larger under the same conditions?", "5 g/cm³", "10 g/cm³", "2.5 g/cm³", "15 g/cm³"],
  ],
  "reading-prefixes": [
    ["“The gift stayed unopened.” What does un- add to opened here?", "It was not opened.", "It was opened late.", "It was opened twice.", "It was opened early."],
    ["“Preview the story before class.” What does pre- suggest?", "Look at it ahead of time.", "Look at it a second time.", "Look at it one part at a time.", "Look at it with a friend."],
    ["“Sol misplaced his keys.” What does mis- suggest about where Sol put them?", "In the wrong place", "In a hidden place", "In a nearby place", "In the usual place"],
  ],
  "reading-figurative-language": [
    ["“Her reply was a spark. Soon everyone was arguing.” What does spark suggest?", "Her words set off the argument.", "Her words settled the argument.", "Her words puzzled the listeners.", "Her words repeated the question."],
    ["“By noon, the tired shutters yawned open.” Which human action is given to an object?", "Yawning as it opens", "Waking at the alarm", "Blinking at sunlight", "Stretching its arms"],
    ["“The trail curled like a ribbon around the hillside.” Which feature is shared?", "A winding shape", "A silky surface", "A bright color", "A narrow knot"],
  ],
  "writing-agreement": [
    ["Choose the sentence with correct subject–verb agreement.", "The dogs in the yard bark.", "The dogs in the yard barks.", "The dog in the yard bark.", "The dogs in the yard is barking."],
    ["Which present-tense sentence is correct?", "The captain of both teams waves.", "The captain of both teams wave.", "The captains of both teams waves.", "The captains of both teams is waving."],
    ["Which sentence keeps the subject and verb in agreement?", "Ava and Max are ready.", "Ava and Max is ready.", "Ava and Max was ready.", "Ava and Max be ready."],
  ],
  "writing-dialogue": [
    ["Which version punctuates Ana’s spoken question and its tag correctly?", "“Is it time?” Ana asked.", "“Is it time,” Ana asked?", "“Is it time”? Ana asked.", "“Is it time?,” Ana asked."],
    ["Which line correctly places a speaker tag before the spoken sentence?", "Lee said, “I can help.”", "Lee said “I can help.”", "Lee said. “I can help.”", "Lee said “,I can help.”"],
    ["Which version correctly shows only the words Kim speaks inside quotation marks?", "“Wait here,” Kim said.", "“Wait here, Kim said.”", "Wait “here,” Kim said.", "“Wait here, Kim” said."],
  ],
  "engineering-loops": [
    ["A drawing tool repeats “move 5 steps, then turn right 90°” four times. How many steps does it move in total?", "20", "15", "25", "10"],
    ["Start at 1. While the value is less than 10, double it. What is the first value at which the loop stops?", "16", "8", "10", "12"],
    ["A loop visits the integers from 2 through 6, including both ends. How many visits occur?", "5", "4", "6", "7"],
  ],
  "engineering-binary": [
    ["Which four-bit unsigned code represents decimal 13?", "1101", "1011", "1110", "1001"],
    ["What is the largest unsigned number a three-bit display can show in decimal?", "7", "8", "6", "9"],
    ["An unsigned binary display reads 0111. What does it show after adding one?", "1000", "1111", "0110", "1001"],
  ],
  "arts-beat": [
    ["A melody pauses for two beats while a clock keeps the pulse. What should your foot do to keep time?", "Tap twice at the same pace.", "Hold still for both beats.", "Tap twice as fast for a beat.", "Tap once after the pause."],
    ["Which list of tap times in seconds keeps a steady beat?", "0, 2, 4, 6", "0, 2, 3, 6", "0, 1, 4, 6", "0, 3, 5, 6"],
    ["A song speeds up while you tap once per beat. What changes about your taps?", "They get closer in time.", "They get farther apart.", "They stay the same distance apart.", "They alternate long and short gaps."],
  ],
  "arts-meter": [
    ["In 4/4 time, how many quarter-note beats fill three complete measures?", "12", "8", "16", "9"],
    ["A dance has an accent on beats 1, 3, 5 and 7. If each accent begins a measure, how many beats are in a measure?", "2", "3", "4", "8"],
    ["A 3/4 measure starts with a half note worth two beats. How many quarter-note beats are left?", "1", "2", "3", "4"],
  ],
  "reading-rhyming-words": [
    ["Which word ends with the same sound as boat?", "Goat", "Boot", "Bat", "Bag"],
    ["Listen to these words: sun, run, fun, sit. Which one breaks the rhyme?", "Sit", "Sun", "Run", "Fun"],
    ["Which pair rhymes when you say both words aloud?", "Light and night", "Light and lamp", "Night and net", "Lamp and leaf"],
  ],
  "reading-sound-out-words": [
    ["Blend /m/ /ă/ /p/. Which word did you say?", "Map", "Mat", "Mop", "Cap"],
    ["Say “lip” slowly. Which sound comes last?", "/p/", "/l/", "/ĭ/", "/t/"],
    ["You say /s/ /ŭ/ /n/ and blend them. Which picture would match?", "The sun", "A sock", "A fan", "A sink"],
  ],
  "reading-story-sequence": [
    ["Jo plants a seed, waters it, then sees a sprout. What happens just before the sprout appears?", "Jo waters the seed.", "Jo plants the seed.", "Jo picks a flower.", "Jo gathers a fruit."],
    ["“Before I hung the coat, I shook off the snow.” What happened last?", "The coat was hung.", "Snow was shaken off.", "Snow began to fall.", "The coat was put on."],
    ["“After Max rang the bell, the dog barked.” Which happened second?", "The dog barked.", "Max rang.", "Max bought a bell.", "The dog ate."],
  ],
  "reading-character-feelings": [
    ["Sam grins and rushes to show his sister his drawing. How does Sam probably feel?", "Proud", "Sleepy", "Jealous", "Lonely"],
    ["Which action gives the clearest clue that Inez is nervous about a race?", "She keeps twisting a tied lace.", "She reads her lane assignment.", "She walks over to the starting line.", "She checks the number on her shirt."],
    ["“Lea sighed and smiled when her missing cat came home.” Which feeling fits the ending?", "Relief", "Boredom", "Envy", "Anger"],
  ],
  "reading-text-structure": [
    ["“First fold the sheet. Next cut along the crease.” How is this passage organized?", "Steps in time order", "A problem and several solutions", "Two points of view", "A description of one place"],
    ["“Both nests shelter chicks, but only one hangs from a branch.” What relationship does “but” signal?", "A contrast", "A cause", "An example", "A sequence"],
    ["A passage lists a leaking roof, then describes how the class patched it. Which structure fits?", "Problem and solution", "A comparison of two roofs", "An alphabetical list", "A dialogue without a problem"],
  ],
  "reading-relevant-details": [
    ["A writer says the new ramp helps people enter the hall. Which detail belongs?", "A wheelchair can reach the door.", "A sign lists the hours of the hall.", "The door has a new coat of paint.", "The hall has a roof made of tiles."],
    ["Which detail could you remove from a paragraph about how bees carry pollen?", "The observer wore a striped shirt.", "Pollen stuck to the bee’s legs.", "The bee landed on another flower.", "Grains rubbed off onto the next bloom."],
    ["A sign explains why ducks should eat their natural food. Which fact is directly relevant?", "Bread fills ducks but lacks nutrients.", "Ducks rest near the edge of the pond.", "Ducks tuck their bills under a wing.", "Ducks gather by the bank in the morning."],
  ],
  "reading-main-idea": [
    ["Sea otters groom their fur to trap air. The trapped air keeps cold water away. Which title fits best?", "How otter fur keeps heat in", "How otters hunt for clams", "Measuring ocean tides", "The largest marine animal"],
    ["A passage explains how libraries lend tools, host classes and offer internet access. Which detail best extends its central idea?", "Some lend home energy meters.", "The library has twelve windows.", "The sign uses green lettering.", "The building was painted in May."],
    ["A passage describes how bats locate insects, avoid branches and find openings using echoes. Which idea covers all three details?", "Echoes help bats navigate and hunt.", "Every bat eats the same food.", "Branches are the greatest danger to all animals.", "Caves have one opening."],
  ],
  "reading-context-clues": [
    ["“The lake was placid. Even tiny leaves stayed still on its surface.” What does placid mean?", "Calm", "Deep", "Salty", "Crowded"],
    ["“Mina was reluctant to climb. She paused and backed away twice.” Which words best explain reluctant?", "“backed away”", "“to climb”", "“Mina was”", "“twice”"],
    ["“The brittle twig snapped as soon as Nia bent it.” Which meaning fits brittle?", "Easy to break", "Hard to see", "Warm to touch", "Likely to stretch"],
  ],
  "reading-text-evidence": [
    ["“The hall lights went dark. Mei took a flashlight from the drawer without looking.” What supports the inference that she knows the room well?", "She finds it without looking.", "She uses a portable light.", "She is standing in the hall.", "She notices the lights go out."],
    ["A reader claims that Kai changed his mind about leaving. Which line most directly supports it?", "“He unpacked his suitcase again.”", "“He put his suitcase near the door.”", "“He read the timetable on the wall.”", "“He watched the train approach.”"],
    ["“Eli checked the address on the envelope three times before mailing it.” Which inference is best supported?", "He wants it delivered correctly.", "He expects a reply that afternoon.", "He is using that address for the first time.", "He has mailed the wrong letter before."],
  ],
  "reading-theme": [
    ["A runner loses three races, adjusts her training each time, and finally improves. Which theme fits the whole story?", "Learning from setbacks can lead to growth.", "Winning is a matter of chance.", "Friends should always compete.", "Speed is more important than planning."],
    ["Which ending best develops a theme of generosity?", "Tess gives away her last seed and the neighbor shares its fruit.", "Tess saves a rare seed and wins a prize at the harvest fair.", "Tess works through the summer and grows her first apple tree.", "Tess learns which seeds grow best after several failed attempts."],
    ["A character wins an argument by lying but loses a friend’s trust. Which theme does the outcome develop?", "A brief victory can have lasting costs.", "Friends grow closer through debate.", "Careful preparation brings success.", "Winning a debate earns others’ trust."],
  ],
  "reading-perspective": [
    ["An old clock calls the school day a blur. A waiting child calls it endless. What differs?", "Their experience of time", "The number of hours in the day", "The school’s opening time", "The location of the clock"],
    ["A narrator tells us only what she saw through a keyhole. Which claim needs more evidence?", "What someone out of sight thinks", "Which lamp near the door is on", "How many chairs she sees by the table", "Which color the visible rug is"],
    ["A first-person narrator says “I thought the room was empty.” What does “thought” signal?", "The narrator could be mistaken.", "The room was certainly occupied.", "The speaker knew who was hiding.", "The room had just been emptied."],
  ],
  "reading-argument": [
    ["“Install a water fountain because the refill station has a line every lunch.” What is the proposal?", "Install a water fountain.", "A line forms at lunch.", "Lunch lasts an hour.", "The station already exists."],
    ["A councilor argues that later buses would help workers. Which evidence tests that reason?", "Shift endings and last departure times", "Morning traffic and bus fuel use", "The price of daily and monthly tickets", "Driver training and fleet size"],
    ["Which claim can the evidence “18 of 20 trial riders used the ramp” support directly?", "Most trial riders used the ramp.", "Most riders in town used the ramp.", "The ramp increased the number of riders.", "Riders preferred the ramp to other routes."],
  ],
  "reading-rhetoric": [
    ["A speech repeats “we can” before three different actions. What does the repetition emphasize?", "Shared ability to act", "Proof the tasks are complete", "The exact cost of each task", "The order in which votes were cast"],
    ["A writer calls a fee “a locked gate” for applicants. What inference does the metaphor invite?", "The fee keeps some people from entering.", "Every applicant enters through one physical gate.", "The application office is closed today.", "The fee buys a new lock."],
    ["A campaign asks “What kind of town do we want to leave our children?” What is its most direct purpose?", "Ask listeners to weigh a shared duty", "Describe the town’s population trends", "Explain a change in voting procedures", "Compare three proposals for new schools"],
  ],
  "reading-source-reliability": [
    ["Which evidence best verifies a quotation attributed to a mayor yesterday?", "A recording of the full public speech", "A meme with the mayor’s face", "An anonymous paraphrase", "A quotation from an earlier mayor"],
    ["A product review is funded by its manufacturer. Which check would strengthen confidence in its claims?", "Check a documented independent test.", "Compare a second ad from the maker.", "Count the number of reposts of the review.", "Look up the product’s launch price."],
    ["A graph is reposted without the axes or the source. What should a reader locate first?", "The original graph and source data", "The number of readers who shared it", "A recent comment interpreting the line", "A graph with a similar color scheme"],
  ],
  "reading-synthesis": [
    ["One report finds shade cuts playground heat. A second finds tree cover varies by block. Which combined question follows?", "Which hot blocks most need shade?", "When was the first playground built?", "How many trees did the second team count?", "How hot was the first playground at noon?"],
    ["Two studies report different effects of tutoring. One used volunteers and one randomly assigned students. What belongs in a synthesis?", "How recruitment affects the two results", "How to average the results without adjustments", "Which study found the larger effect alone", "Which program has operated for longer"],
    ["Two accounts agree a bridge closed but give different dates for its reopening. What should a synthesis say?", "Report the closure and flag the disputed date.", "Report the average of the two dates as the opening.", "Use the later date as the first full day of access.", "Treat the reports as evidence of two separate closures."],
  ],
  "reading-close-reading": [
    ["In a scene of waiting, sentence lengths shrink to “A tap. A pause. Nothing.” What effect follows from the change?", "The broken rhythm makes each moment feel tense.", "The passage establishes the exact hour.", "The narrator changes grammatical person.", "The characters begin talking faster."],
    ["A story uses “home” throughout, then ends with “the house.” Which comparison best tests the significance?", "Compare the speaker’s attachment in each scene.", "Compare word counts across the opening chapters.", "Compare the cost of the house with nearby homes.", "Compare the lengths of each paragraph in the story."],
    ["A narrator first calls a neighbor “the stranger” and later uses her first name. Which textual change merits examination?", "The shift in naming as their relationship develops", "The number of rooms in the neighbor’s house", "The cost of printing the first name", "Whether the page number is odd"],
  ],
  "reading-scholarly-claims": [
    ["A paper generalizes from letters saved by one wealthy family to an entire town. Which limitation matters?", "Whose voices the archive excludes", "How many pages the paper has", "Whether the town has a short name", "Whether the letters were handwritten"],
    ["Which revision best matches a study of three plays by one playwright?", "“The device marks a turn in these plays.”", "“The device marks a turn throughout drama.”", "“This writer introduced the device to theater.”", "“Audiences recognize the device in any play.”"],
    ["A critic claims an image appears in every edition but examines only the revised edition. What additional evidence is needed?", "A comparison with the other editions", "A newer dictionary", "A larger font for the image caption", "The price of the revised edition"],
  ],
  "reading-competing-readings": [
    ["One interpretation calls a locked door protection, another calls it confinement. Which passage best distinguishes them?", "The occupant pleads to leave but is refused.", "The occupant notices the lock on the door.", "A visitor sees a key beside the entrance.", "The door has a new lock and a heavy frame."],
    ["Two readings explain the first chapter equally well. What should the critic seek next?", "A scene where their predictions differ", "A longer quote from the opening passage", "A biography of the better-known critic", "A summary of the first chapter’s events"],
    ["Two critics call the same silence either defiance or fear. Which detail would most favor defiance?", "A previous pledge to stay silent in protest", "A long pause before the question is asked", "A sudden hush among others in the room", "An earlier warning that speaking brings trouble"],
  ],
  "reading-compare-methods": [
    ["One study interviews readers and another tracks their eye movements. What does each measure directly?", "Reported experience and observable gaze behavior", "Comprehension and authorial intent with equal certainty", "Two identical measures of preference", "Two different measures of book sales"],
    ["A critic compares word frequency across novels of different lengths. What adjustment is necessary?", "Use counts per fixed number of words.", "Give each novel the same title.", "Ignore frequently used words in only one novel.", "Round every count to a hundred."],
    ["One critic reads a single poem closely, another samples thousands by keyword. Which question best fits the first method?", "How shifts in this poem’s syntax build an effect", "How frequent a keyword is in an entire century", "What proportion of all poems use a word", "Which country prints the most poems"],
  ],
  "reading-theoretical-lenses": [
    ["A critic asks who owns a factory and whose labor is invisible in the story. Which concern organizes this reading?", "Power and economic relations", "The number of syllables per line", "The date the paper was printed", "Changes in punctuation conventions"],
    ["Two lenses assign different meanings to a meal scene. What makes the comparison rigorous?", "Trace each claim to particular textual details and its assumptions.", "Count how many terms each lens uses.", "Assume only the older lens can be correct.", "Choose the reading with the most quotations regardless of relevance."],
    ["A reading foregrounds who gets to speak and whose testimony is ignored. What assumption should the critic make explicit?", "How voice and authority shape the interpretation", "That every silent character has the same motive", "That page count determines authority", "That interpretation requires no evidence"],
  ],
  "reading-scholarship-review": [
    ["Three articles reuse one interview archive. How should a review describe their support?", "Three analyses of a shared source", "Three independent interview studies", "Three samples of different participants", "Three replications with fresh evidence"],
    ["Most reviewed studies omit translated editions. What is the most defensible research gap?", "Whether findings also hold across translations", "A proven failure of every translation", "A lack of research on any edition", "Evidence that no translated readers exist"],
    ["A review finds that newer articles test a claim using different archives. What comparison would best show how the field has developed?", "How new records alter earlier conclusions", "How long each of the two archives has existed", "How many pages each journal issue contains", "How each journal formats its archival references"],
  ],
  "writing-picture-story": [
    ["A picture shows a puppy pulling a mitten from a basket. Which sentence tells what is happening?", "The puppy takes a mitten.", "The puppy sleeps in a shoe.", "The kitten drinks milk.", "The bird builds a nest."],
    ["Two pictures show a girl dropping a ball, then the ball bouncing. Which caption fits the second picture?", "The ball bounces up.", "She holds the ball still.", "She buys a ball.", "The ball stays on the shelf."],
    ["A picture shows a child offering a bowl of water to a dog. Which caption adds a matching action?", "The child helps the thirsty dog.", "The child feeds a bird seeds.", "The dog climbs a tree.", "The bowl blows away."],
  ],
  "writing-complete-sentence": [
    ["Which group of words can stand on its own?", "The train rattled past.", "Under the tracks", "Before the train arrived", "A very long train"],
    ["Finish “My little brother” to make a complete sentence.", "found his coat.", "with his coat", "and his coat", "near his coat"],
    ["Which change turns “Ran to the bus” into a complete statement?", "Nico ran to the bus.", "Ran fast to the bus.", "Running to the bus.", "To the bus with Nico."],
  ],
  "writing-specific-detail": [
    ["Which revision helps a reader hear the door?", "The hinge squeaked as the door shut.", "The red paint on the door was peeling.", "The door was very heavy to push.", "Light came through a gap in the door."],
    ["Replace “some food” with the most specific detail.", "Two warm corn tortillas", "Something to eat", "A nice meal", "Some good stuff"],
    ["Replace “walked” to show that a character is trying to stay quiet.", "Tiptoed", "Traveled", "Went", "Moved"],
  ],
  "writing-narrative-order": [
    ["“I planted the bulb. ___. A shoot finally appeared.” Choose the missing event.", "I watered the soil each morning.", "I cut the fully grown flower.", "I put the empty pot away.", "I brought the bouquet inside."],
    ["A story opens at a finish line, then jumps back to training. Which phrase signals the jump?", "“Three weeks earlier”", "“A moment later”", "“Just then”", "“From now on”"],
    ["Which phrase best moves a story from the night before to the next morning?", "“At sunrise the next day”", "“Earlier that evening”", "“At the same moment”", "“Long before then”"],
  ],
  "writing-explain-from-notes": [
    ["Notes say “bats: mammals, feed milk to young.” Which explanation uses the notes accurately?", "Bats are mammals that feed their young milk.", "Bats are birds that feed their young milk.", "Bats feed their young milk before hatching.", "Young bats find their own food from birth."],
    ["Notes say “shade: 22°C, sun: 29°C at noon.” Which sentence reports the comparison?", "At noon the shaded spot was 7°C cooler.", "Every shady place is always 22°C.", "Shade raised the temperature by 7°C.", "The sun set at noon."],
    ["Notes read “wool traps air; trapped air slows heat loss.” Which explanation connects them?", "Wool slows heat loss by trapping air.", "Wool creates heat out of nothing.", "Air always cools wool instantly.", "A sweater works only outdoors."],
  ],
  "writing-group-ideas": [
    ["A writer has notes about a fox’s den, burrow entrance, and food. Which pair belongs under “Shelter”?", "Den and burrow entrance", "Food and fur color", "Meals and hunting time", "Teeth and paws"],
    ["A paragraph lists apples, pears and plums grown in an orchard. Which new detail belongs in a different group?", "We fixed the fence.", "Pears grew in rows.", "The plums ripened.", "We picked apples."],
    ["An outline has headings “materials” and “steps.” Where does “stir the sand into the paint” belong?", "Steps", "Materials", "Author’s name", "Publication date"],
  ],
  "writing-topic-sentence": [
    ["A paragraph describes buckets, drains, and barrels that capture rain. Which opening fits?", "Rain can be collected in several ways.", "A bucket comes in many different sizes.", "Our town had a rainy summer this year.", "We use water in many different ways."],
    ["Which sentence is too narrow to introduce a paragraph about three ways to save electricity?", "“The switch beside my desk is white.”", "“Small household choices can lower electricity use.”", "“Families can save power in several rooms.”", "“Several habits reduce wasted electricity.”"],
    ["A paragraph opens “Different birds build nests in different places.” Which detail should follow?", "Robins may nest in trees, ducks on the ground.", "Many birds sing in the morning and rest at night.", "Some birds fly south in winter and return in spring.", "Birds eat foods such as seeds, worms and fruit."],
  ],
  "writing-paragraph": [
    ["“Our park serves many ages. Toddlers use the sand pit. ___.” What completes the idea?", "Older players meet at the chess tables.", "The bus changed its route downtown.", "My shoelace came undone.", "Sand is spelled with four letters."],
    ["A paragraph shifts from how bees make honey to how a hive is built. What edit improves unity?", "Start a new paragraph on hive building.", "Put the hive details between honey steps.", "Use the same opening sentence twice.", "Add a longer description of the honey."],
    ["Which closing sentence fits a paragraph comparing a bike route’s low cost and short travel time?", "Cycling saves time and money on these trips.", "Cycling is a good way to meet new people.", "New bike designs make it easier to ride uphill.", "The route passes several parks and stores."],
  ],
  "writing-transitions": [
    ["“The soil was dry. ___, the seedlings wilted.” Which transition shows the link?", "As a result", "For instance", "Meanwhile in another city", "In contrast"],
    ["“The first design saves material. ___, the second carries more weight.” Which transition fits?", "By contrast", "For that reason", "To illustrate the first claim", "In other words"],
    ["“The trial was small. ___, its results suggest a larger study is worthwhile.” Which word fits?", "Nevertheless", "Therefore it was large", "For example", "Earlier"],
  ],
  "writing-revision": [
    ["Which edit makes “The tall tree towered up high” more concise while keeping the image?", "The tree towered overhead.", "The tall tree was tall and high.", "Trees grow in places.", "It was something."],
    ["A draft says a bus was late but never explains why. Which revision addresses that gap?", "Add the road closure that delayed it.", "Replace every short word.", "Repeat the arrival time three times.", "Change the typeface."],
    ["A reader thinks the second speaker in a dialogue is the first. What targeted edit should the author make?", "Begin a new paragraph with a speaker tag.", "Add a longer description of the setting.", "Put both lines in a single quotation.", "Use an exclamation mark in the second line."],
  ],
  "writing-thesis": [
    ["Which thesis makes a specific, arguable claim about school gardens?", "Science classes should use gardens to teach seasons.", "Our garden includes plants that grow in spring.", "This essay lists the crops grown at our school.", "Several science classes visit the garden each year."],
    ["Evidence shows later library hours help evening workers but cost more to staff. Which thesis fits?", "Extend hours on busy nights to limit extra costs.", "Extend hours nightly since staffing costs will fall.", "Keep current hours since evening access is adequate.", "Open earlier each day to serve the evening workers."],
    ["Which claim can guide an essay comparing two endings to the same story?", "The new ending makes the narrator more accountable.", "Both versions of the story have a final paragraph.", "The same author wrote both versions of the story.", "The next section summarizes the events in each ending."],
  ],
  "writing-evidence": [
    ["Which sentence explains how a survey supports a request for bike racks?", "Four in five riders lack parking, showing a need for racks.", "Four in five riders responded to our online survey.", "Fifty riders completed the survey during lunch last week.", "The survey included five questions about traveling to school."],
    ["A writer cites citywide traffic data for a claim about one crossing. What evidence would strengthen the link?", "Traffic and near misses at that site", "Average travel times across the county", "A survey of citywide transit preferences", "Speed limits on other streets in the district"],
    ["A paragraph cites a cost decrease from $10 to $8. Which explanation describes the change accurately?", "It fell by a fifth of the original cost.", "It fell by a quarter of the original cost.", "It fell to a fifth of the original cost.", "It fell by two fifths of the original cost."],
  ],
  "writing-counterargument": [
    ["A reader objects that later school hours conflict with sports. Which reply engages that concern?", "Assess how practice times could shift.", "List the benefits of sleeping longer.", "Compare the teams’ recent performances.", "Ask coaches how many students play sports."],
    ["Which statement fairly presents an opposing view before responding?", "Renters worry about costs. A cap limits the increase.", "Renters fear change. Their complaints can wait.", "Renters want lower costs. Their motives are suspect.", "Renters resist progress. The plan is too good to delay."],
    ["A proposal to remove a parking lot acknowledges delivery access. Which response strengthens it?", "Reserve a loading zone during delivery hours.", "List the stores that currently receive goods.", "Explain why shoppers prefer more open space.", "Show how many cars use the lot at lunchtime."],
  ],
  "writing-structure": [
    ["An essay compares two transit systems on cost, access and frequency. Which outline keeps each comparison direct?", "One section per criterion discussing both systems", "A list of street names with no categories", "Three introductions followed by one fact", "An unrelated history between each statistic"],
    ["A paragraph gives a solution before readers know the problem. Where should the problem description go?", "Before the proposed solution", "After the bibliography", "In a footnote about spelling", "Only in the title"],
    ["A how-to article lists an action before the tool it requires. What change helps readers carry it out?", "Name the tool before the step.", "Name the tool in a final footnote.", "List the steps by alphabetical order.", "Move that step to a photo caption."],
  ],
  "writing-sources": [
    ["Two reports disagree on the number of visitors. What should a writer check before quoting either figure?", "Time span and how visits were counted", "Publication dates and lengths of the reports", "Title wording and placement of the totals", "The number of contributors to each report"],
    ["Which use of a source preserves its meaning?", "Cite its finding and keep the conditions.", "Cite the result but drop the qualifying clause.", "Quote its conclusion as a general rule.", "Turn its association into a causal claim."],
    ["A writer combines quotations from different speakers into one sentence of quoted speech. What edit restores accuracy?", "Separate and attribute each quotation to its speaker.", "Remove all quotation marks but keep one speaker’s name.", "Credit the most famous speaker.", "Mix the words in a different order."],
  ],
  "writing-audience": [
    ["A notice tells new patients how to find a clinic. Which wording best serves them?", "Use the east entrance beside the bus stop.", "Proceed via ingress E-9 per protocol.", "The institution is exemplary.", "Visitors enjoy reading directions."],
    ["A technical report is being adapted for school families. What revision preserves accuracy?", "Explain key terms using familiar examples.", "Replace the findings with personal anecdotes.", "Keep the original terms and omit explanations.", "Remove uncertainty ranges from all the charts."],
    ["A guide for first-time voters uses the acronym “ID” without explanation. Which change best helps readers?", "List examples of accepted identification.", "Use the initials more often in the guide.", "Move the initials into the main heading.", "Direct readers to the relevant legal section."],
  ],
  "writing-research-argument": [
    ["A paper claims a bus route improves access to jobs. Which evidence directly tests it?", "Workplace travel times before and after launch", "Passenger satisfaction with the new bus interiors", "Travel times to parks after the route opened", "Jobs available citywide before the route opened"],
    ["A source conflicts with a paper’s central claim. How should the writer handle it?", "Check its methods and reconsider the claim.", "Cite it without discussing the disagreement.", "Move it to a list of sources for future study.", "Treat its later publication date as decisive."],
    ["A claim about remote work applies only to one industry in the available studies. Which revision is strongest?", "Restrict the conclusion to the industry studied.", "Apply the conclusion to jobs with similar hours.", "Replace the industry name with a broader term.", "Extend the conclusion to other sectors of equal size."],
  ],
  "writing-peer-revision": [
    ["A peer says “I lose track of who ‘they’ means.” What revision addresses the feedback?", "Replace “they” with the group’s name.", "Replace “they” with “these people.”", "Move the pronoun to the next sentence.", "Describe the location in more detail."],
    ["Which feedback gives a writer something they can test?", "“Try the definition first. Does the example get clearer?”", "“This seems less interesting than the earlier version.”", "“The example is the part that I find most frustrating.”", "“The definition sounds like something from a textbook.”"],
    ["Two reviewers mark the same sentence as unclear. What is a productive next step?", "Ask what each understood, revise, and check the new reading.", "Count the comments as an automatic vote to delete the paragraph.", "Assume both readers skipped it.", "Change only the page number."],
  ],
  "writing-evidence-limitations": [
    ["A survey reached only morning commuters. Which qualifier belongs in the conclusion?", "It describes morning respondents.", "It describes commuters on every shift.", "It describes drivers on this route.", "It describes regular evening travelers."],
    ["A study finds an association with wide uncertainty. Which wording matches the evidence?", "Several effect sizes fit the data.", "The estimate gives the precise effect.", "The association is certainly causal.", "A large effect is beyond question."],
    ["A program evaluation has no comparison group. Which conclusion overstates what it shows?", "The program alone caused the observed gains.", "Participants improved during the period.", "Other changes could have contributed.", "A comparison group would help test causation."],
  ],
  "writing-methods-justification": [
    ["A researcher wants to understand why librarians change jobs. Why choose open-ended interviews?", "People can describe unanticipated reasons.", "Each answer fits a predefined response scale.", "The interviews establish national turnover rates.", "The interviewer can rule out all selection bias."],
    ["Which sentence justifies a sampling decision?", "“Different shift conditions led us to sample each shift.”", "“The final sample included workers from three shifts.”", "“Each shift received a separate invitation in March.”", "“The results section lists sample sizes for each shift.”"],
    ["A writer studies how transit use varies through the year. What justifies sampling every month?", "Monthly coverage captures possible seasonal differences.", "Twelve charts look balanced.", "The longest months always have more riders per day.", "A month is the only valid unit for any survey."],
  ],
  "writing-research-proposal": [
    ["Which question is narrow enough to guide a one-month campus study?", "How do lunch lines at two dining halls compare over four weeks?", "How has the national cost of campus dining changed over a century?", "How will dining choices affect students’ health after graduation?", "What makes the ideal dining experience for students everywhere?"],
    ["A proposal promises to measure change but collects data only once after a program. What revision best fits its aim?", "Measure the same outcome before it starts.", "Recruit more participants after it ends.", "Collect two different outcomes at the end.", "Compare two groups of finishers at one time."],
    ["A proposal asks about residents’ experiences but collects only building heights. What revision aligns the method with the question?", "Interview residents about living in the buildings.", "Compare building heights across neighborhoods.", "Measure the floor area of each apartment.", "Catalog building materials in each neighborhood."],
  ],
  "math-count-and-compare": [
    ["Trays A, B and C hold 3, 5 and 4 beads. Which tray has the most?", "B", "A", "C", "All tie"],
    ["A row has 6 red counters and 4 blue counters. How many blue counters would make the rows equal?", "2 more", "1 more", "4 more", "6 more"],
    ["A jar has 5 shells. Which collection has fewer shells?", "4 shells", "5 shells", "6 shells", "8 shells"],
  ],
  "math-addition-within-twenty": [
    ["A reader finishes 8 pages before lunch and 7 after. How many pages is that?", "15", "14", "16", "17"],
    ["Nine counters are on a mat. How many more make 13?", "4", "3", "5", "6"],
    ["Which pair of numbers makes exactly 18?", "11 and 7", "8 and 9", "12 and 5", "13 and 6"],
  ],
  "math-equal-groups": [
    ["Four boxes each hold 3 chalk sticks. How many sticks are packed?", "12", "7", "9", "16"],
    ["Twelve buttons are shared equally among three dolls. How many does each get?", "4", "3", "6", "9"],
    ["Which tray shows four equal groups containing eight grapes in total?", "Four pairs", "Four groups of four", "Two groups of four", "One group of eight"],
  ],
  "math-multiplication-arrays": [
    ["A tile panel has 3 rows of 5 squares. How many squares does it have?", "15", "8", "12", "20"],
    ["Twenty-four seeds fill 4 equal rows. How many seeds are in one row?", "6", "4", "8", "20"],
    ["Two rows of four tiles are added below three rows of four. How many tiles are there now?", "20", "12", "16", "24"],
  ],
  "math-equivalent-fractions": [
    ["A ribbon is divided into eight equal pieces. Which amount covers the same length as one half?", "4 eighths", "2 eighths", "6 eighths", "8 eighths"],
    ["Which fraction belongs at the same point on a number line as 2/3?", "6/9", "3/4", "4/9", "2/6"],
    ["A class says 3/5 equals 9/20. Which denominator actually makes 9 equal-sized parts the same share?", "15", "10", "12", "25"],
  ],
  "math-add-like-fractions": [
    ["A recipe uses 2/8 cup of oil and another 3/8 cup. What is the total?", "5/8 cup", "5/16 cup", "6/8 cup", "1/8 cup"],
    ["A hiker has walked 3/7 of a trail. What fraction must she add to reach 6/7?", "3/7", "3/14", "9/7", "2/7"],
    ["A walk covers 4/9 km, then 2/9 km. What combined distance is simplest?", "2/3 km", "2/9 km", "6/18 km", "8/9 km"],
  ],
  "math-fractions": [
    ["A tank is 3/4 full. Water equal to 1/6 of the tank is used. What fraction remains?", "7/12", "2/2", "5/12", "11/12"],
    ["Which is greater: 5/8 of a meter or 2/3 of a meter?", "2/3 meter by 1/24 meter", "5/8 meter by 1/24 meter", "They are equal.", "2/3 meter by 1/8 meter"],
    ["A bottle holds 2/3 L. How many liters are in half of that bottle?", "1/3", "1/6", "3/4", "4/3"],
  ],
  "math-ratios": [
    ["A dye uses 2 scoops of blue for every 3 of yellow. With 8 blue scoops, how many yellow scoops keep the color?", "12", "9", "6", "16"],
    ["A model uses 5 cm for 2 m. What actual length does a 15 cm model represent?", "6 m", "3 m", "10 m", "7.5 m"],
    ["Six identical notebooks cost $15. At the same rate, what do four cost?", "$10", "$9", "$12", "$22.50"],
  ],
  "math-equations": [
    ["Three identical notebooks plus a $2 pen cost $17. What is one notebook’s price?", "$5", "$6", "$7", "$15"],
    ["In 4x − 3 = 13, which first step preserves equality and removes −3?", "Add 3 to both sides.", "Subtract 3 from the right only.", "Divide only 4x by 4.", "Multiply the left side by 3."],
    ["Which value of x balances 2(x + 3) = 18?", "6", "9", "12", "15"],
  ],
  "math-linear-graphs": [
    ["A tank holds 2, 5 and 8 L at 0, 1 and 2 minutes. At what rate is it filling?", "3 L/min", "2 L/min", "5 L/min", "8 L/min"],
    ["At hours 0, 1 and 2 a candle measures 12, 10 and 8 cm. What does the vertical intercept mean?", "The initial height was 12 cm.", "The candle lost 12 cm per hour.", "The candle lasted 12 hours.", "The final height was 12 cm."],
    ["A bike rental costs $4 to start and $3 per hour. Which equation models its cost C after h hours?", "C = 4 + 3h", "C = 3 + 4h", "C = 7h", "C = 12h"],
  ],
  "math-linear-systems": [
    ["Two fares cost 5 + 2x and 1 + 4x dollars. At how many miles x do they cost the same?", "2", "3", "4", "6"],
    ["A point lies on y = x + 1 and y = 7 − x. What is its y-coordinate?", "4", "3", "6", "7"],
    ["The lines y = 2x + 1 and y = 2x − 4 represent two readings. How many intersection points do they have?", "None", "Exactly one", "Exactly two", "Infinitely many"],
  ],
  "math-quadratics": [
    ["A ball’s heights at times 0, 1, 2, 3, 4 are 0, 3, 4, 3, 0 m. Which time is its vertex?", "2 s", "1 s", "3 s", "4 s"],
    ["The roots of y = (x − 1)(x − 5) are 1 and 5. Where is its axis of symmetry?", "x = 3", "x = 2", "x = 4", "x = 6"],
    ["Which expression has its minimum at x = −2?", "y = (x + 2)² + 1", "y = (x − 2)² + 1", "y = −(x + 2)²", "y = x² − 2"],
  ],
  "math-trig": [
    ["A ramp rises 3 m over a 4 m horizontal run. What is the tangent of its angle with the ground?", "3/4", "4/3", "3/5", "4/5"],
    ["A right triangle has hypotenuse 10 and a 30° angle. How long is the side opposite that angle?", "5", "10√3", "5√3", "20"],
    ["A 10 m cable makes a 60° angle with level ground. What is its horizontal reach?", "5 m", "5√3 m", "10√3 m", "20 m"],
  ],
  "math-probability": [
    ["A bag holds 2 green, 3 gold and 5 blue tiles. What is the chance a random tile is gold?", "3/10", "3/7", "1/3", "7/10"],
    ["A fair coin is tossed twice. Given that the first toss is heads, what is the chance both are heads?", "1/2", "1/4", "3/4", "1"],
    ["A box has 4 red and 2 black marbles. One red is drawn and kept. What is the probability the next marble is red?", "3/5", "4/6", "3/6", "4/5"],
  ],
  "math-limits": [
    ["For x ≠ 2, (x² − 4)/(x − 2) equals x + 2. What is its limit as x approaches 2?", "4", "0", "2", "It cannot have a limit."],
    ["A graph approaches height 3 from the left and 5 from the right at x = 1. What is the two-sided limit?", "No common limit", "A limit of 3", "A limit of 4", "A limit of 5"],
    ["A graph has a hole at (3, 7) and a solid dot at (3, 2). Nearby values approach 7 from both sides. What is f(3)?", "2", "7", "3", "Undefined"],
  ],
  "math-derivatives": [
    ["If water volume is V(t) = t² + 2t liters, how fast is it changing at t = 3 minutes?", "8 L/min", "5 L/min", "11 L/min", "15 L/min"],
    ["At a smooth interior maximum, a tangent line is horizontal. What is its slope?", "0", "1", "The height of the maximum", "Always undefined"],
    ["A position curve slopes down steeply, then flattens while still decreasing. What happens to velocity?", "It stays negative and moves toward zero.", "It becomes more negative.", "It is zero throughout.", "It must become positive immediately."],
  ],
  "math-linear-algebra": [
    ["A linear transformation doubles horizontal coordinates and leaves vertical ones fixed. Where does (3, 4) go?", "(6, 4)", "(3, 8)", "(6, 8)", "(5, 4)"],
    ["The columns of a 2 × 2 matrix are (1, 2) and (2, 4). What is its rank?", "1", "0", "2", "4"],
    ["The matrix with diagonal entries 3 and 2 and zeros elsewhere maps a unit square to a rectangle. What is its area?", "6 square units", "5 square units", "3 square units", "1 square unit"],
  ],
  "math-inference": [
    ["A 95% confidence interval for a mean difference runs from −1 to 4. Which claim is supported?", "Zero is compatible with these data under the model.", "The difference must be positive.", "Exactly 95% of observations are in the interval.", "The difference must equal 1.5."],
    ["With independent observations of similar variance, quadrupling the sample size changes the standard error of a mean by what factor?", "1/2", "1/4", "2", "4"],
    ["Two hundred shoppers at one store volunteer for a citywide poll. Which issue is increased by voluntary enrollment?", "Selection bias", "Random assignment", "Guaranteed representation", "Masking of allocation"],
  ],
  "math-graph-theory": [
    ["An undirected path has edges A–B, B–C and C–D. Which added edge creates a cycle through all four vertices?", "D–A", "A–C", "B–D", "A new edge from D to E"],
    ["A connected undirected tree has eight vertices. How many edges does it have?", "7", "8", "9", "16"],
    ["A triangle graph has three vertices joined pairwise. What is the smallest number of colors needed so neighbors differ?", "3", "1", "2", "4"],
  ],
  "math-stochastic-models": [
    ["A two-state machine stays on with probability 0.8 each step when on. Starting on, what is the probability it stays on for both of the next two steps?", "0.64", "0.8", "0.4", "0.96"],
    ["A queue averages 2 arrivals and 3 available services per minute. Which change makes the average arrival rate exceed capacity?", "Double the arrival rate.", "Halve the arrival rate.", "Add one service per minute.", "Cut arrivals by one per minute."],
    ["A process switches from dry to wet with probability 0.3 each day given a dry day. Which number completes that transition row?", "0.7 for dry to dry", "0.3 for wet to dry", "1.3 for dry to dry", "0 for dry to dry"],
  ],
  "math-proof-audit": [
    ["A proof of n² > n for every positive integer checks n = 2, 3, 4. Which value refutes the claim?", "1", "5", "6", "10"],
    ["A purported proof divides by a − b after assuming a = b. Which inference fails?", "Division by a quantity equal to zero", "Substituting equal values", "Adding the same term on both sides", "Using the distributive law"],
    ["A proof by induction establishes a step from n to n + 1 but never checks a starting value. Which part is missing?", "A valid base case", "An extra variable name", "An upper bound on all integers", "A diagram for every n"],
  ],
  "science-sort-by-observation": [
    ["A key, cork and paper clip are tested with a magnet. Only the key and clip stick. Which pair belongs together by this test?", "Key and clip", "Cork and key", "Cork and clip", "All three"],
    ["Which property can you use to sort mystery blocks without breaking them?", "Surface texture", "Who made them", "Their age", "The day they were packed"],
    ["A scarf feels soft and a stone feels hard. Which sense supplied the sorting rule?", "Touch", "Hearing", "Smell", "Taste"],
  ],
  "science-weather-records": [
    ["Temperatures on Monday, Tuesday and Wednesday were 12, 16 and 14°C. Which day was warmest?", "Tuesday", "Monday", "Wednesday", "All three tied"],
    ["Which routine makes a week of outdoor temperature readings easiest to compare?", "Use one location and time each day.", "Visit a different location every day.", "Measure when the air feels warmest.", "Choose a new time to suit the weather."],
    ["A rain gauge shows 0, 4 and 2 mm across three days. How much rain was collected altogether?", "6 mm", "4 mm", "2 mm", "8 mm"],
  ],
  "science-states-of-matter": [
    ["An ice cube becomes a puddle in a bowl. Which change took place?", "Melting", "Freezing", "Condensing", "Boiling"],
    ["Drops form on the outside of a cold glass. Which material became liquid?", "Water vapor in the surrounding air", "Glass from the cold wall", "Ice inside the drink passing through the glass", "Salt left on the table"],
    ["Water fills the bottom of a cup and changes shape when poured. Which state fits?", "Liquid", "Solid", "Gas only", "Frozen solid"],
  ],
  "science-measurements": [
    ["A pencil begins at 2 cm on a ruler and ends at 9 cm. What is its length?", "7 cm", "9 cm", "11 cm", "2 cm"],
    ["Which tool measures how much liquid a small cup holds?", "Measuring cylinder", "Meter stick", "Balance scale", "Thermometer"],
    ["A race takes just under a minute. Which pair of tool and unit fits best?", "Stopwatch and seconds", "Ruler and meters", "Balance and grams", "Thermometer and degrees"],
  ],
  "science-motion-and-energy": [
    ["A toy car is released from two heights on the same ramp. From which start does it have more gravitational energy?", "The higher start", "The lower start", "Both have zero energy.", "Only the wider end of the ramp matters."],
    ["A rolling ball slows on a rough rug. Where does some of its motion energy go?", "Into thermal energy in the ball and rug", "Into new mass in the ball", "It disappears completely.", "Into a permanent increase in height"],
    ["A compressed spring launches a toy. Which energy store was used at release?", "Elastic energy", "A new gravitational force", "The toy’s color", "Sound previously stored in the air"],
  ],
  "science-repeated-measurements": [
    ["Three lengths measured on one block are 10, 11 and 10 cm. Why record all three?", "To see how much the readings vary", "To make the block longer", "To guarantee exact accuracy", "To replace units with guesses"],
    ["A scale adds 2 g to every reading. What would repeated measurements alone leave unchanged?", "The consistent 2 g offset", "Random fluctuations between trials", "The count of readings", "The amount of data available"],
    ["One reading in a series is unexpectedly large. What should the investigator do first?", "Keep the record and repeat the test.", "Replace it with the nearest value.", "Remove it before checking the setup.", "Round it down to match the other readings."],
  ],
  "science-observations": [
    ["Which statement records an observation about a pond?", "Six dragonflies landed in five minutes.", "The dragonflies preferred the warm rock.", "The insects enjoyed resting in the sun.", "The pond must be their favorite habitat."],
    ["A student sees a dark trail. Which statement is an inference?", "A snail probably crossed the tile.", "The trail is 8 cm long.", "The trail shines under light.", "There are two bends in the trail."],
    ["Which record is quantitative?", "The seedling is 6 cm tall.", "The leaf feels rough.", "The flower smells sweet.", "The stem looks pale."],
  ],
  "science-controlled-test": [
    ["A class tests whether light changes seedling height. Which factor should be kept the same?", "Amount of water each pot receives", "The light exposure being tested", "The final height each reaches", "The final number of leaves"],
    ["Two ramps use different heights and different surfaces. Which change isolates the effect of surface?", "Set both ramps to the same height.", "Also use different cars.", "Measure only one ramp.", "Paint the taller ramp blue."],
    ["A trial compares salt dissolving in warm and cool water. Which matching pair prevents a confound?", "Equal salt amounts and equal stirring", "Boil one sample while stirring only the other.", "Use large crystals in only the warm water.", "Change both cup volume and salt type."],
  ],
  "science-matter": [
    ["In a sealed jar an ice cube melts. What happens to the total mass of the closed jar and its contents?", "The mass stays constant.", "The mass drops as the ice melts.", "The mass rises as water collects.", "The mass falls and then doubles."],
    ["Which observation best distinguishes dissolving sugar from melting it?", "Sugar mixes into cool water.", "The sugar grains become smaller.", "The sample forms a clear liquid.", "The bottom of the container is wet."],
    ["A gas is pushed into a smaller sealed syringe volume without any leaking. What happens to the amount of gas?", "The amount stays fixed.", "It drops with the volume.", "It rises with the pressure.", "It doubles as volume halves."],
  ],
  "science-evidence": [
    ["Water samples from three spots have oxygen readings of 7, 4 and 6 mg/L. Which claim follows directly?", "The middle spot had the lowest recorded oxygen.", "Fish cannot live anywhere in the stream.", "The last spot always has 6 mg/L.", "The oxygen came from one source."],
    ["Plants by a window grew taller in one trial. Which additional evidence would best support a light effect?", "Repeated tests varying light alone", "Daily photos of the tallest plant", "Taller plants given extra water too", "A sunny tray with richer soil"],
    ["One rock sample contains a shell fossil. What claim is supported directly?", "That sample contains evidence of a past organism.", "Every nearby rock is the same age.", "All shells fossilize.", "The entire region is still under the sea."],
  ],
  "science-forces": [
    ["Carts of mass 2, 4 and 6 kg each receive a 12 N net force. Which has the greatest acceleration?", "The 2 kg cart", "The 4 kg cart", "The 6 kg cart", "All accelerate equally."],
    ["A sled is pulled by 9 N east and 4 N west. What is the net force?", "5 N east", "5 N west", "13 N east", "4 N east"],
    ["A puck moves in a straight line at constant speed on an ideal frictionless surface. What is the net force?", "Zero net force", "Forward net force", "Backward net force", "Sideways net force"],
  ],
  "science-reactions": [
    ["In a closed vessel 10 g of A reacts completely with 6 g of B to make one product. What product mass is expected?", "16 g", "10 g", "6 g", "4 g"],
    ["Which result gives the strongest evidence a chemical reaction occurred?", "A new substance is identified.", "A solid separates into pieces.", "The liquid changes its shape.", "A gas takes up a larger volume."],
    ["Two substances are mixed in a sealed bag and gas forms. Why weigh the whole sealed bag?", "To count the gas in the total mass", "To measure only the mass of the gas", "To stop the gas changing the volume", "To keep the temperature from changing"],
  ],
  "science-inheritance": [
    ["In a simple dominant/recessive model, which pair of parents can produce an aa offspring?", "Two heterozygous parents (Aa)", "Two homozygous dominant parents (AA)", "One heterozygote and one AA parent", "One AA parent and one aa parent"],
    ["A recessive trait appears in a child of two unaffected parents in this simple model. What must each parent have passed on?", "One recessive allele", "Two dominant alleles", "An entire pair of chromosomes for that trait", "An acquired habit"],
    ["In a simple cross Aa × aa, what fraction of offspring are expected to be aa?", "One half", "One quarter", "Three quarters", "All"],
  ],
  "science-ecosystems": [
    ["Grass feeds grasshoppers, which feed frogs. If grasshoppers decline, which food supply falls most directly?", "Food for frogs", "Food for grass", "Sunlight for plants", "Water in every pond"],
    ["Decomposers break down fallen leaves. What do they help return to the soil?", "Nutrients", "New sunlight", "Living frog eggs", "Additional gravity"],
    ["A grassland loses most of its plants in a drought. Which change is most directly linked?", "Less food energy enters the herbivore level.", "More sunlight is manufactured.", "All predator populations instantly double.", "Soil stops containing minerals."],
  ],
  "science-uncertainty": [
    ["Two sensors read 5.0 ± 0.2 and 5.1 ± 0.2 units. What does the overlap tell you?", "The readings are compatible with a common value.", "The true values are certainly different.", "Both sensors must be broken.", "The uncertainty is exactly zero."],
    ["A ruler is marked in centimeters only. Which report most clearly invents precision for a single visual reading?", "7.836421 cm", "About 8 cm", "Between 7 and 8 cm", "Roughly 7.8 cm"],
    ["The same length is reported as 8.2 ± 0.1 cm and 8.2 ± 0.5 cm. Which reading states lower uncertainty?", "8.2 ± 0.1 cm", "8.2 ± 0.5 cm", "Both have the same uncertainty.", "Neither has units."],
  ],
  "science-kinetics": [
    ["At 10, 20 and 30 seconds, product amounts are 3, 7 and 9 mmol. What is the average formation rate from 10 to 20 s?", "0.4 mmol/s", "0.7 mmol/s", "4 mmol/s", "0.2 mmol/s"],
    ["At the same temperature, powdered solid reacts faster than one large piece of the same mass. What change helps explain this?", "More exposed surface for collisions", "A different atomic mass", "A lower total amount of solid", "A change in the conservation of mass"],
    ["Two trials use the same reactants and amounts. Adding a catalyst changes which feature?", "The activation pathway", "The starting mass", "The identities of the elements", "The balanced atom count"],
  ],
  "science-populations": [
    ["A population starts at 80. There are 12 births and 5 deaths, with no migration. What is the new population?", "87", "97", "73", "92"],
    ["A population grows quickly, then levels off as food becomes limiting. Which model fits that pattern?", "Logistic growth", "Exponential growth", "Steady linear growth", "Exponential decay"],
    ["A town’s bird count rises largely because adults move in from nearby areas. Which term describes this addition?", "Immigration", "Emigration", "Mortality", "Local birth rate"],
  ],
  "science-experimental-design": [
    ["In a tutoring trial, why assign participants randomly to groups?", "To limit initial group differences", "To give each group the same final score", "To ensure everyone benefits equally", "To make follow-up testing optional"],
    ["A scientist measures many leaves from one tree per treatment. Which change gives independent replication at tree level?", "Randomly assign multiple trees per group.", "Measure several branches on the same tree.", "Take readings on several days from each tree.", "Sample additional leaves at several heights."],
    ["An observer expects treated plants to be taller and judges their color by eye. What change reduces observer bias?", "Mask the treatment labels during scoring.", "Use more memorable group names.", "Tell the observer the preferred result.", "Exclude pale plants only from one group."],
  ],
  "science-complex-systems": [
    ["A warming lake loses reflective ice, which increases heat absorption. What kind of feedback is this?", "Positive feedback", "Negative feedback", "An open loop with no effect", "A fixed boundary with no change"],
    ["A thermostat cools a room more when it exceeds the set point. What closed-loop effect should occur?", "The temperature deviation is reduced.", "The deviation always doubles.", "The set point becomes irrelevant.", "The sensor stops providing information."],
    ["A wetland absorbs runoff until it is saturated; after that, runoff rises sharply. Which feature should its model include?", "A storage threshold", "Unlimited linear storage at every water level", "No connection between rain and runoff", "A permanent zero outflow"],
  ],
  "science-model-sensitivity": [
    ["Changing a coefficient by 1% changes output by 8%, with other inputs fixed. What does this indicate near that setting?", "High local sensitivity to that coefficient", "Proof the model is correct", "Zero uncertainty in predictions", "That every input has the same effect"],
    ["Two inputs interact strongly. Which test can expose what one-at-a-time sweeps miss?", "Vary both across a grid of combinations.", "Repeat the baseline without changing either.", "Rename both variables.", "Round every output to an integer."],
    ["Two plausible parameter values reverse the predicted ranking of policies. What should the report highlight?", "The choice depends on an uncertain parameter.", "The original ranking is guaranteed.", "Both policies have exactly the same impact.", "Parameter values do not affect the model."],
  ],
  "science-reproducibility": [
    ["A second team reruns the same analysis but gets a different result. Which record should they compare first?", "Data versions and run settings", "Paper title and publication date", "Figure layouts and caption lengths", "Citation counts and journal issue"],
    ["Which archive best supports someone reproducing a simulation result?", "Code, inputs, environment and seed", "Final chart and a summary of the findings", "Press release and publication history", "Input labels and final output table"],
    ["A published analysis requires an undocumented manual exclusion step. What addition best supports reproduction?", "A clear rule and a record of the exclusions", "Only the final row count", "A screenshot with hidden filters", "A statement that the exclusions were reasonable"],
  ],
  "engineering-tools-and-tasks": [
    ["Which tool helps you measure the straight edge of a book?", "Ruler", "Scissors", "Glue stick", "Paintbrush"],
    ["A paper wheel needs to turn around its center on a card. Which fastener works best?", "A paper fastener with movable legs", "Glue across the whole wheel", "Tape all around its edge", "A wet paintbrush"],
    ["Which tool can hold two sheets together temporarily without making a hole?", "Paper clip", "Hole punch", "Scissors", "Ruler"],
  ],
  "engineering-build-from-pictures": [
    ["A diagram shows a small block on top of two touching blocks. What should you place first?", "The two bottom blocks", "The top block alone in the air", "A fourth block beside the picture", "A block behind the page"],
    ["In the side view a tower is two cubes tall. Which model fits that view?", "Two cubes stacked vertically", "Two cubes side by side only", "One cube alone", "Three cubes stacked vertically"],
    ["A picture shows the wheels outside a cart’s sides. Where should the builder attach them?", "Outside the side panels", "Inside the closed cargo box", "On the roof only", "Loose under the model"],
  ],
  "engineering-stable-structures": [
    ["Two towers are the same height. Which change usually makes one harder to tip?", "Widen its base.", "Put its heaviest block at the top.", "Balance it on one corner.", "Remove one supporting leg."],
    ["A shelf frame twists into a slanted shape. Which addition helps hold its corners in place?", "A diagonal brace", "A label on one post", "A loose string beside the frame", "A thinner coat of paint"],
    ["Which load placement helps a cart stay balanced on a flat surface?", "Low and centered between its wheels", "High above one side", "Beyond one wheel on a long arm", "On the tip of one handle"],
  ],
  "engineering-ordered-instructions": [
    ["A light needs a battery before the switch can be tested. Which step should come first?", "Install the battery correctly.", "Record how bright the switched-on light is.", "Rate the test results.", "Pack up the light."],
    ["A recipe-like build guide says “Attach it.” What edit makes this step reproducible?", "Name both pieces and where they join.", "Add a time estimate for this step.", "Move the instruction to a separate line.", "Put the action word in bold type."],
    ["A manual says “tighten the nut” before putting the bolt through the holes. What correction is needed?", "Insert the bolt before tightening.", "Tighten before lining up the holes.", "Remove the bolt after each turn.", "Hold the nut beside the empty holes."],
  ],
  "engineering-material-choices": [
    ["A rain shelter needs a light covering that sheds water. Which sample should you test first?", "A waterproof sheet", "A paper towel", "Loose cotton wool", "An open mesh"],
    ["A hinge must bend repeatedly without cracking. Which test is most relevant?", "Count bends before a crack forms.", "Weigh samples after a single bend.", "Measure the unbent samples’ length.", "Compare the cost of equal lengths."],
    ["A case should cushion an egg during a fall. Which material property helps most?", "Ability to compress and absorb impact", "A glossy color", "Maximum surface hardness alone", "Being transparent"],
  ],
  "engineering-model-improvement": [
    ["A model boat tips when its cargo is on one side. Which revision directly tests a fix?", "Center the cargo and test again.", "Add cargo to the heavier side.", "Test the boat without its cargo.", "Use a new boat with a new load."],
    ["A revised wing seems better. What comparison tests the improvement fairly?", "Compare wings under identical launches.", "Launch the new wing from a greater height.", "Compare the new wing to a heavier plane.", "Test the wings in different wind conditions."],
    ["A paper plane consistently banks left. Which revision makes it easiest to identify the effect of wing angle?", "Change only that angle and repeat the same launch.", "Change every fold and the throwing speed.", "Use a different paper and room for each throw.", "Stop recording failed flights."],
  ],
  "engineering-constraints": [
    ["A bridge must span 30 cm, cost at most $5, and carry 1 kg. Which design meets all three?", "30 cm, $4, 1.2 kg", "28 cm, $3, 2 kg", "30 cm, $6, 2 kg", "31 cm, $4, 0.8 kg"],
    ["A project brief says the box “must fit through a 70 cm doorway.” What is this statement?", "A size constraint", "A decorative preference", "The prototype itself", "A measurement of success after delivery"],
    ["A team prefers blue but the brief requires a maximum mass of 2 kg. Which design condition must always be checked?", "The mass limit", "Use of blue paint", "A particular team nickname", "The order of the sketches"],
  ],
  "engineering-decomposition": [
    ["A team separates a weather station into sensing, storage and display. What must it specify between these parts?", "How readings are represented and passed", "The color of every screw", "An unrelated fourth subsystem", "Only the name of the whole station"],
    ["A robot misses obstacles. Which isolated test checks its distance sensor?", "Check readings at known distances at rest.", "Run a full course with the motors on.", "Compare wheel speeds near an obstacle.", "Measure braking distance on two surfaces."],
    ["A vending system separates payment, selection, and dispensing. Which handoff belongs between payment and dispensing?", "Confirmation of payment", "The selected item’s name", "The keypad’s input layout", "A record of stock levels"],
  ],
  "engineering-prototype": [
    ["To test whether a handle fits a hand, which early prototype is most useful?", "A full-size foam handle", "A scaled-down clay handle", "A full-size photo of the grip", "A diagram of the grip’s length"],
    ["A cardboard kiosk mock-up helps test screen height. Which property still needs a different prototype?", "Resistance to outdoor rain", "Whether visitors can reach the screen", "Whether the text is at eye level", "Whether the screen blocks the shelf"],
    ["A full-size mock-up is too expensive for early layout tests. Which prototype answers whether controls are reachable?", "A life-size paper control panel", "A reduced drawing of the controls", "A list of all the controls’ names", "A sample of the outer casing"],
  ],
  "engineering-test": [
    ["A filter must process 2 L in under a minute. Which result passes?", "2 L in 52 seconds", "1 L in 52 seconds", "2 L in 65 seconds", "0.5 L in 30 seconds"],
    ["A team tests a cart at loads of 1, 2 and 3 kg. What should stay fixed to compare stopping distance?", "Starting speed and braking procedure", "The stopping distance measured", "The outcome they prefer", "The number of kilograms added"],
    ["A design should open in under 3 seconds for most users. What is the most relevant test?", "Time representative users performing the opening task.", "Ask the designer to estimate without opening it.", "Measure its width only.", "Count how many copies were made."],
  ],
  "engineering-algorithms": [
    ["Start with 2. Repeat “double then add 1” twice. What result do you get?", "11", "9", "10", "12"],
    ["A loop should process entries 0 through 4. Which stopping rule visits all five?", "Start at 0, add 1 while index < 5.", "Start at 0, add 1 while index < 4.", "Start at 1, add 1 while index < 5.", "Start at 0, add 1 while index ≤ 5."],
    ["A search checks each name in a list until it finds a match. When may it correctly report no match?", "After checking every name without a match", "After checking just the first name", "As soon as it sees any different name", "Before reading the list"],
  ],
  "engineering-debugging": [
    ["A gate should open at a count of 10 or more. It stays shut at exactly 10. Which condition fits the requirement?", "count ≥ 10", "count > 10", "count = 9", "count < 10"],
    ["A fault appears only for an empty list. Which test best verifies the repair?", "Test empty and populated lists.", "Test long and short populated lists.", "Test a list containing one zero.", "Test duplicates in a sorted list."],
    ["A temperature converter reports 32°F as 32°C. Which test has a known expected output?", "32°F should produce 0°C.", "32°F should produce 100°C.", "Every input should equal its output.", "Check that the button is blue."],
  ],
  "engineering-tradeoffs": [
    ["Pack A costs $8 and weighs 4 kg. Pack B costs $12 and weighs 2 kg. With a 3 kg limit which is feasible?", "Pack B only", "Pack A only", "Both packs", "Neither pack"],
    ["A thicker panel is stronger but heavier. What information guides the choice?", "Strength requirements and mass limits", "The thickness of the current panel alone", "The number of designs in the comparison", "The order in which the panels were made"],
    ["A design meets its weight goal but misses the required load. Which decision follows from those requirements?", "Revise before accepting the design.", "Accept it based on the weight result.", "Trade the load limit for a lower weight.", "Approve it after repeating the weight test."],
  ],
  "engineering-feedback": [
    ["A tank valve closes when a level sensor detects the target. What is the measured variable?", "Water level", "Valve color", "Tank serial number", "Time on the factory wall"],
    ["A heater oscillates above and below its target after a long sensor delay. What test addresses the cause?", "Reduce sensing delay and compare oscillations.", "Remove all measurements.", "Increase the delay without measuring.", "Set the target label in bold."],
    ["A fan controller responds to a measured temperature above target by slowing the fan, making the room warmer. What is the problem?", "Its response reinforces the error.", "It always removes the error.", "Its sensor measures only color.", "It has no output."],
  ],
  "engineering-complexity": [
    ["Scanning n records once takes about n comparisons. Doubling the records does what to that count?", "Roughly doubles it", "Roughly squares it", "Leaves it constant", "Halves it"],
    ["A routine compares every pair in one list. Which cost model fits for large n?", "Quadratic", "Constant", "Logarithmic", "Linear with exactly one comparison per record"],
    ["Halving a sorted search interval each step allows which growth in comparisons as n increases?", "Logarithmic", "Quadratic", "Cubic", "Exactly n squared"],
  ],
  "engineering-failure-modes": [
    ["A pump can seize while its controller shows “on.” Which measurement detects that failure most directly?", "Measured flow downstream", "The text of the command", "The controller case color", "The planned schedule"],
    ["A valve sticking open could flood a tank. Which mitigation addresses that failure mode?", "An independent high-level cutoff", "A larger label on the open command", "A faster normal start button", "A brighter display of the target"],
    ["A seal leak is hard to detect until fluid reaches electronics. Which added feature improves detection?", "A moisture sensor below the seal", "A second label near the circuit board", "A larger supply tank above the seal", "A stronger enclosure around the board"],
  ],
  "engineering-optimization": [
    ["Designs A, B and C cost $8, $10 and $12 and carry 6, 9 and 11 kg. What is the greatest capacity within $10?", "9 kg", "6 kg", "10 kg", "11 kg"],
    ["Which pair illustrates a dominated design when lower mass and lower cost are both preferred?", "A is heavier and more expensive than B.", "A is lighter but more expensive than B.", "A and B have the same cost but A is lighter, so A is dominated.", "Both improve different goals."],
    ["A team wants the lightest frame with strength at least 15 kN. Which candidate wins?", "4 kg, 16 kN", "3 kg, 13 kN", "5 kg, 17 kN", "6 kg, 20 kN"],
  ],
  "engineering-verification": [
    ["A requirement says an alarm triggers at 80°C or above. Which tests check the boundary most directly?", "79, 80 and 81°C", "Only 100°C", "Three tests at 20°C", "A photo of the alarm"],
    ["A unit test passes for a sensor and a display separately. What verification still matters?", "Check units and timing between the parts.", "Compare the mass of the two housings.", "Repeat each part’s separate test again.", "Check display brightness at two settings."],
    ["A design passes normal operation but the specification requires a safe response to sensor loss. Which test is missing?", "Simulate a sensor loss and observe the response.", "Repeat startup with the sensor working normally.", "Compare two readings with a steady sensor input.", "Check output with a series of valid sensor values."],
  ],
  "engineering-distributed-systems": [
    ["A payment message can be delivered twice. Which design prevents a duplicate charge?", "Reuse the operation ID and apply it only once.", "Give each retry a fresh operation identifier.", "Sort payments by arrival time before processing.", "Delay retries until the next processing window."],
    ["Two replicas accept conflicting writes during a partition. What must the design specify?", "How conflicting updates are reconciled", "The font used for logs", "Only the number of clients", "How to remove all clocks from the network"],
    ["A service acknowledges a write before any durable copy exists. Which event can lose an acknowledged write?", "A process or power failure before persistence", "A later read of an already durable record", "A harmless change of display theme", "An extra successful acknowledgment"],
  ],
  "engineering-reliability-models": [
    ["Two independent components in series each work with probability 0.9. What is system reliability if both must work?", "0.81", "0.99", "0.9", "0.18"],
    ["Two backup pumps share one power supply. What weakens an assumption of independent failures?", "A single power loss can stop both.", "They have different labels.", "The motors turn at different speeds.", "They were bought on different days."],
    ["Two independent parallel units each fail with probability 0.1. If either working unit is enough, what is the system failure probability?", "0.01", "0.1", "0.2", "0.9"],
  ],
  "engineering-resilient-design": [
    ["A site loses one data center. Which design supports continued service most directly?", "Tested failover to an independent location", "A second copy in the same failed rack", "A larger sign on the control room", "A single longer power cable"],
    ["A team claims its backup works because files are copied nightly. What test establishes recoverability?", "Restore a copy and check the service.", "Compare file counts in backup folders.", "Read the last daily completion message.", "Check space remaining on the backup drive."],
    ["A report claims a service is resilient because it has backups. Which timed measure checks recovery against its goal?", "Outage to verified restoration", "Time between scheduled backups", "Time to write a new backup", "Time between recovery drills"],
  ],
  "arts-repeat-shapes": [
    ["A print shows circle, square, circle, square. Which shape comes next?", "Circle", "Square", "Triangle", "Star"],
    ["A border repeats triangle, triangle, circle. Which shape goes in the gap: triangle, ___, circle?", "Triangle", "Square", "Circle", "Diamond"],
    ["A stamp alternates a triangle and a dot. It starts with a triangle. What is the fourth mark?", "A dot", "A triangle", "A square", "A line"],
  ],
  "arts-expressive-lines": [
    ["A drawing uses long smooth curves for a slow breeze. Which line changes its mood to a sudden gust?", "A sharp zigzag", "Another long low curve", "A quiet horizontal line", "A tiny round dot"],
    ["Which mark best suggests a steady horizon in a calm scene?", "An unbroken horizontal line", "A burst of jagged diagonals", "Tangled spirals", "A tight cluster of dashes"],
    ["A dancer freezes in a tall, upright pose. Which simple stroke best echoes its axis?", "A long vertical stroke", "A low zigzag", "A row of dots", "A flat horizontal line"],
  ],
  "arts-patterning": [
    ["A textile repeats circle, circle, triangle. Which is its shortest repeating unit?", "Two circles and one triangle", "One circle and one triangle", "Three circles", "Two triangles"],
    ["A print alternates a dark tile with two light tiles. After dark, light, light, dark, what follows?", "Two light tiles", "Two dark tiles", "One dark then one light", "Three dark tiles"],
    ["A tile sequence goes dark, light, dark, light, dark. Which two tiles extend it?", "Light, dark", "Dark, light", "Light, light", "Dark, dark"],
  ],
  "arts-value-contrast": [
    ["Three gray swatches have lightness values 15, 50 and 90 out of 100. Which pair creates the strongest value contrast?", "15 and 90", "15 and 50", "50 and 90", "50 and 50"],
    ["Which change makes white lettering easier to see on a pale poster?", "Darken the area behind the words.", "Lighten the area around the words.", "Match the letters to the background.", "Brighten the whole page equally."],
    ["A monochrome drawing needs a quiet background. Which pairing gives the least value contrast?", "Two nearby shades of gray", "Black against white", "White against dark navy", "Pale yellow against charcoal"],
  ],
  "arts-picture-depth": [
    ["A drawn tree covers part of a cottage. Which appears closer from that cue?", "The tree", "The cottage", "Neither object exists in the scene.", "The background sky"],
    ["Which pair of changes usually suggests a row of identical posts receding away?", "Shrink distant posts and narrow the gaps.", "Shrink distant posts and widen the gaps.", "Enlarge distant posts and narrow the gaps.", "Enlarge distant posts and widen the gaps."],
    ["Two drawn boats are the same real size. On a flat sea, one appears much smaller and closer to the horizon. How does it read?", "Farther away", "Much closer", "Larger in real life for certain", "Directly above the viewer"],
  ],
  "arts-sketch-feedback": [
    ["A viewer reads a drawn stairway as a flat stripe. Which change addresses this feedback?", "Clarify the steps with changes of edge and value.", "Enlarge the artist’s signature.", "Erase the page number.", "Add a frame without changing the drawing."],
    ["Several viewers look first at the border instead of the face. Which revision is a focused trial?", "Reduce the border’s contrast and compare first looks.", "Change the border, face, scale and lighting all at once.", "Ask viewers to close their eyes.", "Replace the caption only."],
    ["A classmate says a sketched mug looks flat. What revision directly describes its curved form?", "Shade gradually around the mug.", "Draw a thicker border around it.", "Use one even shade on its side.", "Move the mug toward the top edge."],
  ],
  "arts-line-shape": [
    ["Which mark turns one open curved line into a closed shape?", "Connect its two ends.", "Add a dot far away.", "Make the line shorter without closing it.", "Change its color alone."],
    ["A drawing shows three circles joined by a continuous diagonal. What guides the eye between the shapes?", "The connecting line", "The paper thickness", "The signature", "The page number"],
    ["A silhouette has a curved edge all the way around and no corners. Which shape matches best?", "A circle", "A triangle", "A square", "A rectangle"],
  ],
  "arts-color-mixture": [
    ["A painter mixes yellow and blue pigments in a simple classroom palette. Which color family is the usual result?", "Green", "Orange", "Violet", "Pink"],
    ["A blue swatch becomes progressively lighter while staying blue. Which pigment was most likely added?", "White", "Black", "Dark brown", "Deep violet"],
    ["An artist adds black to a blue pigment. Which property generally decreases?", "Value or lightness", "The amount of paint", "The width of the brush", "The number of pigments"],
  ],
  "arts-composition": [
    ["One large dark circle sits among three small pale shapes. Which element is likely to draw attention first?", "The large dark circle", "All pale shapes equally before anything else", "Only the empty margin", "The paper’s reverse side"],
    ["A cropped portrait feels cramped in the direction the subject looks. Which change creates room for that gaze?", "Add empty space in front of the face.", "Move the eyes to the outer edge.", "Fill the viewing direction with dense text.", "Crop still closer on the gaze side."],
    ["A poster has two headlines of equal size competing for attention. What creates clearer hierarchy?", "Give the primary headline greater emphasis.", "Make both headlines brighter by the same amount.", "Duplicate both headlines.", "Add two equally prominent labels."],
  ],
  "arts-critique": [
    ["Which comment ties a mood to a visible feature?", "Tight framing makes the room feel tense.", "The painting has a large central figure.", "The scene feels tense and uncomfortable.", "The work’s price makes it seem important."],
    ["A classmate calls a painting “lonely.” Which follow-up invites an evidence-based critique?", "Which details make it feel lonely?", "When did you last feel that way?", "Would the artist agree with you?", "How much do you like that feeling?"],
    ["Which response is a description a group can check before interpreting a picture?", "Three diagonal bands cross the lower corner.", "The artist certainly felt fear.", "This is objectively the nicest picture.", "Everyone must see it as cheerful."],
  ],
  "arts-perspective": [
    ["In a one-point drawing, pavement edges converge on a dot. What should parallel roof edges running in that same direction do?", "Converge toward the same dot", "Remain vertical on the page", "Meet at the bottom corners", "Bend away from the dot"],
    ["A viewer raises their eye level when redrawing a street. Which reference line moves up the page if the framing is held fixed?", "The horizon line", "The paper’s bottom edge", "Every vertical edge’s direction", "The width of the paper"],
    ["Which lines typically stay vertical in level one-point perspective?", "The vertical edges of a standing box", "All horizontal edges going into depth", "Lines receding toward the vanishing point", "Every diagonal in the picture"],
  ],
  "arts-rhythm": [
    ["A border repeats small circle, large circle, small circle, large circle. What sets its beat?", "Alternation in scale", "A change of material on every mark", "One isolated triangle", "A completely irregular order"],
    ["A row of identical marks grows closer together from left to right. What visual change does that spacing suggest?", "A quickening rhythm", "A steady equal interval", "A complete stop after every mark", "No directional change"],
    ["Four equally spaced drums are drawn, then a blank interval twice as wide. What does that gap introduce?", "A visual pause", "A new material", "A new hue", "Mirror symmetry by itself"],
  ],
  "arts-iteration": [
    ["An artist makes three versions changing only background value. What comparison is most informative?", "How clearly the figure stands out", "How much space the frame takes up", "Which version took longest to paint", "How the pose differs among versions"],
    ["A poster revision draws attention away from its date. What should the artist try next?", "Boost date contrast and retest.", "Emphasize the illustration instead.", "Add more detail behind the date.", "Give every line the same weight."],
    ["An artist wants to isolate the effect of a crop. Which pair of trials does that?", "Two crops of the same photograph", "Two different views of the same place", "One crop printed on two paper types", "One drawing in two color schemes"],
  ],
  "arts-context": [
    ["A mural includes a symbol used by a neighborhood association. Which source best grounds an interpretation?", "Members’ accounts from that period", "A recent catalog of mural paints", "A list of the wall’s dimensions", "A contemporary guide to framing"],
    ["A protest poster moves from a street wall to a museum. Which contextual shift is most relevant?", "Its intended audience and conditions of encounter", "The number of letters in the slogan", "Whether ink is still visible", "The physical dimensions necessarily doubling"],
    ["A memorial incorporates fragments of a former factory. Which knowledge would clarify their role?", "The site’s history and its meaning to residents", "Only the fragments’ current resale price", "The number of gallery ceiling tiles", "The weather at a different museum"],
  ],
  "arts-medium": [
    ["An artist wants repeated identical impressions on paper from one carved surface. Which process fits?", "Relief printmaking", "One-off wet watercolor", "Direct stone carving only", "Hand-building a clay vessel"],
    ["A sculpture must let light pass through colored panels. Which property matters most?", "Translucence or transparency", "Maximum opacity", "Weight alone", "Surface roughness alone"],
    ["Which process builds a solid form by removing material?", "Carving stone", "Layering watercolor washes", "Projecting a video", "Weaving thread"],
  ],
  "arts-visual-analysis": [
    ["A photograph crops a crowd so tightly that no horizon is visible. Which interpretation follows from its formal choices?", "The framing can intensify a sense of enclosure.", "The crowd was definitely indoors.", "No other people attended.", "The image proves the photographer’s age."],
    ["To test an interpretation based on scale, which comparison is most relevant?", "Figure height versus building height", "Figure placement versus viewing angle", "Line direction versus brush movement", "Color temperature versus shadow color"],
    ["A painting repeats the same orange at three corners of a triangular arrangement. Which formal effect should a critic examine?", "How repetition guides movement between the corners", "Whether orange proves the date of the work", "Whether the artist owned exactly three brushes", "The price of the stretcher"],
  ],
  "arts-series": [
    ["Three prints show the same window under changing light. Which fourth print extends the inquiry?", "The window lit from below at night", "An unrelated map in a matching frame", "A duplicate with a different signature", "A shopping list on the same paper"],
    ["An artist wants a series about changing scale. Which parameter should stay recognizable across variations?", "A recurring subject or motif", "Every object’s size", "All spacing and cropping", "The exact viewpoint and size in every work"],
    ["One photo in a series breaks its established viewpoint. What best justifies keeping it?", "It clarifies the series’ central idea.", "It was the most expensive print.", "It was made with a newer camera.", "It fills an empty space in the display."],
  ],
  "arts-portfolio": [
    ["A reviewer asks how a final design evolved. Which portfolio item best answers?", "Annotated trials showing changes and reasons", "A larger copy of the final image alone", "A list of software shortcuts", "The total hours without process work"],
    ["A brief requests three works demonstrating different approaches to space. Which selection fits best?", "Three different treatments of depth", "Three similar crops of a single view", "Three color studies of a flat motif", "Three versions with identical layouts"],
    ["Which caption best helps a reviewer understand a revision?", "“I widened the margin so the date stands out.”", "“I completed the layout on Tuesday morning.”", "“This is the version selected for the show.”", "“The original layout had three blue shapes.”"],
  ],
  "arts-interactive-systems": [
    ["In an installation, hand height controls pitch. What changes when a visitor raises a hand?", "The sound’s pitch", "The wall height", "The number of visitors", "The recording’s sample rate by necessity"],
    ["A visitor cannot tell whether the piece sensed their movement. Which revision improves feedback?", "Give a visible cue as each movement occurs.", "Show a summary at the end of the day.", "Play the same sequence at fixed intervals.", "Make the title larger near the entrance."],
    ["In a light artwork, a sensor reads footsteps and lamps brighten. Which element is the output?", "Lamp brightness", "Footstep location", "The floor sensor reading", "The distance to the entrance"],
  ],
  "arts-research-practice": [
    ["A designer tests two typefaces for reading speed. What should be matched?", "Passage, size and viewing distance", "Typeface, timing and reader results", "Font name, size and average speed", "Reading time and number of errors"],
    ["Interviewees say a gallery label is confusing. What next step tests a design revision?", "Test understanding with both versions.", "Count the words in the new version.", "Ask the designer which version looks best.", "Measure the width of the new label."],
    ["A designer logs failed material trials as well as successful ones. What does this add?", "Evidence linking conditions to results", "A prediction of performance in every climate", "A replacement for noting which materials were used", "A count of visitors who liked the finished design"],
  ],
  "arts-exhibition-evaluation": [
    ["An exhibit aims to encourage discussion. Which observation most directly addresses that goal?", "Frequency and topics of conversations", "Average time spent near the entrance", "Number of works shown in each space", "Number of visitors who walk in groups"],
    ["Visitors stay longer after a redesign, but seating also changed. How should the evaluation handle this?", "Test whether seating accounts for longer visits.", "Attribute the extra time to the redesigned art.", "Treat time seated as proof of higher interest.", "Compare total time without recording seat use."],
    ["An audio exhibit aims to be accessible to visitors who cannot hear the track. Which evaluation fits?", "Test understanding with a transcript.", "Measure the volume at each station.", "Count how often visitors play the audio.", "Compare the lengths of the recorded clips."],
  ],
};
