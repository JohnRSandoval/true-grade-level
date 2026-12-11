import { SiteMark } from "./SiteMark";
import Link from "next/link";
import { marketingPath } from "@/lib/outclass/marketing";

export function SiteBrand() {
  return (
    <Link className="oc-site-brand" href={marketingPath("/")} aria-label="Outclass home">
      <SiteMark />
      Outclass
    </Link>
  );
}
