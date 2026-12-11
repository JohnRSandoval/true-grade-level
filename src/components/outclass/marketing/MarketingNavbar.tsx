import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { marketingPath } from "@/lib/outclass/marketing";
import { MobileMarketingMenu, type MarketingNavLink } from "./MobileMarketingMenu";
import { SiteBrand } from "./SiteBrand";
import "./marketing-navbar.css";

const home = marketingPath("/");
const marketingLinks: MarketingNavLink[] = [
  { label: "How it works", href: home + "#how-it-works", fragment: true },
  { label: "Free tools", href: home + "#free-tools", fragment: true },
  { label: "iPhone app", href: marketingPath("/download") },
  { label: "Blog", href: marketingPath("/blog") },
];
const signIn = { label: "Sign in", href: marketingPath("/login") };
const mobileLinks = [...marketingLinks, signIn];

export function MarketingNavbar() {
  return (
    <header className="oc-marketing-header">
      <nav className="oc-marketing-nav oc-width" aria-label="Outclass">
        <SiteBrand />
        <div className="oc-marketing-links">
          {marketingLinks.map(({ href, label, fragment }) =>
            fragment ? <a key={href} href={href}>{label}</a> : <Link key={href} href={href}>{label}</Link>,
          )}
        </div>
        <div className="oc-marketing-actions">
          <Link className="oc-marketing-sign-in" href={signIn.href}>{signIn.label}</Link>
          <Link className="oc-marketing-start" href={marketingPath("/onboarding?ref=nav")}>
            Get started <ArrowRight aria-hidden="true" size={17} />
          </Link>
          <MobileMarketingMenu links={mobileLinks} />
        </div>
      </nav>
    </header>
  );
}
