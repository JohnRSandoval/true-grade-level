"use client";

import { ArrowRight, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { SubjectGrades } from "@/lib/outclass/dashboard";
import { formatGradeEquivalent, MAX_OUTCLASS_GRADE } from "@/lib/outclass/grades";
import { masteryAxisLabel, masteryChartCenter, masteryChartRings, masteryPoint, masteryPolygon, masteryRatio } from "@/lib/outclass/mastery-chart";
import type { DiagnosticHistoryPage, DiagnosticHistoryRecord } from "@/lib/outclass/profile";
import { outclassPath } from "@/lib/outclass/routing";
import { starterSubjects, type SubjectOption } from "@/lib/outclass/subjects";
import { TactileButton } from "../ui/TactileButton";
import "./profile-details.css";

const completedDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

function gradeText(grade: number | null | undefined) {
  return grade == null ? "Unmapped" : formatGradeEquivalent(grade);
}

function ComparisonChart({ past, current, subjects }: {
  past: SubjectGrades; current: SubjectGrades; subjects: readonly SubjectOption[];
}) {
  const series = [{ grades: past, color: "past" }, { grades: current, color: "current" }];
  const count = subjects.length;
  return (
    <div className="oc-history-radar" aria-hidden="true">
      <svg viewBox="0 0 400 278" width="400" height="278">
        {masteryChartRings.map(grade => <polygon className="oc-history-radar-guide" key={grade}
          points={masteryPolygon(subjects.map(() => grade / MAX_OUTCLASS_GRADE))} />)}
        {subjects.map(({ id }, index) => {
          const end = masteryPoint(index, 1, count);
          return <line className="oc-history-radar-guide" key={id}
            x1={masteryChartCenter.x} y1={masteryChartCenter.y} x2={end.x} y2={end.y} />;
        })}
        {series.map(({ grades, color }) => {
          const ratios = subjects.map(({ id }) => masteryRatio(grades[id]));
          if (!ratios.some(Boolean)) return null;
          return (
            <g className={"oc-history-radar-" + color} key={color}>
              <polygon points={masteryPolygon(ratios)} />
              {ratios.map((ratio, index) => {
                if (!ratio) return null;
                const { x, y } = masteryPoint(index, ratio, count);
                return <circle key={index} cx={x} cy={y} r={3.5} />;
              })}
            </g>
          );
        })}
      </svg>
      {count <= starterSubjects.length && subjects.map(({ id, title }, index) =>
        <span key={id} style={masteryAxisLabel(index, count)}>{title}</span>)}
    </div>
  );
}

function SnapshotComparison({ session, currentGrades, subjects, close }: {
  session: DiagnosticHistoryRecord;
  currentGrades: SubjectGrades;
  subjects: readonly SubjectOption[];
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return (
    <dialog ref={dialog} onClose={close} className="oc-history-dialog" aria-labelledby={heading}>
      <header>
        <div>
          <h3 id={heading}>Compare mastery maps</h3>
          <p><time dateTime={session.completedAt}>{completedDate.format(new Date(session.completedAt))}</time> and your current map</p>
        </div>
        <button type="button" aria-label="Close comparison" onClick={() => dialog.current?.close()}><X size={19} aria-hidden="true" /></button>
      </header>
      <div className="oc-history-comparison">
        {subjects.length >= 3 && <div>
          <ComparisonChart past={session.grades} current={currentGrades} subjects={subjects} />
          <div className="oc-history-legend" aria-hidden="true"><span>Past diagnostic</span><span>Current map</span></div>
        </div>}
        <table>
          <thead><tr><th scope="col">Subject</th><th scope="col">Past</th><th scope="col">Current</th></tr></thead>
          <tbody>{subjects.map(({ id, title }) => (
            <tr key={id}>
              <th scope="row">{title}</th>
              <td>{gradeText(session.grades[id])}</td><td>{gradeText(currentGrades[id])}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </dialog>
  );
}

async function fetchHistory(url: string, signal?: AbortSignal): Promise<DiagnosticHistoryPage> {
  const response = await fetch(url, { cache: "no-store", signal });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.sessions) throw new Error(result?.error ?? "Your diagnostic history couldn’t load. Try again.");
  return result as DiagnosticHistoryPage;
}

export function DiagnosticHistory({ brandedHost, currentGrades, endpoint = outclassPath("/dashboard/profile/history", brandedHost), guardian = false, subjects }: {
  brandedHost: boolean; currentGrades: SubjectGrades; endpoint?: string; guardian?: boolean; subjects: readonly SubjectOption[];
}) {
  const [history, setHistory] = useState<DiagnosticHistoryPage | null>(null);
  const [active, setActive] = useState<DiagnosticHistoryRecord | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadingError, setLoadingError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const next = history?.next;

  useEffect(() => {
    const controller = new AbortController();
    void fetchHistory(endpoint, controller.signal).then(result => setHistory(result), error => {
      if (!controller.signal.aborted) setLoadingError(error.message);
    });
    return () => controller.abort();
  }, [endpoint, attempt]);

  async function loadMore(next: NonNullable<DiagnosticHistoryPage["next"]>) {
    setLoadingMore(true);
    setLoadingError("");
    try {
      const result = await fetchHistory(endpoint + (endpoint.includes("?") ? "&" : "?") + new URLSearchParams({ completedAt: next.completedAt, id: next.id }));
      setHistory(previous => ({ ...result, sessions: [...(previous?.sessions ?? []), ...result.sessions] }));
    } catch (error) {
      setLoadingError(error instanceof Error ? error.message : "The next set of diagnostics couldn’t load.");
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <section className="oc-profile-history" aria-labelledby="oc-profile-history-heading">
      <h2 id="oc-profile-history-heading">Diagnostic history</h2>
      {!history && !loadingError && <p role="status">Loading completed diagnostics…</p>}
      {history && history.sessions.length === 0 && <p>{guardian ? "No completed diagnostics yet." : "Complete a baseline diagnostic to see your results here."}</p>}
      {history && history.sessions.length > 0 && (
        <ul className="oc-history-rows">
          {history.sessions.map(session => (
            <li key={session.id}>
              <button type="button" onClick={() => setActive(session)} aria-haspopup="dialog">
                <span><time dateTime={session.completedAt}>{completedDate.format(new Date(session.completedAt))}</time>
                  <small>{session.durationMinutes} min</small></span>
                <span>
                  <strong>{session.accuracy ? `${Math.round(100 * session.accuracy.correct / session.accuracy.answered)}% accuracy` : "No scored answers"}</strong>
                  {session.peakGrade !== null && <small>Peak {formatGradeEquivalent(session.peakGrade)}</small>}
                </span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {loadingError && <p role="alert" className="oc-profile-update-error">{loadingError}</p>}
      {loadingError && !history && <TactileButton variant="secondary" onClick={() => {
        setLoadingError("");
        setAttempt(previous => previous + 1);
      }}>Retry</TactileButton>}
      {next && <TactileButton variant="secondary" disabled={loadingMore}
        onClick={() => void loadMore(next)}>{loadingMore ? "Loading…" : "Load earlier diagnostics"}</TactileButton>}
      {active && <SnapshotComparison session={active} currentGrades={currentGrades} subjects={subjects} close={() => setActive(null)} />}
    </section>
  );
}
