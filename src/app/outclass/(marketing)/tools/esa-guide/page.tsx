import { ArrowRight } from "lucide-react";
import { EsaStateDirectory } from "@/components/outclass/marketing/EsaStateDirectory";
import { TactileLink } from "@/components/outclass/ui/TactileButton";
import { marketingPath, outclassMetadata } from "@/lib/outclass/marketing";

export const metadata = outclassMetadata({
  path: "/tools/esa-guide",
  title: "Homeschool ESA Funding Guide by State",
  description: "Look up selected state education savings accounts with home-education pathways. Find eligibility notes and official guidance for your state.",
});

export default function EsaGuidePage() {
  return (
    <>
      <header className="oc-tool-intro">
        <span className="oc-subject-art" data-subject="reading" aria-hidden="true" />
        <p className="oc-tool-kicker">Education savings accounts</p>
        <h1>Homeschool ESA funding by state</h1>
        <p>Find programs with home-education options, see how participation works, and go straight to the official state guidance.</p>
      </header>
      <p className="oc-esa-note">
        Confirm eligibility, deadlines, and approved expenses with the state or its program administrator before enrolling or spending.
      </p>
      <EsaStateDirectory />
      <section className="oc-esa-cta" aria-labelledby="oc-esa-cta-title">
        <div>
          <h2 id="oc-esa-cta-title">Plan the next step in each subject</h2>
          <p>See how Outclass can help homeschool families map strengths and decide what to practice next.</p>
        </div>
        <TactileLink href={marketingPath("/for-homeschool")}>
          Outclass for homeschool families <ArrowRight size={18} aria-hidden="true" />
        </TactileLink>
      </section>
    </>
  );
}
