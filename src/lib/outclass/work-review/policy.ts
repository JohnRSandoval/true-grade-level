import type { OutclassProfile } from "../types";
import { canUseHostedStudioGrading } from "../studio/grader";

type Profile = Pick<OutclassProfile, "parent_email" | "school_status" | "guardian_verified_at" | "account_role">;

export function canReviewWork(profile: Profile | null, managed: boolean) {
  return !managed && profile?.account_role === "learner" && profile.guardian_verified_at === null
    && canUseHostedStudioGrading(profile, "");
}
