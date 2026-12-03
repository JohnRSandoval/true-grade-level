import type { DashboardNode } from "./dashboard";
import type { OutclassMasteryStatus } from "./types";

export type MapEvidence = { status: OutclassMasteryStatus }
  | { status: "inferred_mastered"; source: DashboardNode };

export function prerequisiteMastery(nodes: DashboardNode[]): Map<string, MapEvidence> {
  const proof = new Map<string, MapEvidence>(nodes.map(node => [node.id, { status: node.status }]));
  const nodesById = new Map(nodes.map(node => [node.id, node]));
  const directlyMastered = nodes.filter(node => node.status === "mastered").sort((a, b) => a.slug.localeCompare(b.slug));
  const visited = new Set(directlyMastered.map(node => node.id));
  const queue = directlyMastered.map(node => ({ node, source: node }));

  // Traverse only prerequisite edges. Starting all known proofs together picks the closest evidence.
  for (let index = 0; index < queue.length; index++) {
    const { node, source } = queue[index];
    for (const id of node.prerequisite_ids) {
      const prerequisite = nodesById.get(id);
      if (!prerequisite || visited.has(id)) continue;
      visited.add(id);
      if (prerequisite.status !== "unmapped") continue;
      queue.push({ node: prerequisite, source });
      // Preserve direct observations of a gap or partial progress.
      proof.set(id, { status: "inferred_mastered", source });
    }
  }
  return proof;
}

type PathNode = { id: string; title: string; status: string; prerequisite_ids: string[] };

// Return an observed prerequisite gap and the actual chain of skills it supports.
export function foundationPath(nodes: readonly PathNode[], targetId: string): { id: string; title: string }[] {
  const byId = new Map(nodes.map(node => [node.id, node]));
  const target = byId.get(targetId);
  if (!target) return [];
  const seen = new Set([targetId]);
  const queue = [[target]];
  for (const path of queue) {
    for (const id of path[0].prerequisite_ids) {
      const prior = byId.get(id);
      if (!prior || seen.has(id)) continue;
      seen.add(id);
      const longer = [prior, ...path];
      if (prior.status === "gap") return longer.map(({ id, title }) => ({ id, title }));
      queue.push(longer);
    }
  }
  return [];
}
