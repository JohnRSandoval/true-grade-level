import "./dashboard.css";

export default function DashboardLoading() {
  return (
    <div className="oc-dashboard">
      <div className="oc-app-rail" aria-hidden="true" />
      <main className="oc-app-main" role="status" aria-label="Loading your mastery dashboard">
        <div className="oc-app-content oc-dashboard-loading">
          <div aria-hidden="true"><span /><span /></div>
          <div aria-hidden="true"><span /><span /></div>
        </div>
      </main>
    </div>
  );
}
