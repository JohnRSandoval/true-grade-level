import { ArrowRight, CircleDot } from "lucide-react";
import Link from "next/link";
import { marketingPath } from "@/lib/outclass/marketing";
import "./marketing-navbar.css";

export function MarketingNavbar() {
  const home = marketingPath("/");
  return (
    <header className="oc-marketing-header">
      <nav className="oc-marketing-nav oc-width" aria-label="Outclass">
        <Link className="oc-brand" href={home} aria-label="Outclass home">
          <CircleDot aria-hidden="true" size={23} strokeWidth={2.5} /> Outclass<span>.</span>
        </Link>
        <div className="oc-marketing-links">
          <Link href={home + "#how-it-works"}>How it works</Link>
          <Link href={home + "#free-tools"}>Free tools</Link>
          <Link href={marketingPath("/blog")}>Blog</Link>
        </div>
        <div className="oc-marketing-actions">
          <Link href={marketingPath("/login")}>Sign in</Link>
          <Link className="oc-marketing-start" href={marketingPath("/onboarding?ref=nav")}>
            Get started <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </div>
      </nav>
    </header>
  );
}
