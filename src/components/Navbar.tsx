import { ArrowUpRight, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { freeCheckPath, trueGradeLevelPath } from "@/lib/outclass/marketing";
import { SiteMark } from "./outclass/marketing/SiteMark";

export function Navbar({ active, challengeToken, fromOutclass, referral }: {
  active?: "home" | "diagnostic" | "result";
  challengeToken?: string;
  fromOutclass?: boolean;
  referral?: string;
}) {
  const start = freeCheckPath(challengeToken, referral);
  const home = active === "home";
  return (
    <header className="tgl-header">
      <div className="tgl-width">
        <Link href={trueGradeLevelPath} className="oc-brand"><SiteMark />True Grade Level</Link>
        <nav aria-label="Main navigation">
          {active === "diagnostic" ? (
            <Link href={fromOutclass ? "/" : trueGradeLevelPath} className="tgl-exit">
              <ArrowLeft size={16} aria-hidden="true" /> {fromOutclass ? "Outclass" : "Home"}
            </Link>
          ) : <>
            {home && <a className="tgl-nav-link" href="#how-it-works">How it works</a>}
            <Link className="tgl-nav-link" href={home ? "#example-map" : "/r/demo-maya?vs=demo-dev"}>Example map</Link>
            <Link className="tgl-nav-link" href="/">Outclass <ArrowUpRight size={15} aria-hidden="true" /></Link>
            <Link href={start} className="oc-button oc-button--primary">
              {challengeToken ? "Join challenge" : "Start check"}
            </Link>
          </>}
        </nav>
      </div>
    </header>
  );
}
