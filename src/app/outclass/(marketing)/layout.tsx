import { SiteShell } from "../SiteShell";
import { CaptureAcquisition } from "@/components/outclass/marketing/Acquisition";
import { MarketingNavbar } from "@/components/outclass/marketing/MarketingNavbar";
import { OutclassFooter } from "@/components/outclass/marketing/OutclassFooter";

export default function OutclassMarketingLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell>
    <MarketingNavbar />
    <CaptureAcquisition />
    {children}
    <OutclassFooter />
  </SiteShell>;
}
