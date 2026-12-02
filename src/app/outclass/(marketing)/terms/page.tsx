import Link from "next/link";
import { OutclassContact } from "@/components/outclass/marketing/OutclassContact";
import { marketingPath, outclassMetadata } from "@/lib/outclass/marketing";
import "../marketing-legal.css";

export const metadata = outclassMetadata({
  title: "Terms of Service",
  description: "What to expect when using Outclass during early access.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <main className="oc-marketing-legal">
      <h1>Terms of Service</h1>
      <p>Outclass is an early-access tool for exploring your skills and practicing what to learn next. Features and availability can change as Outclass develops.</p>
      <section>
        <h2>Using a diagnostic</h2>
        <p>Diagnostic results estimate your skills from the questions you answer. Use the resulting map to choose what to practice and consider it alongside other evidence when making education decisions.</p>
      </section>
      <section>
        <h2>Using an account</h2>
        <p>Use accurate setup information and keep your sign-in details private. Parents and guardians manage access for under-13 learners and approve their setup before they use protected learning features.</p>
      </section>
      <section>
        <h2>Acceptable use</h2>
        <p>Use Outclass for lawful educational activities. Keep other people’s information private. Avoid impersonating others, trying to access another learner’s records, submitting unlawful or harmful content, or interfering with the service.</p>
      </section>
      <section>
        <h2>Sharing a result</h2>
        <p>Share a public map link only when you want people with the link to see it. Turning the link off stops new visits through that link. People who already saved the card may still have a copy. Read more about your choices in <Link href={marketingPath("/privacy")}>Privacy</Link>.</p>
      </section>
      <section>
        <h2>Contact Outclass</h2>
        <p><OutclassContact /></p>
      </section>
    </main>
  );
}
