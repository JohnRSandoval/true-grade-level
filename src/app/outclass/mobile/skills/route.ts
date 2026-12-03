import { foundationPath } from "@/lib/outclass/mastery-graph";
import { learnerSkillStates } from "@/lib/outclass/skill-evidence";
import { getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";
import { createOutclassAdminClient } from "@/lib/outclass/admin";
import { checkDay, checkReceiptKey, getCheckItems, readCheckResult, readCheckpoints, workedSkillExample } from "@/lib/outclass/skill-check";
import { sealOutclassSelection } from "@/lib/outclass/item-selection";
import { z } from "zod";

export const dynamic = "force-dynamic";
function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(request: Request) {
  const session = await getOutclassSession(await getOutclassHost());
  if (session.status === "unavailable") return reply({ error: "Learning is temporarily unavailable." }, 503);
  if (session.status !== "verified") return reply({ error: "Sign in to practice." }, 401);
  const learner = session.learnerId;
  if (!learner) return reply({ error: "Open a learner profile to practice." }, 403);
  const nodeId = new URL(request.url).searchParams.get("id");
  if (nodeId === null) {
    const [nodes, states] = await Promise.all([
      session.database.from("outclass_skill_nodes").select("id,title,subject_id,grade_equivalent,prerequisite_ids").order("grade_equivalent").order("slug"),
      learnerSkillStates(session.database, learner),
    ]);
    if (nodes.error || states.error) return reply({ error: "Your skill map could not be loaded." }, 503);
    const statuses = new Map(states.data.map(state => [state.skill_node_id, state]));
    const skills = nodes.data.map(node => ({ ...node, status: statuses.get(node.id)?.status ?? "unmapped",
      missedPrompts: statuses.get(node.id)?.missedPrompts }));
    return reply({ skills: skills.map(skill => ({ ...skill, foundation: foundationPath(skills, skill.id) })) });
  }
  if (!z.uuid().safeParse(nodeId).success) return reply({ error: "Unknown skill." }, 400);
  const db = createOutclassAdminClient();
  if (!db) return reply({ error: "Skill checks are temporarily unavailable." }, 503);
  const node = await session.database.from("outclass_skill_nodes").select("slug,subject_id,prerequisite_ids").eq("id", nodeId).maybeSingle();
  if (node.error) return reply({ error: "Could not load this skill." }, 503);
  if (!node.data) return reply({ error: "Skill not found." }, 404);
  const day = checkDay();
  const receipt = checkReceiptKey(nodeId, day);
  const result = await readCheckResult(db, learner, receipt);
  if (result) return reply({ day, result, questions: [] });
  const expanded = new URL(request.url).searchParams.get("format") === "2";
  const saved = expanded ? await readCheckpoints(db, learner, receipt) : [];
  const [items, example] = await Promise.all([
    getCheckItems(db, learner, nodeId, node.data.slug, day, saved[0]?.assignment, !expanded),
    workedSkillExample(db, node.data),
  ]);
  const selection = items && sealOutclassSelection(learner, receipt, items.bankIds);
  if (!items || !selection) return reply({ error: "Practice questions for this skill are temporarily unavailable." }, 503);
  return reply({ day, selection, example, ...(expanded && { savedAnswers: saved.map(p => p.choice) }), questions: items.items.map(item => item.question) });
}
