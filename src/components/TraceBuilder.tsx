"use client";

import React, { useMemo } from "react";
import { Plus, Trash2 } from "lucide-react";

export type LoopComparison = "" | "gt" | "lt" | "eq";

export interface GuidedLoopEntry {
  id: string;
  low: string;
  high: string;
  mid: string;
  arrayAtMid: string;
  comparison: LoopComparison;
  nextBound: string;
}

export interface GuidedTraceDraft {
  initLow: string;
  initHigh: string;
  loops: GuidedLoopEntry[];
  outcome: "found" | "absent" | "";
  finalIndex: string;
  inspectedCount: string;
}

let loopCounter = 1;

export function createEmptyLoop(deterministicId?: string): GuidedLoopEntry {
  return {
    id: deterministicId ?? `loop-${++loopCounter}`,
    low: "",
    high: "",
    mid: "",
    arrayAtMid: "",
    comparison: "",
    nextBound: "",
  };
}

export function createInitialGuidedDraft(arrayLength: number): GuidedTraceDraft {
  return {
    initLow: "",
    initHigh: "",
    loops: arrayLength === 0 ? [] : [createEmptyLoop("loop-initial-1")],
    outcome: "",
    finalIndex: "",
    inspectedCount: "",
  };
}

export function hasAnyGuidedInput(draft: GuidedTraceDraft): boolean {
  if (
    draft.initLow.trim() ||
    draft.initHigh.trim() ||
    draft.outcome ||
    draft.finalIndex.trim() ||
    draft.inspectedCount.trim()
  ) {
    return true;
  }
  return draft.loops.some(
    (l) =>
      l.low.trim() ||
      l.high.trim() ||
      l.mid.trim() ||
      l.arrayAtMid.trim() ||
      l.comparison !== "" ||
      l.nextBound.trim()
  );
}

export function serializeGuidedTrace(
  draft: GuidedTraceDraft,
  target: number,
  arrayLength: number
): string {
  if (!hasAnyGuidedInput(draft)) {
    return "";
  }

  const parts: string[] = [];

  if (draft.initLow.trim() !== "" || draft.initHigh.trim() !== "") {
    const lowStr = draft.initLow.trim() || "?";
    const highStr = draft.initHigh.trim() || "?";
    parts.push(`low = ${lowStr}, high = ${highStr}.`);
  }

  if (
    arrayLength === 0 &&
    draft.loops.length === 0 &&
    draft.outcome === "absent"
  ) {
    parts.push("Since low > high immediately, the loop never runs.");
  }

  draft.loops.forEach((loop, index) => {
    const hasLoopData =
      loop.low.trim() ||
      loop.high.trim() ||
      loop.mid.trim() ||
      loop.arrayAtMid.trim() ||
      loop.comparison ||
      loop.nextBound.trim();
    if (!hasLoopData) return;

    const segs: string[] = [];
    if (loop.low.trim() !== "") segs.push(`low = ${loop.low.trim()}`);
    if (loop.high.trim() !== "") segs.push(`high = ${loop.high.trim()}`);
    if (loop.mid.trim() !== "") segs.push(`mid = ${loop.mid.trim()}`);
    if (loop.arrayAtMid.trim() !== "") {
      const midIdx = loop.mid.trim() || "?";
      segs.push(`array[${midIdx}] = ${loop.arrayAtMid.trim()}`);
    }

    let decisionText = "";
    if (loop.comparison === "gt") {
      const nextStr = loop.nextBound.trim();
      decisionText = nextStr
        ? `${target} is greater, so low = ${nextStr}`
        : `${target} is greater, go right`;
    } else if (loop.comparison === "lt") {
      const nextStr = loop.nextBound.trim();
      decisionText = nextStr
        ? `${target} is smaller, so high = ${nextStr}`
        : `${target} is smaller, go left`;
    } else if (loop.comparison === "eq") {
      decisionText = `target ${target} found`;
    }

    const body = [...segs, decisionText].filter(Boolean).join(", ");
    parts.push(`Iteration ${index + 1}: ${body}.`);
  });

  if (draft.outcome === "found") {
    const idx = draft.finalIndex.trim();
    parts.push(idx !== "" ? `Found at index ${idx}.` : `Target found.`);
  } else if (draft.outcome === "absent") {
    parts.push(`Since low > high, target ${target} is not present (-1).`);
  }

  if (draft.inspectedCount.trim() !== "") {
    parts.push(`${draft.inspectedCount.trim()} middle elements inspected.`);
  }

  return parts.join(" ").trim();
}

