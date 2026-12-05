"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Coffee,
  Eye,
  Flame,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Sun,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  DistractionEvent,
  FocusTimerKind,
  formatFocusClock,
  PomodoroPhase,
} from "@/hooks/useFocusStudio";
import { AmbientSoundKind } from "@/lib/focus/sound-engine";
import {
  BINARY_SEARCH_PROBLEMS,
  BinarySearchProblem,
} from "@/lib/tutor/problems";
import { RotomModelVariant } from "./RotomCompanion";

interface DurationStepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (next: number) => void;
}

function DurationStepper({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: DurationStepperProps) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = (raw: string) => {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed)) {
      setDraft(String(value));
      return;
    }
    const clamped = Math.min(max, Math.max(min, parsed));
    onChange(clamped);
    setDraft(String(clamped));
  };

  return (
    <div className="space-y-1">
      <span className="block text-xs text-[var(--text-muted)]">{label}</span>
      <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          onClick={() => onChange(Math.max(min, value - step))}
          className="px-2 py-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <Minus className="h-3 w-3" />
        </button>
        <input
          type="text"
          inputMode="numeric"
          aria-label={label}
          value={draft}
          onChange={(e) => {
            const cleaned = e.target.value.replace(/[^\d]/g, "");
            setDraft(cleaned);
          }}
          onBlur={() => commit(draft)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit(draft);
            }
          }}
          className="w-full bg-transparent text-center font-mono text-xs font-semibold text-[var(--text-primary)] focus:outline-none tabular-nums"
        />
        <button
          type="button"
          aria-label={`Increase ${label}`}
          onClick={() => onChange(Math.min(max, value + step))}
          className="px-2 py-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

const AMBIENT_OPTIONS: { id: AmbientSoundKind; label: string }[] = [
  { id: "off", label: "Off" },
  { id: "brown", label: "Brown" },
  { id: "rain", label: "Rain" },
  { id: "binaural", label: "Alpha" },
];

interface SidebarProps {
  open: boolean;
  onCloseMobile: () => void;
  activeProblemId: string;
  solvedProblemIds: string[];
  onSelectProblem: (problemId: string) => void;
  // Appearance & Companion
  theme: "light" | "dark";
  onToggleTheme: () => void;
  rotomVariant: RotomModelVariant;
  onChangeRotomVariant: (variant: RotomModelVariant) => void;
  // Focus Studio
  focusModeOn: boolean;
  onToggleFocusMode: () => void;
  timerKind: FocusTimerKind;
  onChangeTimerKind: (kind: FocusTimerKind) => void;
  pomodoroPhase: PomodoroPhase;
  focusMinutesSetting: number;
  breakMinutesSetting: number;
  onChangeFocusMinutes: (mins: number) => void;
  onChangeBreakMinutes: (mins: number) => void;
  autoSwitchPhase: boolean;
  onToggleAutoSwitchPhase: () => void;
  targetCycles: number;
  onChangeTargetCycles: (cycles: number) => void;
  completedCycles: number;
  seconds: number;
  timerRunning: boolean;
  onToggleTimerRunning: () => void;
  onResetTimer: () => void;
  onSkipPhase: () => void;
  focusGoal: string;
  onChangeFocusGoal: (goal: string) => void;
  focusGuardOn: boolean;
  onToggleFocusGuard: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  focusMinutes: number;
  distractions: DistractionEvent[];
  ambientSound: AmbientSoundKind;
  onChangeAmbientSound: (kind: AmbientSoundKind) => void;
}

