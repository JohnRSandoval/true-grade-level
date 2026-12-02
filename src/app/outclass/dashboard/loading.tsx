import "./dashboard.css";

export default function DashboardLoading() {
  return (
    <div className="oc-dashboard">
      <div className="oc-app-rail" aria-hidden="true" />
      <main className="oc-app-main oc-dashboard-loading" role="status" aria-label="Loading your mastery dashboard">
        <div aria-hidden="true"><span /><span /></div>
        <div aria-hidden="true"><span /><span /></div>
      </main>
    </div>
  );
}
