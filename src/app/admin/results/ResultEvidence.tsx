"use client";

import { useState } from "react";
import { SpikyRadarChart, type RadarDomainValues } from "@/components/SpikyRadarChart";
import { SubSkillDrawer, type SkillSelection } from "@/components/SubSkillDrawer";
import type { DomainId } from "@/lib/domains";
import type { resultEvidence } from "@/lib/pilot-diagnostic";

export function ResultEvidence({ scores, evidence, strongest }: {
  scores: Record<DomainId, RadarDomainValues>;
  evidence: ReturnType<typeof resultEvidence>;
  strongest: DomainId | null;
}) {
  const [selection, setSelection] = useState<SkillSelection | null>(null);

  return (
    <>
      <div className="mx-auto mt-6 max-w-lg">
        <SpikyRadarChart primaryName="Learner" primaryScores={scores} selectedDomain={selection?.domain}
          onSelectDomain={(domain) => setSelection(selection?.domain === domain ? null : { domain })} />
      </div>
      <SubSkillDrawer evidence={evidence} strongest={strongest} selection={selection} onSelect={setSelection} />
    </>
  );
}
