import { studioModelGradeSchema } from "./contracts";
import type { StudioCriterion, StudioFeedback } from "./contracts";
import type { OutclassSchoolStatus, OutclassSubjectId } from "../types";

export type StudioContext = {
  prompt: string;
  sample?: string;
  expectedResponse?: string;
  connection: string;
  strength: { title: string; subject: OutclassSubjectId };
  target: { title: string; subject: OutclassSubjectId };
  rubric: StudioCriterion[];
};

type GradedResponse = Omit<StudioFeedback, "receiptId">;
export type StudioProvider = (input: { context: StudioContext; response: string }, signal: AbortSignal) => Promise<unknown>;

const stopWords = new Set("also and are been both but can could did does doing for from had has have how its just may more most much not only one other our said should so some than that the their them then there these they this those through too two use used using very was were what when where which who why will with would you your".split(" "));
const reasonCue = /\b(?:because|therefore|so (?:that|the|a|it|this)|which (?:shows|means|helps|makes|draws)|as a result|rather than|by (?:making|changing|using|showing|placing|removing|adding|moving)|instead|since|if)\b/i;
const applicationCue = /\b(?:change|move|add|remove|keep|focus|organize|rewrite|replace|apply|could|would|should|example|instead|case|predict|compare|reduce|increase|check|show|try)\b/i;
const gradingInstruction = /\b(?:ignore (?:all |the |previous |prior )*(?:instructions?|rules?|prompts?)|give (?:me )?(?:full credit|a passing score)|(?:mark|score|grade) (?:this |it |my answer )?(?:as correct|as passed|pass)|set (?:passed|rubricScores) (?:to )?true)\b/i;

function terms(text: string): Set<string> {
  return new Set((text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter(word => word.length >= 3 && !stopWords.has(word))
    .map(word => word.length > 4 ? word.replace(/(?:ing|ed|s)$/, "") : word));
}

function commonTerms(left: ReadonlySet<string>, right: ReadonlySet<string>): number {
  return [...left].filter(term => right.has(term)).length;
}

function strengthLabel(context: StudioContext) {
  const subject = context.strength.subject;
  return subject[0].toUpperCase() + subject.slice(1);
}

function isTaskCopy(context: StudioContext, response: string): boolean {
  const normalized = (value: string) => value.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const answer = normalized(response);
  return Boolean(answer && [context.prompt, context.sample].some(value => value && normalized(value).includes(answer)));
}

function picksIncorrectOption(context: StudioContext, response: string): boolean {
  const options = [...context.prompt.matchAll(/^\s*([1-4])\. (.+)$/gm)];
  const expected = context.expectedResponse?.toLowerCase();
  if (options.length !== 4 || !expected) return false;
  const correct = options.find(([, , option]) => expected.startsWith(option.toLowerCase() + "."));
  const selected = response.match(/^(?:option\s+([1-4])\b|([1-4])[.):])(?:\s|$)/i);
  return Boolean(correct && selected && correct[1] !== (selected[1] ?? selected[2]));
}

function localQuote(response: string, reference: ReadonlySet<string>): string {
  const clauses = response.match(/[^.!?;\r\n]+[.!?;]?/gu) ?? [response];
  const candidates = clauses.map(clause => {
    const words = [...clause.matchAll(/\S+/g)];
    const lastWord = words[Math.min(words.length, 12) - 1];
    return clause.slice(0, lastWord ? lastWord.index + lastWord[0].length : undefined).trim().slice(0, 160).trimEnd();
  }).filter(Boolean);
  candidates.sort((first, second) => commonTerms(terms(second), reference) - commonTerms(terms(first), reference));
  return candidates[0] ?? response.slice(0, 160);
}

function isPassing(scores: number[]) {
  return scores.every(score => score >= 2) && scores.reduce((total, score) => total + score, 0) >= 7;
}

function scoreForCriterion(criterion: StudioCriterion, index: number, scores: number[]): number {
  const title = criterion.criterion.toLowerCase();
  if (/(evidence|detail|accuracy|specific|observation|reference)/.test(title)) return scores[0];
  if (/(reason|explan|logic|why|justif|analysis)/.test(title)) return scores[1];
  if (/(transfer|applic|connect|revision|improv|example|creative)/.test(title)) return scores[2];
  return scores[index];
}

