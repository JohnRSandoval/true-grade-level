import type { TopicMissions } from "./topic-games";

export const artsMissions: TopicMissions = {
  "arts-line-shape": {
    title: "Stage a shadow show",
    rounds: [
      [
        "Cut a kite for a shadow show. Its body needs four straight edges. Its tail must curve without closing into a loop. Which design fits?",
        "A diamond with an S-shaped tail", "A triangle with an S-shaped tail", "A diamond with an O-shaped tail", "A triangle with an O-shaped tail",
        "Trace the diamond to count four edges. Now follow the S. Its two ends stay apart, so the tail curls without forming another closed shape.",
      ],
      [
        "Make a shadow house from a square wall and a triangular roof. The whole base of the triangle lines up exactly with the top of the square. How many straight edges outline the house?",
        "5 edges", "4 edges", "6 edges", "7 edges",
        "Walk around the outside of the shadow. You pass the bottom, two walls and two roof slopes. The shared line sits inside the house and disappears from the outline.",
      ],
      [
        "Your paper dragon needs a bright triangular eye surrounded by dark paper. Light passes only through openings. Which edit makes the eye show up in the shadow?",
        "Cut a triangle inside the head.", "Cut a triangle out of the jawline.", "Glue a triangle onto the head.", "Trace a triangle on the forehead.",
        "The hole lets light through. Leaving paper on every side keeps the eye separate from the bright space around the dragon. Artists can use empty space to draw a shape.",
      ],
    ],
    retries: [
      [
        "Design a shadow rocket with three straight edges around its nose cone. Its smoke trail should turn sharply several times. Which pieces do you need?",
        "A triangle and a zigzag line", "A diamond and a zigzag line", "A triangle and a curling line", "A diamond and a curling line",
        "A triangle gives the nose three sides. A zigzag changes direction at corners, which gives the trail sharp turns instead of smooth bends.",
      ],
      [
        "Join two identical equilateral triangles along one full edge to make a paper jewel. One tip points up and the other down. How many straight edges outline the jewel’s shadow?",
        "4 edges", "3 edges", "5 edges", "6 edges",
        "Each triangle contributes two outside edges. Their shared edge is hidden inside the shadow, leaving a four-sided diamond.",
      ],
      [
        "The top of a paper owl’s head is flat. You want a bright pointed notch between its ears that opens into the sky. Only cuts let light through. Which edit works?",
        "Cut a V into the upper edge.", "Cut a V into the lower edge.", "Cut a triangle inside the head.", "Draw a V across the forehead.",
        "Cutting down from the top lets the bright sky reach between the ears. A hole inside the head would leave a dark strip between the sky and the opening.",
      ],
    ],
  },
  "arts-color-mixture": {
    title: "Paint a glowing reef",
    rounds: [
      [
        "Your reef palette labels each swatch by hue and value, from 1 for dark to 9 for light. The coral is orange 5. Which swatch changes its hue while keeping its value?",
        "Violet 5", "Violet 7", "Orange 3", "Orange 7",
        "Hue names the color family. Value tells how light or dark it is. Switching from orange to violet changes the family, while the matching 5 keeps the same lightness.",
      ],
      [
        "Your orange fish paint uses 3 drops of red and 5 of yellow. Each step toward red swaps one yellow drop for a red one. Which batch is one step redder?",
        "4 red and 4 yellow", "5 red and 3 yellow", "2 red and 6 yellow", "1 red and 7 yellow",
        "Trade away one of the five yellow drops and take one more red. That gives four of each. The batch still has eight drops, but the share of red has grown.",
      ],
      [
        "A purple reef shadow starts at value 3. In your test mixes, each blue drop shifts the hue one step bluer. Each white drop raises the value by one. Which additions make it one step bluer at value 5?",
        "1 blue and 2 white", "2 blue and 1 white", "1 blue and 3 white", "2 blue and 2 white",
        "Track the two changes separately. The hue needs one blue step. Value must rise from 3 to 5, so this test recipe needs two drops of white.",
      ],
    ],
    retries: [
      [
        "A sea turtle’s shell is green 7 on a chart running from 1 for dark to 9 for light. Keep the hue and make the shell two value steps darker. Which swatch fits?",
        "Green 5", "Green 9", "Yellow 5", "Yellow 9",
        "Hold the color family at green. A darker value has a smaller number on this chart, so move from 7 through 6 to 5.",
      ],
      [
        "Your violet jellyfish mix has 4 drops of red and 6 of blue. For each step toward blue, replace one red drop with one blue drop. Which mix is two steps bluer?",
        "2 red and 8 blue", "3 red and 7 blue", "6 red and 4 blue", "5 red and 5 blue",
        "Two swaps take red from 4 drops to 2 and blue from 6 to 8. The total stays at ten drops while blue takes a larger share of the mix.",
      ],
      [
        "A green kelp stripe starts at value 7. In your test mixes, each yellow drop shifts the hue one step yellower. Each black drop lowers value by one. Which additions make it two steps yellower at value 6?",
        "2 yellow and 1 black", "1 yellow and 2 black", "2 yellow and 2 black", "1 yellow and 3 black",
        "Two yellow drops give the requested hue shift. Value only needs to fall from 7 to 6, so one black drop completes this recipe.",
      ],
    ],
  },
  "arts-composition": {
    title: "Direct a race comic",
    rounds: [
      [
        "A row of cyclists in matching jerseys all face right. Make one rider stand out by changing direction alone. What do you draw?",
        "Turn one rider to the left.", "Lift one rider up a row.", "Turn every rider to the left.", "Give one rider a striped shirt.",
        "A row of riders facing the same way creates a pattern. Reversing a single rider breaks that pattern and gives the eye a place to stop.",
      ],
      [
        "In a square race panel, a rider at the top left looks straight across the page. Dust rises along the right edge. Where can you draw a flying cap so both paths meet at it?",
        "Top right corner", "Top left corner", "Bottom left corner", "Bottom right corner",
        "Trace the gaze across the top and the dust trail up the right side. They meet at the top right. A gaze can guide the eye even without a drawn line.",
      ],
      [
        "Readers notice the only bright object first, then follow a painted arrow. You want them to spot a lost wheel first and a toolbox second. How should you stage the panel?",
        "Bright wheel, arrow toward the toolbox", "Bright toolbox, arrow toward the wheel", "Bright wheel, arrow toward the finish", "Bright finish, arrow toward the toolbox",
        "Brightness gives the wheel the first look. The arrow then carries the eye to the toolbox, setting up the repair in the next panel.",
      ],
    ],
    retries: [
      [
        "Nine identical racing boats sit in an evenly spaced row. Make the middle boat stand out through spacing alone. Which edit works?",
        "Widen both gaps beside that boat.", "Widen every gap in the row.", "Turn the middle boat toward shore.", "Enlarge the sail on the middle boat.",
        "Extra space on either side separates one boat from the repeated pattern. Increasing every gap equally would keep the spacing uniform.",
      ],
      [
        "In a relay comic, a runner at the bottom right looks straight across the page. A row of pennants leads down the left edge. Which corner puts the dropped baton where those cues meet?",
        "Bottom left corner", "Bottom right corner", "Top right corner", "Top left corner",
        "The bottom edge carries the runner’s gaze. The pennants bring the eye down the left side. Their common corner is the bottom left.",
      ],
      [
        "In your finish scene, viewers notice the largest figure first and then follow that figure’s gaze. Show them the coach first and the runner second. Which layout works?",
        "Large coach looking at the runner", "Large runner looking at the coach", "Large coach looking at the referee", "Large referee looking at the runner",
        "Scale brings the coach forward in the reading order. Pointing the coach’s gaze toward the runner gives the viewer a clear second stop.",
      ],
    ],
  },
  "arts-critique": {
    title: "Curate a midnight gallery",
    rounds: [
      [
        "Write a label for a night train photo. Which line records a detail a viewer could check in the print without guessing anyone’s story?",
        "Two suitcases sit under a bench.", "Two travelers missed a train.", "Two bags belong to a tired family.", "Two friends are waiting to leave.",
        "A viewer can count the bags and check their position. Who owns them, how people feel and what happened before the photo all require more evidence.",
      ],
      [
        "A gallery visitor says a traveler seems cut off from a busy platform crowd. Which detail most directly supports that reading?",
        "A glass wall divides the traveler from the crowd.", "A long row of lamps shines above the whole crowd.", "A tiled floor runs beneath everyone on the platform.", "A row of clocks hangs above the station entrance.",
        "The glass creates a visible barrier. The traveler can see the crowd through it while still standing apart, a detail that supports a feeling of isolation.",
      ],
      [
        "Your draft says the whole train car is watching a violinist. In the photo two riders look at her and three look at their phones. Which revision accounts for both details?",
        "The violinist draws a few riders’ eyes.", "The violinist draws every rider’s eyes.", "The whole car ignores the violinist.", "The riders dislike the violinist’s song.",
        "Two riders are looking at the player, so she has some visual attention. The phones account for the other three gazes. A glance alone cannot tell you anyone’s taste in music.",
      ],
    ],
    retries: [
      [
        "For a street festival print, choose a label that another visitor can verify from visible details alone.",
        "A ribbon hangs between two lamps.", "A ribbon marks the winning team.", "A ribbon celebrates a local hero.", "A ribbon welcomes a missing guest.",
        "You can trace the ribbon from one lamp to the other. The reason someone hung it there would need another clue, such as a sign in the picture.",
      ],
      [
        "A classmate reads a dancer in a moonlit print as poised to leap. Which detail about the dancer most directly supports that idea?",
        "Her knees bend and her heels lift.", "Her arms rest loosely at her sides.", "Her heels rest flat on the floor.", "Her head rests against one shoulder.",
        "Bent knees and lifted heels show a body ready to push off. The artist can suggest the next movement even in a still image.",
      ],
      [
        "A label calls a painted arcade deserted. Most stalls have closed shutters, but two vendors lean over a lit counter. Which revision uses both clues without inventing a story?",
        "The closed stalls surround a pocket of activity.", "The shuttered stalls leave the arcade deserted.", "The vendors shelter from a sudden evening storm.", "The lit counter draws a crowd to every stall.",
        "The shutters help explain the quiet mood. The two people at the bright counter give that quiet scene one active spot. A good revision keeps both pieces of evidence.",
      ],
    ],
  },
};
