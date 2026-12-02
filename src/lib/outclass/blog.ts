export const blogCategories = {
  homeschool: "Homeschool & Parents",
  gifted: "Gifted & 2e",
  "self-taught": "Self-Taught Builders",
} as const;

export type BlogCategory = keyof typeof blogCategories;

type Source = { label: string; href: string };

type BlogSection = {
  heading: string;
  paragraphs: readonly string[];
  list?: readonly string[];
  code?: string;
  source?: Source;
  related?: Source;
};

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  category: BlogCategory;
  publishedAt: string;
  sections: readonly BlogSection[];
};

const publishedAt = "2026-12-01";
const elementaryMath = {
  label: "What Works Clearinghouse elementary math practice guide",
  href: "https://ies.ed.gov/ncee/wwc/practiceguide/26",
};
const spacedStudy = {
  label: "What Works Clearinghouse practice guide on study and instruction",
  href: "https://ies.ed.gov/ncee/WWC/PracticeGuide/1/Published",
};
const compacting = {
  label: "National Association for Gifted Children guide to curriculum compacting",
  href: "https://www.nagc.org/curriculum-compacting",
};
const calculus = {
  label: "OpenStax introduction to the derivative",
  href: "https://openstax.org/books/calculus-volume-1/pages/3-1-defining-the-derivative",
};
const discreteMath = {
  label: "MIT OpenCourseWare Mathematics for Computer Science assignments",
  href: "https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-fall-2010/pages/assignments/",
};

