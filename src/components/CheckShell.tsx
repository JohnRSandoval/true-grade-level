import Link from "next/link";
import type { ReactNode } from "react";
import { display } from "@/app/display";
import { trueGradeLevelPath } from "@/lib/outclass/marketing";
import { Navbar } from "./Navbar";
import "@/app/outclass/outclass.css";
import "./check.css";

export function CheckShell({ children, page, challengeToken, fromOutclass, referral }: {
  children: ReactNode;
  page: "home" | "diagnostic" | "result" | "lesson" | "reveal" | "missing";
  challengeToken?: string;
  fromOutclass?: boolean;
  referral?: string;
}) {
  return (
    <div className={`oc-shell tgl ${display.variable}`} data-page={page}>
      <a className="tgl-skip" href="#check-content">Skip to content</a>
      <Navbar active={page === "home" || page === "diagnostic" ? page : "result"} challengeToken={challengeToken} fromOutclass={fromOutclass} referral={referral} />
      <main id="check-content" tabIndex={-1}>{children}</main>
      {page !== "diagnostic" && <footer className="tgl-footer">
        <div className="tgl-width">
          <span>True Grade Level by <Link href="/">Outclass</Link></span>
          <nav aria-label="More links">
            <Link href={trueGradeLevelPath + "#how-it-works"}>How it works</Link>
            <Link href="/outclass/privacy">Privacy</Link>
            <Link href="/outclass/terms">Terms</Link>
          </nav>
        </div>
      </footer>}
    </div>
  );
}
