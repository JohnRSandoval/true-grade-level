import Image from "next/image";
import { ArrowRight, ArrowUpRight, Camera, Check, Plus } from "lucide-react";
import { outclassEnrollment } from "@/lib/outclass/enrollment";
import { appleWebConfigured } from "@/lib/outclass/apple-web";
import { starterSubjects } from "@/lib/outclass/subjects";
import { EmailLinkRedirect } from "@/components/outclass/EmailLinkRedirect";
import { LandingBridge } from "@/components/outclass/marketing/LandingBridge";
import { LandingConstellation } from "@/components/outclass/marketing/LandingConstellation";
import { LandingPhotoLesson } from "@/components/outclass/marketing/LandingPhotoLesson";
import { FaqJsonLd, JsonLd } from "@/components/outclass/seo/JsonLd";
import { TactileLink } from "@/components/outclass/ui/TactileButton";
import { marketingPath, outclassCanonicalUrl, outclassMetadata, trueGradeCheckHref, trueGradeToolHref } from "@/lib/outclass/marketing";
import "./landing.css";

const title = "Learn from what you already know";
const description = "Map your skills from kindergarten to College Year 6. Use your strongest skills to close gaps through interactive lessons and spaced review.";
export const metadata = {
  ...outclassMetadata({ title, description, path: "/" }),
  title: { absolute: title + " | Outclass" },
};

const faq = [
  { question: "Who is Outclass for?", answer: "Outclass covers skills from kindergarten through College Year 6. You can start from a school grade or choose out of school. Your starting point can differ by subject." },
  { question: "Can I turn my homework into a lesson?", answer: "Independent learners in high school and beyond can choose up to five photos. Otto groups pages by subject and creates a lesson with new examples and practice questions for each group. Remove identifying details before sharing." },
  { question: "How long does the first assessment take?", answer: "Choose one subject or all six. Assessments take about 10, 15, 30, or 60 minutes depending on how much you want to cover. There’s no time limit. Pause and come back whenever you like." },
  { question: "Can learners under 13 use Outclass?", answer: "Guardian-managed setup requires approval from a parent or guardian before the learner can begin. Availability depends on early-access enrollment." },
  { question: "How does Outclass fit alongside school or a chatbot?", answer: "A class usually follows a shared timetable. A chat can help you practice a topic you choose. Outclass finds gaps by subject, suggests a lesson based on a strength you already have, and schedules a review to see what stuck." },
  { question: "What does it cost?", answer: "Outclass is free during early access. You don’t need a credit card." },
] as const;

const steps = [
  { title: "Find your starting point", copy: "Take an adaptive assessment. Your map shows where you stand in each subject, from kindergarten through college." },
  { title: "Connect two skills", copy: "Use a strength in one subject to tackle a new idea in another. A coding trick can help you understand probability." },
  { title: "See what sticks", copy: "Practice with interactive lessons. Outclass brings skills back for a quick review and updates your map as you go." },
];

const tools = [
  { subject: "math", title: "True Grade Level", href: trueGradeToolHref("home-check"),
    copy: "Estimate your grade level in each subject and see what to practice next. No signup required." },
  { subject: "engineering", title: "Math for coding & AI", href: marketingPath("/tools/math-for-coding"),
    copy: "Choose a coding goal and check which math skills you’ll need." },
  { subject: "reading", title: "Homeschool ESA guide", href: marketingPath("/tools/esa-guide"),
    copy: "Look up education funding programs and official resources by state." },
];