export function Sidebar({
  open,
  onCloseMobile,
  activeProblemId,
  solvedProblemIds,
  onSelectProblem,
  theme,
  onToggleTheme,
  rotomVariant,
  onChangeRotomVariant,
  focusModeOn,
  onToggleFocusMode,
  timerKind,
  onChangeTimerKind,
  pomodoroPhase,
  focusMinutesSetting,
  breakMinutesSetting,
  onChangeFocusMinutes,
  onChangeBreakMinutes,
  autoSwitchPhase,
  onToggleAutoSwitchPhase,
  targetCycles,
  onChangeTargetCycles,
  completedCycles,
  seconds,
  timerRunning,
  onToggleTimerRunning,
  onResetTimer,
  onSkipPhase,
  focusGoal,
  onChangeFocusGoal,
  focusGuardOn,
  onToggleFocusGuard,
  isFullscreen,
  onToggleFullscreen,
  focusMinutes,
  distractions,
  ambientSound,
  onChangeAmbientSound,
}: SidebarProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showAwayLog, setShowAwayLog] = useState<boolean>(false);

  const filteredProblems = useMemo(() => {
    if (categoryFilter === "All") return BINARY_SEARCH_PROBLEMS;
    return BINARY_SEARCH_PROBLEMS.filter(
      (p) => p.difficulty === categoryFilter
    );
  }, [categoryFilter]);

  return (
    <>
      {open && (
        <div
          onClick={onCloseMobile}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        aria-label="Study workspace sidebar"
        className={`fixed inset-y-0 left-0 z-50 w-[310px] border-r border-[var(--border-subtle)] bg-[var(--bg-card)] flex flex-col transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:z-20 lg:shrink-0 ${
          open
            ? "translate-x-0"
            : "-translate-x-full pointer-events-none invisible lg:hidden"
        }`}
      >
        {/* Pinned Brand Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4 shrink-0">
          <div className="min-w-0">
            <span className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)] block leading-tight">
              Rotom
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              Binary Search Tutor
            </span>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--bg-card-soft)] lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Middle Area */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* SECTION 1: Focus Studio */}
          <section aria-label="Focus Studio" className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Focus Studio
              </h2>
              <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                {focusMinutes}m focused
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleFocusMode}
              className={`w-full flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                focusModeOn
                  ? "bg-[var(--accent-cyan)] text-[#041824]"
                  : "bg-[var(--accent-orange)] hover:bg-[var(--accent-orange-hover)] text-white"
              }`}
            >
              <Flame className="h-4 w-4" />
              {focusModeOn ? "Exit Focus Mode" : "Start Focus Mode"}
            </button>

            {/* Timer Surface */}
            <div className="rounded-xl bg-[var(--bg-card-soft)]/70 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex rounded-lg bg-[var(--bg-card)] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => onChangeTimerKind("pomodoro")}
                    className={`rounded-md px-2.5 py-1 font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      timerKind === "pomodoro"
                        ? "bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    Pomodoro
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeTimerKind("stopwatch")}
                    className={`rounded-md px-2.5 py-1 font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      timerKind === "stopwatch"
                        ? "bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    Stopwatch
                  </button>
                </div>

                {timerKind === "pomodoro" && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium ${
                      pomodoroPhase === "focus"
                        ? "text-[var(--accent-orange)]"
                        : "text-[var(--accent-emerald)]"
                    }`}
                  >
                    {pomodoroPhase === "focus" ? (
                      <>
                        <Flame className="h-3.5 w-3.5" /> Focus
                      </>
                    ) : (
                      <>
                        <Coffee className="h-3.5 w-3.5" /> Break
                      </>
                    )}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                  {formatFocusClock(seconds)}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleTimerRunning}
                    aria-label={timerRunning ? "Pause timer" : "Start timer"}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-cyan)] whitespace-nowrap transition-colors cursor-pointer"
                  >
                    {timerRunning ? (
                      <>
                        <Pause className="h-3.5 w-3.5" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" /> Start
                      </>
                    )}
                  </button>
                  {timerKind === "pomodoro" && (
                    <button
                      type="button"
                      onClick={onSkipPhase}
                      title="Switch between Focus and Break"
                      aria-label="Skip phase"
                      className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onResetTimer}
                    title="Reset timer"
                    aria-label="Reset timer"
                    className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {timerKind === "pomodoro" && (
                <div className="flex items-center justify-between text-xs pt-0.5">
                  <span className="font-mono text-[var(--text-muted)] tabular-nums">
                    Round {completedCycles}/{targetCycles}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowSettings((v) => !v)}
                    className="font-semibold text-[var(--accent-cyan)] hover:underline cursor-pointer"
                  >
                    {showSettings ? "Hide settings" : "Edit durations"}
                  </button>
                </div>
              )}

              {timerKind === "pomodoro" && showSettings && (
                <div className="border-t border-[var(--border-subtle)] pt-3 space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <DurationStepper
                      label="Focus (min)"
                      value={focusMinutesSetting}
                      min={1}
                      max={120}
                      step={5}
                      onChange={onChangeFocusMinutes}
                    />
                    <DurationStepper
                      label="Break (min)"
                      value={breakMinutesSetting}
                      min={1}
                      max={30}
                      step={1}
                      onChange={onChangeBreakMinutes}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1">
                      {[10, 25, 50].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => onChangeFocusMinutes(preset)}
                          className={`rounded-md px-2 py-1 font-mono transition-colors cursor-pointer ${
                            focusMinutesSetting === preset
                              ? "bg-[var(--accent-orange-soft)] text-[var(--accent-orange)] font-semibold"
                              : "bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {preset}m
                        </button>
                      ))}
                    </div>

                    <label className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                      <span>Rounds</span>
                      <select
                        aria-label="Target Pomodoro rounds"
                        value={targetCycles}
                        onChange={(e) =>
                          onChangeTargetCycles(Number(e.target.value))
                        }
                        className="rounded-md bg-[var(--bg-card)] border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-primary)]"
                      >
                        {[2, 3, 4, 6].map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="flex items-center justify-between text-xs text-[var(--text-secondary)] cursor-pointer">
                    <span>Auto-start next phase</span>
                    <input
                      type="checkbox"
                      checked={autoSwitchPhase}
                      onChange={onToggleAutoSwitchPhase}
                      className="accent-[var(--accent-cyan)] h-3.5 w-3.5"
                    />
                  </label>
                </div>
              )}

              {/* Ambient Soundscape */}
              <div className="border-t border-[var(--border-subtle)] pt-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                    {ambientSound === "off" ? (
                      <VolumeX className="h-3.5 w-3.5" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                    )}
                    Ambient Sound
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1 rounded-lg bg-[var(--bg-card)] p-0.5 text-xs">
                  {AMBIENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeAmbientSound(opt.id)}
                      className={`rounded-md py-1 font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        ambientSound === opt.id
                          ? "bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)] font-semibold"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Session Intention */}
              <input
                type="text"
                value={focusGoal}
                onChange={(e) => onChangeFocusGoal(e.target.value)}
                maxLength={60}
                placeholder="Study goal (e.g. Master absent targets)"
                aria-label="Focus session goal"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
              />
            </div>

            {/* Focus Guard + Fullscreen Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleFocusGuard}
                aria-pressed={focusGuardOn}
                className={`flex-1 flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  focusGuardOn
                    ? "border-[var(--accent-cyan)]/50 bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/60 text-[var(--text-secondary)]"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5" />
                  Focus Guard
                </span>
                <span>{focusGuardOn ? "On" : "Off"}</span>
              </button>

              {distractions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAwayLog((v) => !v)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/60 px-2.5 py-2 text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] tabular-nums cursor-pointer"
                  title="View tab-switch log"
                >
                  {distractions.length} away
                </button>
              )}

              <button
                type="button"
                onClick={onToggleFullscreen}
                title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-soft)]/60 p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
            </div>

            {showAwayLog && distractions.length > 0 && (
              <div className="rounded-xl bg-[var(--bg-card-soft)]/60 px-3 py-2 text-xs text-[var(--text-secondary)] max-h-24 overflow-y-auto space-y-1">
                {distractions.map((d) => (
                  <div
                    key={d.id}
                    className="flex justify-between font-mono tabular-nums"
                  >
                    <span>{d.at}</span>
                    <span className="text-[var(--accent-amber)]">
                      {d.awaySeconds}s away
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* SECTION 2: 20 Practice Problems */}
          <section
            aria-label="Practice problem bank"
            className="border-t border-[var(--border-subtle)] pt-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Practice Bank
              </h2>
              <span className="text-xs font-mono text-[var(--accent-emerald)] tabular-nums">
                {solvedProblemIds.length}/20 solved
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1 rounded-lg bg-[var(--bg-card-soft)] p-0.5 text-xs">
              {(["All", "Core", "Edge Case", "Challenge"] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-md py-1.5 font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      categoryFilter === cat
                        ? "bg-[var(--bg-card)] text-[var(--accent-cyan)] shadow-xs"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {cat === "Edge Case" ? "Edge" : cat}
                  </button>
                )
              )}
            </div>

            <div className="space-y-1.5">
              {filteredProblems.map((prob: BinarySearchProblem) => {
                const isActive = prob.id === activeProblemId;
                const isSolved = solvedProblemIds.includes(prob.id);

                return (
                  <button
                    key={prob.id}
                    type="button"
                    onClick={() => {
                      onSelectProblem(prob.id);
                      onCloseMobile();
                    }}
                    className={`w-full text-left rounded-xl px-3 py-2.5 transition-colors cursor-pointer border ${
                      isActive
                        ? "border-[var(--accent-orange)] bg-[var(--accent-orange-soft)]"
                        : "border-transparent hover:bg-[var(--bg-card-soft)]/70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                        <span className="font-mono text-[var(--text-muted)] mr-1">
                          {prob.number}.
                        </span>
                        {prob.title}
                      </span>
                      {isSolved && (
                        <CheckCircle2
                          aria-label="Solved"
                          className="h-4 w-4 shrink-0 text-[var(--accent-emerald)]"
                        />
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
                      <span>len {prob.array.length}</span>
                      <span aria-hidden="true">·</span>
                      <span>target {prob.target}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          prob.isOfficialConceptCard
                            ? "font-sans font-semibold text-[var(--accent-cyan)]"
                            : "font-sans"
                        }
                      >
                        {prob.isOfficialConceptCard
                          ? "Official"
                          : prob.difficulty}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Pinned Bottom Appearance Controls */}
        <div className="border-t border-[var(--border-subtle)] px-5 py-3.5 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              Companion Style
            </span>
            <div className="inline-flex rounded-lg bg-[var(--bg-card-soft)] p-0.5">
              <button
                type="button"
                onClick={() => onChangeRotomVariant("plasma")}
                className={`rounded-md px-2.5 py-1 font-semibold transition-colors cursor-pointer ${
                  rotomVariant === "plasma"
                    ? "bg-[var(--bg-card)] text-[var(--accent-cyan)] shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                Plasma
              </button>
              <button
                type="button"
                onClick={() => onChangeRotomVariant("dex")}
                className={`rounded-md px-2.5 py-1 font-semibold transition-colors cursor-pointer ${
                  rotomVariant === "dex"
                    ? "bg-[var(--bg-card)] text-[var(--accent-orange)] shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                Dex
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full flex items-center justify-between rounded-xl bg-[var(--bg-card-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:opacity-90 transition-opacity cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {theme === "dark" ? (
                <Moon className="h-4 w-4 text-[var(--accent-cyan)]" />
              ) : (
                <Sun className="h-4 w-4 text-[var(--accent-orange)]" />
              )}
              {theme === "dark" ? "Dark Theme" : "Light Theme"}
            </span>
            <span className="text-[11px] font-normal text-[var(--text-muted)]">
              Switch
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
