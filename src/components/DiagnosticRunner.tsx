"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Swords } from "lucide-react";
import { buildDeepDiveQueue } from "@/lib/buildDeepDiveQueue";
import {
  advanceAdaptiveState,
  createInitialAdaptiveState,
  selectNextQuestion,
  type AdaptiveState,
  type LearnerStage,
  type SubmittedResponseInput,
} from "@/lib/irt";
import {
  DOMAIN_META,
  type CalibratedQuestion,
  type DiagnosticMode,
  type DomainId,
} from "@/lib/questions";

const STAGE_PILLS: Array<{ value: LearnerStage | "skip"; label: string }> = [
  { value: "middle_school", label: "Middle School" },
  { value: "high_school", label: "High School" },
  { value: "college", label: "College" },
  { value: "self_taught", label: "Self-Taught / Working" },
  { value: "skip", label: "Skip" },
];

interface DiagnosticRunnerProps {
  mode: DiagnosticMode;
  initialName?: string;
  initialStage?: LearnerStage | null;
  challengedBySlug?: string | null;
  challengerName?: string | null;
  priorResponses?: SubmittedResponseInput[];
  resumedFromSlug?: string | null;
}

const SPRINT_TARGET_SECONDS = 180;

function formatTime(totalSec: number): string {
  const abs = Math.abs(totalSec);
  const mins = Math.floor(abs / 60);
  const secs = abs % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function DiagnosticRunner({
  mode,
  initialName = "",
  initialStage = null,
  challengedBySlug = null,
  challengerName = null,
  priorResponses = [],
  resumedFromSlug = null,
}: DiagnosticRunnerProps) {
  const router = useRouter();

  const resumeBundle = useMemo(() => {
    if (mode === "deep_48" && priorResponses.length > 0) {
      return buildDeepDiveQueue(priorResponses);
    }
    return null;
  }, [mode, priorResponses]);

  const [adaptiveState, setAdaptiveState] = useState<AdaptiveState>(() =>
    resumeBundle ? resumeBundle.initialState : createInitialAdaptiveState(mode),
  );
  const [responses, setResponses] = useState<SubmittedResponseInput[]>(() =>
    resumeBundle ? resumeBundle.priorResponses : [],
  );
  const [domainHistory, setDomainHistory] = useState<
    Record<
      DomainId,
      Array<{ irtDifficulty: number; irtDiscrimination: number; isCorrect: boolean }>
    >
  >(() =>
    resumeBundle
      ? resumeBundle.priorDomainHistory
      : {
          quantitative_math: [],
          systems_and_cs: [],
          verbal_and_rhetoric: [],
          scientific_reasoning: [],
        },
  );

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [selectedWasCorrect, setSelectedWasCorrect] = useState<boolean | null>(
    null,
  );
  const [levelUpKey, setLevelUpKey] = useState<number>(0);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [awaitingReveal, setAwaitingReveal] = useState(false);
  const [completedResponses, setCompletedResponses] = useState<
    SubmittedResponseInput[] | null
  >(null);
  const [completedDuration, setCompletedDuration] = useState<number>(180);
  const [displayName, setDisplayName] = useState(
    initialName && initialName !== "Anonymous Learner" ? initialName : "",
  );
  const [selectedStage, setSelectedStage] = useState<LearnerStage | "skip">(
    initialStage || "skip",
  );

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const startedAtRef = useRef<number>(Date.now());
  const questionShownAtRef = useRef<number>(Date.now());
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentQuestion = useMemo(
    () => selectNextQuestion(adaptiveState),
    [adaptiveState],
  );

  useEffect(() => {
    if (awaitingReveal || submitting) return;
    const interval = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 500);
    return () => clearInterval(interval);
  }, [awaitingReveal, submitting]);

  useEffect(() => {
    questionShownAtRef.current = Date.now();
  }, [currentQuestion?.id]);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, []);

  const submitFinalSession = useCallback(
    async (
      finalResponses: SubmittedResponseInput[],
      finalName: string,
      finalStage: LearnerStage | "skip",
      totalSeconds: number,
    ) => {
      setSubmitting(true);
      setSubmitError(null);

      try {
        const res = await fetch("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            displayName: finalName.trim() || "Anonymous Learner",
            mode,
            learnerStage: finalStage === "skip" ? null : finalStage,
            challengedBySlug,
            durationSeconds: totalSeconds,
            responses: finalResponses,
          }),
        });

        const data = await res.json();
        if (!res.ok || !data.slug) {
          throw new Error(data.error || "Failed to save diagnostic result.");
        }

        const targetUrl = challengedBySlug
          ? `/r/${data.slug}?vs=${encodeURIComponent(challengedBySlug)}&reveal=1`
          : `/r/${data.slug}?reveal=1`;
        router.push(targetUrl);
      } catch (err) {
        setSubmitError(
          err instanceof Error
            ? err.message
            : "Could not submit your results. Please retry.",
        );
        setSubmitting(false);
      }
    },
    [challengedBySlug, mode, router],
  );

  const commitAnswer = useCallback(
    (
      question: CalibratedQuestion,
      choiceIndex: number,
      responseMs: number,
    ) => {
      const isCorrect = choiceIndex === question.correctIndex;
      const nextResponses: SubmittedResponseInput[] = [
        ...responses,
        {
          questionId: question.id,
          selectedIndex: choiceIndex,
          responseMs,
        },
      ];

      const nextState = advanceAdaptiveState(
        adaptiveState,
        question,
        isCorrect,
        domainHistory[question.domain],
      );

      setResponses(nextResponses);
      setDomainHistory((prev) => ({
        ...prev,
        [question.domain]: [
          ...prev[question.domain],
          {
            irtDifficulty: question.irtDifficulty,
            irtDiscrimination: question.irtDiscrimination,
            isCorrect,
          },
        ],
      }));
      setAdaptiveState(nextState);
      setSelectedOption(null);
      setSelectedWasCorrect(null);

      if (nextState.answeredIds.length >= nextState.totalTargetItems) {
        const totalSec = Math.max(
          1,
          Math.round((Date.now() - startedAtRef.current) / 1000),
        );
        setCompletedResponses(nextResponses);
        setCompletedDuration(totalSec);

        if (resumedFromSlug && displayName.trim()) {
          void submitFinalSession(
            nextResponses,
            displayName.trim(),
            selectedStage,
            totalSec,
          );
        } else {
          setAwaitingReveal(true);
        }
      }
    },
    [
      adaptiveState,
      displayName,
      domainHistory,
      responses,
      resumedFromSlug,
      selectedStage,
      submitFinalSession,
    ],
  );

  const handleSelectOption = useCallback(
    (choiceIndex: number) => {
      if (!currentQuestion || submitting || awaitingReveal || selectedOption !== null) {
        return;
      }

      const responseMs = Math.max(
        350,
        Date.now() - questionShownAtRef.current,
      );
      const isCorrect = choiceIndex === currentQuestion.correctIndex;
      setSelectedOption(choiceIndex);
      setSelectedWasCorrect(isCorrect);

      // Flash "Difficulty rising ↑" whenever a correct answer bumps them up a tier
      const projectedDifficulty = currentQuestion.irtDifficulty + 0.85;
      if (isCorrect && projectedDifficulty >= 0.75) {
        setLevelUpKey((k) => k + 1);
      }

      autoAdvanceTimerRef.current = setTimeout(() => {
        commitAnswer(currentQuestion, choiceIndex, responseMs);
      }, 340);
    },
    [awaitingReveal, commitAnswer, currentQuestion, selectedOption, submitting],
  );

  // Keyboard shortcuts 1–4
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        awaitingReveal ||
        submitting ||
        selectedOption !== null ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === "1") handleSelectOption(0);
      if (e.key === "2") handleSelectOption(1);
      if (e.key === "3") handleSelectOption(2);
      if (e.key === "4") handleSelectOption(3);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [awaitingReveal, handleSelectOption, selectedOption, submitting]);

  const priorCount = resumeBundle?.alreadyAnsweredCount || 0;
  const sessionAnswered = adaptiveState.answeredIds.length - priorCount;
  const sessionTotal = adaptiveState.totalTargetItems - priorCount;
  const currentNum = Math.min(sessionAnswered + 1, sessionTotal);

  const remainingSprint = SPRINT_TARGET_SECONDS - elapsedSeconds;
  const isOverSprintPace = mode === "sprint_12" && remainingSprint < 0;

  // Post-Q12 2-Second Reveal Screen (Name + 5 Single-Tap Optional Stage Pills)
  if (awaitingReveal && completedResponses && !submitting) {
    return (
      <section className="animate-fade-up mx-auto max-w-lg">
        <div className="glass-panel rounded-3xl p-7 text-center shadow-2xl sm:p-9">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-emerald-400 text-slate-950 shadow-lg shadow-blue-500/25">
            <Check className="h-6 w-6 stroke-[2.8]" />
          </div>

          <h1 className="font-serif-display text-4xl text-white sm:text-5xl">
            Your True Grade Level is ready.
          </h1>
          <p className="mt-2.5 text-sm text-slate-300">
            Optional: add your name &amp; where you are right now to unlock your Grade
            Delta badge on your share card.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitFinalSession(
                completedResponses,
                displayName.trim() || "Anonymous Learner",
                selectedStage,
                completedDuration,
              );
            }}
            className="mt-6 space-y-5 text-left"
          >
            <div>
              <label
                htmlFor="card-name-input"
                className="mb-1.5 block text-xs font-semibold text-slate-400"
              >
                Name or handle on card (optional)
              </label>
              <input
                id="card-name-input"
                type="text"
                autoFocus
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={32}
                placeholder="e.g. Alex"
                className="w-full rounded-2xl border border-slate-700 bg-[#0B1220] px-4 py-3.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-slate-400">
                Where are you right now?
              </div>
              <div
                className="flex flex-wrap gap-2"
                role="radiogroup"
                aria-label="Current school or learning stage"
              >
                {STAGE_PILLS.map((pill) => {
                  const isSelected = selectedStage === pill.value;
                  return (
                    <button
                      key={pill.value}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSelectedStage(pill.value)}
                      className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                        isSelected
                          ? "bg-blue-500 text-white shadow-md shadow-blue-500/30"
                          : "border border-slate-700 bg-slate-900/80 text-slate-300 hover:border-slate-500"
                      }`}
                    >
                      {pill.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary mt-2 w-full rounded-2xl py-4 text-base font-bold"
            >
              {challengedBySlug
                ? `Reveal Overlay vs. ${challengerName || "Friend"} →`
                : "Reveal My Shape →"}
            </button>

            {submitError ? (
              <p className="text-center text-xs font-medium text-amber-400">
                {submitError}
              </p>
            ) : null}

            <div className="text-center">
              <button
                type="button"
                onClick={() =>
                  void submitFinalSession(
                    completedResponses,
                    "Anonymous Learner",
                    "skip",
                    completedDuration,
                  )
                }
                className="text-xs font-medium text-slate-400 transition hover:text-white"
              >
                Skip both — reveal anonymously
              </button>
            </div>
          </form>
        </div>
      </section>
    );
  }

  if (submitting || !currentQuestion) {
    return (
      <div className="glass-panel mx-auto max-w-lg rounded-3xl p-10 text-center">
        {submitError && completedResponses ? (
          <div className="space-y-4">
            <p className="font-serif-display text-3xl text-white">
              Almost there — let&apos;s retry saving your shape
            </p>
            <p className="text-sm text-amber-400">{submitError}</p>
            <button
              type="button"
              onClick={() =>
                void submitFinalSession(
                  completedResponses,
                  displayName.trim() || "Anonymous Learner",
                  selectedStage,
                  completedDuration,
                )
              }
              className="btn-primary rounded-2xl px-6 py-3 text-sm font-bold"
            >
              Retry Reveal
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
            <h2 className="font-serif-display text-3xl text-white">
              Mapping your True Grade Level…
            </h2>
            <p className="max-w-sm text-sm text-slate-400">
              Building your radar shape, archetype identity, and shareable stat card.
            </p>
          </div>
        )}
      </div>
    );
  }

  const domainMeta = DOMAIN_META[currentQuestion.domain];
  const showSegmentedDots = sessionTotal <= 16;

  return (
    <section className="mx-auto max-w-2xl">
      {/* Challenge banner if active */}
      {challengedBySlug ? (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          <span className="inline-flex items-center gap-2 font-medium">
            <Swords className="h-4 w-4 text-emerald-400" />
            Challenge vs.{" "}
            <strong className="text-white">{challengerName || challengedBySlug}</strong> —
            finish to overlay your shapes
          </span>
        </div>
      ) : null}

      {/* Deep Dive Resume banner */}
      {priorCount > 0 ? (
        <div className="mb-5 rounded-2xl border border-blue-500/30 bg-blue-500/10 px-4 py-2.5 text-xs text-blue-200">
          Your first <strong className="text-white">{priorCount}</strong> answers are
          locked in. Finishing the remaining{" "}
          <strong className="text-white">{sessionTotal}</strong> skills to complete your
          48-skill map.
        </div>
      ) : null}

      {/* Sleek 12-Dot Progress HUD + Floating Level-Up Pulse + Timer Pill */}
      <div className="mb-6">
        <div className="mb-2.5 flex items-center justify-between text-xs font-semibold">
          <span className="text-slate-300">
            Question {currentNum} of {sessionTotal}
          </span>

          <div className="flex items-center gap-3">
            <div className="flex min-h-[26px] items-center">
              {levelUpKey > 0 ? (
                <span
                  key={levelUpKey}
                  className="animate-level-up inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300"
                >
                  Difficulty rising ↑
                </span>
              ) : null}
            </div>

            <span
              className={`rounded-lg px-2.5 py-1 font-display text-xs font-semibold ${
                isOverSprintPace
                  ? "bg-amber-500/15 text-amber-300"
                  : "bg-slate-800/90 text-slate-200"
              }`}
            >
              {mode === "sprint_12"
                ? isOverSprintPace
                  ? `+${formatTime(-remainingSprint)}`
                  : formatTime(remainingSprint)
                : formatTime(elapsedSeconds)}
            </span>
          </div>
        </div>

        {showSegmentedDots ? (
          <div className="flex gap-1.5">
            {Array.from({ length: sessionTotal }, (_, idx) => {
              const done = idx < sessionAnswered;
              const active = idx === sessionAnswered;
              const cls = done
                ? "bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"
                : active
                  ? "bg-emerald-400 animate-pulse"
                  : "bg-slate-800";
              return (
                <div
                  key={idx}
                  className={`h-2 flex-1 rounded-full transition-all duration-300 ${cls}`}
                />
              );
            })}
          </div>
        ) : (
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-300"
              style={{
                width: `${Math.max(4, Math.round((sessionAnswered / sessionTotal) * 100))}%`,
              }}
            />
          </div>
        )}
      </div>

      {/* Animated Question Card — Spring Slide-In + Tactile 3D Answer Cards */}
      <article
        key={currentQuestion.id}
        className="animate-slide-in glass-panel rounded-3xl p-6 shadow-2xl shadow-black/45 sm:p-8"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-xl bg-blue-500/15 px-3 py-1 text-xs font-bold tracking-wide text-blue-300">
            {domainMeta.label}
          </span>
          <span className="text-xs font-medium text-slate-400">
            {currentQuestion.subSkill}
          </span>
        </div>

        <h2 className="text-xl leading-snug font-bold text-white sm:text-2xl">
          {currentQuestion.prompt}
        </h2>

        <div className="mt-6 grid gap-3">
          {currentQuestion.options.map((option, idx) => {
            const isPicked = selectedOption === idx;
            let stateCls = "";
            if (isPicked && selectedWasCorrect === true) {
              stateCls = "selected-correct";
            } else if (isPicked && selectedWasCorrect === false) {
              stateCls = "selected-wrong";
            } else if (isPicked) {
              stateCls = "selected-picked";
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={selectedOption !== null}
                onClick={() => handleSelectOption(idx)}
                className={`option-card flex min-h-[62px] w-full items-center gap-3.5 rounded-2xl px-4 py-3.5 text-left ${stateCls}`}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-800/90 font-display text-xs font-bold text-slate-300">
                  {idx + 1}
                </span>
                <span className="flex-1 text-sm font-medium text-slate-100 sm:text-base">
                  {option}
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-5 text-center text-xs text-slate-500">
          Tap an answer or press keys{" "}
          <span className="font-semibold text-slate-300">1–4</span>
        </p>
      </article>
    </section>
  );
}
