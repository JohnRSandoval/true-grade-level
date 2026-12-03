import { ArrowRight, Check, Plus, X } from "lucide-react";
import { EmailLinkRedirect } from "@/components/outclass/EmailLinkRedirect";
import { OttoSpeechBubble } from "@/components/outclass/otto/OttoSpeechBubble";
import { LandingBridge } from "@/components/outclass/marketing/LandingBridge";
import { LandingConstellation } from "@/components/outclass/marketing/LandingConstellation";
import { FaqJsonLd, JsonLd } from "@/components/outclass/seo/JsonLd";
import { TactileLink } from "@/components/outclass/ui/TactileButton";
import { marketingPath, outclassCanonicalUrl, outclassMetadata, trueGradeCheckHref } from "@/lib/outclass/marketing";
import "./landing.css";

const description = "Map your skills from kindergarten to College Year 6. Use your strongest skills to close gaps through interactive lessons and spaced review.";
export const metadata = outclassMetadata({ title: "Learn from what you already know", description, path: "/" });

const faq = [
  { question: "Who is Outclass for?", answer: "Outclass covers skills from kindergarten through College Year 6. You can start from a school grade or choose out of school. Your starting point can differ by subject." },
  { question: "How long does the baseline take?", answer: "Choose 10, 15, 30, or 60 minutes. A short baseline gives you an early estimate. Longer sessions give you more chances to show what you know across subjects." },
  { question: "Can learners under 13 use Outclass?", answer: "Guardian-managed setup requires approval from a parent or guardian before the learner can begin. Availability depends on early-access enrollment." },
  { question: "How is Outclass different from Khan Academy or ChatGPT?", answer: "You can use a course or a chat to practice a topic you’ve chosen. Outclass estimates where you are by subject, uses a strength to introduce a specific next skill, and schedules a short review after practice." },
  { question: "What does it cost?", answer: "Outclass is free during early access. You don’t need a credit card." },
] as const;

const comparisons = [
  { title: "Traditional school", items: ["One class pace for a wide range of learners", "Practice often follows a grade-level sequence", "Gaps can hide inside strong subjects"] },
  { title: "Generic AI chat", items: ["Answers the questions you know to ask", "You choose what to practice next", "You schedule your own review"] },
  { title: "Outclass", featured: true, items: ["A mastery map that tracks progress by subject", "Interactive bridges from a strength to a gap", "Spaced checks to see what stuck"] },
];

export default function OutclassHome() {
  const start = marketingPath("/onboarding?ref=home");

  return (
    <main className="oc-public-landing">
      <EmailLinkRedirect />
      <JsonLd data={{ "@type": "SoftwareApplication", name: "Outclass", url: outclassCanonicalUrl("/"), description,
        applicationCategory: "EducationalApplication", operatingSystem: "Web browser", isAccessibleForFree: true,
        offers: { "@type": "Offer", price: 0, priceCurrency: "USD" } }} />
      <FaqJsonLd items={faq} />

      <section className="oc-landing oc-width" aria-labelledby="oc-home-title">
        <div className="oc-hero">
          <OttoSpeechBubble mood="waving" size={112}>I’m Otto. Let’s find what you’re ready to learn.</OttoSpeechBubble>
          <h1 id="oc-home-title">Learn from what<br className="oc-hero-break" /> you <em>already</em> know.</h1>
          <p className="oc-hero-copy">See where you stand in each subject. Then use a strength you have to learn your next skill.</p>
          <div className="oc-hero-actions">
            <TactileLink href={start}>Map your skills <ArrowRight aria-hidden="true" size={19} /></TactileLink>
            <TactileLink variant="secondary" className="oc-marketing-ghost" href="#how-it-works">
              Try a live bridge
            </TactileLink>
          </div>
          <p className="oc-hero-trust">Free during early access · Grades K–12 to College Yr 6 · No credit card</p>
        </div>
        <LandingConstellation />
      </section>

      <section className="oc-landing-block oc-landing-demo oc-width" id="how-it-works" aria-labelledby="oc-landing-demo-title">
        <header>
          <p>From coding to math</p>
          <h2 id="oc-landing-demo-title">Try one live bridge.</h2>
          <p>If you can filter a list in code, you already have the first step in conditional probability. Try it in about 15 seconds.</p>
        </header>
        <LandingBridge href={marketingPath("/onboarding?ref=live-bridge")} />
      </section>

      <section className="oc-landing-block oc-width" aria-labelledby="oc-landing-compare-title">
        <header><h2 id="oc-landing-compare-title">Why not just school or ChatGPT?</h2></header>
        <div className="oc-landing-compare">
          {comparisons.map(({ title, featured, items }) => (
            <article key={title} data-featured={featured || undefined}>
              <h3>{title}</h3>
              <ul>{items.map(item => <li key={item}>
                {featured ? <Check size={16} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}{item}
              </li>)}</ul>
            </article>
          ))}
        </div>
      </section>

      <section className="oc-landing-block oc-landing-founder oc-width" aria-labelledby="oc-landing-founder-title">
        <h2 id="oc-landing-founder-title">Why I built Outclass</h2>
        <blockquote>
          <p>I taught myself to code at 10. In high school, I rewrote my school’s programming course because I knew what it felt like to be ready for something the class hadn’t reached yet. I built Outclass so learners can move at their own pace without a five-figure private program.</p>
          <cite><span aria-hidden="true">JS</span> John Sandoval, Founder</cite>
        </blockquote>
      </section>

      <section className="oc-landing-block oc-landing-faq oc-width" id="faq" aria-labelledby="oc-landing-faq-title">
        <h2 id="oc-landing-faq-title">Common questions</h2>
        <div>
          {faq.map(({ question, answer }) => <details key={question}>
            <summary><span>{question}</span><Plus size={19} aria-hidden="true" /></summary>
            <p>{answer}</p>
          </details>)}
        </div>
      </section>
      <section className="oc-final-start oc-width" aria-labelledby="oc-final-start-title">
        <div className="oc-final-panel">
          <h2 id="oc-final-start-title">Find the skill you’re ready to learn next.</h2>
          <div>
            <TactileLink href={start}>Map your skills <ArrowRight size={17} aria-hidden="true" /></TactileLink>
            <TactileLink variant="secondary" className="oc-marketing-ghost" href={trueGradeCheckHref("home-check")}>
              Take the free 3-minute check
            </TactileLink>
          </div>
        </div>
      </section>
    </main>
  );
}
