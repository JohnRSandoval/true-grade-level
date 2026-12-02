import { ArrowRight } from "lucide-react";
import { EmailLinkRedirect } from "@/components/outclass/EmailLinkRedirect";
import { MasteryPreview } from "@/components/outclass/MasteryPreview";
import { TactileLink } from "@/components/outclass/ui/TactileButton";
import { getOutclassHost } from "@/lib/outclass/auth";
import { outclassPath } from "@/lib/outclass/routing";

export default async function OutclassHome() {
  const brandedHost = await getOutclassHost();

  return (
    <main className="oc-landing oc-width">
      <EmailLinkRedirect setupPath={outclassPath("/auth/setup", brandedHost)} />
      <div className="oc-hero">
        <p className="oc-hero-label">Ungraded learning across six subjects</p>
        <h1>Learn from what<br className="oc-hero-break" /> you <em>already</em> know.</h1>
        <p className="oc-hero-copy">
          Map your skills in reading, writing, math, science, engineering, and arts.
          Then use a strength in one subject to learn something new in another.
        </p>
        <div className="oc-hero-actions">
          <TactileLink href={outclassPath("/onboarding", brandedHost)}>
            Get started <ArrowRight aria-hidden="true" size={19} />
          </TactileLink>
          <a href="#mastery">Try the sample map</a>
        </div>
      </div>
      <MasteryPreview />
    </main>
  );
}
