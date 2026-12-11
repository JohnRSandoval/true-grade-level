import { Plus_Jakarta_Sans } from "next/font/google";
import { CaptureAcquisition } from "@/components/outclass/marketing/Acquisition";
import { MarketingNavbar } from "@/components/outclass/marketing/MarketingNavbar";
import { OutclassFooter } from "@/components/outclass/marketing/OutclassFooter";
import "./site.css";

const display = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
});

export default function OutclassMarketingLayout({ children }: { children: React.ReactNode }) {
  return <div className={`oc-marketing-shell ${display.variable}`}>
    <MarketingNavbar />
    <CaptureAcquisition />
    {children}
    <OutclassFooter />
  </div>;
}