interface TraceBuilderProps {
  draft: GuidedTraceDraft;
  onChange: (next: GuidedTraceDraft) => void;
  target: number;
  arrayLength: number;
  disabled?: boolean;
}

export function TraceBuilder({
  draft,
  onChange,
  target,
  arrayLength,
  disabled = false,
}: TraceBuilderProps) {
  const updateLoop = (id: string, patch: Partial<GuidedLoopEntry>) => {
    onChange({
      ...draft,
      loops: draft.loops.map((loop) =>
        loop.id === id ? { ...loop, ...patch } : loop
      ),
    });
  };

  const addLoop = () => {
    if (draft.loops.length >= 6) return;
    onChange({
      ...draft,
      loops: [...draft.loops, createEmptyLoop()],
    });
  };

  const removeLoop = (id: string) => {
    onChange({
      ...draft,
      loops: draft.loops.filter((l) => l.id !== id),
    });
  };

  const previewText = useMemo(
    () => serializeGuidedTrace(draft, target, arrayLength),
    [draft, target, arrayLength]
  );

  const inputCls =
    "w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none transition-colors";

  return (
    <div className="divide-y divide-[var(--border-subtle)] space-y-5">
      {/* 1. Initial Bounds */}
      <div className="pb-5">
        <p className="text-xs font-semibold text-[var(--text-primary)] mb-2.5">
          1. Initial Search Bounds
        </p>
        <div className="grid grid-cols-2 gap-3 max-w-xs">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-mono text-[var(--text-muted)]">
              low
            </span>
            <input
              type="text"
              inputMode="text"
              disabled={disabled}
              value={draft.initLow}
              onChange={(e) =>
                onChange({ ...draft, initLow: e.target.value })
              }
              placeholder="0"
              aria-label="Initial low"
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-mono text-[var(--text-muted)]">
              high
            </span>
            <input
              type="text"
              inputMode="text"
              disabled={disabled}
              value={draft.initHigh}
              onChange={(e) =>
                onChange({ ...draft, initHigh: e.target.value })
              }
              placeholder={arrayLength === 0 ? "-1" : "?"}
              aria-label="Initial high"
              className={inputCls}
            />
          </label>
        </div>
      </div>

      {/* 2. Loop Iterations */}
      <div className="pb-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            2. Loop Iterations
          </p>
          <button
            type="button"
            disabled={disabled || draft.loops.length >= 6}
            onClick={addLoop}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-cyan)] hover:border-[var(--accent-cyan)] whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Iteration
          </button>
        </div>

        {draft.loops.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-card-soft)]/35 px-4 py-3 text-xs text-[var(--text-muted)]">
            0 iterations added. For an empty array where{" "}
            <code className="font-mono text-[var(--text-primary)]">
              low &gt; high
            </code>{" "}
            immediately, proceed to Final Result below.
          </div>
        ) : (
          <div className="space-y-3">
            {draft.loops.map((loop, idx) => (
              <div
                key={loop.id}
                className="rounded-xl bg-[var(--bg-card-soft)]/50 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[var(--accent-orange)]">
                    Iteration {idx + 1}
                  </span>

                  {(draft.loops.length > 1 || arrayLength === 0) && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => removeLoop(loop.id)}
                      aria-label={`Remove Iteration ${idx + 1}`}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--accent-rose)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-mono text-[var(--text-muted)]">
                      low
                    </span>
                    <input
                      type="text"
                      inputMode="text"
                      disabled={disabled}
                      value={loop.low}
                      onChange={(e) =>
                        updateLoop(loop.id, { low: e.target.value })
                      }
                      placeholder="?"
                      aria-label={`Iteration ${idx + 1} low`}
                      className={inputCls}
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-mono text-[var(--text-muted)]">
                      high
                    </span>
                    <input
                      type="text"
                      inputMode="text"
                      disabled={disabled}
                      value={loop.high}
                      onChange={(e) =>
                        updateLoop(loop.id, { high: e.target.value })
                      }
                      placeholder="?"
                      aria-label={`Iteration ${idx + 1} high`}
                      className={inputCls}
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-mono text-[var(--text-muted)]">
                      mid
                    </span>
                    <input
                      type="text"
                      inputMode="text"
                      disabled={disabled}
                      value={loop.mid}
                      onChange={(e) =>
                        updateLoop(loop.id, { mid: e.target.value })
                      }
                      placeholder="?"
                      aria-label={`Iteration ${idx + 1} mid`}
                      className={inputCls}
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-mono text-[var(--text-muted)]">
                      array[mid]
                    </span>
                    <input
                      type="text"
                      inputMode="text"
                      disabled={disabled}
                      value={loop.arrayAtMid}
                      onChange={(e) =>
                        updateLoop(loop.id, { arrayAtMid: e.target.value })
                      }
                      placeholder="?"
                      aria-label={`Iteration ${idx + 1} array value`}
                      className={inputCls}
                    />
                  </label>
                </div>

                {/* Comparison & Boundary Update */}
                <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-1">
                  <div className="flex-1">
                    <span className="block text-xs text-[var(--text-muted)] mb-1.5">
                      Compare target ({target}) against array[mid]:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() =>
                          updateLoop(loop.id, { comparison: "gt" })
                        }
                        className={`rounded-lg border px-2.5 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                          loop.comparison === "gt"
                            ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)] font-semibold"
                            : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        {target} &gt; array[mid] · Right
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() =>
                          updateLoop(loop.id, { comparison: "lt" })
                        }
                        className={`rounded-lg border px-2.5 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                          loop.comparison === "lt"
                            ? "border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] font-semibold"
                            : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        {target} &lt; array[mid] · Left
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() =>
                          updateLoop(loop.id, {
                            comparison: "eq",
                            nextBound: "",
                          })
                        }
                        className={`rounded-lg border px-2.5 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                          loop.comparison === "eq"
                            ? "border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] font-semibold"
                            : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        Equal · Found
                      </button>
                    </div>
                  </div>

                  {(loop.comparison === "gt" || loop.comparison === "lt") && (
                    <label className="sm:w-36 flex flex-col gap-1">
                      <span className="text-xs font-mono text-[var(--accent-cyan)]">
                        {loop.comparison === "gt" ? "next low" : "next high"}
                      </span>
                      <input
                        type="text"
                        inputMode="text"
                        disabled={disabled}
                        value={loop.nextBound}
                        onChange={(e) =>
                          updateLoop(loop.id, { nextBound: e.target.value })
                        }
                        placeholder={
                          loop.comparison === "gt" ? "mid + 1" : "mid - 1"
                        }
                        aria-label={`Iteration ${idx + 1} next boundary`}
                        className={inputCls}
                      />
                    </label>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Final Result & Count */}
      <div className="space-y-3">
        <p className="text-xs font-semibold text-[var(--text-primary)]">
          3. Final Result &amp; Count
        </p>
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex-1 space-y-1.5">
            <span className="block text-xs text-[var(--text-muted)]">
              Outcome
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...draft, outcome: "found" })}
                className={`rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  draft.outcome === "found"
                    ? "border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                Found at index
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() =>
                  onChange({ ...draft, outcome: "absent", finalIndex: "" })
                }
                className={`rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  draft.outcome === "absent"
                    ? "border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                Not present (-1)
              </button>
            </div>
          </div>

          {draft.outcome === "found" && (
            <label className="sm:w-32 flex flex-col gap-1">
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Final index
              </span>
              <input
                type="text"
                inputMode="text"
                disabled={disabled}
                value={draft.finalIndex}
                onChange={(e) =>
                  onChange({ ...draft, finalIndex: e.target.value })
                }
                placeholder="?"
                aria-label="Final index"
                className={inputCls}
              />
            </label>
          )}

          <label className="sm:w-48 flex flex-col gap-1">
            <span className="text-xs font-mono text-[var(--text-muted)]">
              Middle elements inspected
            </span>
            <input
              type="text"
              inputMode="text"
              disabled={disabled}
              value={draft.inspectedCount}
              onChange={(e) =>
                onChange({ ...draft, inspectedCount: e.target.value })
              }
              placeholder="?"
              aria-label="Middle elements inspected"
              className={inputCls}
            />
          </label>
        </div>

        {previewText && (
          <div className="pt-2 text-xs text-[var(--text-muted)] leading-relaxed">
            <span className="font-semibold text-[var(--text-secondary)]">
              Trace preview:{" "}
            </span>
            <span className="font-mono text-[var(--text-secondary)]">
              {previewText}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
