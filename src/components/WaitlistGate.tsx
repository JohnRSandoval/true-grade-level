"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Lock, Sparkles, Unlock } from "lucide-react";
import type { DiagnosticResult } from "@/lib/irt";
import { DOMAIN_META } from "@/lib/questions";

interface WaitlistGateProps {
  result: DiagnosticResult;
}

type RoleOption = "student" | "parent" | "educator" | "builder";

export function WaitlistGate({ result }: WaitlistGateProps) {
  const isCoppaMiddleSchool = result.learnerStage === "middle_school";
  const storageKey = `tgl_unlocked_${result.slug}`;
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<RoleOption>(
    isCoppaMiddleSchool ? "parent" : "student",
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [unlockedEmail, setUnlockedEmail] = useState<string>("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [position, setPosition] = useState<number | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          position?: number;
          message?: string;
          email?: string;
        };
        setUnlocked(true);
        if (parsed.position) setPosition(parsed.position);
        if (parsed.message) setStatusMessage(parsed.message);
        if (parsed.email) setUnlockedEmail(parsed.email);
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          role: isCoppaMiddleSchool ? "parent" : role,
          sessionSlug: result.slug,
          displayName: result.displayName,
          source: isCoppaMiddleSchool
            ? "coppa_parent_gate"
            : "result_blueprint_gate",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please check your email.");
        return;
      }

      setUnlocked(true);
      setUnlockedEmail(email.trim());
      setPosition(data.position || 419);
      setStatusMessage(
        data.message ||
          "You're on the beta list — your full 14-day transfer plan is unlocked below.",
      );
      try {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({
            position: data.position,
            message: data.message,
            email: email.trim(),
          }),
        );
      } catch {
        // ignore
      }
    } catch {
      setError("Network error while joining waitlist. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const topMeta = DOMAIN_META[result.topDomain];
  const gapMeta = DOMAIN_META[result.gapDomain];
  const peakTier = result.domainScores[result.topDomain].gradeEquivalent;
  const visibleBridges = result.transferBridges.slice(0, 2);
  const gatedBridges = result.transferBridges.slice(2);

  return (
    <section
      id="waitlist"
      className="glass-panel overflow-hidden rounded-3xl shadow-2xl shadow-black/35"
    >
      {/* Header */}
      <div className="border-b border-slate-800/80 px-6 py-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-wider text-emerald-400 uppercase">
              Strength-to-Gap Transfer Blueprint
            </p>
            <h2 className="mt-1 font-serif-display text-3xl text-white sm:text-4xl">
              Use your {topMeta.shortLabel} peak to unlock {gapMeta.shortLabel}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            {unlocked ? (
              <>
                <Unlock className="h-3.5 w-3.5" /> Full Plan Unlocked
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" /> 2 of {result.transferBridges.length} Bridges
              </>
            )}
          </span>
        </div>
      </div>

      {/* Teaser Bridges */}
      <div className="grid gap-4 p-6 sm:grid-cols-2 sm:px-8">
        {visibleBridges.map((bridge, idx) => (
          <div
            key={bridge.id}
            className="rounded-2xl border border-slate-700/70 bg-[#0B1220] p-4"
          >
            <div className="text-[11px] font-bold tracking-wider text-blue-300 uppercase">
              Bridge 0{idx + 1} · {bridge.fromLabel} → {bridge.toLabel}
            </div>
            <div className="mt-1.5 font-semibold text-white">
              {bridge.targetSubSkill}{" "}
              <span className="text-xs font-normal text-slate-400">
                ({bridge.targetGrade})
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {bridge.transferHook}
            </p>
          </div>
        ))}
      </div>

      {/* Unlocked State OR Email Gate */}
      {unlocked ? (
        <div className="animate-fade-up border-t border-emerald-500/25 bg-emerald-500/5 p-6 sm:px-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-[#0B1520] px-4 py-3">
            <div className="flex items-center gap-2.5 text-sm text-emerald-200">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
              <span>
                {unlockedEmail
                  ? `Unlocked for ${unlockedEmail} — `
                  : ""}
                {statusMessage}
              </span>
            </div>
            {position ? (
              <span className="font-display text-xs font-bold text-emerald-300">
                BETA #{position}
              </span>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {gatedBridges.map((bridge, idx) => (
              <div
                key={bridge.id}
                className="rounded-2xl border border-slate-700/70 bg-[#0B1220] p-4"
              >
                <div className="text-[11px] font-bold tracking-wider text-emerald-300 uppercase">
                  Bridge 0{idx + 3} · {bridge.targetGrade}
                </div>
                <div className="mt-1 font-semibold text-white">
                  {bridge.targetSubSkill}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {bridge.transferHook}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-2xl border border-slate-700/70 bg-[#0B1220] p-5">
            <p className="text-xs font-bold tracking-wider text-blue-300 uppercase">
              Your 14-Day Transfer Sprint Preview
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              <div className="border-l-2 border-blue-500 pl-3">
                <p className="text-xs font-bold text-white">Days 1–4 · Target Gaps</p>
                <p className="mt-1 text-xs text-slate-400">
                  Three 12-minute guided sprints targeting{" "}
                  <strong className="text-slate-200">
                    {result.domainScores[result.gapDomain].frontierSubSkill}
                  </strong>{" "}
                  via {topMeta.shortLabel} analogies.
                </p>
              </div>
              <div className="border-l-2 border-emerald-400 pl-3">
                <p className="text-xs font-bold text-white">Days 5–10 · Active Recall</p>
                <p className="mt-1 text-xs text-slate-400">
                  Fast teach-back reps and spaced checks until each micro-gap turns
                  Verified.
                </p>
              </div>
              <div className="border-l-2 border-slate-400 pl-3">
                <p className="text-xs font-bold text-white">Days 11–14 · Re-Map</p>
                <p className="mt-1 text-xs text-slate-400">
                  Retake the 3-minute check to see your radar shape expand live.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="border-t border-slate-800/80 bg-[#0A111F]/90 p-6 sm:px-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-blue-400 uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              {isCoppaMiddleSchool
                ? "Parent / Guardian Report"
                : "Free Beta Early Access"}
            </div>
            <h3 className="mt-1.5 font-serif-display text-3xl text-white sm:text-4xl">
              {isCoppaMiddleSchool
                ? "Send this report to a parent's email"
                : "Unlock your full 14-day transfer plan"}
            </h3>
            <p className="mt-2 text-sm text-slate-300">
              {isCoppaMiddleSchool ? (
                <>
                  Since you selected Middle School, enter a parent or guardian email to
                  send your full{" "}
                  <strong className="text-white">
                    {peakTier} {topMeta.shortLabel} → {gapMeta.shortLabel}
                  </strong>{" "}
                  transfer plan and free beta invite.
                </>
              ) : (
                <>
                  See how to use your{" "}
                  <strong className="text-white">
                    {peakTier} {topMeta.shortLabel}
                  </strong>{" "}
                  intuition to close your{" "}
                  <strong className="text-white">{gapMeta.shortLabel}</strong>{" "}
                  micro-gaps—plus get free beta access to the full adaptive engine.
                </>
              )}
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {!isCoppaMiddleSchool ? (
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "student", label: "Self-Directed Learner" },
                      { id: "parent", label: "Parent" },
                      { id: "educator", label: "Educator / School" },
                      { id: "builder", label: "Engineer / Builder" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRole(opt.id)}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                        role === opt.id
                          ? "bg-white text-slate-950"
                          : "border border-slate-700 bg-slate-900/80 text-slate-300 hover:border-slate-500"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    isCoppaMiddleSchool ? "parent@domain.com" : "you@domain.com"
                  }
                  aria-label={
                    isCoppaMiddleSchool
                      ? "Parent or guardian email address"
                      : "Email address for beta waitlist"
                  }
                  className="flex-1 rounded-2xl border border-slate-700 bg-[#0B1220] px-4 py-3.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary shrink-0 rounded-2xl px-6 py-3.5 text-sm font-bold disabled:opacity-60"
                >
                  {submitting
                    ? "Sending..."
                    : isCoppaMiddleSchool
                      ? "Send Report to Parent →"
                      : "Unlock My Plan →"}
                </button>
              </div>

              {error ? (
                <p className="text-xs font-medium text-amber-400">{error}</p>
              ) : (
                <p className="text-xs text-slate-400">
                  {isCoppaMiddleSchool
                    ? "Parent/guardian email only · COPPA-friendly · Zero spam"
                    : "Free beta waitlist · Zero spam · Instant unlock"}
                </p>
              )}
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
