"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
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

interface HeroIntroProps {
  onStartPractice: () => void;
  onOpenCompanion: () => void;
  onHideIntro: () => void;
}

const STYLE_BUTTONS: Array<{ id: LessonStyle; label: string }> = [
  { id: "simple", label: "Simple Words" },
  { id: "deep", label: "Go Deeper" },
  { id: "analogy", label: "Everyday Analogy" },
];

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

  // Auto-play timer for fresh examples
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
      if (!response.ok) {
        throw new Error(payload.error || "Could not load AI explanation.");
      }
      setAiLessonCache((prev) => ({ ...prev, [cacheKey]: payload }));
    } catch (err) {
      setAiLessonError(
        err instanceof Error ? err.message : "Failed to load AI explanation."
      );
    } finally {
      setAiLessonLoading(false);
    }
  };

  const fetchStepAiNarration = async (
    targetScenarioId: string,
    targetStepIndex: number
  ) => {
    setStepAiError(null);
    const cacheKey = `${targetScenarioId}:${targetStepIndex}`;
    if (stepAiCache[cacheKey]) return;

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
      if (!response.ok) {
        throw new Error(payload.error || "Could not narrate this step.");
      }
      setStepAiCache((prev) => ({ ...prev, [cacheKey]: payload }));
    } catch (err) {
      setStepAiError(
        err instanceof Error ? err.message : "Failed to load step narration."
      );
    } finally {
      setStepAiLoading(false);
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
      aria-label="Binary Search guided concept studio and fresh examples"
      className="relative rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-5"
    >
      {/* Top Row: Brand Heading + 2-Stage Switcher + Hide Control */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div className="space-y-1 max-w-xl pr-6 sm:pr-0">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
            Socratic Binary Search Studio
          </p>
          <h1 className="font-display text-2xl sm:text-[1.75rem] font-bold leading-[1.15] text-[var(--text-primary)]">
            Teach, Don&apos;t Tell.
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            Master Binary Search in simple words with real depth, step through
            fresh warm-up examples, then test your own trace on the practice
            exercise below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 2-Stage Learning Flow Switcher */}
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
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                stage === "concepts"
                  ? "bg-[var(--bg-card)] text-[var(--accent-cyan)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>1. Learn Concepts</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={stage === "examples"}
              onClick={() => setStage("examples")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                stage === "examples"
                  ? "bg-[var(--bg-card)] text-[var(--accent-orange)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <PlayCircle className="h-3.5 w-3.5" />
              <span>2. Run Examples</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onHideIntro}
            aria-label="Hide learning guide"
            title="Hide learning guide"
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--bg-card-soft)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <span className="hidden sm:inline">Hide</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* STAGE 1: LEARN CONCEPTS IN SIMPLE WORDS + IN DEPTH */}
      {stage === "concepts" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Rail: 5 Concept Pillars */}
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
                  className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors whitespace-nowrap lg:whitespace-normal shrink-0 lg:shrink cursor-pointer ${
                    active
                      ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)] text-[var(--text-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/50 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold tabular-nums ${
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

            <div className="hidden lg:block pt-2">
              <p className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                {visitedTopics.length}/{CONCEPT_TOPICS.length} pillars explored
              </p>
            </div>
          </nav>

          {/* Right Canvas: Simple Intuition + In-Depth Breakdown + AI Teacher */}
          <div className="lg:col-span-8 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/40 p-4 sm:p-5 space-y-4">
            <div className="space-y-1.5">
              <h2 className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)]">
                {activeTopic.title}
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                {activeTopic.simpleSummary}
              </p>
            </div>

            {/* Key Invariant Formula Strip */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5">
              <p className="font-mono text-[11px] sm:text-xs font-semibold text-[var(--accent-cyan)] tabular-nums">
                {activeTopic.formulaOrInvariant}
              </p>
            </div>

            {/* In-Depth Points */}
            <div className="space-y-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                In-Depth Mechanics
              </p>
              <ul className="space-y-1.5 text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)]">
                {activeTopic.inDepthPoints.map((point) => (
                  <li key={point} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-orange)]"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Common Pitfall Note */}
            <div className="flex items-start gap-2 rounded-lg border border-[var(--accent-amber)]/35 bg-[var(--accent-amber-soft)]/50 px-3 py-2 text-xs text-[var(--text-secondary)]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[var(--accent-amber)]" />
              <span>
                <strong className="text-[var(--text-primary)]">
                  Watch out:
                </strong>{" "}
                {activeTopic.watchOut}
              </span>
            </div>

            {/* Live AI Deep-Dive Teacher Box */}
            <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                  <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                    Ask Rotom AI to Teach This Concept
                  </span>
                </div>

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
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50 ${
                          isSelected
                            ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-card-soft)] text-[var(--text-secondary)] hover:border-[var(--accent-cyan)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {btn.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {aiLessonLoading && (
                <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] py-1">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-cyan)]" />
                  <span>Rotom is preparing a clear explanation...</span>
                </div>
              )}

              {aiLessonError && (
                <p role="alert" className="text-xs text-[var(--accent-rose)]">
                  {aiLessonError}
                </p>
              )}

              {!aiLessonLoading && currentConceptAi && (
                <div className="space-y-2 border-t border-[var(--border-subtle)] pt-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[var(--text-primary)]">
                      {currentConceptAi.headline}
                    </p>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {currentConceptAi.mode === "gemini"
                        ? "Live Gemini AI"
                        : "Concept-Card Fallback"}
                    </span>
                  </div>
                  <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)]">
                    {currentConceptAi.explanation}
                  </p>
                  <p className="text-[11px] font-medium text-[var(--accent-cyan)]">
                    Takeaway: {currentConceptAi.keyTakeaway}
                  </p>
                  {currentConceptAi.fallbackNote && (
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {currentConceptAi.fallbackNote}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Stage 1 Footer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={activeTopicIndex <= 0}
                  onClick={() =>
                    selectTopic(CONCEPT_TOPICS[activeTopicIndex - 1].id)
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Prev</span>
                </button>

                {activeTopicIndex < CONCEPT_TOPICS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      selectTopic(CONCEPT_TOPICS[activeTopicIndex + 1].id)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-cyan)] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <span>Next Concept</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStage("examples")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-orange)] hover:bg-[var(--accent-orange-hover)] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <span>Run Fresh Examples</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={onStartPractice}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-orange)] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <span>Jump to Practice</span>
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* STAGE 2: RUN FRESH EXAMPLES (100% SEPARATE FROM PROMPTWARS PDF) */
        <div className="space-y-4">
          {/* Scenario Selector Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Fresh Warm-Up Walkthroughs{" "}
                <span className="font-normal text-[var(--text-muted)]">
                  (separate from your graded practice problems)
                </span>
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {activeScenario.whyThisExample}
              </p>
            </div>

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
                    className={`rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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
            {/* Left: Visual Array + Step Formula + Playback + AI Step Narrator */}
            <div className="lg:col-span-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/50 p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-display font-bold text-[var(--text-primary)]">
                  {activeScenario.label}
                </span>
                <span className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                  target ={" "}
                  <strong className="text-[var(--accent-orange)]">
                    {activeScenario.target}
                  </strong>{" "}
                  · Step {safeStepIndex + 1}/{exampleSteps.length}
                </span>
              </div>

              {/* Dynamic 6- or 7-Tile Sorted Array */}
              <div
                role="region"
                aria-label="Example sorted array pointers"
                className={`grid gap-1.5 sm:gap-2 ${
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
                      "border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] ring-1 ring-[var(--accent-emerald)]/35";
                  } else if (isMid) {
                    tileClasses =
                      "border-[var(--accent-orange)] bg-[var(--accent-orange-soft)] text-[var(--accent-orange)] ring-1 ring-[var(--accent-orange)]/35";
                  } else if (!inRange) {
                    tileClasses =
                      "border-[var(--border-subtle)]/70 bg-[var(--bg-card)]/40 text-[var(--text-muted)] opacity-35";
                  } else if (isLow || isHigh) {
                    tileClasses =
                      "border-[var(--accent-cyan)]/70 bg-[var(--bg-tile)] text-[var(--text-primary)]";
                  }

                  return (
                    <div
                      key={idx}
                      className={`flex flex-col items-center justify-between rounded-lg border px-1 py-2 transition-all duration-200 ${tileClasses}`}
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
                            ? "text-[var(--accent-emerald)]"
                            : isMid
                            ? "text-[var(--accent-orange)]"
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

              {/* Formula & Step Narration */}
              <div
                aria-live="polite"
                className={`rounded-lg border px-3.5 py-2.5 text-xs space-y-1 transition-colors ${
                  currentStep.status === "found"
                    ? "border-[var(--accent-emerald)]/45 bg-[var(--accent-emerald-soft)]/55"
                    : currentStep.status === "absent"
                    ? "border-[var(--accent-rose)]/45 bg-[var(--accent-rose-soft)]/55"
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

              {/* Controls Row */}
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
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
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
                  {stepAiLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>Explain Step with AI</span>
                </button>
              </div>

              {/* AI Step Deep-Dive Output */}
              {stepAiError && (
                <p role="alert" className="text-xs text-[var(--accent-rose)]">
                  {stepAiError}
                </p>
              )}

              {currentStepAi && !stepAiLoading && (
                <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[var(--text-primary)]">
                      {currentStepAi.headline}
                    </p>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {currentStepAi.mode === "gemini"
                        ? "Live Gemini AI"
                        : "Concept-Card Fallback"}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {currentStepAi.explanation}
                  </p>
                  <p className="text-[11px] font-medium text-[var(--accent-cyan)]">
                    Key rule: {currentStepAi.keyTakeaway}
                  </p>
                </div>
              )}
            </div>

            {/* Right: Live Trace Table (builds step by step) */}
            <div className="lg:col-span-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/35 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-xs font-bold text-[var(--text-primary)]">
                  Live Trace Table
                </h3>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  Zero-based indices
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
                          className={`border-b last:border-b-0 border-[var(--border-subtle)]/70 ${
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

              <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                Notice how every row records{" "}
                <code className="font-mono text-[var(--text-primary)]">
                  low
                </code>
                ,{" "}
                <code className="font-mono text-[var(--text-primary)]">
                  high
                </code>
                ,{" "}
                <code className="font-mono text-[var(--text-primary)]">
                  mid
                </code>
                ,{" "}
                <code className="font-mono text-[var(--text-primary)]">
                  arr[mid]
                </code>
                , and the boundary update—that&apos;s the exact pattern
                you&apos;ll trace below.
              </p>
            </div>
          </div>

          {/* Stage 2 Footer Action Bar */}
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
                <span>Back to Concepts</span>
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
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-orange)] hover:bg-[var(--accent-orange-hover)] px-4 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span>Start Official Practice Problem</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
