import { ArrowRight, ChevronDown } from "lucide-react";
import { MasteryHexChart } from "@/components/outclass/MasteryHexChart";
import { FaqJsonLd } from "@/components/outclass/seo/JsonLd";
import { TactileLink } from "@/components/outclass/ui/TactileButton";
import { marketingPath } from "@/lib/outclass/marketing";
import { outclassPersonas, type OutclassPersona } from "@/lib/outclass/personas";
import "./persona.css";

export function PersonaFunnelTemplate({ persona }: { persona: OutclassPersona }) {
  const content = outclassPersonas[persona];
  const start = marketingPath("/onboarding") + "?" + new URLSearchParams({ ref: persona, goal: content.goal });

  return (
    <main className="oc-persona oc-width">
      <FaqJsonLd items={content.faq} />
      <section className="oc-persona-hero" aria-labelledby="oc-persona-title">
        <div className="oc-persona-intro">
          <p className="oc-persona-audience">{content.audience}</p>
          <h1 id="oc-persona-title">{content.headline}</h1>
          <p className="oc-persona-copy">{content.intro}</p>
          <TactileLink href={start}>Map my six subjects <ArrowRight size={17} aria-hidden="true" /></TactileLink>
        </div>
        <figure className="oc-persona-example">
          <figcaption>
            <span>Example skill map</span>
            <strong>{content.sample}</strong>
          </figcaption>
          <MasteryHexChart grades={content.grades} selected={content.strength} />
          <div className="oc-persona-bridge">
            <p>Example bridge</p>
            <div className="oc-persona-bridge-path">
              <strong>{content.bridge.from}</strong>
              <ArrowRight size={17} aria-hidden="true" />
              <strong>{content.bridge.to}</strong>
            </div>
            <p>{content.bridge.description}</p>
          </div>
        </figure>
      </section>

      <section className="oc-persona-benefits" aria-labelledby="oc-persona-benefits">
        <h2 id="oc-persona-benefits">{content.benefitsHeading}</h2>
        <dl>
          {content.benefits.map(({ title, detail }) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="oc-persona-faq" id="faq" aria-labelledby="oc-persona-faq">
        <h2 id="oc-persona-faq">Questions about Outclass</h2>
        <div>
          {content.faq.map(({ question, answer }) => (
            <details key={question}>
              <summary>{question} <ChevronDown size={18} aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="oc-persona-next" aria-labelledby="oc-persona-next">
        <h2 id="oc-persona-next">Find your next skill.</h2>
        <TactileLink href={start}>Map my six subjects <ArrowRight size={17} aria-hidden="true" /></TactileLink>
      </section>
    </main>
  );
}
