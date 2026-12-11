import { randomInt, randomUUID } from "node:crypto";
import { challengeFor } from "@/lib/outclass/lessons/challenges";
import { sequenceOrder } from "@/lib/outclass/adaptive-order";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { SkillCheck } from "@/components/outclass/learn/SkillCheck";
import { SkillPractice } from "@/components/outclass/learn/SkillPractice";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { requireOutclassAccount } from "@/lib/outclass/auth";
import { sealOutclassSelection } from "@/lib/outclass/item-selection";
import { outclassPath } from "@/lib/outclass/routing";
import { checkDay, checkReceiptKey, getCheckItems, readCheckResult, readCheckpoints, workedSkillExample } from "@/lib/outclass/skill-check";
import { skillCheckPath } from "@/lib/outclass/skill-check-contract";
import { skillPracticeSteps } from "@/lib/outclass/skill-practice-steps";
import "./skill-check.css";

export const metadata: Metadata = { title: "Outclass skill check", robots: { index: false, follow: false } };

export default async function SkillCheckPage({ params, searchParams }: {
  params: Promise<{ nodeId: string }>;
  searchParams: Promise<{ mode?: string; step?: string }>;
}) {
  const nodeId = z.uuid().safeParse((await params).nodeId).data;
  if (!nodeId) notFound();
  const query = await searchParams;
  const path = "/learn/check/" + nodeId;
  const practice = query.mode === "practice";
  const mapping = query.mode === "map";
  const { database, learnerId, brandedHost } = await requireOutclassAccount(path + (practice ? "?mode=practice" : mapping ? "?mode=map" : ""));
  const { data: node, error } = await database.from("outclass_skill_nodes")
    .select("slug,title,subject_id,prerequisite_ids").eq("id", nodeId).maybeSingle();
  if (error) throw error;
  if (!node) notFound();

  const steps = skillPracticeSteps(node);
  const focus = typeof query.step === "string" && /^[0-2]$/.test(query.step) ? Number(query.step) : null;
  const map = outclassPath("/dashboard?tab=map&subject=" + encodeURIComponent(node.subject_id), brandedHost);
  const check = skillCheckPath(nodeId, brandedHost);
  const day = checkDay();
  const receipt = checkReceiptKey(nodeId, day);
  const admin = createOutclassAdminClient();
  const initial = !practice && admin ? await readCheckResult(admin, learnerId, receipt) : null;
  const saved = !practice && !initial && admin ? await readCheckpoints(admin, learnerId, receipt) : [];
  const checkItems = !practice && !initial && admin ? await getCheckItems(admin, learnerId, nodeId, node.slug, day, saved[0]?.assignment) : null;
  const selection = checkItems ? sealOutclassSelection(learnerId, receipt, checkItems.bankIds) : null;
  const example = practice && admin ? await workedSkillExample(admin, node) : null;
  // Unscored rehearsal uses a new example, separate from the four signed
  // verification items. No question-bank keys are sent to the browser.
  const challenge = practice ? challengeFor(node.slug, randomInt(4)) : undefined;
  const order = practice ? sequenceOrder(randomUUID(), node.slug, steps.length) : [];

  return <main className="oc-map-check">
    {practice ? <SkillPractice order={order} rehearsal={challenge && {
      prompt: challenge.prompt, answer: challenge.options[challenge.correctIndex], hint: challenge.hints?.[0], explanation: challenge.explanation, exhibit: challenge.exhibit,
    }} skillId={nodeId} brandedHost={brandedHost} title={node.title} steps={steps} focus={focus} check={check} map={map} example={example} />
      : <SkillCheck mapping={mapping} skillId={nodeId} brandedHost={brandedHost} title={node.title} day={day} questions={selection && checkItems ? checkItems.items.map(item => item.question) : []}
        selection={selection} initial={initial} savedAnswers={saved.map(p => p.choice)}
        endpoint={outclassPath(path + "/complete", brandedHost)} map={map} practice={skillCheckPath(nodeId, brandedHost, -1)} />}
  </main>;
}
