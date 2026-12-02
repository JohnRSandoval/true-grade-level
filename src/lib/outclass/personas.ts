import type { SubjectGrades } from "./dashboard";
import { onboardingPersonaDefaults, type OnboardingDraft } from "./onboarding";
import type { OutclassSubjectId } from "./types";

type ContentItem = { title: string; detail: string };

export type PersonaFunnel = {
  path: `/for-${string}`;
  metaTitle: string;
  metaDescription: string;
  audience: string;
  headline: string;
  intro: string;
  goal: NonNullable<OnboardingDraft["primaryGoal"]>;
  sample: string;
  strength: OutclassSubjectId;
  grades: SubjectGrades;
  bridge: { from: string; to: string; description: string };
  benefitsHeading: string;
  benefits: readonly ContentItem[];
  faq: readonly { question: string; answer: string }[];
};

export const outclassPersonas = {
  homeschool: {
    path: "/for-homeschool",
    metaTitle: "Outclass for homeschool families",
    metaDescription: "Estimate your homeschool learner’s level across six subjects, find hidden gaps, and plan what to teach next.",
    audience: "Homeschool families",
    headline: "Map all six subjects from kindergarten to college without paying $10,000 a year.",
    intro: "See where your child is ready to move ahead and where a little practice would help. Start with a baseline that gives you a separate view of each subject.",
    goal: onboardingPersonaDefaults.homeschool.primaryGoal,
    sample: "A sixth-grade homeschool learner",
    strength: "science",
    grades: { reading: 7, writing: 5, math: 9, science: 9, engineering: 6, arts: 7 },
    bridge: {
      from: "Comparing two science trials",
      to: "Writing a supported claim",
      description: "Use the evidence from an experiment to write a claim, give one reason, and cite a result that supports it.",
    },
    benefitsHeading: "A clearer plan for the next school week",
    benefits: [
      { title: "See each subject separately", detail: "Get grade-equivalent estimates in reading, writing, math, science, engineering, and arts, from kindergarten through college year six." },
      { title: "Find small gaps inside strong subjects", detail: "A learner might solve equations fluently and still need a short lesson on when a proportion is valid. Use the map to choose that lesson." },
      { title: "Keep a record of progress", detail: "Use weekly Learning Velocity and mastered skills in your learning records. If you use an ESA, check your state’s current rules for what documentation it requires." },
    ],
    faq: [
      { question: "Do I need to pick one grade for my child?", answer: "Choose a starting school stage and grade during setup. The diagnostic estimates a separate level for each of six subjects, so the results can show different levels." },
      { question: "Can a child create an account alone?", answer: "Younger learners need parent or guardian approval before they can access learning activities. Families can view the example skill map while enrollment is unavailable." },
      { question: "Can I use the map as an ESA receipt?", answer: "The map helps you keep learning records. For payment or reimbursement, check which records your state program accepts." },
    ],
  },
  gifted: {
    path: "/for-gifted",
    metaTitle: "Outclass for gifted and twice-exceptional learners",
    metaDescription: "Get a separate starting point in each subject and use what comes easily to tackle material that’s harder. Outclass covers school through college year six.",
    audience: "Gifted and twice-exceptional learners",
    headline: "Bored in class? Skip the busywork and move at your real pace.",
    intro: "If you can debug a program but writing an argument still feels hard, both things belong on your map. Find your next challenge in each subject.",
    goal: onboardingPersonaDefaults.gifted.primaryGoal,
    sample: "A ninth grader who builds software",
    strength: "engineering",
    grades: { reading: 10, writing: 8, math: 12, science: 11, engineering: 14, arts: 9 },
    bridge: {
      from: "Debugging a program",
      to: "Testing a written argument",
      description: "Trace a claim the way you trace a bug. Find a weak assumption and test it with a counterexample.",
    },
    benefitsHeading: "Challenge in the subjects where you’re ready",
    benefits: [
      { title: "See where you’re ready for harder work", detail: "Age and school grade provide context. Your answers determine the starting level in each subject." },
      { title: "Spend practice time on the gaps that matter", detail: "A first map shows which prerequisites need work. Use what you already do well to work through them." },
      { title: "Keep going beyond high school", detail: "When you’re ready, follow a skill path into college-level material through year six." },
    ],
    faq: [
      { question: "What if my strongest and weakest subjects are years apart?", answer: "The map keeps those results separate. Outclass can suggest harder work in one subject and a short prerequisite lesson in another." },
      { question: "How long does it take to get a first map?", answer: "Choose 10 or 15 minutes for a quick starting point, or 30 or 60 minutes for a more detailed view across the six subjects." },
      { question: "Do I have to finish a lesson in one sitting?", answer: "You can work at your own pace. Outclass saves completed practice and schedules short follow-ups for skills you’ve worked on." },
    ],
  },
  "self-taught": {
    path: "/for-self-taught",
    metaTitle: "Outclass for self-taught builders",
    metaDescription: "Benchmark the engineering, math, science, and writing you’ve learned independently. Use your strengths to work through gaps and share a six-subject map.",
    audience: "Self-taught builders",
    headline: "No degree required. Map your real college-level skills and close the gaps holding you back.",
    intro: "Projects can teach you a lot without showing where the next gap is. See what your experience adds up to and pick a skill worth learning next.",
    goal: onboardingPersonaDefaults["self-taught"].primaryGoal,
    sample: "An independent builder who learned on the job",
    strength: "engineering",
    grades: { reading: 12, writing: 11, math: 13, science: 12, engineering: 16, arts: 10 },
    bridge: {
      from: "Filtering data in a loop",
      to: "Conditional probability",
      description: "Filter a set of outcomes to keep just the cases that meet a condition, then count how many of those cases match the event.",
    },
    benefitsHeading: "A starting point for your next project",
    benefits: [
      { title: "See what your projects taught you", detail: "Estimate depth in engineering, math, science, writing, and the other subjects through college year six." },
      { title: "Use skills that already feel familiar", detail: "Connect loops to probability, rate-of-change intuition to calculus, or debugging to writing a stronger argument." },
      { title: "Share the shape of your learning", detail: "If you choose to publish your six-subject map, the link shows your current levels and learning pace." },
    ],
    faq: [
      { question: "What should I select if I’m out of school?", answer: "Choose Out of school in the first step. The baseline estimates your subject levels without asking you to choose a current grade." },
      { question: "Will the map give me college credit?", answer: "Use your college’s assessment process for course credit. The map gives you a starting estimate for choosing what to study." },
      { question: "Do I have to publish my results?", answer: "Your map starts private. Eligible accounts can publish a snapshot and turn the public link off at any time." },
    ],
  },
} satisfies Record<string, PersonaFunnel>;

export type OutclassPersona = keyof typeof outclassPersonas;
