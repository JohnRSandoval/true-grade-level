"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isOutclassPath, isProtectedOutclassPath, outclassPath, stripOutclassPrefix } from "@/lib/outclass/routing";
import { SiteMark } from "./marketing/SiteMark";
import { SoundToggle } from "./SoundToggle";

export function OutclassNavbar() {
  const path = usePathname();
  const page = stripOutclassPrefix(path);
  if (!isProtectedOutclassPath(page) || page === "/dashboard") return null;
  const guardian = page === "/guardian";
  const home = outclassPath(guardian ? "/guardian" : "/dashboard", !isOutclassPath(path));
  return (
    <header className="oc-header">
      <nav className="oc-nav oc-width" aria-label="Outclass">
        <Link className="oc-brand" href={home}><SiteMark /> Outclass</Link>
        <div className="oc-nav-links">
          <SoundToggle />
          {!guardian && <Link className="oc-nav-exit" href={home}><ArrowLeft size={17} aria-hidden="true" /> Dashboard</Link>}
        </div>
      </nav>
    </header>
  );
}
