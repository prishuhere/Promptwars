"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Coffee,
  Flame,
  Lightbulb,
  Maximize2,
  Minimize2,
  PanelLeft,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";
import { formatFocusClock, useFocusStudio } from "@/hooks/useFocusStudio";
import { useTutorSession } from "@/hooks/useTutorSession";
import { DEMO_PRESETS } from "@/lib/tutor/concept-card";
import { getProblemById } from "@/lib/tutor/problems";
import { ConversationFeed } from "./ConversationFeed";
import { HeroIntro } from "./HeroIntro";
import { PostRunPanel } from "./PostRunPanel";
import { ProblemDeck } from "./ProblemDeck";
import { RotomCompanion, RotomModelVariant } from "./RotomCompanion";
import { Sidebar } from "./Sidebar";
import {
  createInitialGuidedDraft,
  GuidedTraceDraft,
  hasAnyGuidedInput,
  serializeGuidedTrace,
  TraceBuilder,
} from "./TraceBuilder";

function safeGetStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore restricted iframe storage
  }
}

export function TutorWorkspace() {
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [rotomVariant, setRotomVariant] = useState<RotomModelVariant>("plasma");
  const [heroCollapsed, setHeroCollapsed] = useState<boolean>(false);
  const [companionOpen, setCompanionOpen] = useState<boolean>(false);

  const practiceAnchorRef = useRef<HTMLDivElement | null>(null);
  const composerSectionRef = useRef<HTMLElement | null>(null);
  const focusTimerRef = useRef<number | null>(null);

  // Composer State
  const [composerMode, setComposerMode] = useState<"guided" | "text">("guided");
  const [guidedDraft, setGuidedDraft] = useState<GuidedTraceDraft>(() =>
    createInitialGuidedDraft(9)
  );
  const [inputText, setInputText] = useState<string>("");
  const [presetsOpen, setPresetsOpen] = useState<boolean>(false);

  // Hydrate theme, companion style, intro preference, and desktop sidebar default safely
  useEffect(() => {
    const savedTheme = safeGetStorage("rotom-theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      setTheme(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
    }

    const savedVariant = safeGetStorage("rotom-variant");
    if (savedVariant === "plasma" || savedVariant === "dex") {
      setRotomVariant(savedVariant);
    }

    if (safeGetStorage("rotom-hero-collapsed") === "true") {
      setHeroCollapsed(true);
    }

    if (window.innerWidth >= 1024) {
      setSidebarOpen(true);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      safeSetStorage("rotom-theme", next);
      return next;
    });
  }, []);

  const changeRotomVariant = useCallback((variant: RotomModelVariant) => {
    setRotomVariant(variant);
    safeSetStorage("rotom-variant", variant);
  }, []);

  const setHeroHidden = useCallback((hidden: boolean) => {
    setHeroCollapsed(hidden);
    safeSetStorage("rotom-hero-collapsed", hidden ? "true" : "false");
  }, []);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  const handleStartPractice = useCallback(() => {
    practiceAnchorRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(() => {
      const firstInput =
        composerSectionRef.current?.querySelector<HTMLElement>(
          "input:not([disabled]), textarea:not([disabled])"
        );
      firstInput?.focus({ preventScroll: true });
      focusTimerRef.current = null;
    }, 380);
  }, []);

  const focus = useFocusStudio({
    onEnterFocusMode: () => {
      setSidebarOpen(false);
      setPresetsOpen(false);
    },
    onExitFocusMode: () => {
      if (window.innerWidth >= 1024) {
        setSidebarOpen(true);
      }
    },
  });

  const handleProblemReady = useCallback(
    (_problemId: string, arrayLength: number) => {
      setInputText("");
      setGuidedDraft(createInitialGuidedDraft(arrayLength));
      setPresetsOpen(false);
    },
    []
  );

  const tutor = useTutorSession({ onProblemReady: handleProblemReady });

  const activeProblem = useMemo(
    () => getProblemById(tutor.activeProblemId),
    [tutor.activeProblemId]
  );

  const handleSubmit = async (explicitShowSolution = false) => {
    if (tutor.isLoading || tutor.runState.isComplete) {
      return;
    }

    const outgoingMessage = explicitShowSolution
      ? ""
      : composerMode === "guided"
      ? serializeGuidedTrace(
          guidedDraft,
          activeProblem.target,
          activeProblem.array.length
        )
      : inputText;

    focus.dismissFocusNudge();
    const payload = await tutor.submitTurn(
      outgoingMessage,
      explicitShowSolution
    );
    if (payload && composerMode === "text") {
      setInputText("");
    }
  };

  const maxAllowedHints = tutor.runState.clarificationUsed ? 1 : 2;
  const isUserTyping =
    !tutor.runState.isComplete &&
    (composerMode === "guided"
      ? hasAnyGuidedInput(guidedDraft)
      : inputText.trim().length > 0);

  return (
    <div className="min-h-screen flex">
      {/* Collapsible Sticky Viewport Sidebar */}
      <Sidebar
        open={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
        activeProblemId={tutor.activeProblemId}
        solvedProblemIds={tutor.solvedProblemIds}
        onSelectProblem={(id) => {
          focus.dismissFocusNudge();
          void tutor.startNewRun(id);
        }}
        theme={theme}
        onToggleTheme={toggleTheme}
        rotomVariant={rotomVariant}
        onChangeRotomVariant={changeRotomVariant}
        focusModeOn={focus.focusModeOn}
        onToggleFocusMode={focus.toggleFocusMode}
        timerKind={focus.timerKind}
        onChangeTimerKind={focus.changeTimerKind}
        pomodoroPhase={focus.pomodoroPhase}
        focusMinutesSetting={focus.focusMinutesSetting}
        breakMinutesSetting={focus.breakMinutesSetting}
        onChangeFocusMinutes={focus.changeFocusMinutes}
        onChangeBreakMinutes={focus.changeBreakMinutes}
        autoSwitchPhase={focus.autoSwitchPhase}
        onToggleAutoSwitchPhase={focus.toggleAutoSwitchPhase}
        targetCycles={focus.targetCycles}
        onChangeTargetCycles={focus.setTargetCycles}
        completedCycles={focus.completedCycles}
        seconds={focus.seconds}
        timerRunning={focus.timerRunning}
        onToggleTimerRunning={focus.toggleTimerRunning}
        onResetTimer={focus.resetTimer}
        onSkipPhase={focus.skipPhase}
        focusGoal={focus.focusGoal}
        onChangeFocusGoal={focus.setFocusGoal}
        focusGuardOn={focus.focusGuardOn}
        onToggleFocusGuard={focus.toggleFocusGuard}
        isFullscreen={focus.isFullscreen}
        onToggleFullscreen={() => void focus.toggleFullscreen()}
        focusMinutes={focus.focusMinutes}
        distractions={focus.distractions}
        ambientSound={focus.ambientSound}
        onChangeAmbientSound={focus.changeAmbientSound}
      />

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Single-Row Top Bar (zero collision with bottom-right companion) */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-[0_8px_24px_-14px_rgba(0,0,0,0.45)]">
          <div className="px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
            {/* Zone 1: Menu & Wordmark */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                aria-label={sidebarOpen ? "Hide sidebar" : "Open sidebar"}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <PanelLeft className="h-4 w-4 text-[var(--accent-orange)]" />
                <span className="hidden sm:inline">
                  {sidebarOpen ? "Hide Menu" : "Menu"}
                </span>
              </button>

              {!sidebarOpen && (
                <span className="font-display text-base font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0">
                  Rotom
                </span>
              )}
            </div>

            {/* Zone 2: Clean Unboxed Tabular Run Counters */}
            <div className="hidden md:flex items-center gap-2 text-xs text-[var(--text-secondary)] font-mono tabular-nums whitespace-nowrap">
              <span>
                Turn{" "}
                <strong className="text-[var(--text-primary)]">
                  {tutor.runState.turnCount}/3
                </strong>
              </span>
              <span aria-hidden="true" className="text-[var(--text-muted)]">
                ·
              </span>
              <span>
                Hints{" "}
                <strong className="text-[var(--text-primary)]">
                  {tutor.runState.hintCount}/{maxAllowedHints}
                </strong>
              </span>
              <span aria-hidden="true" className="text-[var(--text-muted)]">
                ·
              </span>
              <span>
                Clarify{" "}
                <strong className="text-[var(--text-primary)]">
                  {tutor.runState.clarificationUsed ? "1/1" : "0/1"}
                </strong>
              </span>
            </div>

            {/* Zone 3: Intro Toggle, Focus Toggle & Primary New Run Action */}
            <div className="flex items-center gap-2 shrink-0">
              {heroCollapsed && !focus.focusModeOn && (
                <button
                  type="button"
                  onClick={() => setHeroHidden(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card-soft)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                  <span className="hidden sm:inline">Guide</span>
                </button>
              )}

              <button
                type="button"
                onClick={focus.toggleFocusMode}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  focus.focusModeOn
                    ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card-soft)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Flame className="h-3.5 w-3.5 text-[var(--accent-orange)]" />
                <span>{focus.focusModeOn ? "Focus On" : "Focus"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  focus.dismissFocusNudge();
                  void tutor.startNewRun();
                }}
                disabled={tutor.isLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-orange)] whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>New Run</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace Column */}
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 sm:px-6 py-6 pb-20 space-y-5">
          {/* Compact mobile turn counter */}
          <div className="flex md:hidden items-center justify-center gap-2 text-xs font-mono text-[var(--text-secondary)] tabular-nums">
            <span>Turn {tutor.runState.turnCount}/3</span>
            <span aria-hidden="true">·</span>
            <span>
              Hints {tutor.runState.hintCount}/{maxAllowedHints}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Clarify {tutor.runState.clarificationUsed ? "1/1" : "0/1"}
            </span>
          </div>

          {/* Active Deep Focus HUD */}
          {focus.focusModeOn && (
            <div className="rounded-2xl border border-[var(--accent-cyan)]/45 bg-[var(--bg-card)] p-4 shadow-[var(--shadow-card)] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-cyan)]">
                    {focus.pomodoroPhase === "focus" ? (
                      <>
                        <Flame className="h-3.5 w-3.5 text-[var(--accent-orange)]" />
                        Focus Session
                      </>
                    ) : (
                      <>
                        <Coffee className="h-3.5 w-3.5 text-[var(--accent-emerald)]" />
                        Break Phase
                      </>
                    )}
                  </span>
                  <span className="font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
                    {formatFocusClock(focus.seconds)}
                  </span>
                  <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                    Round {focus.completedCycles}/{focus.targetCycles}
                  </span>
                  {focus.focusGoal.trim() && (
                    <span className="text-xs text-[var(--text-secondary)]">
                      · {focus.focusGoal}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={focus.toggleTimerRunning}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card-soft)] px-3 py-1.5 font-semibold text-[var(--text-primary)] whitespace-nowrap cursor-pointer"
                  >
                    {focus.timerRunning ? (
                      <>
                        <Pause className="h-3.5 w-3.5" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" /> Resume
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void focus.toggleFullscreen()}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card-soft)] p-1.5 text-[var(--text-secondary)] cursor-pointer"
                    title="Toggle Fullscreen"
                    aria-label="Toggle Fullscreen"
                  >
                    {focus.isFullscreen ? (
                      <Minimize2 className="h-3.5 w-3.5" />
                    ) : (
                      <Maximize2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={focus.toggleFocusMode}
                    className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap cursor-pointer"
                  >
                    Exit
                  </button>
                </div>
              </div>

              {focus.timerKind === "pomodoro" && (
                <div className="h-1.5 w-full rounded-full bg-[var(--bg-card-soft)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-cyan)] transition-all duration-500"
                    style={{ width: `${focus.progressPct}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {focus.cycleNotice && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--accent-emerald)]/40 bg-[var(--accent-emerald-soft)] px-4 py-2.5 text-xs sm:text-sm text-[var(--text-primary)]">
              <span>{focus.cycleNotice}</span>
              <button
                type="button"
                onClick={focus.dismissCycleNotice}
                className="font-semibold text-[var(--accent-emerald)] hover:underline whitespace-nowrap cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {tutor.fallbackNotice && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 rounded-xl border border-[var(--accent-amber)]/40 bg-[var(--accent-amber-soft)] px-4 py-2.5 text-xs text-[var(--text-primary)]"
            >
              <span className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--accent-amber)]" />
                {tutor.fallbackNotice}
              </span>
              <button
                type="button"
                onClick={tutor.dismissFallbackNotice}
                className="font-semibold text-[var(--accent-amber)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Compact Visual Learning Studio (hidden in Focus Mode) */}
          {!focus.focusModeOn && !heroCollapsed && (
            <>
              <HeroIntro
                onStartPractice={handleStartPractice}
                onOpenCompanion={() => setCompanionOpen(true)}
                onHideIntro={() => setHeroHidden(true)}
              />
              <div
                aria-hidden="true"
                className="flex items-center gap-3 pt-1"
              >
                <div className="h-px flex-1 bg-[var(--border-subtle)]" />
                <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
                  Practice Arena
                </span>
                <div className="h-px flex-1 bg-[var(--border-subtle)]" />
              </div>
            </>
          )}

          {/* Practice Problem Visualizer & Post-Run Step Replay */}
          <div ref={practiceAnchorRef} className="scroll-mt-20">
            <ProblemDeck
              problemId={tutor.activeProblemId}
              isComplete={tutor.runState.isComplete}
              focusModeOn={focus.focusModeOn}
              onReturnOfficial={() => void tutor.startNewRun("cc-1")}
            />
          </div>

          {/* Interactive Socratic Tutor Panel */}
          <section
            ref={composerSectionRef}
            aria-label="Socratic tutoring conversation"
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-5"
          >
            <ConversationFeed
              history={tutor.runState.history}
              activeProblem={activeProblem}
              isLoading={tutor.isLoading}
            />

            {tutor.errorBanner && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--accent-rose)]/45 bg-[var(--accent-rose-soft)] px-4 py-2.5 text-xs sm:text-sm text-[var(--accent-rose)]"
              >
                <span>{tutor.errorBanner}</span>
                <button
                  type="button"
                  onClick={tutor.clearError}
                  className="font-semibold hover:underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {!tutor.runState.isComplete ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSubmit(false);
                }}
                className="flex flex-col gap-4 border-t border-[var(--border-subtle)] pt-4"
              >
                {/* Composer Mode Segmented Control */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-xl bg-[var(--bg-card-soft)] p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setComposerMode("guided")}
                      className={`rounded-lg px-3 py-1.5 font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        composerMode === "guided"
                          ? "bg-[var(--bg-card)] text-[var(--accent-cyan)] shadow-xs"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      Guided Loop Trace
                    </button>
                    <button
                      type="button"
                      onClick={() => setComposerMode("text")}
                      className={`rounded-lg px-3 py-1.5 font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        composerMode === "text"
                          ? "bg-[var(--bg-card)] text-[var(--accent-orange)] shadow-xs"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      Free-Text
                    </button>
                  </div>

                  {composerMode === "guided" && (
                    <button
                      type="button"
                      onClick={() =>
                        setGuidedDraft(
                          createInitialGuidedDraft(activeProblem.array.length)
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Clear Fields
                    </button>
                  )}
                </div>

                {composerMode === "guided" ? (
                  <TraceBuilder
                    draft={guidedDraft}
                    onChange={setGuidedDraft}
                    target={activeProblem.target}
                    arrayLength={activeProblem.array.length}
                    disabled={tutor.isLoading}
                  />
                ) : (
                  <div>
                    <label htmlFor="learner-attempt" className="sr-only">
                      Explain how Binary Search locates the target
                    </label>
                    <textarea
                      id="learner-attempt"
                      rows={4}
                      maxLength={4000}
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                          e.preventDefault();
                          void handleSubmit(false);
                        }
                      }}
                      disabled={tutor.isLoading}
                      placeholder="Write your Binary Search trace (initial low/high, each mid & array[mid], low/high updates, final index, and middle elements inspected)..."
                      className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none transition-colors"
                    />
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                      <span>Press Ctrl + Enter (or Cmd + Enter) to submit.</span>
                      {inputText.length > 3200 && (
                        <span className="font-mono tabular-nums">
                          {inputText.length}/4000
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]/70">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSubmit(true)}
                      disabled={tutor.isLoading}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-amber)] whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Lightbulb className="h-3.5 w-3.5 text-[var(--accent-amber)]" />
                      Show Solution
                    </button>

                    {!focus.focusModeOn &&
                      activeProblem.isOfficialConceptCard && (
                        <button
                          type="button"
                          onClick={() => setPresetsOpen((v) => !v)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap transition-colors cursor-pointer"
                        >
                          Sample Responses
                          {presetsOpen ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                      )}
                  </div>

                  <button
                    type="submit"
                    disabled={tutor.isLoading}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-orange)] hover:bg-[var(--accent-orange-hover)] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {tutor.isLoading
                      ? "Evaluating..."
                      : `Submit Turn ${tutor.runState.turnCount + 1}/3`}
                  </button>
                </div>

                {!focus.focusModeOn &&
                  activeProblem.isOfficialConceptCard &&
                  presetsOpen && (
                    <div className="rounded-xl bg-[var(--bg-card-soft)]/60 p-3.5">
                      <p className="text-xs font-medium text-[var(--text-muted)] mb-2">
                        Load a test scenario into Free-Text mode for Problem #1:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {DEMO_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            title={preset.description}
                            onClick={() => {
                              setComposerMode("text");
                              setInputText(preset.text);
                            }}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-cyan)] hover:text-[var(--text-primary)] whitespace-nowrap transition-colors cursor-pointer"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
              </form>
            ) : (
              <PostRunPanel
                runState={tutor.runState}
                activeProblemId={tutor.activeProblemId}
                sessionHistory={tutor.sessionHistory}
                onStartNewRun={(id) => {
                  focus.dismissFocusNudge();
                  void tutor.startNewRun(id);
                }}
              />
            )}
          </section>
        </main>

        {/* Quiet Footer */}
        <footer className="border-t border-[var(--border-subtle)] py-3.5 px-4 sm:px-6 text-xs text-[var(--text-muted)]">
          <div className="mx-auto max-w-4xl flex flex-wrap items-center justify-between gap-2">
            <span>
              Rotom · Socratic Binary Search Learning Companion
            </span>
            <span className="font-mono tabular-nums">
              {tutor.solvedProblemIds.length}/20 solved ·{" "}
              {tutor.sessionHistory.length} runs completed
            </span>
          </div>
        </footer>
      </div>

      {/* Bottom-Right Interactive Rotom Companion */}
      <RotomCompanion
        variant={rotomVariant}
        mood={tutor.mood}
        isLoading={tutor.isLoading}
        isTyping={isUserTyping}
        focusModeOn={focus.focusModeOn}
        focusNudge={focus.focusNudge}
        turnCount={tutor.runState.turnCount}
        hintCount={tutor.runState.hintCount}
        maxAllowedHints={maxAllowedHints}
        activeProblemId={tutor.activeProblemId}
        isRunActive={!tutor.runState.isComplete}
        popoverOpen={companionOpen}
        onPopoverOpenChange={setCompanionOpen}
        onDismissNudge={focus.dismissFocusNudge}
      />
    </div>
  );
}
