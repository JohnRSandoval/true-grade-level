import type { ReactNode } from "react";
import "./tools.css";

export default function OutclassToolsLayout({ children }: { children: ReactNode }) {
  return <main className="oc-width oc-tools">{children}</main>;
}
