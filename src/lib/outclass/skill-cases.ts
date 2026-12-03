// Independent applications and changes of context for each starter skill.
export type SkillProbe = readonly [prompt: string, correct: string, choice2: string, choice3: string, choice4: string];
export const skillCases: Record<string, readonly SkillProbe[] | undefined> = {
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
    ["Which action gives the clearest clue that Inez is nervous about a race?", "She keeps twisting the lace of a tied shoe.", "She reads the posted race time.", "She walks past a tree.", "She wears blue socks."],
    ["“Lea sighed and smiled when her missing cat came home.” Which feeling fits the ending?", "Relief", "Boredom", "Envy", "Anger"],
  ],
  "reading-text-structure": [
    ["“First fold the sheet. Next cut along the crease.” How is this passage organized?", "Steps in time order", "A problem and several solutions", "Two points of view", "A description of one place"],
    ["“Both nests shelter chicks, but only one hangs from a branch.” What relationship does “but” signal?", "A contrast", "A cause", "An example", "A sequence"],
    ["A passage lists a leaking roof, then describes how the class patched it. Which structure fits?", "Problem and solution", "A comparison of two roofs", "An alphabetical list", "A dialogue without a problem"],
  ],
  "reading-relevant-details": [
    ["A writer says the new ramp helps people enter the hall. Which detail belongs?", "Wheelchair users can now reach the doorway.", "The hall has a red roof.", "The ramp was painted on Tuesday.", "A tree grows nearby."],
    ["Which detail could you remove from a paragraph about how bees carry pollen?", "The observer wore a striped shirt.", "Pollen stuck to the bee’s legs.", "The bee landed on another flower.", "Grains rubbed off onto the next bloom."],
    ["A sign explains why ducks should eat their natural food. Which fact is directly relevant?", "Bread can fill ducks up without providing a balanced diet.", "A duck appears on the town flag.", "The pond is beside a street.", "The sign is green."],
  ],
  "reading-main-idea": [
    ["Sea otters groom their fur to trap air. The trapped air keeps cold water away. Which title fits best?", "How otter fur keeps heat in", "How otters hunt for clams", "Measuring ocean tides", "The largest marine animal"],
    ["A passage explains how libraries lend tools, host classes and offer internet access. Which detail best extends its central idea?", "Some lend home energy meters.", "The library has twelve windows.", "The sign uses green lettering.", "The building was painted in May."],
    ["A passage describes how bats locate insects, avoid branches and find openings using echoes. Which idea covers all three details?", "Echoes help bats navigate and hunt.", "Every bat eats the same food.", "Branches are the greatest danger to all animals.", "Caves have one opening."],
  ],
  "reading-context-clues": [
    ["“The lake was placid. Even tiny leaves stayed still on its surface.” What does placid mean?", "Calm", "Deep", "Salty", "Crowded"],
    ["“Mina was reluctant to climb. She paused and backed away twice.” Which words best explain reluctant?", "Paused and backed away", "Mina was", "Climb", "Twice"],
    ["“The brittle twig snapped as soon as Nia bent it.” Which meaning fits brittle?", "Easy to break", "Hard to see", "Warm to touch", "Likely to stretch"],
  ],
  "reading-text-evidence": [
    ["“The hall lights went dark. Mei took a flashlight from the drawer without looking.” What supports the inference that she knows the room well?", "She locates the flashlight without looking.", "The lights went out.", "The flashlight was small.", "The scene happens indoors."],
    ["A reader claims that Kai changed his mind about leaving. Which line most directly supports it?", "“He unpacked his suitcase and hung up his coat.”", "“His suitcase stood by the door.”", "“The train ran every hour.”", "“His friend had already gone.”"],
    ["“Eli checked the address on the envelope three times before mailing it.” Which inference is best supported?", "He wants the letter to reach the right place.", "He wrote three letters.", "He dislikes the recipient.", "He never uses the mail."],
  ],
  "reading-theme": [
    ["A runner loses three races, adjusts her training each time, and finally improves. Which theme fits the whole story?", "Learning from setbacks can lead to growth.", "Winning is a matter of chance.", "Friends should always compete.", "Speed is more important than planning."],
    ["Which ending best develops a theme of generosity?", "Tess shares her last seed and later receives fruit from the neighbor’s tree.", "Tess counts her seeds again.", "Tess buys a larger bucket.", "Tess puts the seeds on a shelf."],
    ["A character wins an argument by lying but loses a friend’s trust. Which theme does the outcome develop?", "A short-term win can carry a lasting cost.", "Friends never disagree.", "Arguments always end in success.", "Speaking quickly proves honesty."],
  ],
  "reading-perspective": [
    ["An old clock calls the school day a blur. A waiting child calls it endless. What differs?", "Their experience of time", "The number of hours in the day", "The school’s opening time", "The location of the clock"],
    ["A narrator tells us only what she saw through a keyhole. Which claim needs more evidence?", "What the person outside her view was thinking", "What color coat she saw", "Whether a lamp was visible", "Which words she heard aloud"],
    ["A first-person narrator says “I thought the room was empty.” What does “thought” signal?", "The narrator’s understanding may be incomplete.", "The room definitely was empty.", "Every character shares that belief.", "The author was physically present."],
  ],
  "reading-argument": [
    ["“Install a water fountain because the refill station has a line every lunch.” What is the proposal?", "Install a water fountain.", "A line forms at lunch.", "Lunch lasts an hour.", "The station already exists."],
    ["A councilor argues that later buses would help workers. Which evidence tests that reason?", "Shift-end times compared with the final departures", "The paint color of the buses", "A map without departure times", "Total seats in the council room"],
    ["Which claim can the evidence “18 of 20 trial riders used the ramp” support directly?", "Most participants in that trial used the ramp.", "Every rider in the city uses it.", "The ramp is the cheapest option.", "The ramp caused cycling to increase."],
  ],
  "reading-rhetoric": [
    ["A speech repeats “we can” before three different actions. What does the repetition emphasize?", "Shared ability to act", "Proof the tasks are complete", "The exact cost of each task", "The order in which votes were cast"],
    ["A writer calls a fee “a locked gate” for applicants. What inference does the metaphor invite?", "The fee keeps some people from entering.", "Every applicant enters through one physical gate.", "The application office is closed today.", "The fee buys a new lock."],
    ["A campaign asks “What kind of town do we want to leave our children?” What is its most direct purpose?", "Invite listeners to reflect on shared responsibility", "Report a measured population trend", "Provide a technical zoning definition", "Announce the date of a vote"],
  ],
  "reading-source-reliability": [
    ["Which evidence best verifies a quotation attributed to a mayor yesterday?", "A recording of the full public speech", "A meme with the mayor’s face", "An anonymous paraphrase", "A quotation from an earlier mayor"],
    ["A product review is funded by its manufacturer. Which check would strengthen confidence in its claims?", "Compare results from an independent test with clear methods.", "Count the review’s photos.", "Read only the opening paragraph.", "Check the logo’s color."],
    ["A graph is reposted without the axes or the source. What should a reader locate first?", "The original labeled graph and its data source", "The most shared comment", "The brightest version", "A shorter caption"],
  ],
  "reading-synthesis": [
    ["One report finds shade cuts playground heat. A second finds tree cover varies by block. Which combined question follows?", "Which hot blocks would benefit most from more shade?", "What color is the school gate?", "Which report is shorter?", "Must the two reports contradict each other?"],
    ["Two studies report different effects of tutoring. One used volunteers and one randomly assigned students. What belongs in a synthesis?", "How different selection methods may affect the estimates", "Only the larger reported effect", "The assumption that all tutors were identical", "Averaging the figures without context"],
    ["Two accounts agree a bridge closed but give different dates for its reopening. What should a synthesis say?", "State the agreement and identify the unresolved date discrepancy.", "Average the two dates and call it certain.", "Discard everything both accounts say.", "Treat the disagreement as proof the bridge never closed."],
  ],
  "reading-close-reading": [
    ["In a scene of waiting, sentence lengths shrink to “A tap. A pause. Nothing.” What effect follows from the change?", "The broken rhythm makes each moment feel tense.", "The passage establishes the exact hour.", "The narrator changes grammatical person.", "The characters begin talking faster."],
    ["A story uses “home” throughout, then ends with “the house.” Which comparison best tests the significance?", "Examine how the final scene changes the speaker’s sense of belonging.", "Count the letters in both nouns.", "Look up the market price of the house.", "List every place the author lived."],
    ["A narrator first calls a neighbor “the stranger” and later uses her first name. Which textual change merits examination?", "The shift in naming as their relationship develops", "The number of rooms in the neighbor’s house", "The cost of printing the first name", "Whether the page number is odd"],
  ],
  "reading-scholarly-claims": [
    ["A paper generalizes from letters saved by one wealthy family to an entire town. Which limitation matters?", "Whose voices the archive excludes", "How many pages the paper has", "Whether the town has a short name", "Whether the letters were handwritten"],
    ["Which revision best matches a study of three plays by one playwright?", "“In these three plays, the device marks a reversal.”", "“All drama uses this device for reversals.”", "“The device first appeared in these plays.”", "“Every audience notices the reversal.”"],
    ["A critic claims an image appears in every edition but examines only the revised edition. What additional evidence is needed?", "A comparison with the other editions", "A newer dictionary", "A larger font for the image caption", "The price of the revised edition"],
  ],
  "reading-competing-readings": [
    ["One interpretation calls a locked door protection, another calls it confinement. Which passage best distinguishes them?", "The occupant begs to leave and someone else keeps the key.", "The door is painted gray.", "There is a handle on the door.", "The hall has another room."],
    ["Two readings explain the first chapter equally well. What should the critic seek next?", "A later passage the readings predict differently", "The interpretation with more adjectives", "A tie decided by publication date", "A quote unrelated to either reading"],
    ["Two critics call the same silence either defiance or fear. Which detail would most favor defiance?", "The character previously promised to withhold an answer in protest.", "The room has white walls.", "The bell rings at noon.", "The character wears a coat."],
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
    ["Three articles reuse one interview archive. How should a review describe their support?", "Distinct analyses of one underlying source", "Three independent samples", "A representative census", "Three experimental replications"],
    ["Most reviewed studies omit translated editions. What is the most defensible research gap?", "Whether findings also hold across translations", "A proven failure of every translation", "A lack of research on any edition", "Evidence that no translated readers exist"],
    ["A review finds that newer articles test a claim using different archives. What comparison would best show how the field has developed?", "How the new evidence changes or qualifies earlier conclusions", "Which archive has the longest name", "Which article uses the largest font", "How many pages lack footnotes"],
  ],
  "writing-picture-story": [
    ["A picture shows a puppy pulling a mitten from a basket. Which sentence tells what is happening?", "The puppy takes a mitten.", "The puppy sleeps in a shoe.", "The kitten drinks milk.", "The bird builds a nest."],
    ["Two pictures show a girl dropping a ball, then the ball bouncing. Which caption fits the second picture?", "The ball bounces up.", "She holds the ball still.", "She buys a ball.", "The ball stays on the shelf."],
    ["A picture shows a child offering a bowl of water to a dog. Which caption adds a matching action?", "The child helps the thirsty dog.", "The child feeds a bird seeds.", "The dog climbs a tree.", "The bowl blows away."],
  ],
  "writing-complete-sentence": [
    ["Which group of words can stand on its own?", "The train rattled past.", "Under the tracks", "Before the train arrived", "A very long train"],
    ["Finish “My little brother” to make a complete sentence.", "found his coat.", "with his coat", "and his coat", "near his coat"],
    ["Which change turns “Ran to the bus” into a complete statement?", "Add who ran: “Nico ran to the bus.”", "Add “very” before “bus.”", "Remove “to.”", "Add another period."],
  ],
  "writing-specific-detail": [
    ["Which revision helps a reader hear the door?", "The hinge squeaked when the door swung shut.", "The door was a thing.", "It was a regular door.", "She noticed the door."],
    ["Replace “some food” with the most specific detail.", "Two warm corn tortillas", "Something to eat", "A nice meal", "Some good stuff"],
    ["Replace “walked” to show that a character is trying to stay quiet.", "Tiptoed", "Traveled", "Went", "Moved"],
  ],
  "writing-narrative-order": [
    ["“I planted the bulb. ___. A shoot finally appeared.” Choose the missing event.", "I watered the soil each morning.", "I cut the fully grown flower.", "I put the empty pot away.", "I brought the bouquet inside."],
    ["A story opens at a finish line, then jumps back to training. Which phrase signals the jump?", "“Three weeks earlier”", "“A moment later”", "“Just then”", "“From now on”"],
    ["Which phrase best moves a story from the night before to the next morning?", "“At sunrise the next day”", "“Earlier that evening”", "“At the same moment”", "“Long before then”"],
  ],
  "writing-explain-from-notes": [
    ["Notes say “bats: mammals, feed milk to young.” Which explanation uses the notes accurately?", "Bats feed their young milk, as other mammals do.", "Bats lay eggs like birds.", "Bats make milk from insects.", "Every mammal can fly."],
    ["Notes say “shade: 22°C, sun: 29°C at noon.” Which sentence reports the comparison?", "At noon the shaded spot was 7°C cooler.", "Every shady place is always 22°C.", "Shade raised the temperature by 7°C.", "The sun set at noon."],
    ["Notes read “wool traps air; trapped air slows heat loss.” Which explanation connects them?", "Wool slows heat loss by trapping air.", "Wool creates heat out of nothing.", "Air always cools wool instantly.", "A sweater works only outdoors."],
  ],
  "writing-group-ideas": [
    ["A writer has notes about a fox’s den, burrow entrance, and food. Which pair belongs under “Shelter”?", "Den and burrow entrance", "Food and fur color", "Meals and hunting time", "Teeth and paws"],
    ["A paragraph lists apples, pears and plums grown in an orchard. Which new detail belongs in a different group?", "The fence was repaired in April.", "A row of peach trees", "A new kind of pear", "Two cherry trees"],
    ["An outline has headings “materials” and “steps.” Where does “stir the sand into the paint” belong?", "Steps", "Materials", "Author’s name", "Publication date"],
  ],
  "writing-topic-sentence": [
    ["A paragraph describes buckets, drains, and barrels that capture rain. Which opening fits?", "There are several ways to collect rainwater.", "Water is a short word.", "Barrels are sometimes brown.", "I own a red bucket."],
    ["Which sentence is too narrow to introduce a paragraph about three ways to save electricity?", "“The switch beside my desk is white.”", "“Small household choices can lower electricity use.”", "“Families can save power in several rooms.”", "“Several habits reduce wasted electricity.”"],
    ["A paragraph opens “Different birds build nests in different places.” Which detail should follow?", "Some swallows build beneath ledges.", "The robin has two eyes.", "Last Tuesday was windy.", "Many eggs have shells."],
  ],
  "writing-paragraph": [
    ["“Our park serves many ages. Toddlers use the sand pit. ___.” What completes the idea?", "Older players meet at the chess tables.", "The bus changed its route downtown.", "My shoelace came undone.", "Sand is spelled with four letters."],
    ["A paragraph shifts from how bees make honey to how a hive is built. What edit improves unity?", "Start a new paragraph when the focus shifts to construction.", "Move the title to the last sentence.", "Change every verb to future tense.", "Delete all mentions of bees."],
    ["Which closing sentence fits a paragraph comparing a bike route’s low cost and short travel time?", "For these trips, cycling saves both money and time.", "The bike is blue.", "Travel has a long history.", "There are many ways to paint a bike."],
  ],
  "writing-transitions": [
    ["“The soil was dry. ___, the seedlings wilted.” Which transition shows the link?", "As a result", "For instance", "Meanwhile in another city", "In contrast"],
    ["“The first design saves material. ___, the second carries more weight.” Which transition fits?", "By contrast", "For that reason", "To illustrate the first claim", "In other words"],
    ["“The trial was small. ___, its results suggest a larger study is worthwhile.” Which word fits?", "Nevertheless", "Therefore it was large", "For example", "Earlier"],
  ],
  "writing-revision": [
    ["Which edit makes “The tall tree towered up high” more concise while keeping the image?", "The tree towered overhead.", "The tall tree was tall and high.", "Trees grow in places.", "It was something."],
    ["A draft says a bus was late but never explains why. Which revision addresses that gap?", "Add the road closure that delayed it.", "Replace every short word.", "Repeat the arrival time three times.", "Change the typeface."],
    ["A reader thinks the second speaker in a dialogue is the first. What targeted edit should the author make?", "Start a new paragraph and identify the new speaker.", "Make the dialogue longer.", "Add three exclamation points.", "Change the setting’s weather."],
  ],
  "writing-thesis": [
    ["Which thesis makes a specific, arguable claim about school gardens?", "School gardens should be part of science class because they make seasonal change observable.", "Gardens exist at some schools.", "This essay is about gardens.", "Many people have seen soil."],
    ["Evidence shows later library hours help evening workers but cost more to staff. Which thesis fits?", "Extend hours on the busiest evenings to balance access and staffing.", "Libraries have wooden shelves.", "All libraries must stay open at all times.", "Evening workers never use libraries."],
    ["Which claim can guide an essay comparing two endings to the same story?", "The rewritten ending makes the narrator more accountable for her choice.", "The story has an ending.", "This essay has pages.", "I read both endings."],
  ],
  "writing-evidence": [
    ["Which sentence explains how a survey supports a request for bike racks?", "Forty of fifty riders reported no secure place to park, indicating unmet demand.", "The survey paper was white.", "I say this is good evidence.", "Some people use pencils."],
    ["A writer cites citywide traffic data for a claim about one crossing. What evidence would strengthen the link?", "Counts and near-miss observations at that crossing", "A list of cities in the state", "Traffic reports from another country only", "The crossing’s street-name origin"],
    ["A paragraph cites a cost decrease from $10 to $8. Which explanation describes the change accurately?", "The cost fell by one fifth of its original value.", "The cost fell by half.", "The cost rose by $2.", "The cost fell by $8."],
  ],
  "writing-counterargument": [
    ["A reader objects that later school hours conflict with sports. Which reply engages that concern?", "Compare practice schedules and explain how the conflict could be addressed.", "Call the reader uninformed.", "Repeat the original claim word for word.", "Remove every mention of schedules."],
    ["Which statement fairly presents an opposing view before responding?", "Some renters fear higher costs, a concern the proposal addresses through a cap.", "Anyone who disagrees hates parks.", "The opposite view is obviously silly.", "Everyone secretly agrees with us."],
    ["A proposal to remove a parking lot acknowledges delivery access. Which response strengthens it?", "Offer a timed delivery zone and explain how it addresses access.", "Deny deliveries happen.", "Ignore the objection in the final draft.", "Call every objector selfish."],
  ],
  "writing-structure": [
    ["An essay compares two transit systems on cost, access and frequency. Which outline keeps each comparison direct?", "One section per criterion discussing both systems", "A list of street names with no categories", "Three introductions followed by one fact", "An unrelated history between each statistic"],
    ["A paragraph gives a solution before readers know the problem. Where should the problem description go?", "Before the proposed solution", "After the bibliography", "In a footnote about spelling", "Only in the title"],
    ["A how-to article lists an action before the tool it requires. What change helps readers carry it out?", "Introduce the needed tool before that action.", "Move all tools to a hidden footnote.", "Start a second title page.", "List actions alphabetically."],
  ],
  "writing-sources": [
    ["Two reports disagree on the number of visitors. What should a writer check before quoting either figure?", "Counting period and definition of a visitor", "Which report has a brighter cover", "The length of the authors’ names", "Which value is a round number"],
    ["Which use of a source preserves its meaning?", "Paraphrase its finding with the original limits and cite it.", "Drop its key condition and quote the rest.", "Attribute the finding to an unrelated author.", "Call an association proof of a cause."],
    ["A writer combines quotations from different speakers into one sentence of quoted speech. What edit restores accuracy?", "Separate and attribute each quotation to its speaker.", "Remove all quotation marks but keep one speaker’s name.", "Credit the most famous speaker.", "Mix the words in a different order."],
  ],
  "writing-audience": [
    ["A notice tells new patients how to find a clinic. Which wording best serves them?", "Use the east entrance beside the bus stop.", "Proceed via ingress E-9 per protocol.", "The institution is exemplary.", "Visitors enjoy reading directions."],
    ["A technical report is being adapted for school families. What revision preserves accuracy?", "Define the technical terms and give an everyday example.", "Delete all results.", "Replace measured values with stronger guesses.", "Keep every unexplained abbreviation."],
    ["A guide for first-time voters uses the acronym “ID” without explanation. Which change best helps readers?", "Name the accepted identification documents and give an example.", "Replace ID with a rarer acronym.", "Remove all instructions about identification.", "Tell readers to guess the meaning."],
  ],
  "writing-research-argument": [
    ["A paper claims a bus route improves access to jobs. Which evidence directly tests it?", "Travel times to employment centers before and after the route", "The number of bus paint colors", "The price of a bus model alone", "The mayor’s favorite bus stop"],
    ["A source conflicts with a paper’s central claim. How should the writer handle it?", "Evaluate its methods and refine the claim if the evidence warrants it.", "Omit it because it is inconvenient.", "Misquote the conclusion.", "Place it in the bibliography without reading it."],
    ["A claim about remote work applies only to one industry in the available studies. Which revision is strongest?", "Limit the claim to that industry and explain the evidence boundary.", "Generalize it to all workers.", "Omit which jobs were studied.", "Call the boundary irrelevant."],
  ],
  "writing-peer-revision": [
    ["A peer says “I lose track of who ‘they’ means.” What revision addresses the feedback?", "Name the group at the ambiguous reference.", "Add more pronouns.", "Change the title’s font.", "Remove all dialogue."],
    ["Which feedback gives a writer something they can test?", "“Move the definition before the first example, then see if the example is clearer.”", "“Make it better.”", "“I just like it.”", "“Write the way I do.”"],
    ["Two reviewers mark the same sentence as unclear. What is a productive next step?", "Ask what each understood, revise, and check the new reading.", "Count the comments as an automatic vote to delete the paragraph.", "Assume both readers skipped it.", "Change only the page number."],
  ],
  "writing-evidence-limitations": [
    ["A survey reached only morning commuters. Which qualifier belongs in the conclusion?", "The result describes respondents traveling in the morning.", "The result proves all travelers agree.", "The sample covers every shift equally.", "Only drivers use the route."],
    ["A study finds an association with wide uncertainty. Which wording matches the evidence?", "The data are compatible with several effect sizes.", "The effect is exactly the point estimate.", "There can be no association.", "The sample guarantees a causal effect."],
    ["A program evaluation has no comparison group. Which conclusion overstates what it shows?", "The program alone caused the observed gains.", "Participants improved during the period.", "Other changes could have contributed.", "A comparison group would help test causation."],
  ],
  "writing-methods-justification": [
    ["A researcher wants to understand why librarians change jobs. Why choose open-ended interviews?", "They reveal reasons the researcher may not have listed in advance.", "They guarantee a nationally representative rate.", "They eliminate interpretation.", "They make follow-up questions impossible."],
    ["Which sentence justifies a sampling decision?", "“We sampled each shift because working conditions differ by shift.”", "“We used a sample.”", "“The spreadsheet has six columns.”", "“Our table appears in the appendix.”"],
    ["A writer studies how transit use varies through the year. What justifies sampling every month?", "Monthly coverage captures possible seasonal differences.", "Twelve charts look balanced.", "The longest months always have more riders per day.", "A month is the only valid unit for any survey."],
  ],
  "writing-research-proposal": [
    ["Which question is narrow enough to guide a one-month campus study?", "How does lunchtime queue length differ between two dining halls across four weeks?", "Why is all food important everywhere?", "What has everyone eaten throughout history?", "Is society good?"],
    ["A proposal promises to measure change but collects data only once after a program. What revision best fits its aim?", "Add a comparable baseline measure before the program.", "Increase the title length.", "Replace the timeline with a slogan.", "Remove the definition of change."],
    ["A proposal asks about residents’ experiences but collects only building heights. What revision aligns the method with the question?", "Collect residents’ accounts using a defined interview or survey plan.", "Measure the heights to more decimals.", "Use larger page margins.", "Remove residents from the title alone."],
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
    ["A graph approaches height 3 from the left and 5 from the right at x = 1. What is the two-sided limit?", "It does not exist.", "3", "4", "5"],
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
    ["Which routine makes a week of outdoor temperature readings easiest to compare?", "Measure in the same place at the same time each day.", "Measure whenever the sun feels strongest.", "Use a different scale each day.", "Write down only the warmest days."],
    ["A rain gauge shows 0, 4 and 2 mm across three days. How much rain was collected altogether?", "6 mm", "4 mm", "2 mm", "8 mm"],
  ],
  "science-states-of-matter": [
    ["An ice cube becomes a puddle in a bowl. Which change took place?", "Melting", "Freezing", "Condensing", "Boiling"],
    ["Drops form on the outside of a cold glass. Which material became liquid?", "Water vapor in the surrounding air", "Glass from the cold wall", "Ice inside the drink passing through the glass", "Salt left on the table"],
    ["Water fills the bottom of a cup and changes shape when poured. Which state fits?", "Liquid", "Solid", "Gas only", "Frozen solid"],
  ],
  "science-measurements": [
    ["A pencil begins at 2 cm on a ruler and ends at 9 cm. What is its length?", "7 cm", "9 cm", "11 cm", "2 cm"],
    ["Which tool measures how much liquid a small cup holds?", "Graduated measuring cylinder", "Spring scale", "Stopwatch", "Thermometer"],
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
    ["One reading in a series is unexpectedly large. What should the investigator do first?", "Check the setup and repeat while keeping the original record.", "Delete it before checking.", "Replace it with the expected number.", "Stop reporting units."],
  ],
  "science-observations": [
    ["Which statement records an observation about a pond?", "Six dragonflies landed on the rock in five minutes.", "The dragonflies liked the rock best.", "The rock made the insects happy.", "The insects wanted to be photographed."],
    ["A student sees a dark trail. Which statement is an inference?", "A snail probably crossed the tile.", "The trail is 8 cm long.", "The trail shines under light.", "There are two bends in the trail."],
    ["Which record is quantitative?", "The seedling is 6 cm tall.", "The leaf feels rough.", "The flower smells sweet.", "The stem looks pale."],
  ],
  "science-controlled-test": [
    ["A class tests whether light changes seedling height. Which factor should be kept the same?", "Amount of water each pot receives", "The light exposure being tested", "The final height each reaches", "The final number of leaves"],
    ["Two ramps use different heights and different surfaces. Which change isolates the effect of surface?", "Set both ramps to the same height.", "Also use different cars.", "Measure only one ramp.", "Paint the taller ramp blue."],
    ["A trial compares salt dissolving in warm and cool water. Which matching pair prevents a confound?", "Equal salt amounts and equal stirring", "Boil one sample while stirring only the other.", "Use large crystals in only the warm water.", "Change both cup volume and salt type."],
  ],
  "science-matter": [
    ["In a sealed jar an ice cube melts. What happens to the total mass of the closed jar and its contents?", "It stays the same.", "It increases because water flows.", "It decreases as soon as ice melts.", "It halves when the last ice disappears."],
    ["Which observation best distinguishes dissolving sugar from melting it?", "Sugar spreads through water below its melting temperature.", "Both can look clear.", "The container has a flat bottom.", "The solid pieces get smaller."],
    ["A gas is pushed into a smaller sealed syringe volume without any leaking. What happens to the amount of gas?", "It stays the same.", "It vanishes as the volume falls.", "It doubles whenever volume halves.", "It becomes solid by definition."],
  ],
  "science-evidence": [
    ["Water samples from three spots have oxygen readings of 7, 4 and 6 mg/L. Which claim follows directly?", "The middle spot had the lowest recorded oxygen.", "Fish cannot live anywhere in the stream.", "The last spot always has 6 mg/L.", "The oxygen came from one source."],
    ["Plants by a window grew taller in one trial. Which additional evidence would best support a light effect?", "Repeated trials with equal water, soil and starting sizes", "A photo of the tallest final plant alone", "The gardener’s favorite window", "A list of pot colors"],
    ["One rock sample contains a shell fossil. What claim is supported directly?", "That sample contains evidence of a past organism.", "Every nearby rock is the same age.", "All shells fossilize.", "The entire region is still under the sea."],
  ],
  "science-forces": [
    ["Carts of mass 2, 4 and 6 kg each receive a 12 N net force. Which has the greatest acceleration?", "The 2 kg cart", "The 4 kg cart", "The 6 kg cart", "All accelerate equally."],
    ["A sled is pulled by 9 N east and 4 N west. What is the net force?", "5 N east", "5 N west", "13 N east", "4 N east"],
    ["A puck moves in a straight line at constant speed on an ideal frictionless surface. What is the net force?", "Zero", "Constant in the direction of travel", "Increasing backward", "Equal to its speed"],
  ],
  "science-reactions": [
    ["In a closed vessel 10 g of A reacts completely with 6 g of B to make one product. What product mass is expected?", "16 g", "10 g", "6 g", "4 g"],
    ["Which result gives the strongest evidence a chemical reaction occurred?", "An identified new substance with different properties", "A sheet was folded in half.", "Water was poured into a narrower tube.", "A solid was cut into pieces."],
    ["Two substances are mixed in a sealed bag and gas forms. Why weigh the whole sealed bag?", "To include the gas when testing conservation of mass", "To prevent the scale measuring solids", "To make the reaction faster", "To turn all the gas back into liquid"],
  ],
  "science-inheritance": [
    ["In a simple dominant/recessive model, which pair of parents can produce an aa offspring?", "Aa and Aa", "AA and AA", "AA and Aa", "AA and aa"],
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
    ["Two trials use the same reactants and amounts. Adding a catalyst changes which feature?", "The rate by providing a lower-barrier pathway", "The total starting mass", "The identities of the elements", "The balanced atom count"],
  ],
  "science-populations": [
    ["A population starts at 80. There are 12 births and 5 deaths, with no migration. What is the new population?", "87", "97", "73", "92"],
    ["A population grows quickly, then levels off as food becomes limiting. Which model fits that pattern?", "Logistic growth", "Constant exponential growth without limits", "A constant decline to zero", "A fixed increase of zero from the start"],
    ["A town’s bird count rises largely because adults move in from nearby areas. Which term describes this addition?", "Immigration", "Emigration", "Mortality", "Local birth rate"],
  ],
  "science-experimental-design": [
    ["In a tutoring trial, why assign participants randomly to groups?", "To reduce systematic differences between groups before treatment", "To guarantee that everyone improves", "To eliminate the need to measure outcomes", "To ensure exactly equal scores"],
    ["A scientist measures many leaves from one tree per treatment. Which change gives independent replication at tree level?", "Use several independently assigned trees per treatment.", "Measure more leaves on the same two trees.", "Use more decimal places.", "Graph each leaf in a different color."],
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
    ["A second team reruns the same analysis but gets a different result. Which record should they compare first?", "Data versions, code, parameters and environment", "The authors’ office numbers", "The colors of their figures", "The lengths of their abstracts"],
    ["Which archive best supports someone reproducing a simulation result?", "Versioned code, input data, environment and random seed", "A screenshot of the final graph alone", "A press release describing its importance", "Only the date of publication"],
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
    ["A recipe-like build guide says “Attach it.” What edit makes this step reproducible?", "Name the part and the place where it attaches.", "Use a larger exclamation mark.", "Erase the previous step.", "Repeat “Attach it” twice."],
    ["A manual says “tighten the nut” before putting the bolt through the holes. What correction is needed?", "Insert the bolt before tightening the nut.", "Use a longer title.", "Paint the bolt after tightening.", "Remove all step numbers."],
  ],
  "engineering-material-choices": [
    ["A rain shelter needs a light covering that sheds water. Which sample should you test first?", "A waterproof sheet", "A paper towel", "Loose cotton wool", "An open mesh"],
    ["A hinge must bend repeatedly without cracking. Which test is most relevant?", "Repeatedly flex samples and count cycles to failure.", "Sort samples by color.", "Weigh their packages.", "Compare their brand names."],
    ["A case should cushion an egg during a fall. Which material property helps most?", "Ability to compress and absorb impact", "A glossy color", "Maximum surface hardness alone", "Being transparent"],
  ],
  "engineering-model-improvement": [
    ["A model boat tips when its cargo is on one side. Which revision directly tests a fix?", "Center the cargo and repeat the same float test.", "Change its name.", "Test without water.", "Paint both sides different colors."],
    ["A revised wing seems better. What comparison tests the improvement fairly?", "Fly both versions under the same launch conditions.", "Only fly the new wing downhill.", "Change launcher, wind and wing together.", "Choose the nicer-looking wing."],
    ["A paper plane consistently banks left. Which revision makes it easiest to identify the effect of wing angle?", "Change only that angle and repeat the same launch.", "Change every fold and the throwing speed.", "Use a different paper and room for each throw.", "Stop recording failed flights."],
  ],
  "engineering-constraints": [
    ["A bridge must span 30 cm, cost at most $5, and carry 1 kg. Which design meets all three?", "30 cm, $4, 1.2 kg", "28 cm, $3, 2 kg", "30 cm, $6, 2 kg", "31 cm, $4, 0.8 kg"],
    ["A project brief says the box “must fit through a 70 cm doorway.” What is this statement?", "A size constraint", "A decorative preference", "The prototype itself", "A measurement of success after delivery"],
    ["A team prefers blue but the brief requires a maximum mass of 2 kg. Which design condition must always be checked?", "The mass limit", "Use of blue paint", "A particular team nickname", "The order of the sketches"],
  ],
  "engineering-decomposition": [
    ["A team separates a weather station into sensing, storage and display. What must it specify between these parts?", "How readings are represented and passed", "The color of every screw", "An unrelated fourth subsystem", "Only the name of the whole station"],
    ["A robot misses obstacles. Which isolated test checks its distance sensor?", "Compare sensor readings to known distances while motors are off.", "Replace sensor, wheels and code at once.", "Run it faster in a new room.", "Paint the obstacles."],
    ["A vending system separates payment, selection, and dispensing. Which handoff belongs between payment and dispensing?", "A validated authorization to release an item", "The color of the keypad", "A list of room temperatures", "The logo file"],
  ],
  "engineering-prototype": [
    ["To test whether a handle fits a hand, which early prototype is most useful?", "A full-size foam grip people can hold", "A polished logo", "A small photo of the factory", "A cost spreadsheet alone"],
    ["A cardboard kiosk mock-up helps test screen height. Which property still needs a different prototype?", "Resistance to outdoor rain", "Whether visitors can reach the screen", "Whether the text is at eye level", "Whether the screen blocks the shelf"],
    ["A full-size mock-up is too expensive for early layout tests. Which prototype answers whether controls are reachable?", "A low-cost full-scale panel with movable control cutouts", "A tiny photo without dimensions", "An internal wiring list alone", "A sample of the finished paint"],
  ],
  "engineering-test": [
    ["A filter must process 2 L in under a minute. Which result passes?", "2 L in 52 seconds", "1 L in 52 seconds", "2 L in 65 seconds", "0.5 L in 30 seconds"],
    ["A team tests a cart at loads of 1, 2 and 3 kg. What should stay fixed to compare stopping distance?", "Starting speed and braking procedure", "The stopping distance measured", "The outcome they prefer", "The number of kilograms added"],
    ["A design should open in under 3 seconds for most users. What is the most relevant test?", "Time representative users performing the opening task.", "Ask the designer to estimate without opening it.", "Measure its width only.", "Count how many copies were made."],
  ],
  "engineering-algorithms": [
    ["Start with 2. Repeat “double then add 1” twice. What result do you get?", "11", "9", "10", "12"],
    ["A loop should process entries 0 through 4. Which stopping rule visits all five?", "Continue while index < 5, starting at 0 and adding 1.", "Continue while index < 4.", "Start at 1 and stop before 5.", "Start at 0 and stop after index 5 has run."],
    ["A search checks each name in a list until it finds a match. When may it correctly report no match?", "After checking every name without a match", "After checking just the first name", "As soon as it sees any different name", "Before reading the list"],
  ],
  "engineering-debugging": [
    ["A gate should open at a count of 10 or more. It stays shut at exactly 10. Which condition fits the requirement?", "count ≥ 10", "count > 10", "count = 9", "count < 10"],
    ["A fault appears only for an empty list. Which test best verifies the repair?", "An empty-list test plus ordinary nonempty cases", "Only a list of 100 items", "Renaming the list", "Removing the failing input"],
    ["A temperature converter reports 32°F as 32°C. Which test has a known expected output?", "32°F should produce 0°C.", "32°F should produce 100°C.", "Every input should equal its output.", "Check that the button is blue."],
  ],
  "engineering-tradeoffs": [
    ["Pack A costs $8 and weighs 4 kg. Pack B costs $12 and weighs 2 kg. With a 3 kg limit which is feasible?", "Pack B only", "Pack A only", "Both packs", "Neither pack"],
    ["A thicker panel is stronger but heavier. What information guides the choice?", "Required load and maximum allowed weight", "Only the design’s nickname", "Which panel was drawn first", "The color of the packaging"],
    ["A design meets its weight goal but misses the required load. Which decision follows from those requirements?", "Revise it to meet load before choosing it as feasible.", "Choose it because one goal is met.", "Ignore load if the model looks sturdy.", "Remove the failed test from the record."],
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
    ["A seal leak is hard to detect until fluid reaches electronics. Which added feature improves detection?", "A leak sensor along the potential flow path", "A different name for the assembly", "A sticker on the outer box", "A spare label in storage"],
  ],
  "engineering-optimization": [
    ["Designs A, B and C cost $8, $10 and $12 and carry 6, 9 and 11 kg. What is the greatest capacity within $10?", "9 kg", "6 kg", "10 kg", "11 kg"],
    ["Which pair illustrates a dominated design when lower mass and lower cost are both preferred?", "A is heavier and more expensive than B.", "A is lighter but more expensive than B.", "A and B have the same cost but A is lighter, so A is dominated.", "Both improve different goals."],
    ["A team wants the lightest frame with strength at least 15 kN. Which candidate wins?", "4 kg, 16 kN", "3 kg, 13 kN", "5 kg, 17 kN", "6 kg, 20 kN"],
  ],
  "engineering-verification": [
    ["A requirement says an alarm triggers at 80°C or above. Which tests check the boundary most directly?", "79, 80 and 81°C", "Only 100°C", "Three tests at 20°C", "A photo of the alarm"],
    ["A unit test passes for a sensor and a display separately. What verification still matters?", "That the two exchange values with the same units and timing", "That they use matching paint", "That the specification has a short title", "That both boxes have equal mass"],
    ["A design passes normal operation but the specification requires a safe response to sensor loss. Which test is missing?", "Disconnect the sensor and observe the fallback behavior.", "Repeat only the normal startup.", "Change the interface theme.", "Measure the cable’s color."],
  ],
  "engineering-distributed-systems": [
    ["A payment message can be delivered twice. Which design prevents a duplicate charge?", "Record an operation ID and make repeated requests idempotent.", "Assign a new operation ID on every retry.", "Assume networks never duplicate messages.", "Always charge before checking the message."],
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
    ["A team claims its backup works because files are copied nightly. What test establishes recoverability?", "Restore a backup and verify the recovered service and data.", "Count the backup messages only.", "Make the backup folder larger.", "Rename the archived files."],
    ["A report claims a service is resilient because it has backups. Which timed measure checks recovery against its goal?", "Time from a simulated outage until verified service restoration", "The height of the server rack", "The number of slides in the recovery plan", "The age of the dashboard theme"],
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
    ["Which change makes white lettering easier to see on a pale poster?", "Darken the area directly behind the letters.", "Lighten that area further.", "Make the lettering slightly paler.", "Keep both at the same value."],
    ["A monochrome drawing needs a quiet background. Which pairing gives the least value contrast?", "Medium gray against a slightly lighter gray", "Black against white", "White against dark navy", "Pale yellow against charcoal"],
  ],
  "arts-picture-depth": [
    ["A drawn tree covers part of a cottage. Which appears closer from that cue?", "The tree", "The cottage", "Neither object exists in the scene.", "The background sky"],
    ["Which pair of changes usually suggests a row of identical posts receding away?", "Make distant posts smaller and closer together on the page.", "Make distant posts darker and larger every time.", "Keep all posts the same height and spacing.", "Remove the nearest post’s outline only."],
    ["Two drawn boats are the same real size. On a flat sea, one appears much smaller and closer to the horizon. How does it read?", "Farther away", "Much closer", "Larger in real life for certain", "Directly above the viewer"],
  ],
  "arts-sketch-feedback": [
    ["A viewer reads a drawn stairway as a flat stripe. Which change addresses this feedback?", "Clarify the steps with changes of edge and value.", "Enlarge the artist’s signature.", "Erase the page number.", "Add a frame without changing the drawing."],
    ["Several viewers look first at the border instead of the face. Which revision is a focused trial?", "Reduce the border’s contrast and compare first looks.", "Change the border, face, scale and lighting all at once.", "Ask viewers to close their eyes.", "Replace the caption only."],
    ["A classmate says a sketched mug looks flat. What revision directly describes its curved form?", "Shade it from light to dark across the cylinder.", "Put a larger title above it.", "Remove the handle’s label.", "Use a more expensive frame."],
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
    ["Which comment ties a mood to a visible feature?", "The compressed space around the figure makes the scene feel tense.", "It is good because good art is good.", "Everyone must feel the same way.", "The price explains its mood."],
    ["A classmate calls a painting “lonely.” Which follow-up invites an evidence-based critique?", "Which parts of the composition give you that feeling?", "How much would you pay for the frame?", "Which artist is most famous?", "Can we vote before looking again?"],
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
    ["An artist makes three versions changing only background value. What comparison is most informative?", "How the focal figure separates from each background", "Which frame costs most", "The number of pencils on the table", "Which version has the longest title"],
    ["A poster revision draws attention away from its date. What should the artist try next?", "Adjust the date’s hierarchy and test where viewers look.", "Discard all prior observations.", "Keep adding detail everywhere.", "Remove the event information."],
    ["An artist wants to isolate the effect of a crop. Which pair of trials does that?", "The same image with two different frame boundaries", "Two different scenes on different papers", "An image and its unrelated price tag", "A charcoal study and a dance performance"],
  ],
  "arts-context": [
    ["A mural includes a symbol used by a neighborhood association. Which source best grounds an interpretation?", "Accounts from people who used the symbol at the time", "A random paint catalog", "The frame dimensions alone", "A guess about current fashion"],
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
    ["To test an interpretation based on scale, which comparison is most relevant?", "Figure size relative to nearby architecture", "The file name’s length", "The museum’s admission fee", "The number of publication credits"],
    ["A painting repeats the same orange at three corners of a triangular arrangement. Which formal effect should a critic examine?", "How repetition guides movement between the corners", "Whether orange proves the date of the work", "Whether the artist owned exactly three brushes", "The price of the stretcher"],
  ],
  "arts-series": [
    ["Three prints show the same window under changing light. Which fourth print extends the inquiry?", "The window lit from below at night", "An unrelated map in a matching frame", "A duplicate with a different signature", "A shopping list on the same paper"],
    ["An artist wants a series about changing scale. Which parameter should stay recognizable across variations?", "A recurring subject or motif", "Every object’s size", "All spacing and cropping", "The exact viewpoint and size in every work"],
    ["One photo in a series breaks its established viewpoint. What best justifies keeping it?", "The departure helps answer the series’ central question.", "It was the most expensive print.", "It has the shortest filename.", "It fills the last empty slot."],
  ],
  "arts-portfolio": [
    ["A reviewer asks how a final design evolved. Which portfolio item best answers?", "Annotated trials showing changes and reasons", "A larger copy of the final image alone", "A list of software shortcuts", "The total hours without process work"],
    ["A brief requests three works demonstrating different approaches to space. Which selection fits best?", "Three contrasting spatial strategies with short captions", "Three near-identical crops", "Only a page of awards", "Unlabeled invoices for materials"],
    ["Which caption best helps a reviewer understand a revision?", "“I widened the margin after readers missed the date.”", "“Final final version.”", "“Made on Tuesday.”", "“This tool has many settings.”"],
  ],
  "arts-interactive-systems": [
    ["In an installation, hand height controls pitch. What changes when a visitor raises a hand?", "The sound’s pitch", "The wall height", "The number of visitors", "The recording’s sample rate by necessity"],
    ["A visitor cannot tell whether the piece sensed their movement. Which revision improves feedback?", "Immediately show a small visible response to each detected movement.", "Delay every output by a minute.", "Hide both sensor and output.", "Change the title only."],
    ["In a light artwork, a sensor reads footsteps and lamps brighten. Which element is the output?", "Lamp brightness", "Footstep location", "The floor sensor reading", "The distance to the entrance"],
  ],
  "arts-research-practice": [
    ["A designer tests two typefaces for reading speed. What should be matched?", "Text, size, viewing conditions and task", "Each reader’s result", "Only the cover image", "All outcomes after the test"],
    ["Interviewees say a gallery label is confusing. What next step tests a design revision?", "Compare comprehension with the original and a revised label.", "Ask only the label’s writer.", "Add more words without observing readers.", "Count the label’s staples."],
    ["A designer logs failed material trials as well as successful ones. What does this add?", "Evidence about which conditions produced each outcome", "A guarantee of universal success", "A substitute for describing the materials", "Proof that no further trials are needed"],
  ],
  "arts-exhibition-evaluation": [
    ["An exhibit aims to encourage discussion. Which observation most directly addresses that goal?", "How often visitors discuss works and what they discuss", "The price of floor paint", "The number of storage crates", "The length of the opening speech"],
    ["Visitors stay longer after a redesign, but seating also changed. How should the evaluation handle this?", "Consider seating as another explanation and gather evidence about engagement.", "Attribute all extra time to the artwork.", "Remove time from every analysis.", "Assume everyone who sits understands the exhibition."],
    ["An audio exhibit aims to be accessible to visitors who cannot hear the track. Which evaluation fits?", "Ask visitors to use the transcript and assess whether they can follow the work.", "Count audio plays only.", "Increase the volume and count speakers.", "Record how long the curator speaks."],
  ],
};
