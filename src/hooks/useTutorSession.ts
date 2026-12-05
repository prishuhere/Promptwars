"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getProblemById } from "@/lib/tutor/problems";
import {
  RotomMood,
  RunState,
  TutorApiResponse,
  UnderstandingLabel,
} from "@/lib/tutor/types";

export interface SessionRunRecord {
  runId: string;
  problemId: string;
  problemNumber: number;
  problemTitle: string;
  completedAt: string;
  turns: number;
  hints: number;
  label: UnderstandingLabel;
}

const SOLVED_STORAGE_KEY = "rotom-solved-problems-v1";
const HISTORY_STORAGE_KEY = "rotom-session-history-v1";

function createEmptyClientState(problemId = "cc-1"): RunState {
  return {
    runId: "ready",
    problemId,
    turnCount: 0,
    hintCount: 0,
    clarificationUsed: false,
    solutionRevealed: false,
    isComplete: false,
    understandingLabel: null,
    summaryExplanation: null,
    nextStepRecommendation: null,
    checkpoints: {
      sorted_prerequisite: "not_tested",
      initial_bounds: "not_tested",
      mid_formula: "not_tested",
      half_elimination: "not_tested",
      boundary_updates: "not_tested",
      termination_and_count: "not_tested",
    },
    observedGaps: [],
    lastAction: null,
    lastMisconception: null,
    history: [],
  };
}

