import type { Metadata } from "next";
import Link from "next/link";
import { marketingPath, outclassCanonicalUrl } from "@/lib/outclass/marketing";
import "../marketing-legal.css";

export const metadata: Metadata = {
  title: "Early-access terms",
  description: "What to expect when using Outclass during early access.",
  alternates: { canonical: outclassCanonicalUrl("/terms") },
};

export default function TermsPage() {
  return (
    <main className="oc-marketing-legal">
      <h1>Early-access terms</h1>
      <p>Outclass is an early-access tool for exploring your skills and practicing what to learn next.</p>
      <section>
        <h2>Using a diagnostic</h2>
        <p>Diagnostic results estimate your skills from the questions you answer. Use the resulting map to choose what to practice and consider it alongside other evidence when making education decisions.</p>
      </section>
      <section>
        <h2>Using an account</h2>
        <p>Use accurate setup information and keep your sign-in details private. If your setup requires guardian approval, ask a parent or guardian to complete that step before you begin.</p>
      </section>
      <section>
        <h2>Sharing a result</h2>
        <p>Share a public map link only when you want people with the link to see it. Turning the link off stops new visits through that link. People who already saved the card may still have a copy. Read more about your choices in <Link href={marketingPath("/privacy")}>Privacy</Link>.</p>
      </section>
    </main>
  );
}
