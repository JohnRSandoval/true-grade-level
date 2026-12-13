import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { DOMAIN_ORDER, type DomainId } from "@/lib/domains";
import { hasPilotAdminSession, isPilotAdminConfigured, PILOT_ADMIN_COOKIE } from "@/lib/pilot-admin-auth";
import { diagnosticQuestionCount, resultEvidence, scoreAttempt, toSkillMap } from "@/lib/pilot-diagnostic";
import { ATTEMPT_ID, listCompletedResults, listRecentUnfinishedAttempts, readCompletedResult, SHARE_TOKEN } from "@/lib/pilot-storage";
import type { PilotResultRecord } from "@/lib/pilot-types";
import type { RadarDomainValues } from "@/components/SpikyRadarChart";
import { ResultEvidence } from "./ResultEvidence";
import { RefreshResults } from "./RefreshResults";
import { signIn, signOut } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pilot results",
  robots: { index: false, follow: false },
  openGraph: null,
  twitter: null,
};

const PAGE_SIZE = 20;
const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium", timeStyle: "short", timeZone: "America/Los_Angeles",
});
const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeStyle: "medium", timeZone: "America/Los_Angeles",
});
const inputClass = "min-w-0 rounded-lg border border-slate-600 bg-[#0a101c] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300";
const buttonClass = "inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-600 px-3 py-2 text-sm font-semibold text-slate-200 hover:border-sky-400 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300";
const linkClass = "rounded text-sm font-semibold text-sky-300 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300";

function resultKey(value: string): string | null {
  const text = value.trim();
  const link = URL.canParse(text) ? new URL(text) : null;
  const candidate = link ? /^\/r\/([^/]+)\/?$/.exec(link.pathname)?.[1] : text;
  return candidate && (ATTEMPT_ID.test(candidate) || SHARE_TOKEN.test(candidate)) ? candidate : null;
}

function pageNumber(value: string | undefined): number {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 && page <= 10_000 ? page : 1;
}

function modeLabel(mode: PilotResultRecord["state"]["mode"]) {
  return mode === "deep_48" ? "Deep dive" : "Quick check";
}

function completedLabel(completedAt: string | null) {
  return completedAt ? dateFormat.format(new Date(completedAt)) : "";
}

function SignInPanel({ error }: { error: boolean }) {
  return (
    <main className="mx-auto max-w-md px-5 py-20">
      <Link href="/true-grade-level" className={linkClass}>True Grade Level</Link>
      <h1 className="mt-5 font-serif-display text-4xl text-white">Pilot results</h1>
      {isPilotAdminConfigured() ? (
        <form action={signIn} className="mt-6 flex flex-col items-start gap-3">
          <label htmlFor="access-key" className="text-sm font-medium text-slate-200">Admin access key</label>
          <input id="access-key" name="accessKey" type="password" autoComplete="current-password"
            className={`w-full ${inputClass}`} spellCheck={false} required maxLength={43} />
          {error && <p role="alert" className="text-sm text-rose-300">That access key didn’t match.</p>}
          <button type="submit" className="btn-primary mt-2 rounded-lg px-4 py-2.5 text-sm font-semibold">Sign in</button>
        </form>
      ) : (
        <p className="mt-4 text-sm text-slate-400">Admin access is unavailable.</p>
      )}
    </main>
  );
}

function CompletedResult({ attempt }: { attempt: PilotResultRecord }) {
  const result = scoreAttempt(attempt);
  const scores = Object.fromEntries(DOMAIN_ORDER.map((domain) => {
    const subject = result.domainScores[domain];
    return [domain, {
      score: subject.score,
      caption: subject.answeredCount ? subject.gradeEquivalent : undefined,
    }];
  })) as Record<DomainId, RadarDomainValues>;

  return (
    <section aria-labelledby="completed-result" className="border-t border-slate-800 pt-6">
      <Link href="/admin/results" className={linkClass}>← All results</Link>
      <h2 id="completed-result" className="mt-4 font-serif-display text-3xl text-white">{modeLabel(result.mode)}</h2>
      <p className="mt-2 text-sm text-slate-300">
        {result.correctCount} of {result.totalQuestions} correct · {completedLabel(attempt.completed_at)} Pacific
      </p>
      <p className="mt-2 break-all font-mono text-xs text-slate-400">{attempt.id}</p>
      <dl className="mt-4 text-sm">
        <dt className="text-slate-400">Report unlock email</dt>
        <dd className="mt-1 break-all text-slate-200">{attempt.state.answerReport?.email || "No email entered"}</dd>
      </dl>
      <ResultEvidence scores={scores} evidence={resultEvidence(result)} strongest={toSkillMap(result).signal} />
    </section>
  );
}

