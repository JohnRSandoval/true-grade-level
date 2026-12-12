import Link from "next/link";
import { ArrowRight, ChartNoAxesColumn, Check } from "lucide-react";

export function StartForm({ challengeToken }: { challengeToken?: string }) {
  const href = challengeToken ? `/diagnostic?challenge=${encodeURIComponent(challengeToken)}` : "/diagnostic";
  return (
    <>
      <div className="tgl-hero-actions">
        <Link href={href} className="oc-button oc-button--primary">
          {challengeToken ? "Join challenge" : "Start free check"} <ArrowRight size={19} aria-hidden="true" />
        </Link>
        <a href="#example-map" className="oc-button oc-button--secondary">
          <ChartNoAxesColumn size={18} strokeWidth={2.6} aria-hidden="true" /> See example
        </a>
      </div>
      <div className="tgl-hero-facts">
        <span><Check size={17} aria-hidden="true" />No signup required</span>
        <span><Check size={17} aria-hidden="true" />Instant results</span>
      </div>
    </>
  );
}
