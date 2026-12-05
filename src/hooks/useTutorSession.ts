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

const EMPTY_CLIENT_STATE: RunState = {
  runId: "initializing",
  problemId: "cc-1",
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

export function useTutorSession(options?: {
  onProblemReady?: (problemId: string, arrayLength: number) => void;
}) {
  const [activeProblemId, setActiveProblemId] = useState<string>("cc-1");
  const [solvedProblemIds, setSolvedProblemIds] = useState<string[]>([]);
  const [sessionHistory, setSessionHistory] = useState<SessionRunRecord[]>([]);
  const [runState, setRunState] = useState<RunState>(EMPTY_CLIENT_STATE);
  const [stateToken, setStateToken] = useState<string>("");
  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [mood, setMood] = useState<RotomMood>("idle");
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  const requestSeqRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const onProblemReadyRef = useRef(options?.onProblemReady);
  onProblemReadyRef.current = options?.onProblemReady;

  // Hydrate solved problems & recent runs from localStorage
  useEffect(() => {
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
          setSessionHistory(parsed.slice(0, 30));
        }
      }
    } catch {
      // Ignore malformed localStorage entries
    }
  }, []);

  const persistSolved = useCallback((next: string[]) => {
    try {
      window.localStorage.setItem(SOLVED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }, []);

  const persistHistory = useCallback((next: SessionRunRecord[]) => {
    try {
      window.localStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(next.slice(0, 30))
      );
    } catch {
      // Ignore quota errors
    }
  }, []);

  const initializeFreshRun = useCallback(async (problemId = "cc-1") => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const seq = ++requestSeqRef.current;

    setIsBootstrapping(true);
    setErrorBanner(null);

    try {
      const res = await fetch(
        `/api/tutor?problemId=${encodeURIComponent(problemId)}`,
        { method: "GET", signal: controller.signal }
      );
      if (!res.ok) throw new Error("Failed to initialize session.");

      const data = (await res.json()) as {
        state: RunState;
        stateToken: string;
        aiConfigured: boolean;
      };

      if (seq !== requestSeqRef.current) return;

      const prob = getProblemById(data.state.problemId);
      setActiveProblemId(data.state.problemId);
      setRunState(data.state);
      setStateToken(data.stateToken);
      setMood("idle");
      setFallbackNotice(
        data.aiConfigured
          ? null
          : "Offline Concept-Card evaluator active (Gemini key not set on server)."
      );
      onProblemReadyRef.current?.(prob.id, prob.array.length);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (seq !== requestSeqRef.current) return;
      setErrorBanner("Could not reach the tutor backend. Refresh to retry.");
    } finally {
      if (seq === requestSeqRef.current) {
        setIsBootstrapping(false);
      }
    }
  }, []);

  useEffect(() => {
    void initializeFreshRun("cc-1");
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [initializeFreshRun]);

  const startNewRun = useCallback(
    async (targetProblemId?: string) => {
      const nextProbId = targetProblemId ?? activeProblemId;
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const seq = ++requestSeqRef.current;

      setIsLoading(true);
      setErrorBanner(null);

      try {
        const res = await fetch("/api/tutor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            action: "new_run",
            problemId: nextProbId,
          }),
        });
        if (!res.ok) throw new Error("Failed to reset run.");

        const data = (await res.json()) as {
          state: RunState;
          stateToken: string;
        };

        if (seq !== requestSeqRef.current) return;

        const prob = getProblemById(data.state.problemId);
        setActiveProblemId(data.state.problemId);
        setRunState(data.state);
        setStateToken(data.stateToken);
        setMood("idle");
        onProblemReadyRef.current?.(prob.id, prob.array.length);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (seq !== requestSeqRef.current) return;
        setErrorBanner("Could not start a new run. Please try again.");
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
      if (isLoading || isBootstrapping || runState.isComplete) return null;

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
      isBootstrapping,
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
    isBootstrapping,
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
