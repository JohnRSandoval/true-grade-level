import { CircleDot } from "lucide-react";
import Link from "next/link";
import { marketingPath, trueGradeCheckHref } from "@/lib/outclass/marketing";
import "./outclass-footer.css";

export function OutclassFooter() {
  const groups = [
    { title: "Product", links: [
      { title: "iPhone app", href: marketingPath("/download") },
      { title: "Home", href: marketingPath("/") },
      { title: "How it works", href: marketingPath("/") + "#how-it-works" },
      { title: "10–60 minute diagnostics", href: marketingPath("/diagnostic") },
      { title: "Sign in", href: marketingPath("/login") },
      { title: "Early access", href: marketingPath("/onboarding") },
    ] },
    { title: "Who it’s for", links: [
      { title: "Homeschool families", href: marketingPath("/for-homeschool") },
      { title: "Gifted and 2e learners", href: marketingPath("/for-gifted") },
      { title: "Self-taught builders", href: marketingPath("/for-self-taught") },
    ] },
    { title: "Free tools", id: "free-tools", links: [
      { title: "3-Minute True Grade Level Check", href: trueGradeCheckHref("footer-check") },
      { title: "Math for Coding & AI", href: marketingPath("/tools/math-for-coding") },
      { title: "Homeschool ESA funding guide", href: marketingPath("/tools/esa-guide") },
    ] },
    { title: "Resources", links: [
      { title: "Blog", href: marketingPath("/blog") },
      { title: "FAQ", href: marketingPath("/") + "#faq" },
    ] },
  ];

  return (
    <footer className="oc-public-footer">
      <div className="oc-width oc-public-footer-inner">
        <Link className="oc-brand" href={marketingPath("/")}>
          <CircleDot aria-hidden="true" size={22} strokeWidth={2.5} />
          Outclass<span>.</span>
        </Link>
        <nav aria-label="Outclass footer" className="oc-public-footer-links">
          {groups.map(group => (
            <div key={group.title} id={group.id}>
              <h2>{group.title}</h2>
              <ul>
                {group.links.map(link => (
                  <li key={link.href}>
                    {link.href.includes("#") ? <a href={link.href}>{link.title}</a> : <Link href={link.href} prefetch={link.href === marketingPath("/diagnostic") ? false : undefined}>{link.title}</Link>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="oc-public-footer-base oc-width">
        <small>© 2026 Outclass</small>
        <nav aria-label="Outclass legal">
          <Link href={marketingPath("/privacy")}>Privacy</Link>
          <Link href={marketingPath("/terms")}>Terms</Link>
        </nav>
      </div>
    </footer>
  );
}
