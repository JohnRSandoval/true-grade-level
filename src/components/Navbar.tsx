import { ArrowUpRight, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { SiteMark } from "./outclass/marketing/SiteMark";

export function Navbar({ active, challengeToken, fromOutclass }: {
  active?: "home" | "diagnostic" | "result";
  challengeToken?: string;
  fromOutclass?: boolean;
}) {
  const start = challengeToken ? `/diagnostic?challenge=${encodeURIComponent(challengeToken)}` : "/diagnostic";
  const home = active === "home";
  return (
    <header className="tgl-header">
      <div className="tgl-width">
        <Link href="/" className="oc-brand"><SiteMark />True Grade Level</Link>
        <nav aria-label="Main navigation">
          {active === "diagnostic" ? (
            <Link href={fromOutclass ? "/outclass" : "/"} className="tgl-exit">
              <ArrowLeft size={16} aria-hidden="true" /> {fromOutclass ? "Outclass" : "Home"}
            </Link>
          ) : <>
            {home && <a className="tgl-nav-link" href="#how-it-works">How it works</a>}
            <Link className="tgl-nav-link" href={home ? "#example-map" : "/r/demo-maya?vs=demo-dev"}>Example map</Link>
            <Link className="tgl-nav-link" href="/outclass">Outclass <ArrowUpRight size={15} aria-hidden="true" /></Link>
            <Link href={start} className="oc-button oc-button--primary">
              {challengeToken ? "Join challenge" : "Start check"}
            </Link>
          </>}
        </nav>
      </div>
    </header>
  );
}
