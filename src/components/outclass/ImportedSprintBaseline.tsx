import { ArrowRight, Check } from "lucide-react";
import { dashboardLessonPath, type DashboardBridge } from "@/lib/outclass/dashboard";
import type { SprintBaselineAnswer } from "@/lib/outclass/sprint-import-preview";
import { TactileLink } from "./ui/TactileButton";
import "./imported-sprint-baseline.css";

export function ImportedSprintBaseline({ responses, bridge, brandedHost }: {
  responses: SprintBaselineAnswer[]; bridge: DashboardBridge | null; brandedHost: boolean;
}) {
  const missed = responses.filter(answer => answer.correct !== true);
  return (
    <section className="oc-imported-baseline" aria-labelledby="oc-imported-baseline-title">
      <div className="oc-imported-baseline-summary">
        <div>
          <h2 id="oc-imported-baseline-title"><Check size={19} aria-hidden="true" /> 3-minute baseline saved</h2>
          <p>Your sprint results are on your map.</p>
        </div>
        {bridge && <TactileLink href={dashboardLessonPath(bridge, brandedHost)}>
          Start your bridge <ArrowRight size={16} aria-hidden="true" />
        </TactileLink>}
      </div>
      {bridge && <p className="oc-imported-baseline-connection">Use {bridge.source.title} to practice {bridge.target.title}.</p>}
      {missed.length > 0 && <details>
        <summary>Review {missed.length} missed {missed.length === 1 ? "question" : "questions"}</summary>
        <ol>
          {missed.map(answer => <li key={answer.item_id}>
            <strong>{answer.prompt}</strong>
            <p>{answer.choice === null ? "Skipped this question." : "Your answer: " + answer.options[answer.choice]}</p>
            <p>Correct answer: {answer.options[answer.correctIndex]}</p>
            <p>{answer.explanation}</p>
          </li>)}
        </ol>
      </details>}
    </section>
  );
}
