import "./(marketing)/site.css";

export function SiteShell({ children }: { children: React.ReactNode }) {
  return <div className="oc-marketing-shell">{children}</div>;
}
