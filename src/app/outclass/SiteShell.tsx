import { Plus_Jakarta_Sans } from "next/font/google";
import "./(marketing)/site.css";

const display = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
});

export function SiteShell({ children }: { children: React.ReactNode }) {
  return <div className={`oc-marketing-shell ${display.variable}`}>{children}</div>;
}
