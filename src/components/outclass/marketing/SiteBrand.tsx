import Link from "next/link";
import { marketingPath } from "@/lib/outclass/marketing";

export function SiteBrand() {
  return (
    <Link className="oc-site-brand" href={marketingPath("/")} aria-label="Outclass home">
      <svg width="40" height="40" viewBox="0 0 44 42" fill="none" aria-hidden="true">
        <path d="M12.4 23.5 17 37.1c.5 1.6 2.3 2 3.4.8L28 30 41.1 3.2Z" fill="#203BC4" />
        <path d="m17.5 37.8 2.3-12.1L40 3.6 30 26Z" fill="#81A4FF" />
        <path d="M1.7 18.9c-1.9-.7-1.9-3.2.1-3.9L39.6 1.6c1.9-.7 3.7 1.1 3 3L31 38.1c-.6 1.8-2.7 2.1-3.9.9L17 27.3c-.8-.9-.7-2.2.2-3L34 8.6 13.5 22.3c-.7.5-1.5.6-2.3.3Z" fill="#375CFF" />
        <path d="M1.7 18.9c-1.9-.7-1.9-3.2.1-3.9L39.6 1.6c1.2-.4 2.2 0 2.7.8L34 8.6 13.5 22.3c-.7.5-1.5.6-2.3.3Z" fill="#518DFF" />
      </svg>
      Outclass
    </Link>
  );
}
