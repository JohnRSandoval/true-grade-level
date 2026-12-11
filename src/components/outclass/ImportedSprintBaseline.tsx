import { ArrowRight, Check } from "lucide-react";
import { dashboardLessonPath, type DashboardBridge } from "@/lib/outclass/dashboard";
import type { SprintBaselineAnswer } from "@/lib/outclass/sprint-import-preview";
import { TactileLink } from "./ui/TactileButton";
import "./imported-sprint-baseline.css";

export function ImportedSprintBaseline({ responses, bridge, brandedHost }: {
  responses: SprintBaselineAnswer[]; bridge: DashboardBridge | null; brandedHost: boolean;
}) {
  const review = responses.filter(answer => answer.correct !== true);
  const skipped = review.filter(answer => answer.correct === null).length;
  const missed = review.length - skipped;
  return (
    <section className="oc-imported-baseline" aria-labelledby="oc-imported-baseline-title">
      <div className="oc-imported-baseline-summary">
        <div>
          <h2 id="oc-imported-baseline-title"><Check size={19} aria-hidden="true" /> 3-minute check saved</h2>
          <p>Your results are now part of your skill map.</p>
        </div>
        {bridge && <TactileLink href={dashboardLessonPath(bridge, brandedHost)}>
          Open lesson <ArrowRight size={16} aria-hidden="true" />
        </TactileLink>}
      </div>
      {bridge && <p className="oc-imported-baseline-connection">Use {bridge.source.title} to practice {bridge.target.title}.</p>}
      {review.length > 0 && <details>
        <summary>Review answers · {[missed && missed + " missed", skipped && skipped + " skipped"].filter(Boolean).join(" · ")}</summary>
        <ol>
          {review.map(answer => <li key={answer.item_id}>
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
