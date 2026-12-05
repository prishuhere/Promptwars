"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  History,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { SessionRunRecord } from "@/hooks/useTutorSession";
import {
  CHECKPOINT_LABELS,
  POST_RUN_RECALL_QUESTIONS,
} from "@/lib/tutor/concept-card";
import { BINARY_SEARCH_PROBLEMS } from "@/lib/tutor/problems";
import {
  CheckpointKey,
  RunState,
  UnderstandingLabel,
} from "@/lib/tutor/types";

const LABEL_META: Record<
  UnderstandingLabel,
  { colorClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  "Demonstrated Understanding": {
    colorClass: "text-[var(--accent-emerald)]",
    Icon: CheckCircle2,
  },
  Developing: {
    colorClass: "text-[var(--accent-cyan)]",
    Icon: CheckCircle2,
  },
  "Getting Started": {
    colorClass: "text-[var(--accent-amber)]",
    Icon: AlertCircle,
  },
};

interface PostRunPanelProps {
  runState: RunState;
  activeProblemId: string;
  sessionHistory: SessionRunRecord[];
  onStartNewRun: (problemId?: string) => void;
}

export function PostRunPanel({
  runState,
  activeProblemId,
  sessionHistory,
  onStartNewRun,
}: PostRunPanelProps) {
  const [activeTab, setActiveTab] = useState<"summary" | "recall" | "history">(
    "summary"
  );
  const [recallAnswers, setRecallAnswers] = useState<Record<string, number>>(
    {}
  );

  const nextProblem = useMemo(() => {
    const idx = BINARY_SEARCH_PROBLEMS.findIndex(
      (p) => p.id === activeProblemId
    );
    if (idx === -1 || idx + 1 >= BINARY_SEARCH_PROBLEMS.length) return null;
    return BINARY_SEARCH_PROBLEMS[idx + 1];
  }, [activeProblemId]);

  const recallStats = useMemo(() => {
    const answered = Object.keys(recallAnswers).length;
    const correct = POST_RUN_RECALL_QUESTIONS.reduce(
      (sum, q) => sum + (recallAnswers[q.id] === q.correctIndex ? 1 : 0),
      0
    );
    return { answered, correct, total: POST_RUN_RECALL_QUESTIONS.length };
  }, [recallAnswers]);

  const labelMeta = runState.understandingLabel
    ? LABEL_META[runState.understandingLabel]
    : null;
  const LabelIcon = labelMeta?.Icon;

  return (
    <div className="border-t border-[var(--border-subtle)] pt-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Post-run review tabs"
          className="inline-flex rounded-xl bg-[var(--bg-card-soft)] p-1 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "summary"}
            onClick={() => setActiveTab("summary")}
            className={`rounded-lg px-3 py-1.5 font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === "summary"
                ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            Summary
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "recall"}
            onClick={() => setActiveTab("recall")}
            className={`rounded-lg px-3 py-1.5 font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === "recall"
                ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            Quick Recall
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "history"}
            onClick={() => setActiveTab("history")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === "history"
                ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Runs ({sessionHistory.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onStartNewRun(activeProblemId)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-cyan)] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry Problem
          </button>

          {nextProblem && (
            <button
              type="button"
              onClick={() => onStartNewRun(nextProblem.id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-orange)] hover:bg-[var(--accent-orange-hover)] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Next: #{nextProblem.number}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {activeTab === "summary" && runState.understandingLabel && (
        <div className="space-y-4 rounded-xl bg-[var(--bg-card-soft)]/50 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              Understanding Assessment
            </span>
            {labelMeta && LabelIcon && (
              <span
                className={`inline-flex items-center gap-1.5 text-sm font-semibold ${labelMeta.colorClass}`}
              >
                <LabelIcon className="h-4 w-4" />
                {runState.understandingLabel}
              </span>
            )}
          </div>

          <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-primary)]">
            {runState.summaryExplanation}
          </p>

          <div className="pt-2 border-t border-[var(--border-subtle)]/70">
            <p className="text-xs font-semibold text-[var(--accent-cyan)] mb-1">
              Recommended Next Step
            </p>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {runState.nextStepRecommendation}
            </p>
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)]/70">
            <p className="text-xs font-semibold text-[var(--text-muted)] mb-2.5">
              Concept Card Checkpoints
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
              {(Object.keys(CHECKPOINT_LABELS) as CheckpointKey[]).map(
                (key) => {
                  const status = runState.checkpoints[key];
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2 py-1.5 border-b border-[var(--border-subtle)]/50 text-xs"
                    >
                      <span className="text-[var(--text-secondary)] truncate">
                        {CHECKPOINT_LABELS[key]}
                      </span>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 font-medium ${
                          status === "covered"
                            ? "text-[var(--accent-emerald)]"
                            : status === "needs_review"
                            ? "text-[var(--accent-amber)]"
                            : "text-[var(--text-muted)]"
                        }`}
                      >
                        {status === "covered" ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Covered
                          </>
                        ) : status === "needs_review" ? (
                          <>
                            <AlertCircle className="h-3.5 w-3.5" />
                            Review
                          </>
                        ) : (
                          <>
                            <CircleDashed className="h-3.5 w-3.5" />
                            Not tested
                          </>
                        )}
                      </span>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "recall" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
            <span>
              Optional recall check ·{" "}
              <strong className="font-mono text-[var(--text-primary)]">
                {recallStats.correct}/{recallStats.total}
              </strong>{" "}
              correct
            </span>
            {recallStats.answered > 0 && (
              <button
                type="button"
                onClick={() => setRecallAnswers({})}
                className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Quiz
              </button>
            )}
          </div>

          <div className="divide-y divide-[var(--border-subtle)]">
            {POST_RUN_RECALL_QUESTIONS.map((q) => {
              const chosen = recallAnswers[q.id];
              return (
                <div key={q.id} className="py-3.5 first:pt-0 space-y-2.5">
                  <p className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
                    {q.question}
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {q.options.map((opt, oIdx) => {
                      const isPicked = chosen === oIdx;
                      const isCorrect = oIdx === q.correctIndex;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setRecallAnswers((prev) => ({
                              ...prev,
                              [q.id]: oIdx,
                            }))
                          }
                          className={`text-left rounded-lg border px-3 py-2 text-xs transition-colors cursor-pointer ${
                            isPicked
                              ? isCorrect
                                ? "border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--text-primary)] font-medium"
                                : "border-[var(--accent-rose)] bg-[var(--accent-rose-soft)] text-[var(--text-primary)] font-medium"
                              : "border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/50 text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {chosen !== undefined && (
                    <p className="text-xs text-[var(--text-secondary)] flex items-start gap-1.5 pt-0.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent-cyan)] mt-0.5" />
                      <span>{q.explanation}</span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === "history" && (
        <div>
          {sessionHistory.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-2">
              No completed runs recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {sessionHistory.map((item) => {
                const itemMeta =
                  LABEL_META[item.label] ?? LABEL_META["Getting Started"];
                const ItemIcon = itemMeta.Icon;
                return (
                  <button
                    key={item.runId}
                    type="button"
                    onClick={() => onStartNewRun(item.problemId)}
                    className="w-full text-left flex flex-wrap items-center justify-between gap-2 py-2.5 px-2 -mx-2 rounded-lg hover:bg-[var(--bg-card-soft)]/60 transition-colors cursor-pointer text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-[var(--text-secondary)]">
                      <span className="font-mono font-semibold text-[var(--text-primary)]">
                        #{item.problemNumber}
                      </span>
                      <span className="truncate max-w-[200px]">
                        {item.problemTitle}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[var(--text-muted)]">
                        {item.completedAt} · T{item.turns}/3 · H{item.hints}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${itemMeta.colorClass}`}
                    >
                      <ItemIcon className="h-3.5 w-3.5" />
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
