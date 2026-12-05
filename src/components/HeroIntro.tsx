"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  MessageCircleQuestion,
  Pause,
  Play,
  PlayCircle,
  RotateCcw,
  Sparkles,
  StepForward,
  X,
} from "lucide-react";
import {
  computeLandingExampleSteps,
  CONCEPT_TOPICS,
  ConceptTopicId,
  LANDING_EXAMPLE_SCENARIOS,
  LessonResponse,
  LessonStyle,
} from "@/lib/tutor/lesson";
import { BinarySearchLoader } from "./BinarySearchLoader";

interface HeroIntroProps {
  onStartPractice: () => void;
  onOpenCompanion: () => void;
  onHideIntro: () => void;
}

const STYLE_BUTTONS: Array<{ id: LessonStyle; label: string }> = [
  { id: "simple", label: "Simple Words" },
  { id: "deep", label: "Go Deeper" },
  { id: "analogy", label: "Analogy" },
];

/** Visual diagram per concept pillar so learners understand at a glance instead of reading walls of text */
function ConceptVisualDiagram({ topicId }: { topicId: ConceptTopicId }) {
  if (topicId === "sorted-intuition") {
    const bars = [
      { v: 6, h: 24, side: "left" },
      { v: 12, h: 34, side: "left" },
      { v: 18, h: 44, side: "left" },
      { v: 25, h: 56, side: "mid" },
      { v: 34, h: 68, side: "right" },
      { v: 48, h: 80, side: "right" },
      { v: 60, h: 92, side: "right" },
    ];
    return (
      <div className="studio-dot-grid rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/85 p-4 animate-scale-pop">
        <div className="flex items-end justify-center gap-2 sm:gap-3 h-28 pt-2">
          {bars.map((bar, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5 flex-1 max-w-[48px]">
              <div
                style={{ height: `${bar.h * 0.78}px` }}
                className={`w-full rounded-t-lg border transition-all duration-300 flex items-start justify-center pt-1 font-mono text-[10px] font-bold tabular-nums ${
                  bar.side === "mid"
                    ? "border-[var(--accent-orange)] bg-[var(--accent-orange-soft)] text-[var(--accent-orange)] shadow-sm"
                    : bar.side === "right"
                    ? "border-[var(--accent-cyan)]/60 bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card-soft)] text-[var(--text-muted)] opacity-45"
                }`}
              >
                {bar.v}
              </div>
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                {bar.side === "mid" ? "MID" : `[${i}]`}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono border-t border-[var(--border-subtle)] pt-2">
          <span className="text-[var(--text-muted)]">← All smaller (&lt; 25)</span>
          <span className="text-[var(--accent-cyan)] font-semibold">All larger (&gt; 25) →</span>
        </div>
      </div>
    );
  }

  if (topicId === "bounds-and-mid") {
    const slots = [10, 19, 28, 35, 44, 62];
    return (
      <div className="studio-dot-grid rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/85 p-4 space-y-3 animate-scale-pop">
        <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
          {slots.map((val, idx) => {
            const isMid = idx === 2;
            const isBound = idx === 0 || idx === 5;
            return (
              <div key={idx} className="flex flex-col items-center gap-1">
                <span
                  className={`h-4 font-mono text-[10px] font-bold ${
                    isMid
                      ? "text-[var(--accent-orange)] animate-pointer-bounce"
                      : isBound
                      ? "text-[var(--accent-cyan)]"
                      : "text-transparent"
                  }`}
                >
                  {idx === 0 ? "L" : idx === 2 ? "M" : idx === 5 ? "H" : "·"}
                </span>
                <div
                  className={`w-full rounded-lg border py-2 text-center font-mono text-xs sm:text-sm font-bold tabular-nums ${
                    isMid
                      ? "border-[var(--accent-orange)] bg-[var(--accent-orange-soft)] text-[var(--accent-orange)] -translate-y-0.5"
                      : isBound
                      ? "border-[var(--accent-cyan)]/70 bg-[var(--bg-tile)] text-[var(--text-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-tile)] text-[var(--text-secondary)]"
                  }`}
                >
                  {val}
                </div>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  [{idx}]
                </span>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] text-[var(--text-secondary)]">
          <span>floor((0 + 5) / 2)</span>
          <span>=</span>
          <span>floor(2.5)</span>
          <span>=</span>
          <span className="font-bold text-[var(--accent-orange)]">index 2</span>
        </div>
      </div>
    );
  }

  if (topicId === "half-elimination") {
    const slots = [5, 11, 16, 24, 33, 47, 58];
    return (
      <div className="studio-dot-grid rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/85 p-4 space-y-3 animate-scale-pop">
        <div className="grid grid-cols-7 gap-1.5">
          {slots.map((val, idx) => {
            const discarded = idx <= 3;
            const newLow = idx === 4;
            return (
              <div key={idx} className="flex flex-col items-center gap-1">
                <span
                  className={`h-4 font-mono text-[10px] font-bold ${
                    idx === 3
                      ? "text-[var(--text-muted)] line-through"
                      : newLow
                      ? "text-[var(--accent-cyan)] animate-pointer-bounce"
                      : idx === 6
                      ? "text-[var(--accent-cyan)]"
                      : "text-transparent"
                  }`}
                >
                  {idx === 3 ? "mid" : newLow ? "L=4" : idx === 6 ? "H=6" : "·"}
                </span>
                <div
                  className={`w-full rounded-lg border py-2 text-center font-mono text-xs font-bold tabular-nums transition-all ${
                    discarded
                      ? "border-[var(--border-subtle)] bg-[var(--bg-card-soft)] text-[var(--text-muted)] opacity-35 line-through"
                      : newLow
                      ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]"
                      : "border-[var(--accent-cyan)]/50 bg-[var(--bg-tile)] text-[var(--text-primary)]"
                  }`}
                >
                  {val}
                </div>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  [{idx}]
                </span>
              </div>
            );
          })}
        </div>
        <p className="text-center font-mono text-[11px] text-[var(--text-secondary)]">
          Already checked <span className="text-[var(--accent-orange)]">mid = 3</span> → jump straight to{" "}
          <span className="font-bold text-[var(--accent-cyan)]">low = mid + 1 = 4</span>
        </p>
      </div>
    );
  }

  if (topicId === "termination") {
    return (
      <div className="studio-dot-grid rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/85 p-4 space-y-3 animate-scale-pop">
        <div className="flex items-center justify-center gap-3 sm:gap-5 py-2">
          <div className="flex flex-col items-center gap-1">
            <span className="font-mono text-[11px] font-bold text-[var(--accent-rose)]">
              high = 2
            </span>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card-soft)] px-4 py-2 font-mono text-sm font-bold text-[var(--text-muted)] opacity-50">
              21
            </div>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">[2]</span>
          </div>

          <div className="flex flex-col items-center gap-1 px-2">
            <span className="rounded-lg border border-[var(--accent-rose)]/50 bg-[var(--accent-rose-soft)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--accent-rose)]">
              low &gt; high
            </span>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">
              0 slots left → -1
            </span>
          </div>

          <div className="flex flex-col items-center gap-1">
            <span className="font-mono text-[11px] font-bold text-[var(--accent-rose)]">
              low = 3
            </span>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card-soft)] px-4 py-2 font-mono text-sm font-bold text-[var(--text-muted)] opacity-50">
              29
            </div>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">[3]</span>
          </div>
        </div>
        <p className="text-center font-mono text-[11px] text-[var(--text-muted)]">
          Pointers crossed → search space is empty → target absent
        </p>
      </div>
    );
  }

  // efficiency: O(log n) vs O(n) visual comparison
  return (
    <div className="studio-dot-grid rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/85 p-4 space-y-3 animate-scale-pop">
      <div className="space-y-2.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="font-semibold text-[var(--accent-cyan)]">
              Binary Search · O(log n)
            </span>
            <span className="font-bold text-[var(--accent-cyan)] tabular-nums">
              10 checks for 1,000 items
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-[var(--bg-card-soft)] overflow-hidden">
            <div className="h-full w-[12%] rounded-full bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-orange)]" />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-[var(--text-muted)]">
              Linear Scan · O(n)
            </span>
            <span className="text-[var(--text-muted)] tabular-nums">
              Up to 1,000 checks
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-[var(--bg-card-soft)] overflow-hidden">
            <div className="h-full w-full rounded-full bg-[var(--border-strong)]/70" />
          </div>
        </div>
      </div>

      <p className="text-center font-mono text-[11px] text-[var(--text-muted)]">
        1000 → 500 → 250 → 125 → 62 → 31 → 15 → 7 → 3 → 1
      </p>
    </div>
  );
}

export function HeroIntro({
  onStartPractice,
  onOpenCompanion,
  onHideIntro,
}: HeroIntroProps) {
  const [stage, setStage] = useState<"concepts" | "examples">("concepts");

  // Stage 1: Concept Lesson state
  const [activeTopicId, setActiveTopicId] =
    useState<ConceptTopicId>("sorted-intuition");
  const [visitedTopics, setVisitedTopics] = useState<ConceptTopicId[]>([
    "sorted-intuition",
  ]);
  const [activeStyle, setActiveStyle] = useState<LessonStyle>("simple");
  const [aiLessonCache, setAiLessonCache] = useState<
    Record<string, LessonResponse>
  >({});
  const [aiLessonLoading, setAiLessonLoading] = useState<boolean>(false);
  const [aiLessonError, setAiLessonError] = useState<string | null>(null);

  // Stage 2: Fresh Examples Visualizer state
  const [scenarioId, setScenarioId] = useState<string>(
    LANDING_EXAMPLE_SCENARIOS[0].id
  );
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [stepAiCache, setStepAiCache] = useState<
    Record<string, LessonResponse>
  >({});
  const [stepAiLoading, setStepAiLoading] = useState<boolean>(false);
  const [stepAiError, setStepAiError] = useState<string | null>(null);
  const conceptReqRef = useRef(0);
  const stepReqRef = useRef(0);

  const activeTopicIndex = CONCEPT_TOPICS.findIndex(
    (t) => t.id === activeTopicId
  );
  const activeTopic =
    CONCEPT_TOPICS[activeTopicIndex >= 0 ? activeTopicIndex : 0];

  const activeScenario = useMemo(
    () =>
      LANDING_EXAMPLE_SCENARIOS.find((s) => s.id === scenarioId) ??
      LANDING_EXAMPLE_SCENARIOS[0],
    [scenarioId]
  );

  const exampleSteps = useMemo(
    () =>
      computeLandingExampleSteps(activeScenario.array, activeScenario.target),
    [activeScenario]
  );

  const safeStepIndex = Math.min(stepIndex, exampleSteps.length - 1);
  const currentStep = exampleSteps[safeStepIndex];
  const isAtEnd = safeStepIndex >= exampleSteps.length - 1;

  useEffect(() => {
    if (stage !== "examples" || !isPlaying) return;
    if (safeStepIndex >= exampleSteps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(prev + 1, exampleSteps.length - 1));
    }, 1450);

    return () => window.clearTimeout(timer);
  }, [stage, isPlaying, safeStepIndex, exampleSteps.length]);

  const selectTopic = (id: ConceptTopicId) => {
    setActiveTopicId(id);
    setAiLessonError(null);
    setVisitedTopics((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const fetchConceptAiLesson = async (
    topicId: ConceptTopicId,
    style: LessonStyle
  ) => {
    setActiveStyle(style);
    setAiLessonError(null);
    const cacheKey = `${topicId}:${style}`;
    if (aiLessonCache[cacheKey]) return;

    const reqId = ++conceptReqRef.current;
    setAiLessonLoading(true);
    try {
      const response = await fetch("/api/lesson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "concept",
          topicId,
          style,
        }),
      });
      const payload = (await response.json()) as LessonResponse & {
        error?: string;
      };
      if (reqId !== conceptReqRef.current) return;
      if (!response.ok) {
        throw new Error(payload.error || "Could not load AI explanation.");
      }
      setAiLessonCache((prev) => ({ ...prev, [cacheKey]: payload }));
    } catch (err) {
      if (reqId !== conceptReqRef.current) return;
      setAiLessonError(
        err instanceof Error ? err.message : "Failed to load AI explanation."
      );
    } finally {
      if (reqId === conceptReqRef.current) {
        setAiLessonLoading(false);
      }
    }
  };

  const fetchStepAiNarration = async (
    targetScenarioId: string,
    targetStepIndex: number
  ) => {
    setStepAiError(null);
    const cacheKey = `${targetScenarioId}:${targetStepIndex}`;
    if (stepAiCache[cacheKey]) return;

    const reqId = ++stepReqRef.current;
    setStepAiLoading(true);
    try {
      const response = await fetch("/api/lesson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "example_step",
          scenarioId: targetScenarioId,
          stepIndex: targetStepIndex,
        }),
      });
      const payload = (await response.json()) as LessonResponse & {
        error?: string;
      };
      if (reqId !== stepReqRef.current) return;
      if (!response.ok) {
        throw new Error(payload.error || "Could not narrate this step.");
      }
      setStepAiCache((prev) => ({ ...prev, [cacheKey]: payload }));
    } catch (err) {
      if (reqId !== stepReqRef.current) return;
      setStepAiError(
        err instanceof Error ? err.message : "Failed to load step narration."
      );
    } finally {
      if (reqId === stepReqRef.current) {
        setStepAiLoading(false);
      }
    }
  };

  const handleSelectScenario = (nextId: string) => {
    setScenarioId(nextId);
    setStepIndex(0);
    setIsPlaying(false);
    setStepAiError(null);
  };

  const handleStepForward = () => {
    setIsPlaying(false);
    setStepAiError(null);
    setStepIndex((prev) => Math.min(prev + 1, exampleSteps.length - 1));
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (isAtEnd) {
      setStepIndex(0);
    }
    setIsPlaying(true);
  };

  const handleResetDemo = () => {
    setIsPlaying(false);
    setStepAiError(null);
    setStepIndex(0);
  };

  const currentConceptAi = aiLessonCache[`${activeTopic.id}:${activeStyle}`];
  const currentStepAi = stepAiCache[`${activeScenario.id}:${safeStepIndex}`];

  return (
    <section
      aria-label="Binary Search visual learning studio"
      className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-5 animate-fade-slide-up"
    >
      {/* Top Studio Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="space-y-0.5">
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Teach, Don&apos;t Tell.
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Visual Binary Search Guide · Fresh Examples · Socratic Practice
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Learning stages"
            className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-soft)] p-1 text-xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={stage === "concepts"}
              onClick={() => {
                setStage("concepts");
                setIsPlaying(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                stage === "concepts"
                  ? "bg-[var(--bg-card)] text-[var(--accent-cyan)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>1. Concepts</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={stage === "examples"}
              onClick={() => setStage("examples")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                stage === "examples"
                  ? "bg-[var(--bg-card)] text-[var(--accent-orange)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <PlayCircle className="h-3.5 w-3.5" />
              <span>2. Examples</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onHideIntro}
            aria-label="Hide guide"
            title="Hide guide"
            className="inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-card-soft)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* STAGE 1: VISUAL CONCEPT STUDIO */}
      {stage === "concepts" ? (
        <div
          key="stage-concepts"
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start animate-fade-slide-up"
        >
          {/* Left Rail: 5 Interactive Topic Stepper */}
          <nav
            aria-label="Binary Search concept modules"
            className="lg:col-span-4 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0"
          >
            {CONCEPT_TOPICS.map((topic) => {
              const active = topic.id === activeTopic.id;
              const visited = visitedTopics.includes(topic.id);
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => selectTopic(topic.id)}
                  className={`group flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all whitespace-nowrap lg:whitespace-normal shrink-0 lg:shrink cursor-pointer ${
                    active
                      ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)] text-[var(--text-primary)] shadow-xs"
                      : "border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/40 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-card-soft)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold tabular-nums transition-colors ${
                        active
                          ? "bg-[var(--accent-cyan)] text-white"
                          : "bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]"
                      }`}
                    >
                      {topic.stepNumber}
                    </span>
                    <span className="text-xs font-semibold truncate">
                      {topic.shortTitle}
                    </span>
                  </div>
                  {visited && !active && (
                    <Check
                      className="hidden lg:block h-3.5 w-3.5 shrink-0 text-[var(--accent-emerald)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}

            {/* Visual Progress Bar */}
            <div className="hidden lg:block pt-2 space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                <span>Progress</span>
                <span>
                  {visitedTopics.length}/{CONCEPT_TOPICS.length}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-card-soft)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[var(--accent-cyan)] to-[var(--accent-orange)] transition-all duration-300"
                  style={{
                    width: `${
                      (visitedTopics.length / CONCEPT_TOPICS.length) * 100
                    }%`,
                  }}
                />
              </div>
            </div>
          </nav>

          {/* Right Stage: Visual Diagram First, Crisp Copy, Live AI Teacher */}
          <div
            key={activeTopic.id}
            className="lg:col-span-8 space-y-4 animate-fade-slide-up"
          >
            {/* Visual Interactive Diagram */}
            <ConceptVisualDiagram topicId={activeTopic.id} />

            {/* Concise Explanation + Rule */}
            <div className="space-y-2.5 px-0.5">
              <h2 className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)]">
                {activeTopic.title}
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                {activeTopic.simpleSummary}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/50 px-3 py-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] mb-0.5">
                    Core Rule
                  </p>
                  <p className="font-mono text-[11px] font-semibold text-[var(--accent-cyan)]">
                    {activeTopic.formulaOrInvariant}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--accent-amber)]/30 bg-[var(--accent-amber-soft)]/35 px-3 py-2">
                  <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-amber)] mb-0.5">
                    <AlertCircle className="h-3 w-3" />
                    Watch Out
                  </p>
                  <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
                    {activeTopic.watchOut}
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Rotom AI Deep-Dive Strip */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/35 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold text-[var(--text-primary)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                  Teach with Rotom AI
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  {STYLE_BUTTONS.map((btn) => {
                    const isSelected =
                      activeStyle === btn.id && Boolean(currentConceptAi);
                    return (
                      <button
                        key={btn.id}
                        type="button"
                        disabled={aiLessonLoading}
                        onClick={() =>
                          void fetchConceptAiLesson(activeTopic.id, btn.id)
                        }
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer disabled:opacity-50 ${
                          isSelected
                            ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-cyan)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {btn.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {aiLessonLoading && (
                <BinarySearchLoader
                  variant="compact"
                  label="Crafting clear explanation..."
                />
              )}

              {aiLessonError && (
                <p role="alert" className="text-xs text-[var(--accent-rose)]">
                  {aiLessonError}
                </p>
              )}

              {!aiLessonLoading && currentConceptAi && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5 space-y-1.5 animate-fade-slide-up">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[var(--text-primary)]">
                      {currentConceptAi.headline}
                    </p>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {currentConceptAi.mode === "gemini"
                        ? "Gemini AI"
                        : "Concept Card"}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {currentConceptAi.explanation}
                  </p>
                  <p className="text-[11px] font-medium text-[var(--accent-cyan)]">
                    {currentConceptAi.keyTakeaway}
                  </p>
                </div>
              )}
            </div>

            {/* Clean Stage Navigation */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={activeTopicIndex <= 0}
                  onClick={() =>
                    selectTopic(CONCEPT_TOPICS[activeTopicIndex - 1].id)
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Prev</span>
                </button>

                {activeTopicIndex < CONCEPT_TOPICS.length - 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      selectTopic(CONCEPT_TOPICS[activeTopicIndex + 1].id)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-cyan)] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStage("examples")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-orange)] hover:bg-[var(--accent-orange-hover)] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-all hover:shadow-sm cursor-pointer"
                >
                  <span>Run Examples</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={onStartPractice}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-orange)] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <span>Practice</span>
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* STAGE 2: VISUAL FRESH EXAMPLES WALKTHROUGH */
        <div key="stage-examples" className="space-y-4 animate-fade-slide-up">
          {/* Scenario Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-display text-sm font-bold text-[var(--text-primary)]">
              {activeScenario.label}
            </span>

            <div
              role="group"
              aria-label="Choose warm-up example"
              className="inline-flex flex-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-soft)] p-1 text-xs gap-1"
            >
              {LANDING_EXAMPLE_SCENARIOS.map((sc) => {
                const active = sc.id === activeScenario.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => handleSelectScenario(sc.id)}
                    className={`rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      active
                        ? "bg-[var(--bg-card)] text-[var(--accent-cyan)] shadow-xs"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {sc.tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Animated Array Visualizer Stage */}
            <div className="lg:col-span-7 studio-dot-grid rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/45 p-4 space-y-3.5">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-[var(--text-secondary)]">
                  target ={" "}
                  <strong className="text-[var(--accent-orange)]">
                    {activeScenario.target}
                  </strong>
                </span>
                <span className="text-[var(--text-muted)]">
                  Step {safeStepIndex + 1}/{exampleSteps.length}
                </span>
              </div>

              <div
                role="region"
                aria-label="Example sorted array pointers"
                className={`grid gap-1.5 sm:gap-2 py-1 ${
                  activeScenario.array.length === 6
                    ? "grid-cols-6"
                    : "grid-cols-7"
                }`}
              >
                {activeScenario.array.map((value, idx) => {
                  const inRange =
                    currentStep.status !== "absent" &&
                    idx >= currentStep.low &&
                    idx <= currentStep.high;
                  const isMid = currentStep.mid === idx;
                  const isFound = isMid && currentStep.status === "found";
                  const isLow =
                    currentStep.status !== "absent" && idx === currentStep.low;
                  const isHigh =
                    currentStep.status !== "absent" && idx === currentStep.high;

                  const markers: string[] = [];
                  if (isLow) markers.push("L");
                  if (isMid) markers.push("M");
                  if (isHigh) markers.push("H");

                  let tileClasses =
                    "border-[var(--border-subtle)] bg-[var(--bg-tile)] text-[var(--text-primary)]";
                  if (isFound) {
                    tileClasses =
                      "border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] ring-2 ring-[var(--accent-emerald)]/30 -translate-y-1 scale-[1.03]";
                  } else if (isMid) {
                    tileClasses =
                      "border-[var(--accent-orange)] bg-[var(--accent-orange-soft)] text-[var(--accent-orange)] ring-2 ring-[var(--accent-orange)]/25 -translate-y-1 scale-[1.03]";
                  } else if (!inRange) {
                    tileClasses =
                      "border-[var(--border-subtle)]/60 bg-[var(--bg-card)]/30 text-[var(--text-muted)] opacity-30 scale-[0.97]";
                  } else if (isLow || isHigh) {
                    tileClasses =
                      "border-[var(--accent-cyan)]/75 bg-[var(--bg-tile)] text-[var(--text-primary)]";
                  }

                  return (
                    <div
                      key={idx}
                      className={`flex flex-col items-center justify-between rounded-xl border px-1 py-2.5 transition-all duration-300 ${tileClasses}`}
                    >
                      <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                        [{idx}]
                      </span>
                      <span className="font-mono text-sm sm:text-base font-bold tabular-nums leading-tight my-0.5">
                        {value}
                      </span>
                      <span
                        className={`h-3.5 font-mono text-[10px] font-bold tracking-tight ${
                          isFound
                            ? "text-[var(--accent-emerald)] animate-pointer-bounce"
                            : isMid
                            ? "text-[var(--accent-orange)] animate-pointer-bounce"
                            : isLow || isHigh
                            ? "text-[var(--accent-cyan)]"
                            : "text-transparent"
                        }`}
                      >
                        {markers.length > 0 ? markers.join("·") : "·"}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Formula & Concise Step Readout */}
              <div
                aria-live="polite"
                className={`rounded-xl border px-3.5 py-2.5 text-xs space-y-1 transition-colors ${
                  currentStep.status === "found"
                    ? "border-[var(--accent-emerald)]/45 bg-[var(--accent-emerald-soft)]/50"
                    : currentStep.status === "absent"
                    ? "border-[var(--accent-rose)]/45 bg-[var(--accent-rose-soft)]/50"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)]"
                }`}
              >
                <p className="font-mono text-[11px] font-semibold text-[var(--text-primary)] tabular-nums">
                  {currentStep.formula}
                </p>
                <p className="text-xs leading-snug text-[var(--text-secondary)]">
                  {currentStep.explanation}
                </p>
              </div>

              {/* Playback & AI Narration Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-cyan)] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                        <span>{isAtEnd ? "Replay" : "Auto-Play"}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleStepForward}
                    disabled={isAtEnd}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    <StepForward className="h-3.5 w-3.5" />
                    <span>Step</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetDemo}
                    aria-label="Reset example"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={stepAiLoading}
                  onClick={() =>
                    void fetchStepAiNarration(activeScenario.id, safeStepIndex)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-cyan)]/50 bg-[var(--accent-cyan-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-cyan)] hover:opacity-90 whitespace-nowrap shrink-0 transition-opacity cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Explain Step</span>
                </button>
              </div>

              {stepAiLoading && (
                <BinarySearchLoader
                  variant="compact"
                  label="Explaining this step..."
                />
              )}

              {stepAiError && (
                <p role="alert" className="text-xs text-[var(--accent-rose)]">
                  {stepAiError}
                </p>
              )}

              {currentStepAi && !stepAiLoading && (
                <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-3 space-y-1 animate-fade-slide-up">
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    {currentStepAi.headline}
                  </p>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {currentStepAi.explanation}
                  </p>
                </div>
              )}
            </div>

            {/* Live Trace Table */}
            <div className="lg:col-span-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/30 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-xs font-bold text-[var(--text-primary)]">
                  Trace Table
                </h3>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  0-based
                </span>
              </div>

              <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]">
                <table className="w-full text-left font-mono text-[11px] tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/70 text-[10px] text-[var(--text-muted)]">
                      <th className="px-2 py-1.5 font-semibold">#</th>
                      <th className="px-2 py-1.5 font-semibold">low</th>
                      <th className="px-2 py-1.5 font-semibold">high</th>
                      <th className="px-2 py-1.5 font-semibold">mid</th>
                      <th className="px-2 py-1.5 font-semibold">Decision</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exampleSteps.slice(0, safeStepIndex + 1).map((row, i) => {
                      const isCurrent = i === safeStepIndex;
                      return (
                        <tr
                          key={row.stepNumber}
                          className={`border-b last:border-b-0 border-[var(--border-subtle)]/70 animate-fade-slide-up ${
                            isCurrent
                              ? "bg-[var(--accent-cyan-soft)]/45 text-[var(--text-primary)] font-semibold"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          <td className="px-2 py-1.5">{row.stepNumber}</td>
                          <td className="px-2 py-1.5">{row.low}</td>
                          <td className="px-2 py-1.5">{row.high}</td>
                          <td className="px-2 py-1.5">
                            {row.mid === null
                              ? "—"
                              : `${row.mid} (${row.midValue})`}
                          </td>
                          <td className="px-2 py-1.5 font-sans text-[11px]">
                            {row.decisionShort}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Stage 2 Footer Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-subtle)] pt-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setStage("concepts");
                  setIsPlaying(false);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-soft)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Concepts</span>
              </button>

              <button
                type="button"
                onClick={onOpenCompanion}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-cyan)] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <MessageCircleQuestion className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                <span>Ask Rotom</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onStartPractice}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-orange)] hover:bg-[var(--accent-orange-hover)] px-4 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-all hover:shadow-sm cursor-pointer"
            >
              <span>Start Practice</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
