import Link from "next/link";
import { ArrowRight } from "lucide-react";

type BridgePreview = { strength: string; target: string; skill: string };

type Props =
  | { mode: "sprint"; slug: string; missed: number; aced: boolean; preview: BridgePreview | null }
  | { mode: "legacy"; slug: string }
  | { mode: "public" };

export function OutclassBridgeCard(props: Props) {
  const href = props.mode === "public" ? "/outclass"
    : "/outclass/onboarding?" + new URLSearchParams({ import: props.slug, ref: "3min-check" });
  const text = props.mode !== "sprint" ? "Practice with Outclass"
    : props.missed > 0 ? `You missed ${props.missed} ${props.missed === 1 ? "question" : "questions"}.`
      : props.aced ? "You aced the 3-minute sprint." : "Find your next challenge.";

  return (
    <section className="sprint-bridge" aria-labelledby="sprint-bridge-heading">
      <div>
        <p className="sprint-bridge-kicker"><Link href="/outclass">Outclass.</Link></p>
        <h2 id="sprint-bridge-heading">{text}</h2>
        {props.mode === "sprint" ? <>
          <p>{props.missed > 0
            ? "Unlock the full explanations and start practicing your biggest gap."
            : "See how far your skills go through College Yr 6."}</p>
          {props.preview && <p className="sprint-bridge-preview">
            Use your <strong>{props.preview.strength}</strong> strength to practice <strong>{props.preview.target}</strong>.
            <span>{props.preview.skill}</span>
          </p>}
        </> : <p>{props.mode === "legacy"
          ? "Use this result to give your Outclass baseline a starting point."
          : "Explore short lessons that use a strength to teach the next skill."}</p>}
      </div>
      <div className="sprint-bridge-action">
        <Link href={href} className="sprint-result-button btn-primary">
          {props.mode === "sprint" ? "Create Free Outclass Account & Save My Map"
            : props.mode === "legacy" ? "Use this result in Outclass" : "Explore Outclass"}
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
        {props.mode === "sprint" && <p>100% free. Keeps your 3-minute baseline and opens interactive bridges, streaks, and 10–60 minute maps.</p>}
      </div>
    </section>
  );
}
