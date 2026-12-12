import Link from "next/link";
import { ArrowRight } from "lucide-react";

type BridgePreview = { strength: string; target: string; skill: string };

type Props =
  | { mode: "sprint"; slug: string; missed: number; aced: boolean; preview: BridgePreview | null }
  | { mode: "legacy"; slug: string }
  | { mode: "public" };

export function saveMapHref(slug: string) {
  return "/outclass/onboarding?" + new URLSearchParams({ import: slug, ref: "3min-check" });
}

export function OutclassBridgeCard(props: Props) {
  const href = props.mode === "public" ? "/outclass" : saveMapHref(props.slug);
  const preview = props.mode === "sprint" ? props.preview : null;
  const title = props.mode === "public" ? "Learn with Outclass"
    : preview ? "Your next lesson"
      : props.mode === "sprint" && props.aced ? "Ready for a harder lesson?"
        : props.mode === "sprint" && props.missed ? "Practice the skills you missed" : "Keep your skill map";

  return (
    <section className="sprint-bridge" aria-labelledby="sprint-bridge-heading">
      <div>
        <h2 id="sprint-bridge-heading">{title}</h2>
        <p>{preview ? <>Use what you know in <strong>{preview.strength}</strong> to practice <strong>{preview.skill}</strong> in {preview.target}.</>
          : props.mode === "public" ? "Try a short lesson that connects a skill you know to one you’re learning."
            : "Save your results in Outclass and use them to choose where to start your lessons."}</p>
        <Link href={href} className="oc-button oc-button--primary">
          {props.mode === "public" ? "Explore Outclass" : "Save my map in Outclass"}
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
        {props.mode !== "public" && <small>Sign in or create a free account to continue.</small>}
      </div>
    </section>
  );
}
