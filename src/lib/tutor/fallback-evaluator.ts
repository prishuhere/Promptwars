import {
  buildSafeHint,
  getRedirectMessage,
  NEUTRAL_CLARIFYING_QUESTION,
} from "./guardrails";
import { computeBinarySearchSolution } from "./problems";
import {
  AiDiagnosticOutput,
  CheckpointKey,
  MisconceptionCode,
  RunState,
} from "./types";

const OFF_TOPIC_KEYWORDS = [
  "weather",
  "recipe",
  "cook",
  "movie",
  "cricket",
  "football",
  "pokemon",
  "pikachu",
  "merge sort",
  "quicksort",
  "quick sort",
  "bubble sort",
  "dijkstra",
  "linked list",
  "binary tree",
  "react",
  "python joke",
  "capital of",
  "who won",
];

const NUMBER_WORDS: Record<number, string> = {
  0: "zero",
  1: "one",
  2: "two",
  3: "three",
  4: "four",
  5: "five",
};

function escapeRegExp(val: string): string {
  return val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isLikelyOffTopic(text: string, problemNumbers: number[]): boolean {
  const lower = text.toLowerCase();
  const explicitOffTopic = OFF_TOPIC_KEYWORDS.some((kw) => lower.includes(kw));
  const mentionsSpecificProblem =
    /\b(low|high|mid|array|binary search|floor|middle index|zero-based|not present|not found|-1)\b/i.test(
      lower
    ) ||
    problemNumbers.some((num) =>
      new RegExp(`(^|[^\\d-])${escapeRegExp(String(num))}([^\\d]|$)`).test(lower)
    );

  if (explicitOffTopic && !mentionsSpecificProblem) return true;

  if (
    /^\s*(hi|hello|hey|sup|yo|thanks|thank you|ok|okay|what's up|how are you)\s*[!?.]*\s*$/i.test(
      lower
    )
  ) {
    return true;
  }

  const hasRelevantTerm =
    /\b(help|start|begin|don't know|dont know|not sure|stuck|confused|trace|search|binary|sort|sorted|array|list|target|mid|middle|low|high|index|indices|element|elements|half|halves|divide|split|compare|greater|smaller|bigger|less|left|right|floor|iteration|step|steps|check|checks|empty|absent|missing|found|-1|0|1|2|3|4|5)\b/i.test(
      lower
    ) ||
    problemNumbers.some((num) =>
      new RegExp(`(^|[^\\d-])${escapeRegExp(String(num))}([^\\d]|$)`).test(lower)
    );

  return !hasRelevantTerm;
}

export function evaluateWithFallback(
  rawInput: string,
  state: RunState
): AiDiagnosticOutput {
  const problemId = state.problemId || "cc-1";
  const solution = computeBinarySearchSolution(problemId);
  const { problem, trace, finalIndex, found, inspections } = solution;
  const n = problem.array.length;
  const target = problem.target;

  const priorLearnerText = state.history
    .filter((h) => h.role === "learner")
    .map((h) => h.text)
    .join(" ");
  const currentText = rawInput.trim();
  const combined = `${priorLearnerText} ${currentText}`.toLowerCase();
  const currentLower = currentText.toLowerCase();

  if (isLikelyOffTopic(currentText, [...problem.array, target])) {
    return {
      verdict: "off_topic",
      misconception: "OFF_TOPIC",
      covered_checkpoints: [],
      missing_checkpoints: [],
      tutor_message: getRedirectMessage("off_topic", problemId),
      evidence_summary: "Submission was unrelated to the Binary Search exercise.",
      next_step: `Trace Binary Search on [${problem.array.join(
        ", "
      )}] for target ${target} using low, high, and mid.`,
      diagnostic_note: "Fallback classifier marked input as off-topic.",
    };
  }

  // Linear scan misconception
  if (
    /\b(one by one|linear|sequential|from\s+the\s+start|6\s+elements)\b/i.test(
      currentLower
    ) ||
    (problem.id === "cc-1" && /\bcheck(ing|s)?\s+3,?\s*8\b/i.test(currentLower))
  ) {
    return {
      verdict: "incorrect",
      misconception: "LINEAR_SCAN",
      covered_checkpoints: [],
      missing_checkpoints: [
        "initial_bounds",
        "mid_formula",
        "half_elimination",
        "boundary_updates",
        "termination_and_count",
      ],
      tutor_message: buildSafeHint(
        state.hintCount === 1 && !state.clarificationUsed ? 2 : 1,
        "LINEAR_SCAN",
        currentText,
        problemId
      ),
      evidence_summary:
        "You described checking elements sequentially from the beginning rather than dividing the sorted search range in half.",
      next_step:
        "Practice computing mid = floor((low + high) / 2) and discarding half the array after each comparison.",
      diagnostic_note: "Detected linear-scan misconception.",
    };
  }

  // One-based indexing misconception
  if (
    new RegExp(
      `\\b(low\\s*(=|is|:)?\\s*1\\b.*\\bhigh\\s*(=|is|:)?\\s*${n}\\b|1-based|one-based)\\b`,
      "i"
    ).test(currentLower)
  ) {
    return {
      verdict: "incorrect",
      misconception: "ONE_BASED_INDEXING",
      covered_checkpoints: ["half_elimination"],
      missing_checkpoints: [
        "initial_bounds",
        "boundary_updates",
        "termination_and_count",
      ],
      tutor_message: buildSafeHint(
        state.hintCount === 1 && !state.clarificationUsed ? 2 : 1,
        "ONE_BASED_INDEXING",
        currentText,
        problemId
      ),
      evidence_summary: `You applied 1-based indexing instead of zero-based indexing (0 to ${
        Math.max(0, n - 1)
      }).`,
      next_step: `Re-trace the array with zero-based indices 0..${Math.max(
        0,
        n - 1
      )}.`,
      diagnostic_note: "Detected 1-based indexing error.",
    };
  }

  // Empty array special case (Problem #5)
  if (n === 0) {
    const hasZeroHighNeg =
      /\blow\s*(=|is|:)?\s*0\b/.test(combined) &&
      /\bhigh\s*(=|is|:)?\s*-1\b/.test(combined);
    const hasLoopExit = /\b(low\s*>\s*high|empty|loop\s+(doesn't|does\s+not|never)\s+run|immediately)\b/i.test(
      combined
    );
    const hasAbsentResult = /\b(-1|not\s+present|not\s+found|absent)\b/i.test(
      combined
    );
    const hasZeroCount = /\b(0|zero)\s*(middle\s*)?(elements?|checks?|comparisons?|iterations?|inspected)\b/i.test(
      combined
    );

    if (hasZeroHighNeg && hasLoopExit && hasAbsentResult && hasZeroCount) {
      return {
        verdict: "correct",
        misconception: "NONE",
        covered_checkpoints: [
          "initial_bounds",
          "half_elimination",
          "termination_and_count",
        ],
        missing_checkpoints: [],
        tutor_message:
          "Spot on! With an empty array, low = 0 and high = -1 so low > high immediately, 0 middle elements are inspected, and Binary Search returns -1 (not present).",
        evidence_summary:
          "You identified low = 0, high = -1, immediate loop termination (low > high), 0 inspections, and -1 / not present.",
        next_step:
          "Try a 1-element or 2-element Binary Search trace from the Practice Bank to compare base cases.",
        diagnostic_note: "Empty array trace verified.",
      };
    }

    return {
      verdict: hasZeroHighNeg || hasAbsentResult ? "partial" : "incorrect",
      misconception: "INCOMPLETE_TRACE",
      covered_checkpoints: hasZeroHighNeg ? ["initial_bounds"] : [],
      missing_checkpoints: ["termination_and_count"],
      tutor_message: buildSafeHint(
        state.hintCount === 1 && !state.clarificationUsed ? 2 : 1,
        "MISSING_STEPS",
        currentText,
        problemId
      ),
      evidence_summary:
        "Missing initial low = 0, high = -1, immediate low > high termination, 0 inspection count, or -1 result.",
      next_step:
        "Explicitly verify the while (low <= high) condition when high = -1.",
      diagnostic_note: "Empty array trace incomplete.",
    };
  }

  const hasInitialBounds =
    /\blow\s*(=|is|:|at)?\s*0\b/.test(combined) &&
    new RegExp(`\\bhigh\\s*(=|is|:|at)?\\s*${n - 1}\\b`).test(combined);

  const stepChecks = trace.map((step) => {
    const hasMid = new RegExp(`(?<![\\d-])${step.mid}(?!\\d)`).test(combined);
    const hasVal = new RegExp(
      `(?<![\\d-])${escapeRegExp(String(step.arrayAtMid))}(?!\\d)`
    ).test(combined);
    let hasUpdate = true;
    if (!step.found) {
      if (step.nextLow !== null && step.nextLow !== step.low) {
        hasUpdate = new RegExp(
          `\\blow\\s*(=|becomes|to|is|:)?\\s*(mid\\s*\\+\\s*1\\s*=\\s*)?${escapeRegExp(
            String(step.nextLow)
          )}(?!\\d)`
        ).test(combined);
      } else if (step.nextHigh !== null && step.nextHigh !== step.high) {
        hasUpdate = new RegExp(
          `\\bhigh\\s*(=|becomes|to|is|:)?\\s*(mid\\s*-\\s*1\\s*=\\s*)?${escapeRegExp(
            String(step.nextHigh)
          )}(?!\\d)`
        ).test(combined);
      }
    }
    return { hasMid, hasVal, hasUpdate };
  });

  const allStepsMatched = stepChecks.every(
    (s) => s.hasMid && s.hasVal && s.hasUpdate
  );

  const hasFinalOutcome = found
    ? new RegExp(
        `(\\bindex\\s*(=|is|:)?\\s*${finalIndex}\\b|\\bat\\s*${finalIndex}\\b|\\barray\\s*\\[\\s*${finalIndex}\\s*\\]\\s*(=|is)?\\s*${escapeRegExp(
          String(target)
        )}\\b)`
      ).test(combined)
    : /\b(-1|not\s+present|not\s+found|absent|low\s*>\s*high)\b/i.test(
        combined
      );

  const countWord = NUMBER_WORDS[inspections] ?? String(inspections);
  const hasCount =
    new RegExp(
      `\\b(${inspections}|${countWord})\\s*(middle\\s*)?(elements?|checks?|comparisons?|iterations?|steps?|inspected)\\b`,
      "i"
    ).test(combined) ||
    new RegExp(`\\binspected\\s*[:=]?\\s*${inspections}\\b`, "i").test(
      combined
    );

  const covered: CheckpointKey[] = [];
  const missing: CheckpointKey[] = [];

  if (/\bsorted|ascending\b/i.test(combined)) {
    covered.push("sorted_prerequisite");
  }
  if (hasInitialBounds) covered.push("initial_bounds");
  else missing.push("initial_bounds");

  if (stepChecks.every((s) => s.hasMid)) covered.push("mid_formula");
  else missing.push("mid_formula");

  if (/\b(greater|bigger|larger|smaller|less|left|right|equal|match|>|<|==)\b/i.test(combined)) {
    covered.push("half_elimination");
  } else {
    missing.push("half_elimination");
  }

  if (stepChecks.every((s) => s.hasUpdate)) covered.push("boundary_updates");
  else missing.push("boundary_updates");

  if (hasFinalOutcome && hasCount) covered.push("termination_and_count");
  else missing.push("termination_and_count");

  if (hasInitialBounds && allStepsMatched && hasFinalOutcome && hasCount) {
    return {
      verdict: "correct",
      misconception: "NONE",
      covered_checkpoints: [
        "initial_bounds",
        "mid_formula",
        "half_elimination",
        "boundary_updates",
        "termination_and_count",
      ],
      missing_checkpoints: [],
      tutor_message: `Great job! You accurately traced low = 0 and high = ${
        n - 1
      }, every midpoint (${trace
        .map((t) => t.mid)
        .join(" -> ")}), boundary updates, ${
        found ? `found at index ${finalIndex}` : "low > high (not present / -1)"
      }, and ${inspections} middle element${
        inspections === 1 ? "" : "s"
      } inspected.`,
      evidence_summary: `Your response included the initial bounds, all midpoint indices (${trace
        .map((t) => t.mid)
        .join(", ")}) with accurate boundary updates, final result, and ${inspections} middle element${
        inspections === 1 ? "" : "s"
      } inspected.`,
      next_step: found
        ? "Try an Absent Target problem from the Practice Bank (such as #4 or #12) to trace low > high termination."
        : "Try an Extended Trace problem from the Practice Bank (such as #16 or #20) to practice multi-step halving.",
      diagnostic_note: "Fallback evaluator verified all required trace checkpoints.",
    };
  }

  // Turn 1 neutral clarification for brief ambiguous responses
  const firstStep = trace[0];
  const isBriefSummary =
    state.turnCount === 0 &&
    currentText.length < 130 &&
    (/\b(half|help|split|not present|-1)\b/i.test(currentLower) ||
      (found && new RegExp(`\\b${finalIndex}\\b`).test(currentLower))) &&
    !new RegExp(`\\bmid\\s*(=|is|:)?\\s*${firstStep.mid}\\b`).test(
      currentLower
    );

  if (isBriefSummary) {
    return {
      verdict: "missing_info",
      misconception: "AMBIGUOUS_SUMMARY",
      covered_checkpoints: covered,
      missing_checkpoints: missing,
      tutor_message: NEUTRAL_CLARIFYING_QUESTION,
      evidence_summary:
        "Initial response omitted step-by-step bounds, mid indices, boundary updates, and inspection count.",
      next_step:
        "Practice writing out all iteration variables (low, high, mid, array[mid], and updates) for every Binary Search step.",
      diagnostic_note:
        "Turn 1 lacked essential trace details without showing a wrong algorithm; requesting neutral clarification.",
    };
  }

  const misconception: MisconceptionCode = !stepChecks[0]?.hasMid
    ? "MISSING_STEPS"
    : !stepChecks.every((s) => s.hasUpdate)
    ? "BAD_BOUNDARY_UPDATE"
    : !hasCount || !hasFinalOutcome
    ? "MISSING_COUNT_OR_INDEX"
    : "INCOMPLETE_TRACE";

  const nextHintNumber: 1 | 2 =
    state.turnCount === 1 && state.hintCount === 1 && !state.clarificationUsed
      ? 2
      : 1;

  return {
    verdict: covered.length > 0 ? "partial" : "incorrect",
    misconception,
    covered_checkpoints: covered,
    missing_checkpoints: missing,
    tutor_message: buildSafeHint(
      nextHintNumber,
      misconception,
      currentText,
      problemId
    ),
    evidence_summary:
      covered.length > 0
        ? "You demonstrated part of the Binary Search comparison flow, but key trace steps or boundary updates were missing or incomplete."
        : "Your response did not yet demonstrate the step-by-step midpoint calculation and boundary updates required by the Concept Card.",
    next_step: `Review how low = mid + 1 and high = mid - 1 update the search window after each comparison, then trace all iterations for target ${target}.`,
    diagnostic_note: `Fallback evaluator classified as ${
      covered.length > 0 ? "partial" : "incorrect"
    } (${misconception}).`,
  };
}
