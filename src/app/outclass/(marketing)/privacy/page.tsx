import type { Metadata } from "next";
import { outclassCanonicalUrl } from "@/lib/outclass/marketing";
import "../marketing-legal.css";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Outclass handles your account, learning activity, and sharing choices during early access.",
  alternates: { canonical: outclassCanonicalUrl("/privacy") },
};

export default function PrivacyPage() {
  return (
    <main className="oc-marketing-legal">
      <h1>Privacy</h1>
      <p>How Outclass handles information during early access.</p>
      <section>
        <h2>Your account and progress</h2>
        <p>Outclass uses your email to sign you in. Your profile can include your display name, school stage, and learning preferences. Diagnostic answers and lesson activity help Outclass estimate your skills, save your progress, and suggest what to practice next.</p>
      </section>
      <section>
        <h2>Sessions and referrals</h2>
        <p>Outclass uses cookies to keep you signed in. It can save which page or campaign brought you to signup. Some lessons use an AI service to generate practice questions or give feedback on submitted work.</p>
      </section>
      <section>
        <h2>Sharing your map</h2>
        <p>If you create a public map link, anyone with the link can see the snapshot of your subject estimates and progress. The shared map also shows your current Showcase Badges. Your account email stays out of the public map. You can turn the link off in Map or Profile.</p>
      </section>
    </main>
  );
}
