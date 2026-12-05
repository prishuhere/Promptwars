"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Pause,
  Play,
  Target,
} from "lucide-react";
import {
  computeBinarySearchSolution,
  CONCEPT_CARD,
} from "@/lib/tutor/concept-card";

interface ProblemDeckProps {
  problemId: string;
  isComplete: boolean;
  focusModeOn?: boolean;
  onReturnOfficial?: () => void;
}

export function ProblemDeck({
  problemId,
  isComplete,
  focusModeOn = false,
  onReturnOfficial,
}: ProblemDeckProps) {
  const [notesOpen, setNotesOpen] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [isReplaying, setIsReplaying] = useState(false);

  const solution = useMemo(
    () => computeBinarySearchSolution(problemId),
    [problemId]
  );
  const { problem, trace, finalIndex, found, inspections } = solution;

  useEffect(() => {
    setActiveStepIdx(0);
    setIsReplaying(false);
  }, [problemId, isComplete]);

  // Interactive auto-step playback after completion
  useEffect(() => {
    if (!isReplaying || !isComplete || trace.length <= 1) return;

    const timer = window.setInterval(() => {
      setActiveStepIdx((prev) => {
        if (prev + 1 >= trace.length) {
          setIsReplaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1250);

    return () => window.clearInterval(timer);
  }, [isReplaying, isComplete, trace.length]);

  const activeStep =
    isComplete && trace.length > 0 ? trace[activeStepIdx] ?? trace[0] : null;

  const arrayLen = problem.array.length;

  const handleToggleReplay = () => {
    if (isReplaying) {
      setIsReplaying(false);
      return;
    }
    if (activeStepIdx >= trace.length - 1) {
      setActiveStepIdx(0);
    }
    setIsReplaying(true);
  };

  return (
    <section
      aria-label="Practice problem and Concept Card"
      className="flex flex-col gap-4"
    >
      {/* Primary Practice Problem Card */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
              <span className="font-mono font-semibold text-[var(--accent-cyan)]">
                Problem {problem.number} of 20
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {problem.isOfficialConceptCard
                  ? "Official Concept Card Exercise"
                  : problem.category}
              </span>
              {!problem.isOfficialConceptCard && onReturnOfficial && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={onReturnOfficial}
                    className="inline-flex items-center gap-1 font-medium text-[var(--text-secondary)] hover:text-[var(--accent-cyan)] transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    Back to Official #1
                  </button>
                </>
              )}
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] leading-snug">
              {problem.title}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl">
              {problem.description}
            </p>
          </div>

          <div className="inline-flex items-center gap-2.5 rounded-xl bg-[var(--accent-orange-soft)] px-4 py-2.5 shrink-0">
            <Target className="h-4 w-4 text-[var(--accent-orange)]" />
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Target
            </span>
            <span className="font-mono text-lg font-bold text-[var(--accent-orange)] tabular-nums">
              {problem.target}
            </span>
          </div>
        </div>

        {/* Responsive Array Visualizer */}
        <div className="rounded-xl bg-[var(--bg-card-soft)]/60 p-4">
          {arrayLen === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-tile)] px-4 py-5 text-center">
              <p className="font-mono text-base font-bold text-[var(--text-primary)]">
                [ ] (Empty Array)
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)] font-mono">
                length = 0 · initial low = 0, high = -1
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-[repeat(auto-fit,minmax(58px,1fr))] gap-2">
              {problem.array.map((val, idx) => {
                const inRange =
                  activeStep === null ||
                  (idx >= activeStep.low && idx <= activeStep.high);
                const isMid = activeStep !== null && idx === activeStep.mid;
                const isLow = activeStep !== null && idx === activeStep.low;
                const isHigh = activeStep !== null && idx === activeStep.high;

                return (
                  <div key={idx} className="flex flex-col items-center gap-1.5">
                    <div
                      className={`w-full rounded-xl border py-2.5 px-1 text-center font-mono text-sm sm:text-base font-bold tabular-nums transition-transform duration-200 ${
                        isMid
                          ? activeStep?.found
                            ? "border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] -translate-y-0.5"
                            : "border-[var(--accent-orange)] bg-[var(--accent-orange-soft)] text-[var(--accent-orange)] -translate-y-0.5"
                          : inRange
                          ? "border-[var(--border-strong)] bg-[var(--bg-tile)] text-[var(--text-primary)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-page)]/50 text-[var(--text-muted)] opacity-35"
                      }`}
                    >
                      {val}
                    </div>
                    <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                      [{idx}]
                    </span>

                    {activeStep !== null && (
                      <div className="flex items-center justify-center gap-1 min-h-[16px] font-mono text-[10px] font-bold">
                        {isLow && (
                          <span className="text-[var(--accent-cyan)]">L</span>
                        )}
                        {isMid && (
                          <span className="text-[var(--accent-orange)]">M</span>
                        )}
                        {isHigh && (
                          <span className="text-[var(--accent-amber)]">H</span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {arrayLen > 0 && (
            <p className="mt-3 text-xs text-[var(--text-muted)]">
              Zero-based indices{" "}
              <code className="font-mono text-[var(--text-secondary)]">
                0..{arrayLen - 1}
              </code>{" "}
              · Sorted ascending distinct integers
            </p>
          )}
        </div>

        {/* 5-Point Checklist (clean unboxed grid) */}
        {!focusModeOn && (
          <div className="mt-4 pt-4 border-t border-[var(--border-subtle)]">
            <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
              Include in your trace
            </p>
            <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1.5 text-xs text-[var(--text-secondary)]">
              {CONCEPT_CARD.taskChecklist.map((item, i) => (
                <li key={item} className="flex items-baseline gap-1.5">
                  <span className="font-mono font-semibold text-[var(--accent-cyan)] shrink-0">
                    {i + 1}.
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      {/* Post-Run Interactive Step-by-Step Trace Replay */}
      {isComplete && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Step-by-Step Trace Replay
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Step through each midpoint comparison to inspect how{" "}
                <code className="font-mono">low</code> and{" "}
                <code className="font-mono">high</code> narrow the range.
              </p>
            </div>

            {trace.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {trace.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setIsReplaying(false);
                        setActiveStepIdx((i) => Math.max(0, i - 1));
                      }}
                      disabled={activeStepIdx === 0}
                      aria-label="Previous iteration"
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card-soft)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleReplay}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-cyan)] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isReplaying ? (
                        <>
                          <Pause className="h-3.5 w-3.5" /> Pause
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" /> Play
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsReplaying(false);
                        setActiveStepIdx((i) =>
                          Math.min(trace.length - 1, i + 1)
                        );
                      }}
                      disabled={activeStepIdx === trace.length - 1}
                      aria-label="Next iteration"
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card-soft)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}

                <div className="inline-flex rounded-lg bg-[var(--bg-card-soft)] p-0.5 ml-1">
                  {trace.map((step, i) => (
                    <button
                      key={step.iteration}
                      type="button"
                      onClick={() => {
                        setIsReplaying(false);
                        setActiveStepIdx(i);
                      }}
                      className={`rounded-md px-2.5 py-1 text-xs font-mono font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        activeStepIdx === i
                          ? "bg-[var(--accent-cyan)] text-[#041824]"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      #{step.iteration}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {trace.length === 0 ? (
            <div className="rounded-xl bg-[var(--bg-card-soft)]/60 p-4 text-sm text-[var(--text-secondary)] space-y-1">
              <p className="font-mono font-semibold text-[var(--text-primary)]">
                low = 0, high = -1 → while (low &lt;= high) is false immediately
              </p>
              <p className="text-xs sm:text-sm">
                No iterations execute. Target {problem.target} is not present
                (index -1), with 0 middle elements inspected.
              </p>
            </div>
          ) : (
            activeStep && (
              <>
                <div className="rounded-xl bg-[var(--bg-card-soft)]/60 p-4 text-xs sm:text-sm space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[var(--text-primary)] tabular-nums">
                    <span>
                      low = <strong>{activeStep.low}</strong>
                    </span>
                    <span>
                      high = <strong>{activeStep.high}</strong>
                    </span>
                    <span className="text-[var(--accent-orange)]">
                      mid = <strong>{activeStep.mid}</strong>
                    </span>
                    <span>
                      array[{activeStep.mid}] ={" "}
                      <strong>{activeStep.arrayAtMid}</strong>
                    </span>
                  </div>
                  <p className="text-[var(--text-secondary)] leading-relaxed">
                    {activeStep.decision}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-mono text-xs">
                        <th className="py-2 pr-3 font-medium">Iter</th>
                        <th className="py-2 px-2 font-medium">Low</th>
                        <th className="py-2 px-2 font-medium">High</th>
                        <th className="py-2 px-2 font-medium">Mid</th>
                        <th className="py-2 px-2 font-medium">Array[Mid]</th>
                        <th className="py-2 pl-3 font-medium">Decision</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trace.map((row, idx) => (
                        <tr
                          key={row.iteration}
                          onClick={() => {
                            setIsReplaying(false);
                            setActiveStepIdx(idx);
                          }}
                          className={`border-b border-[var(--border-subtle)]/50 cursor-pointer transition-colors ${
                            activeStepIdx === idx
                              ? "bg-[var(--accent-cyan-soft)]/45"
                              : "hover:bg-[var(--bg-card-soft)]/50"
                          }`}
                        >
                          <td className="py-2 pr-3 font-mono tabular-nums">
                            {row.iteration}
                          </td>
                          <td className="py-2 px-2 font-mono tabular-nums">
                            {row.low}
                          </td>
                          <td className="py-2 px-2 font-mono tabular-nums">
                            {row.high}
                          </td>
                          <td className="py-2 px-2 font-mono font-bold text-[var(--accent-orange)] tabular-nums">
                            {row.mid}
                          </td>
                          <td className="py-2 px-2 font-mono tabular-nums">
                            {row.arrayAtMid}
                          </td>
                          <td className="py-2 pl-3 text-[var(--text-secondary)]">
                            {row.decision}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[var(--text-secondary)] pt-1">
            <span>
              Result:{" "}
              <strong
                className={`font-mono ${
                  found
                    ? "text-[var(--accent-emerald)]"
                    : "text-[var(--accent-amber)]"
                }`}
              >
                {found ? `Found at index ${finalIndex}` : "Not present (-1)"}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Middle elements inspected:{" "}
              <strong className="font-mono text-[var(--accent-cyan)] tabular-nums">
                {inspections}
              </strong>
            </span>
          </div>
        </div>
      )}

      {/* Collapsible Concept Card Notes */}
      {!focusModeOn && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
          <button
            type="button"
            onClick={() => setNotesOpen((v) => !v)}
            aria-expanded={notesOpen}
            className="flex w-full items-center justify-between px-5 py-3.5 text-left text-xs sm:text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-card-soft)]/50 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[var(--accent-orange)]" />
              Concept Card Reference — Binary Search
            </span>
            {notesOpen ? (
              <ChevronUp className="h-4 w-4 text-[var(--text-muted)]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" />
            )}
          </button>

          {notesOpen && (
            <div className="border-t border-[var(--border-subtle)] px-5 py-4 text-xs sm:text-sm space-y-3 text-[var(--text-secondary)]">
              <div>
                <p className="font-semibold text-[var(--text-primary)] mb-1.5">
                  How It Works
                </p>
                <ol className="list-decimal pl-5 space-y-1">
                  {CONCEPT_CARD.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>

              <div>
                <p className="font-semibold text-[var(--text-primary)] mb-1.5">
                  Important Points
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  {CONCEPT_CARD.importantPoints.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
