import { CircleDot } from "lucide-react";
import Link from "next/link";
import { outclassPath } from "@/lib/outclass/routing";
import { SoundToggle } from "./SoundToggle";

export function OutclassNavbar({ brandedHost }: { brandedHost: boolean }) {
  const home = outclassPath("/", brandedHost);
  return (
    <header className="oc-header">
      <nav className="oc-nav oc-width" aria-label="Outclass">
        <Link className="oc-brand" href={home}>
          <CircleDot aria-hidden="true" size={23} strokeWidth={2.5} />
          Outclass<span>.</span>
        </Link>
        <div className="oc-nav-links">
          <Link className="oc-nav-preview" href={home + "#mastery"}>Mastery preview</Link>
          <SoundToggle />
          <Link className="oc-nav-sign-in" href={outclassPath("/login", brandedHost)}>Sign in</Link>
        </div>
      </nav>
    </header>
  );
}
