import { CaptureAcquisition } from "@/components/outclass/marketing/Acquisition";
import { OutclassFooter } from "@/components/outclass/marketing/OutclassFooter";

export default function OutclassMarketingLayout({ children }: { children: React.ReactNode }) {
  return <>
    <CaptureAcquisition />
    {children}
    <OutclassFooter />
  </>;
}
