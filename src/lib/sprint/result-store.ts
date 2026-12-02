import "server-only";

import { cache } from "react";
import { getPublicSkillMap } from "../pilot-diagnostic";
import { readOwnedAttempt } from "../pilot-storage";
import { SPRINT_SHARE_TOKEN } from "./contract";
import { legacyResultMap, sprintResultMap } from "./result-map";
import { readOwnedSprint, readPublicSprint } from "./store";

export const getOwnedCheckAttempt = cache(async (id: string, owner: string) => {
  let sprintFailure: unknown;
  try {
    const sprint = await readOwnedSprint(id, owner);
    if (sprint) return { sprint, legacy: null };
  } catch (error) {
    sprintFailure = error;
  }
  const legacy = await readOwnedAttempt(id, owner);
  if (!legacy && sprintFailure) throw sprintFailure;
  return { sprint: null, legacy };
});

export const getPublicCheckResult = cache(async (token: string) => {
  if (SPRINT_SHARE_TOKEN.test(token)) {
    const snapshot = await readPublicSprint(token);
    return snapshot ? { map: sprintResultMap(snapshot), legacy: null } : null;
  }
  const legacy = await getPublicSkillMap(token);
  return legacy ? { map: legacyResultMap(legacy), legacy } : null;
});
