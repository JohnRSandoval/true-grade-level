import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminFlags, AdminLiveRefresh, AdminUsers } from "@/components/outclass/admin/AdminTables";
import { formatAdminCount as count, formatAdminPercent, formatAdminVelocity } from "@/components/outclass/admin/format";
import { GuardianSessionGuard } from "@/components/outclass/GuardianSessionGuard";
import { getOutclassAdminAccess } from "@/lib/outclass/admin-auth";
import { outclassAdminPageSize } from "@/lib/outclass/admin-contract";
import {
  getOutclassAdminOverview, getOutclassAdminSprintFunnel, listOutclassAdminFlags, listOutclassAdminUsers,
  type OutclassAdminOverview, type OutclassAdminSprintFunnel,
} from "@/lib/outclass/admin-data";
import { outclassPath } from "@/lib/outclass/routing";
import "./admin.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Outclass admin",
  robots: { index: false, follow: false },
};

function Overview({ overview }: { overview: OutclassAdminOverview }) {
  return <div className="oc-admin-metrics" aria-label="Overview">
    <section>
      <h2>Total users</h2>
      <strong>{count(overview.totalUsers)}</strong>
      <p>+{count(overview.newUsers24h)} in the last 24 hours</p>
      <p>{count(overview.managedLearners)} managed learner profiles</p>
    </section>
    <section>
      <h2>Active learners</h2>
      <strong>{count(overview.dailyActiveLearners)}</strong>
      <p>Last 24 hours</p>
      <p><b>{count(overview.weeklyActiveLearners)}</b> in the last 7 days</p>
    </section>
    <section>
      <h2>10–60 min diagnostics completed</h2>
      <strong>{count(overview.diagnosticsCompleted)}</strong>
      <dl className="oc-admin-durations">{([10, 15, 30, 60] as const).map(duration => <div key={duration}>
        <dt>{duration} min</dt><dd>{count(overview.diagnosticsByDuration[duration])}</dd>
      </div>)}</dl>
    </section>
    <section>
      <h2>Lessons completed</h2>
      <strong>{count(overview.lessonsCompleted)}</strong>
      <p><b>{formatAdminVelocity(overview.averageLearningVelocity)}</b> average skills advanced per active learner in the last 7 days</p>
    </section>
    <section>
      <h2>Flagged items</h2>
      <strong>{count(overview.openFlaggedItems)}</strong>
      <p><a href="#reports">Review open reports</a></p>
    </section>
  </div>;
}

function Acquisition({ acquisition }: { acquisition: OutclassAdminOverview["acquisition"] }) {
  if (!acquisition.length) return <p className="oc-admin-empty">No signup activity to show.</p>;
  return <div className="oc-admin-table-scroll" role="region" aria-label="Signup attribution table" tabIndex={0}>
    <table>
      <thead><tr>
        <th scope="col">Source</th>
        <th scope="col" className="oc-admin-numeric">Signups</th>
        <th scope="col" className="oc-admin-numeric">Mapped</th>
        <th scope="col" className="oc-admin-numeric">Completion rate</th>
      </tr></thead>
      <tbody>{acquisition.map(row => <tr key={row.source}>
        <th scope="row">{row.source}</th>
        <td className="oc-admin-numeric">{count(row.signups)}</td>
        <td className="oc-admin-numeric">{count(row.completedDiagnostic)}</td>
        <td className="oc-admin-numeric">{formatAdminPercent(row.completionRate)}</td>
      </tr>)}</tbody>
    </table>
  </div>;
}

function SprintFunnel({ funnel }: { funnel: OutclassAdminSprintFunnel }) {
  return <>
    <p className="oc-admin-count">
      Checks started in the last {funnel.windowDays} days. Signup rate is free signups divided by completed checks.
    </p>
    <dl className="oc-admin-funnel-metrics">
      <div><dt>Checks started</dt><dd>{count(funnel.started)}</dd></div>
      <div><dt>Checks completed</dt><dd>{count(funnel.completed)}</dd></div>
      <div><dt>Free signups</dt><dd>{count(funnel.signups)}</dd></div>
      <div>
        <dt>Signup rate</dt>
        <dd data-empty={funnel.signupRate === null || undefined}>
          {funnel.signupRate === null ? "No completions" : formatAdminPercent(funnel.signupRate)}
        </dd>
      </div>
    </dl>
  </>;
}

export default async function OutclassAdminPage() {
  const admin = await getOutclassAdminAccess();
  if (!admin) notFound();

  const [overview, funnel, users, flags] = await Promise.allSettled([
    getOutclassAdminOverview(),
    getOutclassAdminSprintFunnel(),
    listOutclassAdminUsers({ pageSize: outclassAdminPageSize }),
    listOutclassAdminFlags({ pageSize: outclassAdminPageSize }),
  ]);
  const dashboard = outclassPath("/dashboard", admin.brandedHost);
  const adminPage = outclassPath("/admin", admin.brandedHost);
  const api = admin.brandedHost ? "/api/outclass/admin" : "/outclass/api/admin";

  return <main className="oc-admin" id="outclass-admin-portal">
    <GuardianSessionGuard elementId="outclass-admin-portal" />
    <AdminLiveRefresh />
    <header className="oc-admin-heading">
      <div>
        <a className="oc-admin-back" href={dashboard}>← Back to Outclass</a>
        <h1>Outclass admin</h1>
      </div>
      <a className="oc-admin-refresh" href={adminPage}>Refresh data</a>
    </header>

    <nav className="oc-admin-nav" aria-label="Admin sections">
      <a href="#sprint-funnel">3-Min Check funnel</a>
      <a href="#activity">Recent activity</a>
      <a href="#acquisition">Signup sources</a>
      <a href="#reports">Flagged items</a>
    </nav>

    {overview.status === "fulfilled" ? <Overview overview={overview.value} />
      : <p className="oc-admin-error" role="alert">The overview metrics couldn’t load.</p>}

    <section className="oc-admin-section" id="sprint-funnel" aria-labelledby="oc-admin-sprint-funnel">
      <h2 id="oc-admin-sprint-funnel">3-Min Check → Free Outclass Signup</h2>
      {funnel.status === "fulfilled" ? <SprintFunnel funnel={funnel.value} />
        : <p className="oc-admin-error" role="alert">The 3-Min Check funnel couldn’t load.</p>}
    </section>
    <section className="oc-admin-section" id="activity" aria-labelledby="oc-admin-activity">
      <h2 id="oc-admin-activity">Recent activity</h2>
      {users.status === "fulfilled" ? <AdminUsers initial={users.value} endpoint={api + "/users"} />
        : <p className="oc-admin-error" role="alert">The activity table couldn’t load.</p>}
    </section>
    <section className="oc-admin-section" id="acquisition" aria-labelledby="oc-admin-acquisition">
      <h2 id="oc-admin-acquisition">Signup sources</h2>
      <p className="oc-admin-count">Mapped accounts have a completed diagnostic or an imported 3-Min Check baseline, including managed learner profiles.</p>
      {overview.status === "fulfilled" ? <Acquisition acquisition={overview.value.acquisition} />
        : <p className="oc-admin-error" role="alert">Signup sources couldn’t load.</p>}
    </section>
    <section className="oc-admin-section" id="reports" aria-labelledby="oc-admin-reports">
      <h2 id="oc-admin-reports">Flagged items</h2>
      {flags.status === "fulfilled" ? <AdminFlags initial={flags.value} endpoint={api + "/flags"} />
        : <p className="oc-admin-error" role="alert">The report queue couldn’t load.</p>}
    </section>
  </main>;
}