export const blogPosts: readonly BlogPost[] = [
  {
    slug: "find-child-true-grade-level-free",
    category: "homeschool",
    publishedAt,
    title: "How to Find Out What Grade Level Your Child Is Actually At, Subject by Subject",
    description: "Use free tasks and work samples to estimate where your child can work independently in each subject and choose the next thing to teach.",
    sections: [
      {
        heading: "Begin with recent work",
        paragraphs: [
          "A child might follow a complicated science explanation and still need help writing up an experiment. Put a recent example of each kind of work on the table. Note what your child completed independently, where you supplied a hint, and where the task broke down. Look for two or three examples over time, especially if the first one came from a frustrating day.",
          "For each subject, start with a task your child expects to manage. Move up a step after an independent explanation or move back one skill after a struggle. A few well-chosen samples are easier to act on than one long worksheet.",
        ],
      },
      {
        heading: "Sample the six subjects with short tasks",
        paragraphs: [
          "Read the directions aloud when the skill you want to see is math or science. For a reading check, ask your child to point to a sentence that supports their answer. Keep the prompt, the response, and the support provided together.",
        ],
        list: [
          "Reading and writing. Summarize an unfamiliar passage and cite one detail. Then write a short explanation of a familiar hobby with an example.",
          "Math and science. Compare two prices per unit and explain the setup. Look at a simple chart, make a prediction, and name the observation that could challenge it.",
          "Engineering and arts. Sketch two designs for a paper bridge and decide how to compare them. Describe what changing one color or shape does to the effect of a work.",
        ],
      },
      {
        heading: "Use grade-band standards as a reference",
        paragraphs: [
          "Compare the work to a published description for the local curriculum. One Common Core Grade 3 math standard treats a unit fraction as an equal partition of the interval from 0 to 1. A child who can name one fourth but places four marks at arbitrary distances is showing you something more specific than a grade label. Ask for a number line example with equal spacing before picking their next fraction task.",
          "Use the grade range as a starting point for the next resource you choose. For school placement or records, ask the school or program which assessments it accepts.",
        ],
        source: { label: "Common Core Grade 3 fraction standard", href: "https://www.thecorestandards.org/Math/Content/3/NF/A/2/a/" },
      },
      {
        heading: "Make one change and check it again",
        paragraphs: [
          "Write one short note per subject, such as “comprehends the chapter and needs help selecting evidence.” Pick the most useful next skill and give a brief practice task. After a few days, use a different passage, diagram, or set of numbers. If your child can explain the idea with the new example, move forward. If they still need the same hint, teach that step and keep the rest of the material challenging.",
        ],
        source: spacedStudy,
      },
      {
        heading: "Start with a free check",
        paragraphs: [
          "The quick True Grade Level check offers an initial snapshot. Bring any surprising result back to real work you’ve seen. Outclass is the longer path if you want to map six subjects together and choose lessons from the skills your learner can already use.",
        ],
      },
    ],
  },
  {
    slug: "fix-hidden-math-gaps-asynchronous-learners",
    category: "gifted",
    publishedAt,
    title: "How to Spot and Fix Hidden Math Gaps in a Gifted or Asynchronous Learner",
    description: "Find the specific fraction, sign, ratio, or representation that stalls harder math, then fix the gap while preserving advanced work.",
    sections: [
      {
        heading: "Find the first uncertain step",
        paragraphs: [
          "A fast learner can use mental shortcuts for years before one familiar trick stops working. If a learner can solve an equation but repeatedly loses the negative sign, start with the line where the sign changes. Ask them to explain the move out loud, then give that single operation with smaller numbers. This makes it easier to tell whether the issue is signed operations, fractions, or the equation itself.",
          "Check two or three examples in different forms. A correct answer on one problem shows success on that problem. Their explanation on a second problem shows you whether they can use the same idea again.",
        ],
      },
      {
        heading: "Run a five-minute fraction check",
        paragraphs: [
          "Ask which is larger, 3/5 or 5/8, and invite the learner to justify the decision with a drawing. Comparing the numerators alone lands on the right answer here by accident. On the follow-up, use 4/5 and 7/10 so they have to consider the size of the pieces.",
        ],
        list: [
          "Ask them to place both fractions on the same number line, with 0, 1/2, and 1 marked.",
          "If their drawing uses two different wholes, agree on one unit and repeat.",
          "Have them represent the first pair as percentages, so the comparison is 60% and 62.5%.",
        ],
        source: elementaryMath,
      },
      {
        heading: "Borrow a representation they already trust",
        paragraphs: [
          "For a learner who likes programming, treat a fraction as a pair of values and write out what a common denominator preserves. Multiplying both entries by the same amount changes the representation without changing its value. Test that idea on 3/5 and 5/8 by converting to fortieths. Then ask them to explain why adding the same amount to both entries changes the value.",
          "For a visual learner, draw two strips of equal length and shade the amounts. After the comparison, ask them to return to the original equation and name the step they can now explain.",
        ],
      },
      {
        heading: "Keep the advanced work moving",
        paragraphs: [
          "If the same fraction mistake appears during a challenging algebra unit, spend a short block on the fraction skill before moving into the rest of the algebra task. On another day, give a changed version with no hints and inspect the reasoning. A successful explanation can earn a shorter review later. An uncertain explanation gives you a precise step to practice next.",
        ],
        source: spacedStudy,
      },
    ],
  },
  {
    slug: "affordable-alternatives-ai-private-schools",
    category: "homeschool",
    publishedAt,
    title: "Affordable Alternatives to $10,000+ AI Private Schools",
    description: "Compare realistic ways to combine subject acceleration, targeted tutoring, and shared learning time without committing to five-figure tuition.",
    sections: [
      {
        heading: "Decide what the tuition would buy you",
        paragraphs: [
          "Start with the part of the school day you want to change. One family might need math instruction beyond the class pace. Another might need dependable supervision, services, or a consistent peer group. Write down your two essentials and assess options against them. If an option leaves a supervision gap, add the hours you would need to cover before you compare costs.",
          "The $10,000 figure is a comparison budget. Ask each provider for its current tuition, required fees, and cancellation terms, then compare the specific services your family would actually use.",
        ],
      },
      {
        heading: "Try subject acceleration inside your current school",
        paragraphs: [
          "Ask the teacher what evidence would support moving up in one subject or compacting a unit. Bring a short sample your learner completed independently, a second sample showing transfer, and a specific request. For example, ask about a higher math group for one unit while keeping the learner’s current homeroom.",
          "Set a check-in date to see whether the new material is appropriately challenging. Put useful supports, such as checklists or assistive tools, into the trial as well.",
        ],
        source: { label: "University of Iowa Acceleration Institute overview", href: "https://www.accelerationinstitute.org/nation_empowered/" },
      },
      {
        heading: "Compare smaller combinations for the same problem",
        paragraphs: [
          "A family that needs help in one subject could try a library or open course resource with a short tutoring block. Families looking for more peer time could compare a local class, a co-op, and a project club. Get a quote and sample schedule for each, and find out who gives feedback on the work.",
        ],
        list: [
          "Add up curriculum, tutoring, class fees, devices, transportation, and the adult time needed to organize the week.",
          "Ask to see at least one week of actual assignments and feedback.",
          "Choose one outcome for a short trial, such as solving two unfamiliar ratio problems with an explanation.",
        ],
      },
      {
        heading: "Check state rules before changing enrollment",
        paragraphs: [
          "Home education and participation requirements depend on the state and program. Read your state education agency’s current guidance before changing enrollment or assuming a purchase qualifies for a reimbursement program. Keep school compliance records separate from an app’s practice reports, and ask the program which documents it accepts.",
        ],
        source: { label: "U.S. Department of Education directory of state regulations", href: "https://www.ed.gov/birth-grade-12-education/education-choice/state-regulation-of-private-and-home-schools" },
        related: { label: "Outclass state ESA guide", href: "/tools/esa-guide" },
      },
      {
        heading: "Use a baseline to choose the first experiment",
        paragraphs: [
          "Look for one subject that needs more challenge and one prerequisite that keeps getting in the way. Try a low-commitment option for each and look at the work after a few weeks. A subject skill map can help you choose the starting point. The schedule, supervision, and relationships still belong in your decision.",
        ],
      },
    ],
  },
  {
    slug: "learn-calculus-faster-if-you-code",
    category: "self-taught",
    publishedAt,
    title: "How to Learn Calculus Faster If You Already Know How to Code",
    description: "Turn functions and loops you already know into a concrete introduction to derivatives and integrals, complete with runnable JavaScript.",
    sections: [
      {
        heading: "Start with a function you can inspect",
        paragraphs: [
          "Imagine a simulated robot whose position in meters is t² after t seconds. Between seconds 2 and 3 it moves 5 meters, so its average speed over that interval is 5 meters per second. Between 2 and 2.1 seconds it moves 0.41 meters, averaging 4.1 meters per second. Shrinking the interval toward 2 lets you estimate the instantaneous speed there.",
          "Plot position against time. The slope of the line through two plotted positions gives the average rate. See how the line shifts as you move the second point closer to the first.",
        ],
        source: calculus,
      },
      {
        heading: "Turn a smaller step into an experiment",
        paragraphs: [
          "Run this JavaScript and compare the results. Predict the value before running it with a smaller step. The estimates approach 4, which matches the analytic derivative 2t evaluated at t = 2.",
          "To see why the example works, expand (2 + h)². Subtract 4 and divide the change by h to get 4 + h. As h approaches zero, that expression approaches 4. A program can help you notice the pattern. The algebra explains why it holds for arbitrarily small nonzero h.",
        ],
        code: "const position = t => t * t;\nfor (const h of [1, 0.1, 0.01]) {\n  const positionBefore = position(2);\n  const positionAfter = position(2 + h);\n  const change = positionAfter - positionBefore;\n  const speed = change / h;\n  console.log(h, speed.toFixed(2));\n}",
      },
      {
        heading: "Use a loop to accumulate change",
        paragraphs: [
          "Reverse the exercise. Suppose the robot’s speed is 2t, and you need its distance traveled from t = 0 to t = 2. Start with two one-second intervals. Sample the speed at the left edge of each interval, multiply by its width, and sum the two distances. With two intervals you estimate 2 meters. Split the same timespan into twenty intervals and the left-edge estimate is 3.8 meters. The triangular area under that straight line represents exactly 4 meters.",
          "Draw the rectangles for both estimates. The loop is a Riemann sum, and the picture shows which area each left-edge rectangle misses.",
        ],
        source: { label: "OpenStax explanation of the definite integral", href: "https://openstax.org/books/calculus-volume-1/pages/5-2-the-definite-integral" },
      },
      {
        heading: "Practice with a different shape",
        paragraphs: [
          "For a next task, graph a position that rises, levels out, then falls. Predict when its derivative is positive, zero, and negative. Verify with two measurements at each location, then explain the signs from the chart. If you get stuck at the division by a small interval, spend a few minutes practicing slope and units before you move on to derivative rules.",
        ],
        related: { label: "Math for coding prerequisite checker", href: "/tools/math-for-coding" },
      },
    ],
  },
  {
    slug: "why-smart-kids-fail-boring-homework",
    category: "gifted",
    publishedAt,
    title: "Why Smart Kids Fail Boring Homework and How Mastery Graphs Help",
    description: "Separate assignment completion from skill mastery, then test whether a learner needs more challenge, a specific support, or a missing prerequisite.",
    sections: [
      {
        heading: "Get a second sample before changing the workload",
        paragraphs: [
          "An unfinished worksheet can reflect many things. The exercises may repeat a skill the learner can already explain. Or one hard step may stall the page, even though conversation about the topic sounds advanced. Put two fresh questions in front of the learner, offer the supports they normally use, and ask them to show their reasoning. Include one question that uses the idea in a changed setting.",
          "Compare that work with the assignment. If the learner remembers the facts but cannot independently start the harder question, inspect the prerequisite before you increase the difficulty. If they can explain both examples, ask the teacher what could replace some repetition.",
        ],
      },
      {
        heading: "Draw a dependency map for one unit",
        paragraphs: [
          "For a unit about proportional reasoning, the map might go from multiplication and division to unit rates, then to scale drawings and graph interpretation. Label each step with the sample you observed, the support it took, and the next date you want to check it. A report of “eight problems unfinished” changes very little. A note that the learner can calculate a unit rate but reads the graph’s scale incorrectly gives you a way to help.",
        ],
        list: [
          "Use one task the learner has already seen and one with a new context.",
          "Keep their usual accommodations in place and note which ones they used.",
          "Record the example that changed your judgment about the skill.",
        ],
      },
      {
        heading: "Try compacting a skill they can show",
        paragraphs: [
          "Curriculum compacting starts with defining the unit’s goals and checking which skills the learner has already mastered. For a student who demonstrates two of the four objectives, consider shortening practice for those two and using the freed time for a related project or more advanced work. Agree on the change with their teacher and retain practice where the samples still show a gap.",
          "A different format may help with participation. For example, a learner might explain a ratio verbally before writing one worked step, or test an idea with manipulatives before drawing it. Preserve the skill you want to assess as you adjust the assignment.",
        ],
        source: compacting,
      },
      {
        heading: "Check later with an unfamiliar problem",
        paragraphs: [
          "Give a short follow-up on a later day. A learner who mastered the unit rate should be able to compare the speed of two machines even if the first lesson used recipes. Add this result to the map. Use it to decide whether to move ahead, teach one prerequisite, or ask about a support the learner still needs.",
        ],
        source: spacedStudy,
      },
    ],
  },
  {
    slug: "map-college-level-skills-without-degree",
    category: "self-taught",
    publishedAt,
    title: "Self-Taught Without a Degree? How to Map Your Real College-Level Skills",
    description: "Compare your projects and fresh problem-solving against public college coursework to chart strengths, prerequisites, and next steps.",
    sections: [
      {
        heading: "Pick a task that represents the subject",
        paragraphs: [
          "Start with a course assignment or published syllabus that matches the topic you want to benchmark. If you have built a web app with a database, you might check your engineering depth with a new requirement about concurrent writes. For discrete math, try a problem that asks for a written argument and a probability calculation. Write down the course, the specific topic, and what you were able to solve independently.",
          "Public course resources can supply benchmarks. For example, MIT OpenCourseWare publishes problem sets for Mathematics for Computer Science. Pick a task before reading the solution, and only look up the permitted reference material.",
        ],
        source: discreteMath,
      },
      {
        heading: "Separate building from explaining and transferring",
        paragraphs: [
          "Bring a project you know well and briefly explain one decision that mattered. Then change one condition and make a fresh prediction. If you selected a database index, explain how it helped the original query, then predict what happens when a new column becomes the most selective part of the filter. Test that prediction and keep the measured result with your explanation.",
          "Repeat that pattern across the subjects relevant to you. It may reveal strong implementation skills and less practice explaining quantitative evidence. That specific difference helps you choose a useful course or project.",
        ],
        list: [
          "Engineering. Design a feature with a failure mode, then test the failure case.",
          "Math and science. Explain your model’s assumptions and compare a prediction to data.",
          "Writing. Give someone a one-page explanation and revise after they flag an unclear claim.",
        ],
      },
      {
        heading: "Turn a surprising result into a next step",
        paragraphs: [
          "If you can implement a queue but cannot estimate the impact of a burst of arrivals, look at rates, distributions, and assumptions about independence. Work one numerical example with small counts, then return to the queue. If you can cite a study but struggle to explain its causal limits, practice identifying confounding variables before critiquing another paper.",
          "Pick one prerequisite you can revisit next week. Establish an example you can solve today, then test a new version after a few days.",
        ],
        source: spacedStudy,
      },
      {
        heading: "Keep the evidence with the map",
        paragraphs: [
          "A portfolio entry can include the task and link to the benchmark, the artifact, and a short note about independent work and references used. Date it so you can update the record as your skills change. A skill estimate describes specific capabilities from sampled work. Formal credit and credentials come from the institutions that award them.",
          "Outclass maps sampled skills across six subjects and makes it possible to share an anonymous snapshot. Keep the portfolio evidence nearby for readers who want to understand what you did.",
        ],
      },
    ],
  },
];

const readingSpeed = 200;

export function readingMinutes(post: BlogPost) {
  const words = post.sections.flatMap(({ heading, paragraphs, list = [], code }) => [
    heading, ...paragraphs, ...list, code ?? "",
  ]).join(" ").trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(words / readingSpeed));
}

export function blogDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(date));
}
