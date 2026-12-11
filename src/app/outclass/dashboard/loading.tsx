import { SiteMark } from "@/components/outclass/marketing/SiteMark";
import "./dashboard.css";

export default function DashboardLoading() {
  return (
    <div className="oc-dashboard">
      <header className="oc-header" aria-hidden="true">
        <div className="oc-nav oc-width"><span className="oc-brand"><SiteMark /> Outclass</span></div>
      </header>
      <main className="oc-app-main" role="status" aria-label="Loading your dashboard">
        <div className="oc-width oc-dashboard-loading">
          <div aria-hidden="true"><span /><span /></div>
          <div aria-hidden="true"><span /><span /></div>
        </div>
      </main>
    </div>
  );
}
