"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AmbientSoundKind, focusSoundEngine } from "@/lib/focus/sound-engine";

export type FocusTimerKind = "pomodoro" | "stopwatch";
export type PomodoroPhase = "focus" | "break";

export interface DistractionEvent {
  id: string;
  at: string;
  awaySeconds: number;
}

export function formatFocusClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

const STORAGE_KEY = "rotom-focus-prefs-v1";

interface FocusPrefs {
  focusMinutesSetting: number;
  breakMinutesSetting: number;
  targetCycles: number;
  autoSwitchPhase: boolean;
}

export function useFocusStudio(options: {
  onEnterFocusMode?: () => void;
  onExitFocusMode?: () => void;
}) {
  const [focusModeOn, setFocusModeOn] = useState(false);
  const [timerKind, setTimerKind] = useState<FocusTimerKind>("pomodoro");
  const [pomodoroPhase, setPomodoroPhase] = useState<PomodoroPhase>("focus");
  const [focusMinutesSetting, setFocusMinutesSetting] = useState(25);
  const [breakMinutesSetting, setBreakMinutesSetting] = useState(5);
  const [autoSwitchPhase, setAutoSwitchPhase] = useState(true);
  const [targetCycles, setTargetCycles] = useState(4);
  const [completedCycles, setCompletedCycles] = useState(0);
  const [seconds, setSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [focusGoal, setFocusGoal] = useState("");
  const [focusGuardOn, setFocusGuardOn] = useState(true);
  const [focusNudge, setFocusNudge] = useState<string | null>(null);
  const [cycleNotice, setCycleNotice] = useState<string | null>(null);
  const [focusMinutes, setFocusMinutes] = useState(0);
  const [distractions, setDistractions] = useState<DistractionEvent[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [ambientSound, setAmbientSound] = useState<AmbientSoundKind>("off");

  // Refs keep interval side effects pure and React StrictMode-safe
  const secondsRef = useRef(seconds);
  const phaseRef = useRef(pomodoroPhase);
  const focusMinsRef = useRef(focusMinutesSetting);
  const breakMinsRef = useRef(breakMinutesSetting);
  const autoSwitchRef = useRef(autoSwitchPhase);
  const timerKindRef = useRef(timerKind);
  const focusedSecondsRef = useRef(0);
  const awayAtRef = useRef<number | null>(null);
  const prefsHydratedRef = useRef(false);

  secondsRef.current = seconds;
  phaseRef.current = pomodoroPhase;
  focusMinsRef.current = focusMinutesSetting;
  breakMinsRef.current = breakMinutesSetting;
  autoSwitchRef.current = autoSwitchPhase;
  timerKindRef.current = timerKind;

  // Hydrate saved Pomodoro preferences safely on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<FocusPrefs>;
        const focusM =
          typeof parsed.focusMinutesSetting === "number"
            ? Math.min(120, Math.max(1, Math.round(parsed.focusMinutesSetting)))
            : 25;
        const breakM =
          typeof parsed.breakMinutesSetting === "number"
            ? Math.min(30, Math.max(1, Math.round(parsed.breakMinutesSetting)))
            : 5;
        const cycles =
          typeof parsed.targetCycles === "number"
            ? Math.min(8, Math.max(1, Math.round(parsed.targetCycles)))
            : 4;
        setFocusMinutesSetting(focusM);
        setBreakMinutesSetting(breakM);
        setTargetCycles(cycles);
        if (typeof parsed.autoSwitchPhase === "boolean") {
          setAutoSwitchPhase(parsed.autoSwitchPhase);
        }
        setSeconds(focusM * 60);
        secondsRef.current = focusM * 60;
      }
    } catch {
      // Ignore malformed storage
    } finally {
      prefsHydratedRef.current = true;
    }

    return () => {
      focusSoundEngine.stopAmbient();
    };
  }, []);

  // Persist Pomodoro preferences
  useEffect(() => {
    if (!prefsHydratedRef.current) return;
    try {
      const payload: FocusPrefs = {
        focusMinutesSetting,
        breakMinutesSetting,
        targetCycles,
        autoSwitchPhase,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [focusMinutesSetting, breakMinutesSetting, targetCycles, autoSwitchPhase]);

  // StrictMode-safe timer loop: side effects run strictly outside state updaters
  useEffect(() => {
    if (!timerRunning) return;

    const id = window.setInterval(() => {
      const kind = timerKindRef.current;
      const phase = phaseRef.current;

      if (phase === "focus" || kind === "stopwatch") {
        focusedSecondsRef.current += 1;
        if (focusedSecondsRef.current % 60 === 0) {
          setFocusMinutes(Math.floor(focusedSecondsRef.current / 60));
        }
      }

      if (kind === "stopwatch") {
        const next = secondsRef.current + 1;
        secondsRef.current = next;
        setSeconds(next);
        return;
      }

      if (secondsRef.current <= 1) {
        focusSoundEngine.playTimerChime();
        if (phase === "focus") {
          const nextBreakSecs = breakMinsRef.current * 60;
          secondsRef.current = nextBreakSecs;
          phaseRef.current = "break";
          setCompletedCycles((c) => c + 1);
          setPomodoroPhase("break");
          setSeconds(nextBreakSecs);
          setCycleNotice(
            `Focus block complete. Take a ${breakMinsRef.current}-minute break.`
          );
          if (!autoSwitchRef.current) {
            setTimerRunning(false);
          }
        } else {
          const nextFocusSecs = focusMinsRef.current * 60;
          secondsRef.current = nextFocusSecs;
          phaseRef.current = "focus";
          setPomodoroPhase("focus");
          setSeconds(nextFocusSecs);
          setCycleNotice("Break complete. Ready for your next Binary Search trace.");
          if (!autoSwitchRef.current) {
            setTimerRunning(false);
          }
        }
        return;
      }

      const next = secondsRef.current - 1;
      secondsRef.current = next;
      setSeconds(next);
    }, 1000);

    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Tab-switch Focus Guard (Page Visibility API)
  useEffect(() => {
    if (!focusGuardOn) {
      awayAtRef.current = null;
      return;
    }

    const onVisChange = () => {
      if (document.hidden) {
        awayAtRef.current = Date.now();
      } else if (awayAtRef.current !== null) {
        const awaySeconds = Math.max(
          1,
          Math.round((Date.now() - awayAtRef.current) / 1000)
        );
        awayAtRef.current = null;
        const timeLabel = new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
        setDistractions((prev) => [
          {
            id: `${Date.now()}-${prev.length}`,
            at: timeLabel,
            awaySeconds,
          },
          ...prev.slice(0, 19),
        ]);
        setFocusNudge(
          `Stepped away for ${awaySeconds}s — back to your Binary Search trace.`
        );
      }
    };

    document.addEventListener("visibilitychange", onVisChange);
    return () => document.removeEventListener("visibilitychange", onVisChange);
  }, [focusGuardOn]);

  // Fullscreen state sync
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted in embedded iframes
    }
  }, []);

  const onEnterFocusRef = useRef(options.onEnterFocusMode);
  const onExitFocusRef = useRef(options.onExitFocusMode);
  onEnterFocusRef.current = options.onEnterFocusMode;
  onExitFocusRef.current = options.onExitFocusMode;

  const toggleFocusMode = useCallback(() => {
    const next = !focusModeOn;
    setFocusModeOn(next);
    if (next) {
      setFocusGuardOn(true);
      setTimerRunning(true);
      onEnterFocusRef.current?.();
    } else {
      onExitFocusRef.current?.();
    }
  }, [focusModeOn]);

  const changeTimerKind = useCallback(
    (kind: FocusTimerKind) => {
      setTimerRunning(false);
      setCycleNotice(null);
      setTimerKind(kind);
      if (kind === "stopwatch") {
        secondsRef.current = 0;
        setSeconds(0);
      } else {
        const nextSecs = focusMinutesSetting * 60;
        phaseRef.current = "focus";
        secondsRef.current = nextSecs;
        setPomodoroPhase("focus");
        setSeconds(nextSecs);
      }
    },
    [focusMinutesSetting]
  );

  const changeFocusMinutes = useCallback(
    (mins: number) => {
      const clamped = Math.min(120, Math.max(1, Math.round(mins)));
      setFocusMinutesSetting(clamped);
      if (timerKind === "pomodoro" && pomodoroPhase === "focus" && !timerRunning) {
        secondsRef.current = clamped * 60;
        setSeconds(clamped * 60);
      }
    },
    [timerKind, pomodoroPhase, timerRunning]
  );

  const changeBreakMinutes = useCallback(
    (mins: number) => {
      const clamped = Math.min(30, Math.max(1, Math.round(mins)));
      setBreakMinutesSetting(clamped);
      if (timerKind === "pomodoro" && pomodoroPhase === "break" && !timerRunning) {
        secondsRef.current = clamped * 60;
        setSeconds(clamped * 60);
      }
    },
    [timerKind, pomodoroPhase, timerRunning]
  );

  const resetTimer = useCallback(() => {
    setTimerRunning(false);
    setCycleNotice(null);
    if (timerKind === "stopwatch") {
      secondsRef.current = 0;
      setSeconds(0);
    } else {
      const nextSecs =
        (pomodoroPhase === "focus" ? focusMinutesSetting : breakMinutesSetting) *
        60;
      secondsRef.current = nextSecs;
      setSeconds(nextSecs);
    }
  }, [timerKind, pomodoroPhase, focusMinutesSetting, breakMinutesSetting]);

  const skipPhase = useCallback(() => {
    if (timerKind !== "pomodoro") return;
    setCycleNotice(null);
    if (pomodoroPhase === "focus") {
      const nextSecs = breakMinutesSetting * 60;
      phaseRef.current = "break";
      secondsRef.current = nextSecs;
      setPomodoroPhase("break");
      setSeconds(nextSecs);
    } else {
      const nextSecs = focusMinutesSetting * 60;
      phaseRef.current = "focus";
      secondsRef.current = nextSecs;
      setPomodoroPhase("focus");
      setSeconds(nextSecs);
    }
  }, [timerKind, pomodoroPhase, focusMinutesSetting, breakMinutesSetting]);

  const changeAmbientSound = useCallback((kind: AmbientSoundKind) => {
    const ok = focusSoundEngine.startAmbient(kind);
    if (ok) {
      setAmbientSound(kind);
    }
  }, []);

  const totalPhaseSeconds =
    timerKind === "stopwatch"
      ? 0
      : (pomodoroPhase === "focus"
          ? focusMinutesSetting
          : breakMinutesSetting) * 60;

  const progressPct =
    timerKind === "stopwatch" || totalPhaseSeconds === 0
      ? 100
      : Math.min(
          100,
          Math.max(
            0,
            Math.round(((totalPhaseSeconds - seconds) / totalPhaseSeconds) * 100)
          )
        );

  return {
    focusModeOn,
    toggleFocusMode,
    timerKind,
    changeTimerKind,
    pomodoroPhase,
    focusMinutesSetting,
    breakMinutesSetting,
    changeFocusMinutes,
    changeBreakMinutes,
    autoSwitchPhase,
    toggleAutoSwitchPhase: () => setAutoSwitchPhase((a) => !a),
    targetCycles,
    setTargetCycles,
    completedCycles,
    seconds,
    timerRunning,
    toggleTimerRunning: () => setTimerRunning((r) => !r),
    resetTimer,
    skipPhase,
    focusGoal,
    setFocusGoal,
    focusGuardOn,
    toggleFocusGuard: () => setFocusGuardOn((g) => !g),
    focusNudge,
    dismissFocusNudge: () => setFocusNudge(null),
    cycleNotice,
    dismissCycleNotice: () => setCycleNotice(null),
    focusMinutes,
    distractions,
    isFullscreen,
    toggleFullscreen,
    ambientSound,
    changeAmbientSound,
    progressPct,
  };
}
