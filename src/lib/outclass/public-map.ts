import { z } from "zod";
import { badgeRarities } from "./badges";
import { MAX_OUTCLASS_GRADE } from "./grades";
import { outclassSubjectTitle, starterSubjects, type SubjectOption } from "./subjects";
import { configuredOutclassUrl, outclassPath } from "./routing";

export const mapSlugSchema = z.uuid();
export const publicMapSchema = z.object({
  grades: z.record(z.string(), z.number().min(0).max(MAX_OUTCLASS_GRADE).nullable()),
  peakDelta: z.object({
    subject: z.string().min(1),
    delta: z.number().int().min(-MAX_OUTCLASS_GRADE).max(MAX_OUTCLASS_GRADE),
  }).nullable(),
  velocity: z.number().int().nonnegative(),
  showcase: z.array(z.object({ id: z.string(), title: z.string(), rarity: z.enum(badgeRarities) })).max(3).default([]),
});

export function anonymousMapName(slug: string) {
  return "Learner " + slug.slice(0, 6).toUpperCase();
}

export function publicPeakLabel(peak: z.infer<typeof publicMapSchema>["peakDelta"], subjects: readonly SubjectOption[] = starterSubjects) {
  if (!peak) return "Starting grade unavailable";
  const sign = peak.delta > 0 ? "+" : "";
  return `${sign}${peak.delta} grade ${Math.abs(peak.delta) === 1 ? "level" : "levels"} in ${outclassSubjectTitle(subjects, peak.subject)}`;
}

export function mapImagePath(slug: string, download = false) {
  return "/api/outclass/og?" + new URLSearchParams(download ? { slug, download: "1" } : { slug });
}

export function mapPublicHref(slug: string, brandedHost: boolean) {
  const path = "/share/" + encodeURIComponent(slug);
  return configuredOutclassUrl(path)?.href ?? outclassPath(path, brandedHost);
}
