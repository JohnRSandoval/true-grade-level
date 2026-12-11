import { MathReadinessTool } from "@/components/outclass/marketing/MathReadinessTool";
import { marketingPath, outclassMetadata } from "@/lib/outclass/marketing";

export const metadata = outclassMetadata({
  path: "/tools/math-for-coding",
  title: "What Math Do You Need for Coding & AI?",
  description: "Check your math prerequisites for web and systems development, game development, or machine learning. See what you know and the three skills to study next.",
});

export default function MathForCodingPage() {
  return (
    <>
      <header className="oc-tool-intro">
        <span className="oc-subject-art" data-subject="math" aria-hidden="true" />
        <p className="oc-tool-kicker">Free math prerequisite checker</p>
        <h1>What math do you need for coding &amp; AI?</h1>
        <p>Pick what you want to build and check the skills you can already use on your own. See which prerequisites to practice next.</p>
      </header>
      <MathReadinessTool nextHref={marketingPath("/onboarding?ref=tool-math-coding&focus=math,engineering")} />
    </>
  );
}