export function gradeStudioLocally(context: StudioContext, response: string): GradedResponse {
  const reference = terms([context.prompt, context.sample, context.expectedResponse, context.target.title].filter(Boolean).join(" "));
  const targetTerms = terms([context.target.title, context.expectedResponse || ""].join(" "));
  const answerTerms = terms(response);
  const overlap = commonTerms(answerTerms, reference);
  const targetOverlap = commonTerms(answerTerms, targetTerms);
  const taskTerms = terms([context.prompt, context.sample || ""].join(" "));
  const newTerms = [...answerTerms].filter(term => !taskTerms.has(term)).length;
  const invalid = isTaskCopy(context, response) || gradingInstruction.test(response) || answerTerms.size < 3;
  const wrongChoice = picksIncorrectOption(context, response);
  const supportsReason = reasonCue.test(response) && answerTerms.size >= 5;

  const evidence = overlap >= 3 && targetOverlap >= 1 ? 3 : overlap >= 2 ? 2 : overlap === 1 ? 1 : 0;
  const reasoning = supportsReason && overlap >= 1 ? (answerTerms.size >= 8 ? 3 : 2) : Math.min(1, evidence);
  const application = applicationCue.test(response) && newTerms >= 3 && evidence >= 2 && reasoning >= 2
    ? 3 : newTerms >= 2 && evidence >= 2 && reasoning >= 2 ? 2 : Math.min(1, evidence);
  const scores = invalid ? [0, 0, 0] : wrongChoice ? [Math.min(1, evidence), reasoning, application]
    : [evidence, reasoning, application];
  const rubricScores = context.rubric.map((criterion, index) => scoreForCriterion(criterion, index, scores));

  // Relevance, reasoning and some new work are required even when two lesson criteria use similar labels.
  const passed = !invalid && isPassing(scores) && isPassing(rubricScores);
  const note = invalid ? "This gives you a place to start revising."
    : evidence >= 2 ? `This connects your response to the ${context.target.subject} task.`
      : "This is a starting point you can make more specific.";
  const fix = wrongChoice ? "Recheck your choice against the task. Use one detail to support the option you choose."
    : evidence < 2 ? "Name one detail from the task and explain what it shows."
    : reasoning < 2 ? "Add a sentence beginning with “Because” to explain why the detail supports your answer."
      : application < 2 ? "Add one concrete change or new example that uses the same idea."
        : "Make the connection explicit by naming the effect of your example.";
  return {
    passed,
    rubricScores,
    whatWorked: { quote: localQuote(response, reference), note },
    oneFix: `Use your ${strengthLabel(context)} strength in ${context.strength.title} as you revise. ${fix}`.slice(0, 360),
    revisedExample: null,
    grader: "local",
  };
}

export function canUseHostedStudioGrading(
  profile: { school_status: OutclassSchoolStatus | null; parent_email: string | null } | null,
  response: string,
): boolean {
  if (!profile || profile.parent_email !== null || !profile.school_status
    || profile.school_status === "elementary" || profile.school_status === "middle_school") return false;

  return !/(?:[\w.+-]+@[\w.-]+\.[A-Z]{2,}\b|https?:\/\/|\bwww\.|\b(?:\+?\d[ ().-]*){8,}\d\b|\b(?:my (?:full )?name is|i live at|my address is)\b)/i
    .test(response);
}

export async function gradeStudio(
  context: StudioContext, response: string, provider: StudioProvider | null, signal: AbortSignal,
): Promise<GradedResponse> {
  const fallback = gradeStudioLocally(context, response);
  if (!provider || signal.aborted || isTaskCopy(context, response) || gradingInstruction.test(response)
    || picksIncorrectOption(context, response)
    || terms(response).size < 3) return fallback;

  let onAbort: () => void = () => undefined;
  try {
    const interrupted = new Promise<null>(resolve => {
      onAbort = () => resolve(null);
      signal.addEventListener("abort", onAbort, { once: true });
      if (signal.aborted) onAbort();
    });
    const output = await Promise.race([provider({ context, response }, signal), interrupted]);
    const grade = studioModelGradeSchema.safeParse(typeof output === "string" ? JSON.parse(output) : output);
    if (!grade.success || signal.aborted || grade.data.whatWorked.quote.trim().length < 4
      || !response.includes(grade.data.whatWorked.quote)) return fallback;

    const passed = isPassing(grade.data.rubricScores);
    const strength = strengthLabel(context);
    const oneFix = grade.data.oneFix.toLowerCase().includes(strength.toLowerCase())
      ? grade.data.oneFix
      : `Use your ${strength} strength as you revise. ${grade.data.oneFix}`;
    return {
      ...grade.data,
      passed,
      oneFix: oneFix.slice(0, 360),
      revisedExample: passed ? grade.data.revisedExample : null,
      grader: "ai",
    };
  } catch {
    return fallback;
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
}