export function useTutorSession(options?: {
  onProblemReady?: (problemId: string, arrayLength: number) => void;
}) {
  const [activeProblemId, setActiveProblemId] = useState<string>("cc-1");
  const [solvedProblemIds, setSolvedProblemIds] = useState<string[]>([]);
  const [sessionHistory, setSessionHistory] = useState<SessionRunRecord[]>([]);
  const [runState, setRunState] = useState<RunState>(() =>
    createEmptyClientState("cc-1")
  );
  const [stateToken, setStateToken] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [mood, setMood] = useState<RotomMood>("idle");
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  const requestSeqRef = useRef(0);
  const onProblemReadyRef = useRef(options?.onProblemReady);
  onProblemReadyRef.current = options?.onProblemReady;

  // Hydrate solved problems & recent runs safely
  useEffect(() => {
    const validLabels = new Set<UnderstandingLabel>([
      "Demonstrated Understanding",
      "Developing",
      "Getting Started",
    ]);

    const isValidRecord = (item: unknown): item is SessionRunRecord => {
      if (!item || typeof item !== "object") return false;
      const r = item as Record<string, unknown>;
      return (
        typeof r.runId === "string" &&
        typeof r.problemId === "string" &&
        typeof r.problemNumber === "number" &&
        typeof r.problemTitle === "string" &&
        typeof r.completedAt === "string" &&
        typeof r.turns === "number" &&
        typeof r.hints === "number" &&
        typeof r.label === "string" &&
        validLabels.has(r.label as UnderstandingLabel)
      );
    };

    try {
      const savedSolved = window.localStorage.getItem(SOLVED_STORAGE_KEY);
      if (savedSolved) {
        const parsed = JSON.parse(savedSolved);
        if (Array.isArray(parsed)) {
          setSolvedProblemIds(
            parsed.filter((id): id is string => typeof id === "string")
          );
        }
      }
      const savedHistory = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      if (savedHistory) {
        const parsed = JSON.parse(savedHistory);
        if (Array.isArray(parsed)) {
          setSessionHistory(parsed.filter(isValidRecord).slice(0, 30));
        }
      }
    } catch {
      // Ignore blocked or malformed storage
    }
  }, []);

  const persistSolved = useCallback((next: string[]) => {
    try {
      window.localStorage.setItem(SOLVED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const persistHistory = useCallback((next: SessionRunRecord[]) => {
    try {
      window.localStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(next.slice(0, 30))
      );
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Silently prime initial signed session token without disabling UI interactions
  useEffect(() => {
    let cancelled = false;
    const seq = ++requestSeqRef.current;

    async function primeInitialSession() {
      try {
        const res = await fetch("/api/tutor?problemId=cc-1", { method: "GET" });
        if (!res.ok || cancelled || seq !== requestSeqRef.current) return;

        const data = (await res.json()) as {
          state: RunState;
          stateToken: string;
          aiConfigured: boolean;
        };

        if (cancelled || seq !== requestSeqRef.current) return;

        setActiveProblemId(data.state.problemId);
        setRunState(data.state);
        setStateToken(data.stateToken);
      } catch {
        // Non-blocking: first POST /api/tutor can initialize state if needed
      }
    }

    void primeInitialSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const startNewRun = useCallback(
    async (targetProblemId?: string) => {
      const nextProbId = targetProblemId ?? activeProblemId;
      const prob = getProblemById(nextProbId);
      const seq = ++requestSeqRef.current;

      // Immediately switch UI state for snappy responsiveness
      setActiveProblemId(prob.id);
      setRunState(createEmptyClientState(prob.id));
      setStateToken("");
      setMood("idle");
      setErrorBanner(null);
      onProblemReadyRef.current?.(prob.id, prob.array.length);

      setIsLoading(true);
      try {
        const res = await fetch("/api/tutor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "new_run",
            problemId: prob.id,
          }),
        });
        if (!res.ok) throw new Error("Failed to reset run.");

        const data = (await res.json()) as {
          state: RunState;
          stateToken: string;
        };

        if (seq !== requestSeqRef.current) return;

        setActiveProblemId(data.state.problemId);
        setRunState(data.state);
        setStateToken(data.stateToken);
      } catch {
        if (seq !== requestSeqRef.current) return;
        setErrorBanner("Could not reach the tutor server. You can still retry.");
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    [activeProblemId]
  );

  const submitTurn = useCallback(
    async (
      outgoingMessage: string,
      explicitShowSolution = false
    ): Promise<TutorApiResponse | null> => {
      if (isLoading || runState.isComplete) return null;

      const seq = ++requestSeqRef.current;
      setIsLoading(true);
      setErrorBanner(null);

      try {
        const res = await fetch("/api/tutor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "submit",
            problemId: activeProblemId,
            message: outgoingMessage,
            stateToken: stateToken || undefined,
            explicitShowSolution,
          }),
        });

        const data = await res.json();
        if (seq !== requestSeqRef.current) return null;

        if (!res.ok) {
          setErrorBanner(data?.error || "Could not process your turn.");
          return null;
        }

        const payload = data as TutorApiResponse;
        setRunState(payload.state);
        setStateToken(payload.stateToken);
        setMood(payload.mood);
        setFallbackNotice(payload.fallbackReason ?? null);

        if (payload.state.isComplete && payload.state.understandingLabel) {
          const label = payload.state.understandingLabel;
          const completedProb = getProblemById(payload.state.problemId);

          if (label !== "Getting Started") {
            setSolvedProblemIds((prev) => {
              if (prev.includes(payload.state.problemId)) return prev;
              const next = [...prev, payload.state.problemId];
              persistSolved(next);
              return next;
            });
          }

          setSessionHistory((prev) => {
            const record: SessionRunRecord = {
              runId: payload.state.runId,
              problemId: completedProb.id,
              problemNumber: completedProb.number,
              problemTitle: completedProb.title,
              completedAt: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }),
              turns: payload.state.turnCount,
              hints: payload.state.hintCount,
              label,
            };
            const next = [record, ...prev].slice(0, 30);
            persistHistory(next);
            return next;
          });
        }

        return payload;
      } catch {
        if (seq === requestSeqRef.current) {
          setErrorBanner("Network error reaching the tutor server. Please try again.");
        }
        return null;
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    [
      activeProblemId,
      isLoading,
      persistHistory,
      persistSolved,
      runState.isComplete,
      stateToken,
    ]
  );

  return {
    activeProblemId,
    solvedProblemIds,
    sessionHistory,
    runState,
    isLoading,
    mood,
    errorBanner,
    fallbackNotice,
    dismissFallbackNotice: () => setFallbackNotice(null),
    clearError: () => setErrorBanner(null),
    startNewRun,
    submitTurn,
  };
}
