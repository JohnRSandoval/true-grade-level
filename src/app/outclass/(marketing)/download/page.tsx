import { ArrowRight, Smartphone } from "lucide-react";
import { OttoMascot } from "@/components/outclass/otto/OttoMascot";
import { TactileLink } from "@/components/outclass/ui/TactileButton";
import { outclassEnrollment } from "@/lib/outclass/enrollment";
import { appleWebConfigured } from "@/lib/outclass/apple-web";
import { marketingPath, outclassMetadata, trueGradeCheckHref } from "@/lib/outclass/marketing";
import "./download.css";

export const metadata = outclassMetadata({ title: "Outclass for iPhone", path: "/download",
  description: "Take your mastery map, skill practice, and Otto with you on iPhone." });

function appStoreLink() {
  try {
    const url = new URL(process.env.OUTCLASS_APP_STORE_URL ?? "");
    return url.origin === "https://apps.apple.com" && /\/id\d+\/?$/.test(url.pathname) ? url.href : null;
  } catch { return null; }
}

export default function DownloadPage() {
  const store = appStoreLink();
  const enrollment = outclassEnrollment();
  const signup = enrollment.publicEmail || enrollment.google || (enrollment.apple && appleWebConfigured);
  const web = signup ? marketingPath("/onboarding?ref=ios-download") : trueGradeCheckHref("ios-download");
  const webLabel = signup ? "Start learning on the web" : "Take the free 3-minute check";
  return <main className="oc-download oc-width">
    <div className="oc-download-copy">
      <p className="oc-download-platform"><Smartphone size={17} /> Outclass for iPhone</p>
      <h1>Your skill map,<br /><em>to go.</em></h1>
      <p>Pick up a skill where you left off. Practice with Otto, check what stuck, and watch your mastery map grow on the web and on iPhone.</p>
      {store ? <TactileLink href={store}>Download on the App Store <ArrowRight size={18} /></TactileLink> :
        <><strong className="oc-download-status">Coming to the App Store</strong>
          <TactileLink href={web}>{webLabel} <ArrowRight size={18} /></TactileLink></>}
      {store && <a className="oc-inline-link" href={web}>{webLabel}</a>}
    </div>
    <figure className="oc-download-art" aria-label="Otto, your Outclass study companion">
      <div className="oc-download-orbit" aria-hidden="true" />
      <div className="oc-download-note">Let’s take your next step together.</div>
      <OttoMascot mood="waving" size={264} />
      <figcaption>Otto <span>Study companion</span></figcaption>
    </figure>
  </main>;
}
