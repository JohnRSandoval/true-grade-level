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
      queue.push({ node: prerequisite, source });
      // Preserve direct observations of a gap or partial progress.
      if (prerequisite.status === "unmapped") proof.set(id, { status: "inferred_mastered", source });
    }
  }
  return proof;
}
