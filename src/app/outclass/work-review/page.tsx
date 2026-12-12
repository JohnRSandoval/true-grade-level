import type { Metadata } from "next";
import { z } from "zod";
import { WorkReview } from "@/components/outclass/work-review/WorkReview";
import { requireOutclassAccount } from "@/lib/outclass/auth";
import { outclassPath } from "@/lib/outclass/routing";
import { canReviewWork } from "@/lib/outclass/work-review/policy";
import styles from "./review.module.css";

export const metadata: Metadata = { title: "Review my work", robots: { index: false, follow: false } };

export default async function WorkReviewPage({ searchParams }: { searchParams: Promise<{ skill?: string; mode?: string }> }) {
  const search = await searchParams;
  const skillId = z.uuid().safeParse(search.skill).data;
  const mode = search.mode === "lesson" ? "lesson" : "review";
  const { brandedHost, database, learnerId, isChild } = await requireOutclassAccount("/work-review?mode=" + mode + (skillId ? "&skill=" + skillId : ""));
  const [profile, skill] = await Promise.all([
    isChild ? null : database.from("outclass_profiles").select("school_status,parent_email,guardian_verified_at,account_role")
      .eq("user_id", learnerId).maybeSingle(),
    skillId ? database.from("outclass_skill_nodes").select("title").eq("id", skillId).maybeSingle() : null,
  ]);
  const enabled = canReviewWork(profile?.data ?? null, isChild) && !!process.env.OPENAI_API_KEY;
  return <main className={styles.page}>
    <a className="oc-inline-link" href={outclassPath("/dashboard", brandedHost)}>← Dashboard</a>
    <h1>Study from a photo</h1>
    <WorkReview initialMode={mode} brandedHost={brandedHost} enabled={enabled} skillId={skill?.data ? skillId : undefined} title={skill?.data?.title} />
    <p className={styles.note}>This is practice. Check Otto’s reading against your page before revising. Your grade and XP won’t change.</p>
  </main>;
}
