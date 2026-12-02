"use client";

import { ArrowRight, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { SubjectGrades } from "@/lib/outclass/dashboard";
import { subjectIds } from "@/lib/outclass/generation/schemas";
import { formatGradeEquivalent, MAX_OUTCLASS_GRADE } from "@/lib/outclass/grades";
import { masteryAxisLabels, masteryChartCenter, masteryChartRings, masteryPoint, masteryPolygon, masteryRatio } from "@/lib/outclass/mastery-chart";
import { subjectLabels } from "@/lib/outclass/onboarding";
import type { DiagnosticHistoryPage, DiagnosticHistoryRecord } from "@/lib/outclass/profile";
import { outclassPath } from "@/lib/outclass/routing";
import { TactileButton } from "../ui/TactileButton";
import "./profile-details.css";

const completedDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

function gradeText(grade: number | null) {
  return grade === null ? "Unmapped" : formatGradeEquivalent(grade);
}

function ComparisonChart({ past, current }: { past: SubjectGrades; current: SubjectGrades }) {
  const series = [{ grades: past, color: "past" }, { grades: current, color: "current" }];
  return (
    <div className="oc-history-radar" aria-hidden="true">
      <svg viewBox="0 0 400 278" width="400" height="278">
        {masteryChartRings.map(grade => <polygon className="oc-history-radar-guide" key={grade}
          points={masteryPolygon(subjectIds.map(() => grade / MAX_OUTCLASS_GRADE))} />)}
        {subjectIds.map((subject, index) => {
          const end = masteryPoint(index, 1);
          return <line className="oc-history-radar-guide" key={subject}
            x1={masteryChartCenter.x} y1={masteryChartCenter.y} x2={end.x} y2={end.y} />;
        })}
        {series.map(({ grades, color }) => {
          const ratios = subjectIds.map(subject => masteryRatio(grades[subject]));
          if (!ratios.some(Boolean)) return null;
          return (
            <g className={"oc-history-radar-" + color} key={color}>
              <polygon points={masteryPolygon(ratios)} />
              {ratios.map((ratio, index) => {
                if (!ratio) return null;
                const { x, y } = masteryPoint(index, ratio);
                return <circle key={index} cx={x} cy={y} r={3.5} />;
              })}
            </g>
          );
        })}
      </svg>
      {subjectIds.map((subject, index) => <span key={subject} style={masteryAxisLabels[index]}>{subjectLabels[subject]}</span>)}
    </div>
  );
}

function SnapshotComparison({ session, currentGrades, close }: {
  session: DiagnosticHistoryRecord;
  currentGrades: SubjectGrades;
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
        <div>
          <ComparisonChart past={session.grades} current={currentGrades} />
          <div className="oc-history-legend" aria-hidden="true"><span>Past diagnostic</span><span>Current map</span></div>
        </div>
        <table>
          <thead><tr><th scope="col">Subject</th><th scope="col">Past</th><th scope="col">Current</th></tr></thead>
          <tbody>{subjectIds.map(subject => (
            <tr key={subject}>
              <th scope="row">{subjectLabels[subject]}</th>
              <td>{gradeText(session.grades[subject])}</td><td>{gradeText(currentGrades[subject])}</td>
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

export function DiagnosticHistory({ brandedHost, currentGrades, endpoint = outclassPath("/dashboard/profile/history", brandedHost), guardian = false }: {
  brandedHost: boolean; currentGrades: SubjectGrades; endpoint?: string; guardian?: boolean;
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
      {active && <SnapshotComparison session={active} currentGrades={currentGrades} close={() => setActive(null)} />}
    </section>
  );
}
