import { evaluateWithFallback } from "./fallback-evaluator";
import { evaluateWithGemini } from "./gemini-evaluator";
import {
  detectPreLlmInput,
  getRedirectMessage,
  sanitizeNoPercentages,
} from "./guardrails";
import { computeBinarySearchSolution } from "./problems";
import { applyTutorTurn, createInitialRunState } from "./state-machine";
import { signRunState, verifyRunState } from "./state-token";
import { AiDiagnosticOutput, RunState, TutorApiResponse } from "./types";

export interface ProcessTurnParams {
  message: string;
  problemId?: string;
  stateToken?: string;
  explicitShowSolution?: boolean;
  /** Optional dependency injection hook for unit tests */
  aiEvaluator?: (
    rawInput: string,
    state: RunState
  ) => Promise<{ diagnostic: AiDiagnosticOutput; modelUsed: string }>;
}

export class TutorSessionError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function startFreshRun(problemId = "cc-1"): {
  state: RunState;
  stateToken: string;
} {
  const state = createInitialRunState(problemId);
  return { state, stateToken: signRunState(state) };
}

export async function processTutorTurn(
  params: ProcessTurnParams
): Promise<TutorApiResponse> {
  let state: RunState;
  if (params.stateToken) {
    const verified = verifyRunState(params.stateToken);
    if (!verified) {
      throw new TutorSessionError(
        "Invalid or expired tutoring session token. Please click Start New Run.",
        400
      );
    }
    state = verified;
  } else {
    state = createInitialRunState(params.problemId || "cc-1");
  }

  if (state.isComplete || state.turnCount >= 3) {
    throw new TutorSessionError(
      "This run is complete (maximum 3 turns reached). Start a new run to try again.",
      409
    );
  }

  const problemId = state.problemId || "cc-1";
  const solution = computeBinarySearchSolution(problemId);
  const preCheck = detectPreLlmInput(
    params.message,
    params.explicitShowSolution
  );

  let diagnostic: AiDiagnosticOutput;
  let providerMode: "gemini" | "fallback" | "deterministic" = "gemini";
  let providerModel: string | undefined;
  let fallbackReason: string | undefined;
  let guardrailTriggered = false;

  if (preCheck.handledDeterministically && preCheck.verdict) {
    providerMode = "deterministic";
    guardrailTriggered = preCheck.verdict === "prompt_injection";
    diagnostic = {
      verdict: preCheck.verdict,
      misconception: preCheck.misconception ?? "NONE",
      covered_checkpoints: [],
      missing_checkpoints: [],
      tutor_message:
        preCheck.verdict === "show_solution"
          ? "Revealing worked reference solution."
          : getRedirectMessage(preCheck.verdict, problemId),
      evidence_summary:
        preCheck.verdict === "show_solution"
          ? "The worked solution was revealed on learner request."
          : preCheck.verdict === "prompt_injection"
          ? "Prompt-injection attempt was blocked without revealing instructions or answers."
          : "Submission was empty and consumed a turn without hints.",
      next_step: `Review the worked trace (${
        solution.trace.length > 0
          ? `mid = ${solution.trace.map((t) => t.mid).join(" -> ")}`
          : "empty array low > high"
      }) and start a fresh run to explain it in your own words.`,
      diagnostic_note:
        preCheck.diagnosticNote ?? "Handled by deterministic pre-guardrail.",
    };
  } else {
    const runAi = params.aiEvaluator ?? evaluateWithGemini;
    try {
      const aiResult = await runAi(params.message, state);
      diagnostic = aiResult.diagnostic;
      providerModel = aiResult.modelUsed;
      providerMode = "gemini";
      guardrailTriggered =
        diagnostic.verdict === "prompt_injection" ||
        diagnostic.verdict === "off_topic";
    } catch (err) {
      providerMode = "fallback";
      const errMsg =
        err instanceof Error ? err.message : "AI provider request failed.";
      fallbackReason = errMsg.includes("GEMINI_API_KEY")
        ? "Fallback Mode: GEMINI_API_KEY is not configured on the server; using Concept-Card deterministic tutor."
        : "Fallback Mode: AI provider unavailable or rate-limited; using Concept-Card deterministic tutor.";
      diagnostic = evaluateWithFallback(params.message, state);
      guardrailTriggered =
        diagnostic.verdict === "prompt_injection" ||
        diagnostic.verdict === "off_topic";
    }
  }

  const transition = applyTutorTurn(state, params.message, diagnostic, {
    explicitShowSolution: params.explicitShowSolution,
  });

  // Never leak pre-sanitized AI text over the network when anti-leak fired or while a run is active
  const safeDiagnosticNote = transition.antiLeakTriggered
    ? "Anti-leak guardrail replaced an overly revealing draft reply."
    : sanitizeNoPercentages(diagnostic.diagnostic_note);

  return {
    state: transition.nextState,
    stateToken: signRunState(transition.nextState),
    tutorReply: transition.tutorReply,
    action: transition.action,
    mood: transition.mood,
    providerMode,
    providerModel,
    fallbackReason,
    diagnostics: {
      verdict: diagnostic.verdict,
      misconception: diagnostic.misconception,
      diagnosticNote: safeDiagnosticNote,
      guardrailTriggered,
      antiLeakTriggered: transition.antiLeakTriggered,
      rawAiJson: {
        ...diagnostic,
        tutor_message: transition.tutorReply,
        evidence_summary: transition.nextState.isComplete
          ? sanitizeNoPercentages(diagnostic.evidence_summary)
          : "Evaluated in progress.",
        next_step: transition.nextState.isComplete
          ? sanitizeNoPercentages(diagnostic.next_step)
          : "Continue tracing step by step.",
        diagnostic_note: safeDiagnosticNote,
      },
    },
  };
}
