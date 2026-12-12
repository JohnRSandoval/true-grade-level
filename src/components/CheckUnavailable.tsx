import Link from "next/link";
import { CheckShell } from "./CheckShell";

export function CheckUnavailable({ item }: { item: "check" | "skill map" }) {
  return (
    <CheckShell page="missing">
      <section className="tgl-finish oc-card">
        <h1>We couldn’t open this {item}.</h1>
        <p>Check the link or try opening it in the browser where you took the check. Private results are saved to that browser.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/diagnostic" className="oc-button oc-button--primary">Start a check</Link>
          <Link href="/r/demo-maya?vs=demo-dev" className="oc-button oc-button--secondary">Explore an example</Link>
        </div>
      </section>
    </CheckShell>
  );
}
