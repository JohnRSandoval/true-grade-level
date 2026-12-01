import type { Metadata } from "next";
import { OutclassNavbar } from "@/components/outclass/OutclassNavbar";
import { OutclassMotion } from "@/components/outclass/ui/motion";
import { getOutclassHost } from "@/lib/outclass/auth";
import "./outclass.css";

export const metadata: Metadata = {
  title: { absolute: "Outclass | Learn from your strengths", template: "%s | Outclass" },
  description: "See what you know across six subjects and build new skills from the ones you already have.",
  openGraph: {
    title: "Outclass",
    description: "See what you know across six subjects and build new skills from the ones you already have.",
    type: "website",
  },
  twitter: { card: "summary", title: "Outclass", description: "Build new skills from the ones you already have." },
};

export default async function OutclassLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const brandedHost = await getOutclassHost();
  return (
    <div className="oc-shell">
      <OutclassMotion>
        <OutclassNavbar brandedHost={brandedHost} />
        {children}
      </OutclassMotion>
    </div>
  );
}
