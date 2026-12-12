import type { OutclassSubjectId } from "./types";

type Discovery = { subject?: OutclassSubjectId; more: boolean };

// Only interpret requests to explore the skill map. A subject-specific question
// (e.g. choosing a topic for an essay) belongs with the regular tutor.
export function topicIntent(question: string, afterChoices = false): Discovery | undefined {
  if (question.length > 180) return;
  const text = question.toLowerCase().replace(/[‘’']/g, "").replace(/\s+/g, " ").trim()
    .replace(/^(?:otto,? )?(?:(?:can|could|would) you )?(?:please )?/, "")
    .replace(/(?:,? please)?[?!.]*$/, "");
  if (afterChoices && /^(?:more|another one|something else|different ones|what else)$/.test(text)) return { more: true };
  if (/^(?:explore|show me|try) all subjects$/.test(text)) return { more: false };

  // Remove one known subject so "new math topic" and "new topic in math"
  // follow the same narrow grammar. Multiple subjects remain a chat request.
  let subject: OutclassSubjectId | undefined;
  const query = text.replace(/\b(?:(?:in|for|from) )?(math(?:s|ematics)?|arts?|science|reading|writing|engineering)\b/, (_, name: string) => {
    subject = name.startsWith("math") ? "math" : name === "art" ? "arts" : name as OutclassSubjectId;
    return "";
  }).replace(/\s+/g, " ").trim();
  const more = /\b(?:more|another|different|else)\b/.test(query);
  if (/^what (?:else )?(?:should|can|could) i (?:learn|explore|study|practice)(?: next)?$/.test(query)
    || /^(?:which|what) (?:topics?|skills?) (?:can|could|should) i (?:try|learn|explore|study|practice)(?: next)?$/.test(query))
    return { subject, more };

  const request = query.replace(/^(?:(?:help me )?(?:recommend|give|show|suggest|find|pick|choose|offer|teach)(?: me)?|i (?:want|would like) to (?:learn|try|explore)|lets (?:try|learn|explore)|learn|explore|try) /, "");
  const target = request.replace(/ (?:that )?i (?:havent|have not|have never|never|havent yet) (?:tried|studied|explored|learned|practiced|seen|started)(?: before| yet)?$/, "")
    .replace(/ (?:to (?:try|study|practice|explore|learn)|for me|from my skill map)$/, "");
  if (/^(?:(?:a|an|some|three|3) )?(?:(?:untried|unexplored|untested|unfamiliar|new|fresh|different|another|more|next) )?(?:topics?|subjects?|skills?)$/.test(target)
    || /^(?:something (?:new|different|else|fresh)|(?:a )?new thing)$/.test(target)
    || (target === "something" && request !== target)) return { subject, more };
}
