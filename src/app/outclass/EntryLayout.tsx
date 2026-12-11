import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SiteBrand } from "@/components/outclass/marketing/SiteBrand";
import { marketingPath } from "@/lib/outclass/marketing";
import { SiteShell } from "./SiteShell";
import "@/components/outclass/marketing/marketing-navbar.css";
import "./entry.css";

type LayoutProps = { children: React.ReactNode };

function Entry({ children, login = false }: LayoutProps & { login?: boolean }) {
  return (
    <SiteShell>
      <header className="oc-marketing-header oc-entry-header">
        <nav className="oc-marketing-nav oc-width" aria-label="Outclass">
          <SiteBrand />
          <div className="oc-marketing-actions">
            <a className="oc-entry-preview" href={marketingPath("/") + "#mastery"}>Sample skill map</a>
            {login ? (
              <Link className="oc-marketing-start" href={marketingPath("/onboarding")}>
                Get started <ArrowRight size={17} aria-hidden="true" />
              </Link>
            ) : <Link className="oc-entry-login" href={marketingPath("/login")}>Sign in</Link>}
          </div>
        </nav>
      </header>
      <div className="oc-entry">{children}</div>
    </SiteShell>
  );
}

export function EntryLayout({ children }: LayoutProps) {
  return <Entry>{children}</Entry>;
}

export function LoginLayout({ children }: LayoutProps) {
  return <Entry login>{children}</Entry>;
}
