"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Layers,
  Pause,
  Play,
  Target,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  computeBinarySearchSolution,
  CONCEPT_CARD,
  TraceIteration,
} from "@/lib/tutor/concept-card";
import { useSoftVoice } from "@/hooks/useSoftVoice";
import {
  ArrowStageDirection,
  BinarySearchArrowStage,
} from "./BinarySearchArrowStage";
import { BinarySearch3DStage } from "./BinarySearch3DStage";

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
  const [previewMode, setPreviewMode] = useState<"3d" | "2d">("3d");

  const voice = useSoftVoice(true);
  const {
    voiceEnabled,
    isSpeaking,
    toggleVoice,
    speak,
    stop: stopVoice,
  } = voice;

  const solution = useMemo(
    () => computeBinarySearchSolution(problemId),
    [problemId]
  );
  const { problem, trace, finalIndex, found, inspections } = solution;

  const buildTraceSpeech = (step: TraceIteration): string => {
    if (step.found) {
      return `Iteration ${step.iteration}. Low is ${step.low} and high is ${step.high}, so mid is ${step.mid} with value ${step.arrayAtMid}. Target ${problem.target} is found at index ${step.mid}.`;
    }
    const moveHint =
      step.arrayAtMid < problem.target
        ? `Target ${problem.target} is greater than ${step.arrayAtMid}, so follow the right arrow and set low to ${step.mid + 1}.`
        : `Target ${problem.target} is smaller than ${step.arrayAtMid}, so follow the left arrow and set high to ${step.mid - 1}.`;
    return `Iteration ${step.iteration}. Low is ${step.low}, high is ${step.high}, mid is ${step.mid} with value ${step.arrayAtMid}. ${moveHint}`;
  };

  useEffect(() => {
    stopVoice();
    setActiveStepIdx(0);
    setIsReplaying(false);
  }, [problemId, isComplete, stopVoice]);

  const activeStep =
    isComplete && trace.length > 0 ? trace[activeStepIdx] ?? trace[0] : null;

  const activeDirection: ArrowStageDirection = activeStep
    ? activeStep.found
      ? "found"
      : activeStep.arrayAtMid < problem.target
      ? "go-right"
      : "go-left"
    : "absent";

  // Interactive auto-step playback after completion (synced with soft voice when enabled)
  useEffect(() => {
    if (!isReplaying || !isComplete || !activeStep) return;

    let cancelled = false;
    let timer: number | null = null;

    const scheduleNext = () => {
      if (cancelled) return;
      if (activeStepIdx >= trace.length - 1) {
        timer = window.setTimeout(() => {
          if (!cancelled) setIsReplaying(false);
        }, 350);
        return;
      }
      timer = window.setTimeout(() => {
        if (!cancelled) {
          setActiveStepIdx((prev) => Math.min(prev + 1, trace.length - 1));
        }
      }, 650);
    };

    if (voiceEnabled) {
      speak(buildTraceSpeech(activeStep), { onEnd: scheduleNext });
    } else {
      if (activeStepIdx >= trace.length - 1) {
        setIsReplaying(false);
        return;
      }
      timer = window.setTimeout(() => {
        if (!cancelled) {
          setActiveStepIdx((prev) => Math.min(prev + 1, trace.length - 1));
        }
      }, 1350);
    }

    return () => {
      cancelled = true;
      if (timer !== null) window.clearTimeout(timer);
      stopVoice();
    };
  }, [
    isReplaying,
    isComplete,
    activeStepIdx,
    activeStep,
    trace.length,
    voiceEnabled,
    speak,
    stopVoice,
    problem.target,
  ]);

  const arrayLen = problem.array.length;

  const handleSelectStep = (idx: number) => {
    setIsReplaying(false);
    setActiveStepIdx(idx);
    const chosen = trace[idx];
    if (chosen && voiceEnabled) {
      speak(buildTraceSpeech(chosen));
    }
  };

  const handleToggleReplay = () => {
    if (isReplaying) {
      setIsReplaying(false);
      stopVoice();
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
        <div className="studio-dot-grid rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/45 p-4">
          {arrayLen === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-tile)] px-4 py-5 text-center">
              <p className="font-mono text-base font-bold text-[var(--text-primary)]">
                [ ] (Empty Array)
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)] font-mono">
                length = 0 · initial low = 0, high = -1
              </p>
            </div>
          ) : activeStep !== null ? (
            <BinarySearchArrowStage
              array={problem.array}
              target={problem.target}
              low={activeStep.low}
              high={activeStep.high}
              mid={activeStep.mid}
              direction={activeDirection}
              compact={arrayLen > 9}
              ariaLabel="Worked Binary Search trace with animated pointer and jump arrows"
            />
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  {previewMode === "3d"
                    ? "Interactive 3D Array · Drag to orbit · Click any block"
                    : "2D Array View"}
                </span>
                <div
                  role="group"
                  aria-label="Practice array dimension"
                  className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewMode("3d")}
                    aria-pressed={previewMode === "3d"}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors cursor-pointer ${
                      previewMode === "3d"
                        ? "bg-[var(--accent-orange)] text-white"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Box className="h-3 w-3" />
                    <span>3D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode("2d")}
                    aria-pressed={previewMode === "2d"}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors cursor-pointer ${
                      previewMode === "2d"
                        ? "bg-[var(--accent-cyan)] text-[#041824]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Layers className="h-3 w-3" />
                    <span>2D</span>
                  </button>
                </div>
              </div>

              {previewMode === "3d" ? (
                <BinarySearch3DStage
                  array={problem.array}
                  target={problem.target}
                  low={0}
                  high={arrayLen - 1}
                  mid={null}
                  direction="go-right"
                  previewOnly={true}
                  heightClassName={
                    arrayLen > 9
                      ? "h-[235px] sm:h-[265px]"
                      : "h-[250px] sm:h-[280px]"
                  }
                />
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-[repeat(auto-fit,minmax(58px,1fr))] gap-2">
                  {problem.array.map((val, idx) => (
                    <div key={idx} className="flex flex-col items-center gap-1.5">
                      <div className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-tile)] py-2.5 px-1 text-center font-mono text-sm sm:text-base font-bold text-[var(--text-primary)] tabular-nums transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--accent-cyan)]/60">
                        {val}
                      </div>
                      <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                        [{idx}]
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {arrayLen > 0 && (
            <p className="mt-3 text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
              0..{arrayLen - 1} · Sorted ascending · Distinct integers
            </p>
          )}
        </div>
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
                <button
                  type="button"
                  onClick={toggleVoice}
                  aria-pressed={voiceEnabled}
                  aria-label={voiceEnabled ? "Mute replay voice" : "Enable soft replay voice"}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    voiceEnabled
                      ? "border-[var(--accent-cyan)]/55 bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-card-soft)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {voiceEnabled ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  <span>{isSpeaking ? "Speaking" : voiceEnabled ? "Soft Voice" : "Muted"}</span>
                </button>

                {trace.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectStep(Math.max(0, activeStepIdx - 1))
                      }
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
                      onClick={() =>
                        handleSelectStep(
                          Math.min(trace.length - 1, activeStepIdx + 1)
                        )
                      }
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
                      onClick={() => handleSelectStep(i)}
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
                          onClick={() => handleSelectStep(idx)}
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

      {/* Collapsible Concept Card & Trace Checklist */}
      {!focusModeOn && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
          <button
            type="button"
            onClick={() => setNotesOpen((v) => !v)}
            aria-expanded={notesOpen}
            className="flex w-full items-center justify-between px-5 py-3 text-left text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-soft)]/50 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <BookOpen className="h-3.5 w-3.5 text-[var(--accent-orange)]" />
              Trace Checklist &amp; Concept Card Reference
            </span>
            {notesOpen ? (
              <ChevronUp className="h-4 w-4 text-[var(--text-muted)]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" />
            )}
          </button>

          {notesOpen && (
            <div className="border-t border-[var(--border-subtle)] px-5 py-4 text-xs sm:text-sm space-y-3.5 text-[var(--text-secondary)] animate-fade-slide-up">
              <div>
                <p className="font-semibold text-[var(--text-primary)] mb-1.5">
                  Include in your trace
                </p>
                <ol className="list-decimal pl-5 space-y-1">
                  {CONCEPT_CARD.taskChecklist.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ol>
              </div>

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
