import { Plus_Jakarta_Sans } from "next/font/google";
import type { Metadata } from "next";
import { OutclassNavbar } from "@/components/outclass/OutclassNavbar";
import { OutclassMotion } from "@/components/outclass/ui/motion";
import "./outclass.css";

const display = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: { absolute: "Outclass | Learn from your strengths", template: "%s | Outclass" },
  description: "See what you know in each subject and build new skills from the ones you already have.",
  openGraph: {
    title: "Outclass",
    description: "See what you know in each subject and build new skills from the ones you already have.",
    type: "website",
  },
  twitter: { card: "summary", title: "Outclass", description: "Build new skills from the ones you already have." },
};

export default function OutclassLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className={`oc-shell ${display.variable}`}>
      <OutclassMotion>
        <OutclassNavbar />
        {children}
      </OutclassMotion>
    </div>
  );
}