async function ActiveChecks() {
  const attempts = await listRecentUnfinishedAttempts();

  return (
    <section aria-labelledby="active-checks" className="mb-7 rounded-xl border border-slate-800 bg-[#101929] px-4 py-4 sm:px-5">
      <RefreshResults />
      <h2 id="active-checks" className="font-display text-lg font-semibold text-white">In progress ({attempts.length})</h2>
      <p className="mt-1 text-xs text-slate-400">Unfinished checks started in the last 3 minutes. Refreshes every 10 seconds.</p>
      {attempts.length ? (
        <ul className="mt-3 divide-y divide-slate-800 border-t border-slate-800">
          {attempts.map(({ id, created_at, state }) => (
            <li key={id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 text-sm">
              <span className="font-medium text-slate-200">{modeLabel(state.mode)}</span>
              <span className="tabular-nums text-slate-300">
                {state.responses.length - state.carried}/{diagnosticQuestionCount(state.mode) - state.carried} answered
              </span>
              <time dateTime={created_at} className="tabular-nums text-slate-400">
                {timeFormat.format(new Date(created_at))} Pacific
              </time>
              <span className="break-all font-mono text-xs text-slate-400">{id}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-slate-300">No checks in progress.</p>
      )}
    </section>
  );
}

async function ResultsList({ page }: { page: number }) {
  const results = await listCompletedResults((page - 1) * PAGE_SIZE, PAGE_SIZE + 1);
  return (
    <section aria-labelledby="latest-results" className="border-t border-slate-800 pt-6">
      <h2 id="latest-results" className="font-serif-display text-3xl text-white">Recent completions</h2>
      {results.length ? (
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="bg-slate-900/80 text-xs text-slate-300">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Completed (Pacific)</th>
                <th scope="col" className="px-4 py-3 font-medium">Check</th>
                <th scope="col" className="px-4 py-3 font-medium">Correct</th>
                <th scope="col" className="px-4 py-3 font-medium">Report unlock email</th>
                <th scope="col" className="px-4 py-3 font-medium">Result ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              {results.slice(0, PAGE_SIZE).map((attempt) => {
                const result = scoreAttempt(attempt);
                return (
                  <tr key={attempt.id} className="hover:bg-slate-900/60">
                    <td className="px-4 py-3.5">{completedLabel(attempt.completed_at)}</td>
                    <td className="px-4 py-3.5">{modeLabel(result.mode)}</td>
                    <td className="px-4 py-3.5 tabular-nums">{result.correctCount}/{result.totalQuestions}</td>
                    <td className="max-w-64 whitespace-normal break-all px-4 py-3.5">
                      {attempt.state.answerReport?.email || <span className="text-slate-400">No email</span>}
                    </td>
                    <td className="px-4 py-3.5">
                      <Link href={`/admin/results?result=${attempt.id}`} prefetch={false}
                        className={`font-mono ${linkClass}`}>{attempt.id}</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-400">{page === 1 ? "No completed checks yet." : "No results on this page."}</p>
      )}
      {(page > 1 || results.length > PAGE_SIZE) && (
        <nav aria-label="Result pages" className="mt-5 flex items-center gap-4">
          {page > 1 && <Link href={`/admin/results?page=${page - 1}`} className={buttonClass}>Previous</Link>}
          <span className="text-sm text-slate-400">Page {page}</span>
          {results.length > PAGE_SIZE && <Link href={`/admin/results?page=${page + 1}`} className={buttonClass}>Next</Link>}
        </nav>
      )}
    </section>
  );
}

export default async function PilotAdminResults({ searchParams }: {
  searchParams: Promise<{ result?: string; page?: string; error?: string }>;
}) {
  const params = await searchParams;
  if (!hasPilotAdminSession((await cookies()).get(PILOT_ADMIN_COOKIE)?.value)) {
    return <SignInPanel error={params.error === "1"} />;
  }

  const input = typeof params.result === "string" ? params.result.slice(0, 500).trim() : "";
  const key = input ? resultKey(input) : null;
  const result = key ? await readCompletedResult(key) : null;

  return (
    <main className="mx-auto max-w-5xl px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif-display text-4xl text-white sm:text-5xl">Pilot results</h1>
        <form action={signOut}><button className={buttonClass} type="submit">Sign out</button></form>
      </div>
      <form action="/admin/results" className="mb-7 mt-6">
        <label htmlFor="result" className="mb-2 block text-sm font-medium text-slate-200">Result link or ID</label>
        <div className="flex flex-wrap items-stretch gap-2 sm:flex-nowrap">
          <input id="result" name="result" className={`w-full sm:flex-1 ${inputClass}`}
            defaultValue={input} placeholder="Paste a result link or ID" required maxLength={500} />
          <button type="submit" className="btn-primary rounded-lg px-4 py-2.5 text-sm font-semibold">Find result</button>
        </div>
      </form>
      {result ? <CompletedResult key={result.id} attempt={result} /> : input ? (
        <div className="border-t border-slate-800 pt-6">
          <p role="status" className="mb-3 text-sm text-slate-300">
            {key ? "No completed result matched that link." : "Enter a result ID or a link from a skill map."}
          </p>
          <Link href="/admin/results" className={linkClass}>← All results</Link>
        </div>
      ) : (
        <>
          <ActiveChecks />
          <ResultsList page={pageNumber(params.page)} />
        </>
      )}
    </main>
  );
}
