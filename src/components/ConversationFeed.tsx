"use client";

import React, { useEffect, useRef } from "react";
import {
  CheckCircle2,
  Compass,
  HelpCircle,
  Lightbulb,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { BinarySearchProblem } from "@/lib/tutor/problems";
import { ConversationEntry, TutorAction } from "@/lib/tutor/types";
import { BinarySearchLoader } from "./BinarySearchLoader";

const ACTION_META: Record<
  TutorAction,
  {
    label: string;
    colorClass: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  SHOW_SUMMARY: {
    label: "Verified",
    colorClass: "text-[var(--accent-emerald)]",
    Icon: CheckCircle2,
  },
  ASK_CLARIFICATION: {
    label: "Clarification (0 hints)",
    colorClass: "text-[var(--accent-amber)]",
    Icon: HelpCircle,
  },
  GIVE_HINT_1: {
    label: "Hint 1 of 2",
    colorClass: "text-[var(--accent-orange)]",
    Icon: Lightbulb,
  },
  GIVE_HINT_2: {
    label: "Hint 2 of 2",
    colorClass: "text-[var(--accent-orange)]",
    Icon: Lightbulb,
  },
  REDIRECT: {
    label: "Redirect (0 hints)",
    colorClass: "text-[var(--accent-rose)]",
    Icon: ShieldAlert,
  },
  REVEAL_SOLUTION: {
    label: "Worked Solution",
    colorClass: "text-[var(--accent-cyan)]",
    Icon: Compass,
  },
};

interface ConversationFeedProps {
  history: ConversationEntry[];
  activeProblem: BinarySearchProblem;
  isLoading: boolean;
}

export function ConversationFeed({
  history,
  activeProblem,
  isLoading,
}: ConversationFeedProps) {
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (history.length > 0 || isLoading) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [history.length, isLoading]);

  if (history.length === 0 && !isLoading) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/50 px-4 py-3 text-xs">
        <div className="flex items-center gap-2 text-[var(--text-primary)] font-medium">
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent-cyan)] shrink-0" />
          <span>
            Trace{" "}
            <code className="font-mono text-[var(--accent-cyan)]">low</code>,{" "}
            <code className="font-mono text-[var(--accent-orange)]">mid</code>,
            and{" "}
            <code className="font-mono text-[var(--accent-cyan)]">high</code>{" "}
            for target{" "}
            <strong className="font-mono text-[var(--accent-orange)]">
              {activeProblem.target}
            </strong>
          </span>
        </div>
        <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
          Turn 1 of 3
        </span>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col gap-3 max-h-[380px] overflow-y-auto pr-1"
      aria-live="polite"
    >
      {history.map((entry, idx) => {
        const isLearner = entry.role === "learner";
        const meta = entry.action ? ACTION_META[entry.action] : null;
        const ActionIcon = meta?.Icon;

        return (
          <div
            key={`${entry.turn}-${entry.role}-${idx}`}
            className={`flex flex-col gap-1.5 rounded-xl border px-4 py-3.5 text-sm animate-fade-slide-up ${
              isLearner
                ? "ml-4 sm:ml-10 border-[var(--border-subtle)] bg-[var(--bg-card-soft)]"
                : "mr-2 sm:mr-8 border-[var(--border-subtle)] bg-[var(--bg-input)]"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                {isLearner ? `You · Turn ${entry.turn}` : "Rotom"}
              </span>
              {meta && ActionIcon && (
                <span
                  className={`inline-flex items-center gap-1.5 font-medium ${meta.colorClass}`}
                >
                  <ActionIcon className="h-3.5 w-3.5" />
                  {meta.label}
                </span>
              )}
            </div>
            <p className="whitespace-pre-line leading-relaxed text-xs sm:text-sm text-[var(--text-primary)]">
              {entry.text}
            </p>
          </div>
        );
      })}

      {isLoading && (
        <div className="mr-2 sm:mr-8">
          <BinarySearchLoader
            variant="card"
            label="Rotom is scanning your trace..."
            sublabel="Verifying low, mid, high updates and checkpoints"
          />
        </div>
      )}

      <div ref={endRef} />
    </div>
  );
}
