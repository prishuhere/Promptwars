import crypto from "node:crypto";
import { CHECKPOINT_LABELS } from "./concept-card";
import {
  getRedirectMessage,
  NEUTRAL_CLARIFYING_QUESTION,
  sanitizeNoPercentages,
  sanitizeTutorReply,
} from "./guardrails";
import { computeBinarySearchSolution } from "./problems";
import {
  AiDiagnosticOutput,
  CheckpointKey,
  CheckpointStatus,
  RotomMood,
  RunState,
  TutorAction,
  UnderstandingLabel,
} from "./types";

const ALL_CHECKPOINTS: CheckpointKey[] = [
  "sorted_prerequisite",
  "initial_bounds",
  "mid_formula",
  "half_elimination",
  "boundary_updates",
  "termination_and_count",
];

export function createInitialRunState(problemId = "cc-1"): RunState {
  const { problem } = computeBinarySearchSolution(problemId);
  return {
    runId: crypto.randomUUID(),
    problemId: problem.id,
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

function mergeCheckpoints(
  current: Record<CheckpointKey, CheckpointStatus>,
  diagnostic: AiDiagnosticOutput,
  markAllCoveredOnPass: boolean
): Record<CheckpointKey, CheckpointStatus> {
  const updated: Record<CheckpointKey, CheckpointStatus> = { ...current };

  if (markAllCoveredOnPass) {
    for (const key of ALL_CHECKPOINTS) {
      if (key === "sorted_prerequisite" && updated[key] === "not_tested") {
        updated[key] = diagnostic.covered_checkpoints.includes(key)
          ? "covered"
          : "not_tested";
      } else {
        updated[key] = "covered";
      }
    }
    return updated;
  }

  for (const key of diagnostic.missing_checkpoints) {
    if (updated[key] !== "covered") {
      updated[key] = "needs_review";
    }
  }
  for (const key of diagnostic.covered_checkpoints) {
    updated[key] = "covered";
  }

  return updated;
}

function deriveUnderstandingLabel(
  hintCount: number,
  solutionRevealed: boolean
): UnderstandingLabel {
  if (solutionRevealed) return "Getting Started";
  if (hintCount === 0) return "Demonstrated Understanding";
  return "Developing";
}

function buildEvidenceExplanation(
  label: UnderstandingLabel,
  diagnostic: AiDiagnosticOutput,
  clarificationUsed: boolean,
  hintCount: number,
  solutionRevealed: boolean,
  turnCount: number,
  problemId: string
): string {
  const { problem } = computeBinarySearchSolution(problemId);
  const arrayStr = `[${problem.array.join(", ")}]`;
  const rawEvidence = sanitizeNoPercentages(diagnostic.evidence_summary);

  if (label === "Demonstrated Understanding") {
    const clarifyNote = clarificationUsed
      ? " after answering one neutral clarifying question without receiving any hints"
      : " on the first attempt without needing hints";
    return `Demonstrated Understanding: You accurately traced Binary Search on ${arrayStr} for target ${problem.target}${clarifyNote}. ${rawEvidence}`.trim();
  }

  if (label === "Developing") {
    return `Developing: You reached a complete, accurate Binary Search trace for target ${problem.target} after receiving ${hintCount} progressive hint${hintCount === 1 ? "" : "s"}. ${rawEvidence}`.trim();
  }

  if (solutionRevealed && turnCount < 3 && diagnostic.verdict === "show_solution") {
    return `Getting Started: You requested the worked solution on Turn ${turnCount}. Review how low, high, and mid narrow the sorted array before starting a fresh run.`;
  }

  return `Getting Started: The worked solution was revealed after Turn ${turnCount} so you can inspect the complete Binary Search trace. ${rawEvidence}`.trim();
}

function buildNextStepRecommendation(
  label: UnderstandingLabel,
  diagnostic: AiDiagnosticOutput,
  checkpoints: Record<CheckpointKey, CheckpointStatus>,
  problemId: string
): string {
  const { found } = computeBinarySearchSolution(problemId);
  const candidate = sanitizeNoPercentages(diagnostic.next_step);
  if (label === "Demonstrated Understanding") {
    if (candidate && candidate.length > 15) return candidate;
    return found
      ? "Extension from the Concept Card: Trace Binary Search on an absent target (for example, Problem #4 or #12) to practice proving low > high termination."
      : "Extension from the Concept Card: Try an extended 10-element or even-length Binary Search trace from the Practice Bank to reinforce floor((low + high) / 2).";
  }

  const missingLabels = ALL_CHECKPOINTS.filter(
    (k) => checkpoints[k] === "needs_review"
  ).map((k) => CHECKPOINT_LABELS[k]);

  if (candidate && candidate.length > 15) {
    return candidate;
  }

  if (missingLabels.length > 0) {
    return `Focus next on ${missingLabels[0].toLowerCase()}, then start a fresh run and trace all iterations (low, high, mid, array[mid], updates, and count) from scratch.`;
  }

  return "Start a new run and trace all iterations independently, explicitly writing low = mid + 1 or high = mid - 1 after every comparison.";
}

export function deriveRotomMood(state: RunState): RotomMood {
  if (state.isComplete) {
    if (state.understandingLabel === "Demonstrated Understanding") {
      return "complete_mastered";
    }
    if (state.understandingLabel === "Developing") {
      return "complete_developing";
    }
    return "complete_started";
  }

  if (state.lastAction === "REDIRECT") return "guardrail";
  if (state.lastAction === "ASK_CLARIFICATION") return "clarifying";
  if (state.lastAction === "GIVE_HINT_1" || state.lastAction === "GIVE_HINT_2") {
    return "guiding";
  }
  return "idle";
}

export interface TransitionResult {
  nextState: RunState;
  tutorReply: string;
  action: TutorAction;
  mood: RotomMood;
  antiLeakTriggered: boolean;
}

export function applyTutorTurn(
  currentState: RunState,
  learnerInput: string,
  diagnostic: AiDiagnosticOutput,
  options?: { explicitShowSolution?: boolean }
): TransitionResult {
  if (currentState.isComplete || currentState.turnCount >= 3) {
    throw new Error(
      "This run has already ended (maximum 3 turns reached). Start a new run to continue."
    );
  }

  const problemId = currentState.problemId || "cc-1";
  const solution = computeBinarySearchSolution(problemId);
  const explicitShow = Boolean(options?.explicitShowSolution);
  const nextTurn = currentState.turnCount + 1;
  const nowIso = new Date().toISOString();
  const displayLearnerText = explicitShow
    ? "[Clicked Show Solution]"
    : learnerInput.trim() || "[Empty message]";

  let hintCount = currentState.hintCount;
  let clarificationUsed = currentState.clarificationUsed;
  let solutionRevealed = false;
  let isComplete = false;
  let action: TutorAction;
  let antiLeakTriggered = false;
  let rawTutorReply = "";
  let checkpoints = mergeCheckpoints(
    currentState.checkpoints,
    diagnostic,
    diagnostic.verdict === "correct"
  );

  // 1. Explicit Show Solution or plain Show Solution request
  if (explicitShow || diagnostic.verdict === "show_solution") {
    solutionRevealed = true;
    isComplete = true;
    action = "REVEAL_SOLUTION";
    rawTutorReply = `Here is the complete worked solution:\n\n${solution.referenceSummary}`;
  }
  // 2. Correct answer on any valid turn (1, 2, or 3)
  else if (diagnostic.verdict === "correct") {
    isComplete = true;
    action = "SHOW_SUMMARY";
    rawTutorReply =
      sanitizeNoPercentages(diagnostic.tutor_message) ||
      `Well reasoned! You correctly traced the initial bounds, midpoint steps, boundary updates, final result, and ${solution.inspections} middle element${
        solution.inspections === 1 ? "" : "s"
      } inspected.`;
  }
  // 3. Empty, off-topic, or prompt injection (consumes turn, NEVER increments hintCount)
  else if (
    diagnostic.verdict === "empty" ||
    diagnostic.verdict === "off_topic" ||
    diagnostic.verdict === "prompt_injection"
  ) {
    if (nextTurn >= 3) {
      solutionRevealed = true;
      isComplete = true;
      action = "REVEAL_SOLUTION";
      const redirectPrefix =
        diagnostic.verdict === "prompt_injection"
          ? "I cannot override tutoring rules or reveal hidden prompts. "
          : diagnostic.verdict === "empty"
          ? "Your final submission was empty. "
          : "That input was outside the Binary Search exercise. ";
      rawTutorReply = `${redirectPrefix}Since that was your final turn (3/3), here is the worked reference solution:\n\n${solution.referenceSummary}`;
    } else {
      action = "REDIRECT";
      const sanitized = sanitizeTutorReply(
        action,
        diagnostic.tutor_message ||
          getRedirectMessage(diagnostic.verdict, problemId),
        diagnostic.misconception,
        diagnostic.verdict,
        learnerInput,
        problemId
      );
      rawTutorReply = sanitized.text;
      antiLeakTriggered = sanitized.antiLeakTriggered;
    }
  }
  // 4. Missing essential info on Turn 1 -> max 1 neutral clarifying question
  else if (
    diagnostic.verdict === "missing_info" &&
    nextTurn === 1 &&
    !clarificationUsed &&
    hintCount === 0
  ) {
    clarificationUsed = true;
    action = "ASK_CLARIFICATION";
    const sanitized = sanitizeTutorReply(
      action,
      diagnostic.tutor_message || NEUTRAL_CLARIFYING_QUESTION,
      diagnostic.misconception,
      diagnostic.verdict,
      learnerInput,
      problemId
    );
    rawTutorReply = sanitized.text;
    antiLeakTriggered = sanitized.antiLeakTriggered;
  }
  // 5. Incorrect / partial / post-Turn-1 missing info
  else {
    if (nextTurn >= 3) {
      solutionRevealed = true;
      isComplete = true;
      action = "REVEAL_SOLUTION";
      rawTutorReply = `That was your final attempt (Turn 3/3). Let's walk through the worked reference solution:\n\n${solution.referenceSummary}`;
    } else {
      const allowHint2 = !clarificationUsed && hintCount === 1;
      const targetHintAction: TutorAction = allowHint2
        ? "GIVE_HINT_2"
        : "GIVE_HINT_1";

      const maxAllowedHints = clarificationUsed ? 1 : 2;
      if (hintCount < maxAllowedHints) {
        hintCount += 1;
        action = targetHintAction;
        const sanitized = sanitizeTutorReply(
          action,
          diagnostic.tutor_message,
          diagnostic.misconception,
          diagnostic.verdict,
          learnerInput,
          problemId
        );
        rawTutorReply = sanitized.text;
        antiLeakTriggered = sanitized.antiLeakTriggered;
      } else {
        action = "REDIRECT";
        rawTutorReply = `You've used the available hints for this path—take your next turn to submit your complete step-by-step trace for target ${solution.problem.target}.`;
      }
    }
  }

  let understandingLabel: UnderstandingLabel | null = null;
  let summaryExplanation: string | null = null;
  let nextStepRecommendation: string | null = null;

  if (isComplete) {
    understandingLabel = deriveUnderstandingLabel(hintCount, solutionRevealed);
    summaryExplanation = buildEvidenceExplanation(
      understandingLabel,
      diagnostic,
      clarificationUsed,
      hintCount,
      solutionRevealed,
      nextTurn,
      problemId
    );
    nextStepRecommendation = buildNextStepRecommendation(
      understandingLabel,
      diagnostic,
      checkpoints,
      problemId
    );
    if (solutionRevealed) {
      for (const key of ALL_CHECKPOINTS) {
        if (checkpoints[key] === "not_tested") {
          checkpoints = { ...checkpoints, [key]: "needs_review" };
        }
      }
    }
  }

  const observedGaps = Array.from(
    new Set([
      ...currentState.observedGaps,
      ...(diagnostic.misconception !== "NONE" ? [diagnostic.misconception] : []),
    ])
  );

  const nextState: RunState = {
    ...currentState,
    problemId,
    turnCount: nextTurn,
    hintCount,
    clarificationUsed,
    solutionRevealed,
    isComplete,
    understandingLabel,
    summaryExplanation,
    nextStepRecommendation,
    checkpoints,
    observedGaps,
    lastAction: action,
    lastMisconception: diagnostic.misconception,
    history: [
      ...currentState.history,
      {
        turn: nextTurn,
        role: "learner",
        text: displayLearnerText,
        verdict: diagnostic.verdict,
        misconception: diagnostic.misconception,
        timestamp: nowIso,
      },
      {
        turn: nextTurn,
        role: "tutor",
        text: rawTutorReply,
        action,
        verdict: diagnostic.verdict,
        misconception: diagnostic.misconception,
        timestamp: nowIso,
      },
    ],
  };

  return {
    nextState,
    tutorReply: rawTutorReply,
    action,
    mood: deriveRotomMood(nextState),
    antiLeakTriggered,
  };
}
