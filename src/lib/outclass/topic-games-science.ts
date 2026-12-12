import type { TopicMissions } from "./topic-games";

export const scienceMissions: TopicMissions = {
  "science-observations": {
    title: "Decode the tabletop replay",
    rounds: [
      [
        "Pause a video of a disk sliding across a game board. Which caption could you check from one clear still frame?",
        "The disk overlaps a line.", "The disk bounced twice.", "The disk slid to the left.", "The disk spun as it slid.",
        "One frame shows the disk’s position relative to the line. To see motion, compare positions or markings across several frames.",
      ],
      [
        "A replay shows a red disk touch a blue disk and then turn left. Which note adds an inference about the turn?",
        "The bump made red turn.", "The disks touched first.", "Red changed direction.", "Red veered to the left.",
        "The replay shows the order of events. Saying the bump caused the turn adds an explanation that you could test with another run.",
      ],
      [
        "A disk sits at mark 2 in one frame and mark 8 two seconds later. The middle frames are missing. Which claim survives the glitch?",
        "It finished six marks ahead.", "It moved at a steady pace.", "It paused near the middle.", "It reached mark 5 at 1 second.",
        "Subtract the starting mark from the ending mark to get a change of six. Many paths and speeds could connect those same two frames.",
      ],
    ],
    retries: [
      [
        "A scoreboard camera captured just one sharp photo of a spinning wheel. What can the judge check in that photo?",
        "The pointer lines up with red.", "The pointer passed green twice.", "The wheel slowed near blue.", "The wheel turned to the right.",
        "The photo captures the pointer and the colored sections together. Direction, speed changes and counts of turns all require a record over time.",
      ],
      [
        "A video shows a game token stop at a wrinkle in the mat. Which note belongs under possible explanations?",
        "The fold stopped the token.", "The token reached a fold.", "The token came to a full stop.", "The mat had a raised line.",
        "You can see where the token stops. To check whether the wrinkle caused the stop, compare similar slides on the same mat smoothed flat.",
      ],
      [
        "Two frames of a game replay show an elevator at floor 3 and then at floor 11 four seconds later. What can you report from those frames?",
        "It finished eight floors higher.", "It climbed at a constant speed.", "It stopped briefly on floor 6.", "It passed floor 7 after 2 seconds.",
        "The floor number rose by eight. That gives an average of two floors per second, but the photos leave the timing of each floor unknown.",
      ],
    ],
  },
  "science-controlled-test": {
    title: "Tune the paper gliders",
    rounds: [
      [
        "Does wing width change how long a paper glider stays in the air? Choose the result to record after each flight.",
        "Seconds in flight", "Width of each wing", "Distance traveled", "Height at release",
        "The question asks about time in the air. Measure it from release to landing and pair that time with the wing width you tested.",
      ],
      [
        "Test how wing shape affects flight. Your first glider has round wings, thin paper and a 2 m release height. Which flight makes a fair comparison?",
        "Pointed wings, thin paper, 2 m", "Pointed wings, thick paper, 2 m", "Round wings, thin paper, 1 m", "Round wings, thick paper, 2 m",
        "Change the wing shape while keeping the paper and starting height fixed. Either of those other changes could affect flight time too.",
      ],
      [
        "Short gliders flew with a fan off. Long gliders flew with it on. Which two extra flights let you compare lengths at both fan settings?",
        "Short with fan on, long with fan off", "Short with fan off, long with fan on", "Short with fan on, short with fan off", "Long with fan off, long with fan on",
        "Make a row for each fan setting and a column for each length. Fill the two empty boxes so each row has both lengths to compare.",
      ],
    ],
    retries: [
      [
        "Your team tries different blade lengths on a paper spinner to see how many rotations it makes before landing. Which measurement is the outcome?",
        "Number of turns", "Length of blades", "Time in the air", "Height of drop",
        "Count rotations as the spinner falls. The blade length is the factor you change, and the turn count tells you how the spinner responds.",
      ],
      [
        "Does a paper spinner’s blade count affect its fall time? The first has 3 blades, a mass of 6 g and a drop height of 2 m. Pick a comparison.",
        "4 blades, 6 g, 2 m", "3 blades, 5 g, 2 m", "4 blades, 6 g, 1 m", "3 blades, 6 g, 1 m",
        "Use a different blade count with the same total mass and starting height. Now you can compare fall times with those two conditions held steady.",
      ],
      [
        "You dropped a wide spinner from 1 m and a narrow spinner from 2 m. Which two extra drops let you compare widths at each height?",
        "Wide from 2 m, narrow from 1 m", "Wide from 1 m, narrow from 2 m", "Wide from 1 m, wide from 2 m", "Narrow from 2 m, narrow from 1 m",
        "At 1 m you still need a narrow spinner. At 2 m you still need a wide one. Each height will then have its own comparison of widths.",
      ],
    ],
  },
  "science-matter": {
    title: "Animate a drop of water",
    rounds: [
      [
        "Zoom in on a solid ice crystal in your animation. How should you animate the water molecules while the crystal stays frozen?",
        "Vibrating around fixed spots", "Sliding past nearby molecules", "Flying across large gaps", "Resting completely still",
        "Give each molecule a spot in the crystal pattern. It can vibrate around that spot while the whole pattern keeps its shape.",
      ],
      [
        "A drop of liquid water spreads into a puddle. Which animation shows how its molecules make that possible?",
        "Close neighbors slide past one another.", "Close neighbors stay locked in rows.", "Distant neighbors fly across wide gaps.", "Fixed neighbors grow wider and flatter.",
        "Liquid molecules stay close while trading neighbors. The collection can spread and change shape even though each molecule keeps its size.",
      ],
      [
        "Your closed scene has 30 dots for water molecules, all in a puddle. Eight evaporate and then three of those condense back into the puddle. Pick the ending frame.",
        "25 in liquid, 5 in vapor", "22 in liquid, 8 in vapor", "19 in liquid, 11 in vapor", "27 in liquid, 3 in vapor",
        "Evaporation moves eight dots out of the puddle. Condensation returns three, leaving five in the air. The two groups still add up to 30.",
      ],
    ],
    retries: [
      [
        "Your animation shows a snowflake staying solid while it drifts down. Zoom in on a tiny section. How do its molecules move relative to the crystal?",
        "They jiggle in place.", "They flow past each other.", "They scatter far apart.", "They stop moving.",
        "The whole snowflake can drift while its molecules vibrate around positions in a crystal. Track the molecules relative to that moving pattern.",
      ],
      [
        "You pour water from a glass into a bowl. Which particle model explains how the water takes the shape of its new container?",
        "Nearby dots exchange neighbors.", "Nearby dots stay in fixed rows.", "Distant dots fill the whole room.", "Nearby dots bend into curves.",
        "A liquid flows because particles can move around each other while staying close together. That lets the surface and outline change.",
      ],
      [
        "In a closed animation, 24 water molecules start as vapor. Ten condense onto glass and four of those evaporate again. How should the dots end up?",
        "6 on glass, 18 in vapor", "10 on glass, 14 in vapor", "14 on glass, 10 in vapor", "4 on glass, 20 in vapor",
        "Ten dots move onto the glass and four leave it, so six remain there. Subtract six from the 24 total dots to find 18 still in the vapor.",
      ],
    ],
  },
  "science-evidence": {
    title: "Judge the bounce contest",
    rounds: [
      [
        "A coach says the red ball bounces higher than the gold ball after the same drop. Which pair of readings directly checks that claim?",
        "Both first bounce heights", "Both starting drop heights", "Both times in the air", "Both distances rolled",
        "Measure the highest point each ball reaches on its first rebound. Equal starting heights make the contest fair, and the rebound heights decide it.",
      ],
      [
        "In matched drops, a ball bounced 32, 36 and 34 cm on wood and 27, 35 and 31 cm on cork. Which claim fits all six results?",
        "Wood had the higher average.", "Cork had the highest bounce.", "Wood had the lowest bounce.", "Cork had the smaller spread.",
        "The averages are 34 cm on wood and 31 cm on cork. Wood spans 32 to 36 cm, while cork spans 27 to 35 cm, so the two sets overlap.",
      ],
      [
        "A team claims a striped ball rebounds at least 5 cm higher than a plain ball on each tested floor. Which matched pair challenges the claim?",
        "Striped 42 cm, plain 39 cm", "Striped 46 cm, plain 40 cm", "Striped 44 cm, plain 39 cm", "Striped 47 cm, plain 38 cm",
        "Subtract the plain ball’s height from the striped ball’s height in each pair. A 3 cm win falls short of the claimed minimum, even though striped still wins.",
      ],
    ],
    retries: [
      [
        "A player claims the silver toy car coasts farther than the purple car after equal starts. Which measurements directly test the claim?",
        "Both distances to a stop", "Both speeds at the start", "Both times spent rolling", "Both lengths of the cars",
        "Mark each stopping point and measure from the same starting line. A car can roll for longer at a lower speed and still cover less ground.",
      ],
      [
        "In matched runs a car coasted 41, 43 and 45 cm on felt and 39, 40 and 47 cm on paper. Which claim fits the record?",
        "Felt had the higher average.", "Paper had the higher minimum.", "Felt had the longest run.", "Paper had the smaller spread.",
        "The felt runs average 43 cm. The paper runs average 42 cm even with a 47 cm run. A single record can belong to the surface with the lower average.",
      ],
      [
        "A player claims wide wheels cut a toy car’s stopping distance by at least 4 cm on each track. Which result challenges that claim?",
        "Narrow 31 cm, wide 29 cm", "Narrow 35 cm, wide 31 cm", "Narrow 36 cm, wide 30 cm", "Narrow 34 cm, wide 29 cm",
        "The wide wheels save 31 minus 29, or 2 cm. That falls short of the claimed 4 cm. A saving of exactly 4 cm would still meet the claim.",
      ],
    ],
  },
  "engineering-constraints": {
    title: "Build a pop-up arcade",
    rounds: [
      [
        "Your arcade team dreams of six games, neon signs and a prize wall. The hall gives you 40 minutes to set up. Which part of the brief sets a firm limit?",
        "Setup time", "Game count", "Sign style", "Prize space",
        "The hall sets the time available for setup. The team can trade one of its design wishes for a faster setup if the plan runs long.",
      ],
      [
        "Build a tabletop maze that fits a 70 cm shelf, uses at most 24 tiles and has at least 5 turns. Which plan meets the brief?",
        "68 cm, 24 tiles, 5 turns", "71 cm, 21 tiles, 7 turns", "65 cm, 25 tiles, 6 turns", "70 cm, 22 tiles, 4 turns",
        "Check width, then tile count, then turns. The 68 cm plan fits and lands exactly on both the tile limit and the minimum number of turns.",
      ],
      [
        "Your arcade has 50 credits and 11 game slots. A required sign costs 8 credits. Each game costs 7 credits and needs 2 slots. How many games can you host at most?",
        "5 games", "6 games", "4 games", "7 games",
        "After the sign, 42 credits could buy six games. Six need 12 slots. Five use 10 slots and cost 35 credits, so both limits hold.",
      ],
    ],
    retries: [
      [
        "You want a carnival stall with spinning stars, a big scoreboard and four lanes. The fair provides exactly 12 panels with no extras. What sets a hard limit?",
        "Panel supply", "Lane count", "Star motion", "Scoreboard size",
        "The fair supplies the building material. If the design calls for 13 panels, one of the design wishes must change to fit the supply.",
      ],
      [
        "A carnival counter can be up to 85 cm wide, cost at most 36 credits and hold at least 8 prizes. Which plan works?",
        "82 cm, 35 credits, 8 prizes", "85 cm, 37 credits, 9 prizes", "86 cm, 34 credits, 8 prizes", "84 cm, 36 credits, 7 prizes",
        "The 82 cm counter leaves 3 cm of space and one credit unused. It also holds the required eight prizes. Each other plan misses one limit.",
      ],
      [
        "A carnival booth has 45 credits. You must buy a counter for 9 credits. Each prize shelf costs 8 credits and uses 3 brackets. You have 16 brackets. How many shelves can you add at most?",
        "4 shelves", "5 shelves", "3 shelves", "6 shelves",
        "Sixteen brackets are enough for five shelves, but the remaining 36 credits can buy only four. Four shelves need 12 brackets and cost 32 credits.",
      ],
    ],
  },
  "engineering-decomposition": {
    title: "Run the sticker studio",
    rounds: [
      [
        "A sticker studio turns a sketch into a printed sticker with a border. Which job belongs to the cropping tool?",
        "Trim the blank edges", "Capture the sketch", "Draw the outer frame", "Print the final sheet",
        "Cropping sets the edges of the picture by removing unwanted space. A separate tool can then draw the border around the cropped image.",
      ],
      [
        "The studio crops a sketch before adding a border. The border tool already knows the frame style. What should the crop tool send it to make the framed picture?",
        "The trimmed image", "The uncut sketch", "The frame color", "The printer settings",
        "Trace what the next tool needs. It has a border style and needs the actual picture at its new size to place that border correctly.",
      ],
      [
        "A sticker comes out blank. The saved picture looks right. The layout tool sends a page to the printer. How can you test the layout tool by itself?",
        "Preview a page using a known image.", "Print a sample page from another app.", "Scan a new sketch and check the file.", "Run a sketch through the studio.",
        "Give the layout tool a picture you trust and inspect the page it produces before printing. This isolates what happens between those two points.",
      ],
    ],
    retries: [
      [
        "A postcard app records a message, turns speech into text, formats the words and sends the card. Which job belongs to the speech recognition step?",
        "Write down spoken words", "Store the voice recording", "Choose the type size", "Deliver the finished card",
        "Speech recognition takes recorded sounds and produces words. The formatting tool can then arrange those words on the card.",
      ],
      [
        "A postcard app checks spelling before it arranges a message on the page. The layout tool already has the page template. What must the spelling tool pass along?",
        "The corrected message", "The original recording", "The list of font sizes", "The number of changes",
        "The layout tool needs the words it will place on the card. A count of corrections tells it how much changed but leaves the words missing.",
      ],
      [
        "A postcard app translates text, adds a caption to an image and sends it. Cards arrive with missing words. How can you test the caption step on its own?",
        "Supply known text and inspect the image.", "Translate a sentence and read the result.", "Deliver a finished card to a test inbox.", "Run a new message through the whole app.",
        "Start just before the caption step with text you know. Checking the image directly afterward lets you spot a missing word before delivery.",
      ],
    ],
  },
  "engineering-prototype": {
    title: "Mock up a puzzle box",
    rounds: [
      [
        "Will a chunky puzzle piece pass through a return slot when tilted? You have the real piece and ten minutes. What should you make first?",
        "A slot in scrap card", "A sketch of the box", "A clay copy of the piece", "A paper slot outline",
        "A real opening lets you try several angles with the actual piece. One piece of scrap card models the part of the box that matters for this question.",
      ],
      [
        "Your cardboard puzzle tray has full-size pockets. The final tray will use felt in the same layout. Which question can the cardboard model answer most directly?",
        "Will each tile fit its pocket?", "Will the felt show wear soon?", "Will the pockets feel soft?", "Will the felt keep tiles still?",
        "The model copies the pocket dimensions, so you can try fitting pieces. Wear, feel and grip depend on the material you choose for the final tray.",
      ],
      [
        "Players mix up two symbols on a puzzle box. You want to test larger symbols before ordering new boxes. Which pair of cheap mock-ups isolates symbol size?",
        "Same lid, small and large icons", "Same icons, light and dark lids", "Small blue and large red icons", "Small stars and large circles",
        "Print two copies of the same lid and change just the size of each symbol. Keeping color and shape fixed helps you trace any change in mix-ups to size.",
      ],
    ],
    retries: [
      [
        "A game needs a rack that hides cards from the player opposite you. Which quick model lets two seated players check the sight lines with real cards?",
        "A folded paper rack", "A top-view sketch", "A scale table model", "A flat rack outline",
        "Stand real cards in the folded rack and look from both seats. The model puts the cards at a height and angle the players can actually check.",
      ],
      [
        "A foam model of a game case matches the size and shape of the planned wooden case. Which question about the finished wooden case can the foam model answer most directly?",
        "Will it fit on the game shelf?", "Will the wood resist scratches?", "Will it weigh less than a book?", "Will its finish feel smooth?",
        "The model and final case share their outer dimensions. Try the foam case on the shelf. Weight and surface properties depend on the final materials.",
      ],
      [
        "Players tap the wrong button on a game menu. You want to test wider gaps between buttons with two paper screens. Which pair isolates spacing?",
        "Same buttons, two gap sizes", "Same gaps, two button sizes", "New colors and wider gaps", "Larger labels and wider gaps",
        "Use identical buttons and labels on both sheets. Changing just the gaps lets you compare how often players point to the wrong button.",
      ],
    ],
  },
  "engineering-test": {
    title: "Fix the tile sorter",
    rounds: [
      [
        "Your tile sorter earns a badge by sorting at least 18 of 20 tiles correctly in under 30 seconds. Which run earns the badge?",
        "18 correct in 29 seconds", "19 correct in 30 seconds", "17 correct in 26 seconds", "20 correct in 31 seconds",
        "Eighteen correct meets the accuracy target. The time must be strictly below 30 seconds, so even a run of exactly 30 seconds misses the badge.",
      ],
      [
        "Small tiles pass through a sorter’s gap. Large tiles should roll past, but some fall through too. Which change to the sorter should you test first?",
        "Narrow the gap slightly.", "Widen the gap slightly.", "Lengthen the exit track.", "Shorten the exit track.",
        "A narrower gap could keep the large tiles out. Run both sizes again to check that small tiles still pass and large tiles roll by.",
      ],
      [
        "Tile sorters need 19 or more correct in each run. Oak scores 20, 18, 20. Ash scores 19, 19, 19. Elm scores 18, 20, 19. Which decision follows?",
        "Approve Ash alone.", "Approve Oak alone.", "Approve Oak and Ash.", "Approve Ash and Elm.",
        "Look at the lowest score for each version. Oak and Elm each dipped to 18. Ash stayed at 19 even though Oak had a higher total.",
      ],
    ],
    retries: [
      [
        "A card dealer must deal 24 cards in at most 15 seconds with fewer than 2 errors. Which trial passes both checks?",
        "15 seconds, 1 error", "14 seconds, 2 errors", "16 seconds, 1 error", "13 seconds, 3 errors",
        "Exactly 15 seconds is allowed. Fewer than two errors means zero or one, so the 15-second trial with one error passes.",
      ],
      [
        "A card dealer should release one card at a time. In slow motion, two stacked cards fit through its exit together. Which change best targets that problem?",
        "Reduce the exit height.", "Increase the exit height.", "Raise the output tray.", "Lower the output tray.",
        "Try a height that lets one card through while blocking a pair. Retest with the same deck and count both double feeds and jams.",
      ],
      [
        "A card dealer must make at most 2 errors per run. Red makes 0, 3, 1 errors. Blue makes 2, 2, 1. Gold makes 1, 1, 3. Which versions qualify?",
        "Blue alone", "Red alone", "Red and Blue", "Blue and Gold",
        "Check each version’s highest error count. Blue peaks at two, while both Red and Gold reach three. A low total cannot cancel a run above the limit.",
      ],
    ],
  },
  "science-density": {
    title: "Solve the lost label puzzle",
    rounds: [
      [
        "The labels fell off four blocks. They each have a volume of 6 cm³. Which block has the greatest density?",
        "The 30 g block", "The 24 g block", "The 18 g block", "The 12 g block",
        "Density is mass per unit of volume. Each block fills the same space, so the block with the most mass packs the most grams into each cubic centimeter.",
      ],
      [
        "One label reads 4 g/cm³. Which block belongs with it?",
        "36 g in 9 cm³", "32 g in 4 cm³", "28 g in 8 cm³", "40 g in 5 cm³",
        "Divide each mass by its volume. The 36 g block holds 36 ÷ 9 = 4 grams per cubic centimeter.",
      ],
      [
        "A sample of uniform tile material has mass 54 g and volume 18 cm³. A second piece of the same material has volume 11 cm³. Which mass should be on its label?",
        "33 g", "47 g", "22 g", "27 g",
        "The sample has a density of 54 ÷ 18 = 3 g/cm³. Each cubic centimeter of the new piece contributes 3 g, giving 3 × 11 = 33 g.",
      ],
    ],
    retries: [
      [
        "Four beads have the same mass of 15 g. Which bead has the highest density?",
        "The 3 cm³ bead", "The 5 cm³ bead", "The 6 cm³ bead", "The 9 cm³ bead",
        "All four pack in 15 g. The smallest volume has the most mass in each cubic centimeter. For the 3 cm³ bead that is 5 g/cm³.",
      ],
      [
        "A display case needs a sample with a density of 2.5 g/cm³. Which measurement fits?",
        "30 g in 12 cm³", "25 g in 15 cm³", "20 g in 10 cm³", "35 g in 14.5 cm³",
        "Divide grams by cubic centimeters. For the sample of 30 g, dividing by 12 gives 2.5 grams per cubic centimeter.",
      ],
      [
        "One solid model has a mass of 56 g and a volume of 8 cm³. Another made of the same uniform material weighs 91 g. What is its volume?",
        "13 cm³", "17 cm³", "11 cm³", "15 cm³",
        "The material has 56 ÷ 8 = 7 g in each cubic centimeter. Divide 91 g by 7 g/cm³ to find a volume of 13 cm³.",
      ],
    ],
  },
  "engineering-loops": {
    title: "Program a parade float",
    rounds: [
      [
        "The float starts with 2 stars lit. Each pass through a loop lights 3 more stars. How many stars are lit after 4 passes?",
        "14", "12", "18", "10",
        "Keep the initial 2 and add 3 four times. The display goes through 5, 8, 11 and 14 stars.",
      ],
      [
        "Start a counter at 1. While the counter is less than 8, flash a lamp once and then add 2 to the counter. How many flashes will you see?",
        "4", "3", "5", "7",
        "The counter reads 1, 3, 5 and 7 when the lamp flashes. After that it reads 9, so the next check ends the loop.",
      ],
      [
        "The float starts with 10 lights on. While at least 3 are on, switch off 3 and ring once. What happens by the time the loop stops?",
        "3 rings and 1 light on", "3 rings and 0 lights on", "4 rings and 1 light on", "2 rings and 4 lights on",
        "After each ring the number lit falls from 10 to 7 to 4 to 1. The last light remains on because the next pass would need at least 3.",
      ],
    ],
    retries: [
      [
        "An animation starts with its sprite at column 5. Each repeat moves it 4 columns to the right. Which column does it reach after 3 repeats?",
        "17", "12", "20", "16",
        "Start at 5 and follow the position after each move. The sprite reaches 9, then 13, then 17.",
      ],
      [
        "A drum sequencer starts on beat 2. While the beat number is at most 14, play once and then advance by 3. How many times does it play?",
        "5", "4", "6", "7",
        "It plays on beats 2, 5, 8, 11 and 14. The words “at most” include the last beat, 14. The next beat, 17, is outside the loop.",
      ],
      [
        "A printer has 22 labels left. While it has at least 5, it prints one group of 5. How many groups print and how many labels remain?",
        "4 groups with 2 left", "4 groups with 3 left", "3 groups with 7 left", "5 groups with 2 left",
        "After each group the count drops to 17, 12, 7 and 2. Seven allows another pass, but two is too few for the next group.",
      ],
    ],
  },
  "engineering-binary": {
    title: "Light the signal tower",
    rounds: [
      [
        "A row of lamps is worth 8, 4, 2 and 1 from left to right. A 1 means lit, a 0 means dark. What number does 1011 show?",
        "11", "13", "10", "7",
        "The lit places are worth 8, 2 and 1. Add those weights to read 11. The dark 4 contributes nothing.",
      ],
      [
        "The tower needs to signal 13. Its lamps have values 8, 4, 2 and 1. Choose the pattern with 1 for each lit lamp.",
        "1101", "1011", "1110", "1001",
        "Use 8 and 4 to reach 12. Skip the 2 and add 1. Reading left to right gives 1101.",
      ],
      [
        "The lamps read 0111 with place values 8, 4, 2 and 1. Add one to the displayed number. How many lamps change state?",
        "4", "1", "2", "3",
        "The value rises from 7 to 8. The pattern becomes 1000 as the carry passes through three ones. All four lamps switch.",
      ],
    ],
    retries: [
      [
        "A robot reads five bits with weights 16, 8, 4, 2 and 1. What number is stored by 10110?",
        "22", "26", "19", "14",
        "Add the weights under the ones. The 16, 4 and 2 places are active, giving 22.",
      ],
      [
        "Encode 25 using five bits with place values 16, 8, 4, 2 and 1 from left to right. Which code fits?",
        "11001", "10011", "10101", "11010",
        "After 16 and 8, you need 1 more. The 4 and 2 places stay zero, making 11001.",
      ],
      [
        "An unsigned four-bit display reads 1011. How many bits change when you add one to that number?",
        "3", "1", "2", "4",
        "The display changes from 1011 to 1100. The last two ones become zeros, and the next zero becomes a one. The leading bit stays put.",
      ],
    ],
  },
};
