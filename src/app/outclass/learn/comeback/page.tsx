import { randomInt, randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { ComebackRound } from "@/components/outclass/learn/ComebackRound";
import { requireOutclassAccount } from "@/lib/outclass/auth";
import { graphForLearner } from "@/lib/outclass/dashboard";
import { comebackTargets } from "@/lib/outclass/learning-plan";
import { comebackCard } from "@/lib/outclass/lessons/comeback";
import { outclassPath } from "@/lib/outclass/routing";
import { learnerSkillStates } from "@/lib/outclass/skill-evidence";
import "../check/[nodeId]/skill-check.css";

export const metadata: Metadata = { title: "Outclass comeback round", robots: { index: false, follow: false } };

export default async function ComebackPage() {
  const { database, learnerId, brandedHost } = await requireOutclassAccount("/learn/comeback");
  const [catalog, states] = await Promise.all([
    database.from("outclass_skill_nodes").select("*"),
    learnerSkillStates(database, learnerId),
  ]);
  const dashboard = outclassPath("/dashboard", brandedHost);
  const targets = catalog.error || states.error ? null : comebackTargets(graphForLearner(catalog.data, states.data));
  if (!targets?.length) return <main className="oc-map-check"><section className="oc-check-body">
    <h1>Comeback round</h1>
    <p>{targets ? "You’re caught up. Try a new topic on your skill map." : "We couldn’t load your practice round. Try again from your dashboard."}</p>
    <a className="oc-inline-link" href={targets ? dashboard + "?tab=map" : dashboard}>{targets ? "Open skill map" : "Back to dashboard"}</a>
  </section></main>;
  const seed = randomUUID();
  const cards = targets.map(target => comebackCard(target, seed, randomInt(4)));
  return <main className="oc-map-check"><ComebackRound key={seed} cards={cards} brandedHost={brandedHost} /></main>;
}