export default function OutclassHome() {
  const enrollment = outclassEnrollment();
  const signup = enrollment.publicEmail || enrollment.google || (enrollment.apple && appleWebConfigured);
  const start = marketingPath("/onboarding?ref=home");

  return (
    <main className="oc-public-landing">
      <EmailLinkRedirect />
      <JsonLd data={{ "@type": "SoftwareApplication", name: "Outclass", url: outclassCanonicalUrl("/"), description,
        applicationCategory: "EducationalApplication", operatingSystem: "Web browser", isAccessibleForFree: true,
        offers: { "@type": "Offer", price: 0, priceCurrency: "USD" } }} />
      <FaqJsonLd items={faq} />

      <section className="oc-flight" aria-labelledby="oc-home-title">
        <div className="oc-flight-art">
          <Image src="/outclass/site/flight.webp" width={1881} height={836} priority
            alt="Otto, the Outclass octopus, flying a paper airplane above the clouds" />
        </div>
        <div className="oc-width oc-flight-content">
          <h1 id="oc-home-title">Build on what<br />
            <em>you know.<svg aria-hidden="true" viewBox="0 0 346 24" preserveAspectRatio="none">
              <path d="M4 21C79 5 242-6 336 8q11 2 8 8c-2 3-5 1-10 1C230 5 117 13 7 24Q-2 24 4 21" />
            </svg></em>
          </h1>
          <p>Outclass maps your skills across six subjects and uses your strengths to teach you what’s next.</p>
          <div className="oc-flight-actions">
            <TactileLink href={start}>Map your skills <ArrowRight aria-hidden="true" size={20} /></TactileLink>
            <TactileLink variant="secondary" href="#photo-lesson">
              <Camera size={18} aria-hidden /> Photo lesson
            </TactileLink>
          </div>
          <div className="oc-flight-trust">
            <span><Check aria-hidden="true" />Free during early access</span>
            <span><Check aria-hidden="true" />No credit card</span>
          </div>
        </div>
      </section>

      <ul className="oc-width oc-subjects" aria-label="Subjects">
        {starterSubjects.map(({ id, title }) => <li key={id}>
          <span className="oc-subject-art" data-subject={id} aria-hidden="true" />{title}
        </li>)}
      </ul>

      <LandingPhotoLesson signup={signup} />

      <section id="how-it-works" className="oc-landing-block oc-width oc-landing-split" aria-labelledby="oc-map-title">
        <div>
          <p className="oc-site-label">How it works</p>
          <h2 id="oc-map-title">One grade can’t tell the whole story.</h2>
          <ol className="oc-site-steps">{steps.map(({ title, copy }) => <li key={title}>
            <h3>{title}</h3>
            <p>{copy}</p>
          </li>)}</ol>
        </div>
        <LandingConstellation />
      </section>

      <section className="oc-landing-demo" id="try-a-lesson" aria-labelledby="oc-landing-demo-title">
        <div className="oc-landing-block oc-landing-split oc-width">
          <header>
            <p className="oc-site-label">Sample lesson</p>
            <h2 id="oc-landing-demo-title">From coding to probability.</h2>
            <p>When you filter a list in code, you keep only the items that match a rule. That same trick helps you work out the odds when you know one fact in advance.</p>
            <div className="oc-demo-path" aria-hidden="true">
              <span className="oc-subject-art" data-subject="engineering" />
              <ArrowRight size={27} />
              <span className="oc-subject-art" data-subject="math" />
            </div>
          </header>
          <LandingBridge href={marketingPath("/onboarding?ref=live-bridge")} />
        </div>
      </section>

      <section id="free-tools" className="oc-landing-block oc-width oc-free-tools" aria-labelledby="oc-tools-title">
        <h2 id="oc-tools-title">Free tools</h2>
        <ul>{tools.map(tool => <li key={tool.title}>
          <a href={tool.href}>
            <span className="oc-subject-art" data-subject={tool.subject} aria-hidden="true" />
            <ArrowUpRight size={24} aria-hidden="true" />
            <h3>{tool.title}</h3>
            <p>{tool.copy}</p>
          </a>
        </li>)}</ul>
      </section>

      <section className="oc-landing-founder" aria-labelledby="oc-landing-founder-title">
        <div className="oc-width">
          <h2 id="oc-landing-founder-title" className="oc-site-label">Why I built Outclass</h2>
          <blockquote>
            <p>“I taught myself to code at 10. In high school, I rewrote my school’s programming course because I knew what it felt like to be ready for something the class hadn’t reached yet. I built Outclass so learners can move at their own pace without a five-figure private program.”</p>
            <cite>John Sandoval <span>Founder, Outclass</span></cite>
          </blockquote>
        </div>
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
      <section className="oc-final-start" aria-labelledby="oc-final-start-title">
        <div className="oc-final-panel oc-width">
          <h2 id="oc-final-start-title">Ready to find your next skill?</h2>
          <div>
            <TactileLink href={start}>Map your skills <ArrowRight size={17} aria-hidden="true" /></TactileLink>
            <TactileLink variant="secondary" href={trueGradeCheckHref("home-check")}>
              Take the free skill check
            </TactileLink>
          </div>
        </div>
      </section>
    </main>
  );
}
