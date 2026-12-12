import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { skillPracticeSteps } from "@/lib/outclass/skill-practice-steps";
import { LessonRunner } from "@/components/outclass/learn/LessonRunner";
import { TactileLink } from "@/components/outclass/ui/TactileButton";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { requireOutclassAccount } from "@/lib/outclass/auth";
import { readLessonRouteId } from "@/lib/outclass/lessons/route-id";
import { readLatestRun, showLessonRun } from "@/lib/outclass/lessons/service";
import { outclassPath } from "@/lib/outclass/routing";
import "./lesson.css";

export const metadata: Metadata = { title: "Outclass lesson", robots: { index: false, follow: false } };

export default async function LearnPage({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  const route = readLessonRouteId(lessonId);
  if (!route) notFound();

  const path = "/learn/" + lessonId;
  const { database, learnerId, brandedHost } = await requireOutclassAccount(path);
  const dashboard = outclassPath("/dashboard", brandedHost);
  const db = createOutclassAdminClient();
  if (!db) {
    return <main className="oc-account"><h1>Lesson unavailable</h1>
      <p>Lesson storage is temporarily unavailable.</p>
      <TactileLink href={dashboard}>Back to dashboard</TactileLink>
    </main>;
  }

  const [{ data: skills, error }, latest, { data: profile }] = await Promise.all([
    database.from("outclass_skill_nodes").select("id,slug,title,subject_id").in("id", [route.sourceId, route.targetId]),
    readLatestRun(db, learnerId, route),
    database.from("outclass_profiles").select("xp").eq("user_id", learnerId).maybeSingle(),
  ]);
  if (error) throw error;
  const target = skills?.find(skill => skill.id === route.targetId);
  const source = skills?.find(skill => skill.id === route.sourceId);
  if (!target || !source) notFound();
  const initial = latest ? await showLessonRun(db, learnerId, latest) : null;

  return <LessonRunner
    method={skillPracticeSteps(target)} slug={target.slug} skillId={target.id} subject={target.subject_id} brandedHost={brandedHost}
    initial={initial}
    startingXp={profile?.xp ?? 0}
    source={source.title}
    title={target.title}
    dashboard={dashboard}
    endpoint={outclassPath(path + "/attempt", brandedHost)}
    studioEndpoint={brandedHost ? "/api/outclass/grade-response" : "/outclass/api/grade-response"}
    flagEndpoint={brandedHost ? "/api/outclass/flag-item" : "/outclass/api/flag-item"}
  />;
}
