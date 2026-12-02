import { OutclassCard } from "@/components/outclass/ui/OutclassCard";
import "./dashboard.css";

export default function DashboardLoading() {
  return (
    <main className="oc-account oc-dashboard oc-dashboard-loading" role="status" aria-label="Loading your mastery dashboard">
      <OutclassCard aria-hidden="true"><span /><span /></OutclassCard>
      <OutclassCard aria-hidden="true"><span /><span /></OutclassCard>
    </main>
  );
}
