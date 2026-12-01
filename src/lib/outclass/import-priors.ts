import "server-only";

import { awaitingReveal, getPublicSkillMap, scoreAttempt } from "@/lib/pilot-diagnostic";
import { getPilotOwner } from "@/lib/pilot-owner";
import { readOwnedAttempt } from "@/lib/pilot-storage";

export async function getImportedPriors(slug: string) {
  const owner = await getPilotOwner();
  const attempt = owner ? await readOwnedAttempt(slug, owner) : null;
  if (attempt?.completed_at && !awaitingReveal(attempt)) {
    const result = scoreAttempt(attempt);
    const { domainScores } = result;
    return {
      math: domainScores.quantitative_math.answeredCount ? domainScores.quantitative_math.score : null,
      engineering: domainScores.systems_and_cs.answeredCount ? domainScores.systems_and_cs.score : null,
      reading: domainScores.verbal_and_rhetoric.answeredCount ? domainScores.verbal_and_rhetoric.score : null,
      science: domainScores.scientific_reasoning.answeredCount ? domainScores.scientific_reasoning.score : null,
    };
  }

  if (!slug.startsWith("share_")) return null;
  const shared = await getPublicSkillMap(slug);
  return shared ? {
    math: shared.scores.quantitative_math,
    engineering: shared.scores.systems_and_cs,
    reading: shared.scores.verbal_and_rhetoric,
    science: shared.scores.scientific_reasoning,
  } : null;
}
