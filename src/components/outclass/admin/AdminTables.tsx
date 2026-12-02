"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { OutclassAdminFlag, OutclassAdminPage, OutclassAdminUser } from "@/lib/outclass/admin-data";
import { outclassAdminSearchLimit, outclassAdminUserQuerySchema, type OutclassAdminUserQuery } from "@/lib/outclass/admin-contract";
import { formatGradeEquivalent } from "@/lib/outclass/grades";
import { itemFlagReasons } from "@/lib/outclass/item-flags";
import { schoolOptions } from "@/lib/outclass/onboarding";
import { formatAdminCount as count, formatAdminTime } from "./format";

const sortLabels = {
  last_active: "Last active",
  diagnostics: "Diagnostic completions",
  mastery: "Skills mastered",
  xp: "XP",
  streak: "Streak",
  name: "Name",
} satisfies Record<NonNullable<OutclassAdminUserQuery["sort"]>, string>;

export function AdminLiveRefresh() {
  const router = useRouter();
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [router]);
  return null;
}

async function load<T>(path: string, data?: object): Promise<T> {
  const response = await fetch(path, data && {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
  if (response.status === 404) throw new Error("This request couldn’t be completed. Refresh the portal and try again.");
  const value = await response.json();
  if (!response.ok) throw new Error(value.error ?? "The portal couldn’t complete this request.");
  return value as T;
}

function Pagination({ page, pageSize, total, onChange, busy }: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
  busy: boolean;
}) {
  if (total <= pageSize && page === 1) return null;
  return <div className="oc-admin-pagination">
    <p>Page {count(page)} of {count(Math.max(1, Math.ceil(total / pageSize)))}</p>
    <div>
      <button type="button" disabled={page <= 1 || busy} onClick={() => onChange(page - 1)}>Previous</button>
      <button type="button" disabled={page * pageSize >= total || busy} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  </div>;
}

export function AdminUsers({ initial, endpoint }: { initial: OutclassAdminPage<OutclassAdminUser>; endpoint: string }) {
  const [searched, setResult] = useState<OutclassAdminPage<OutclassAdminUser> | null>(null);
  const result = searched ?? initial;
  const [query, setQuery] = useState<OutclassAdminUserQuery>({ sort: "last_active", direction: "desc" });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function changePage(filters: OutclassAdminUserQuery) {
    setPending(true);
    setError("");
    try {
      const data = await load<OutclassAdminPage<OutclassAdminUser>>(endpoint, filters);
      setResult(data);
      setQuery(filters);
    } catch (error) {
      setError(error instanceof Error ? error.message : "The activity table couldn’t load.");
    } finally {
      setPending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const filters = outclassAdminUserQuerySchema.safeParse({
      search: fields.get("search"), sort: fields.get("sort"), direction: fields.get("direction"), page: 1,
    });
    if (filters.success) void changePage(filters.data);
  }

  return <>
    <form className="oc-admin-filters" method="post" onSubmit={submit}>
      <label>Search name or email
        <input name="search" type="search" maxLength={outclassAdminSearchLimit} autoComplete="off" />
      </label>
      <label>Sort by<select name="sort" defaultValue="last_active">
        {Object.entries(sortLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <label>Order<select name="direction" defaultValue="desc">
        <option value="desc">High to low</option><option value="asc">Low to high</option>
      </select></label>
      <button type="submit" disabled={pending}>Apply</button>
    </form>
    {error && <p className="oc-admin-error" role="alert">{error}</p>}
    <div aria-busy={pending} className="oc-admin-table-area">
      <p className="oc-admin-count" role="status">{count(result.total)} {result.total === 1 ? "result" : "results"}</p>
      {!result.items.length ? <p className="oc-admin-empty">{query.search ? "No accounts match that search." : "No account activity to show."}</p>
        : <div className="oc-admin-table-scroll" role="region" aria-label="Recent activity table" tabIndex={0}>
          <table>
            <thead><tr>
              <th scope="col">Account</th><th scope="col">Role</th><th scope="col">School stage</th>
              <th scope="col" className="oc-admin-numeric">Diagnostics</th><th scope="col" className="oc-admin-numeric">Mastered</th>
              <th scope="col" className="oc-admin-numeric">XP</th><th scope="col" className="oc-admin-numeric">Streak</th>
              <th scope="col">Last active</th>
            </tr></thead>
            <tbody>{result.items.map(row => <tr key={row.id}>
              <th scope="row">
                {row.displayName ?? row.email ?? "Learner profile"}
                {row.email && row.displayName && <small>{row.email}</small>}
              </th>
              <td>{row.role === "guardian" ? "Guardian" : row.managed ? "Managed learner" : "Learner"}</td>
              <td>{schoolOptions.find(option => option.value === row.schoolStatus)?.title ?? "—"}
                {row.grade !== null && <small>{formatGradeEquivalent(row.grade)}</small>}</td>
              <td className="oc-admin-numeric">{count(row.diagnosticsCompleted)}</td>
              <td className="oc-admin-numeric">{count(row.skillsMastered)}</td>
              <td className="oc-admin-numeric">{count(row.xp)}</td>
              <td className="oc-admin-numeric">{count(row.streakDays)} d</td>
              <td><time dateTime={row.lastActiveAt}>{formatAdminTime(row.lastActiveAt)}</time></td>
            </tr>)}</tbody>
          </table>
        </div>}
    </div>
    <Pagination {...result} busy={pending} onChange={page => void changePage({ ...query, page })} />
  </>;
}

export function AdminFlags({ initial, endpoint }: { initial: OutclassAdminPage<OutclassAdminFlag>; endpoint: string }) {
  const router = useRouter();
  const [queue, setResult] = useState<OutclassAdminPage<OutclassAdminFlag> | null>(null);
  const result = queue ?? initial;
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  async function readPage(page: number) {
    const list = await load<OutclassAdminPage<OutclassAdminFlag>>(endpoint + "?" + new URLSearchParams({ page: String(page) }));
    return !list.items.length && page > 1 ? load<OutclassAdminPage<OutclassAdminFlag>>(endpoint) : list;
  }

  async function changePage(page: number) {
    setPending(true);
    setMessage(null);
    try {
      setResult(await readPage(page));
    } catch (error) {
      setMessage({ error: true, text: error instanceof Error ? error.message : "The report queue couldn’t load." });
    } finally {
      setPending(false);
    }
  }

  async function moderate(item: OutclassAdminFlag, action: "dismiss" | "disable") {
    setPending(true);
    setMessage(null);
    try {
      await load(endpoint, { itemId: item.itemId, action });
      setResult({
        ...result, total: Math.max(0, result.total - 1), items: result.items.filter(row => row.itemId !== item.itemId),
      });
      setMessage({ text: action === "disable" ? "Item disabled and reports closed." : "Reports dismissed." });
      router.refresh();
      setResult(await readPage(result.page));
    } catch (error) {
      setMessage({ error: true, text: error instanceof Error ? error.message : "The report couldn’t be resolved." });
    } finally {
      setPending(false);
    }
  }

  return <>
    {message && <p className={message.error ? "oc-admin-error" : "oc-admin-message"} role={message.error ? "alert" : "status"}>{message.text}</p>}
    <div aria-busy={pending}>
      {!result.items.length ? <p className="oc-admin-empty">There are no open reports.</p>
        : <ul className="oc-admin-reports">{result.items.map(item => <li key={item.itemId}>
          <div className="oc-admin-report-copy">
            <h3>{item.skillTitle}</h3>
            <p>{item.promptSnippet}</p>
            <p className="oc-admin-report-meta">
              <strong>{count(item.flagCount)} {item.flagCount === 1 ? "report" : "reports"}</strong>
              <span>{item.isAiGenerated ? "AI generated" : "Starter item"}</span>
              <time dateTime={item.latestReportedAt}>{formatAdminTime(item.latestReportedAt)}</time>
            </p>
            <ul className="oc-admin-reasons" aria-label="Report reasons">{item.reasons.map(({ reason, count: reasonCount }) =>
              <li key={reason}>{itemFlagReasons[reason]} <span>{count(reasonCount)}</span></li>)}</ul>
          </div>
          <div className="oc-admin-report-actions">
            <button type="button" disabled={pending} onClick={() => void moderate(item, "dismiss")}>Dismiss</button>
            <button type="button" className="oc-admin-danger" disabled={pending} onClick={() => void moderate(item, "disable")}>Disable item</button>
          </div>
        </li>)}</ul>}
    </div>
    <Pagination {...result} busy={pending} onChange={page => void changePage(page)} />
  </>;
}
