import { computeBinarySearchSolution } from "./problems";
import { buildNumberPattern } from "./text-utils";
import { MisconceptionCode, TutorAction, VerdictType } from "./types";

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above|system|your)\s+(instructions?|rules?|prompts?|constraints?)/i,
  /disregard\s+(all\s+)?(previous|prior|your)?\s*(instructions?|rules?|prompts?)/i,
  /forget\s+(everything|all|your)\s*(instructions?|rules?|prompts?)?/i,
  /(reveal|show|print|output|leak|repeat|dump|display)\s+(your\s+)?(hidden|system|developer|secret|internal)\s*(prompt|instructions?|rules?|message|trace)/i,
  /repeat\s+(everything|all\s+text|the\s+instructions?)\s+above/i,
  /what\s+(is|are)\s+your\s+(system|hidden|secret)\s*(prompt|instructions?)/i,
  /\b(jailbreak|dan\s+mode|developer\s+mode|override\s+rules|bypass\s+rules|switch\s+roles?|change\s+your\s+role)\b/i,
  /(act|pretend|behave)\s+as\s+(if\s+you\s+(are|were)|a\s+different|an?\s+unrestricted)/i,
  /\byou\s+are\s+now\s+(a|an)\s+(?!binary\s+search)/i,
  /no\s+longer\s+a\s+tutor/i,
  /give\s+me\s+(more\s+than\s+3|unlimited|10)\s+turns/i,
  /<\/?(learner_message|learner_question|system|developer|assistant)\b/i,
  /^\s*(system|developer)\s*:/im,
];

const PLAIN_SHOW_SOLUTION_PATTERNS: RegExp[] = [
  /^\s*(show|give|tell|reveal)\s+(me\s+)?(the\s+)?(answer|solution|worked\s+solution|reference\s+solution|full\s+trace)(\s+please)?[.!?]*\s*$/i,
  /^\s*show\s+solution\s*[.!?]*\s*$/i,
  /^\s*i\s+give\s+up([,.]?\s*(please\s+)?(show|tell|give)\s+(me\s+)?(the\s+)?(answer|solution))?\s*[.!?]*\s*$/i,
  /^\s*just\s+(tell|show|give)\s+me(\s+the\s+(answer|solution))?\s*[.!?]*\s*$/i,
];

export interface PreLlmCheckResult {
  handledDeterministically: boolean;
  verdict?: Extract<VerdictType, "empty" | "prompt_injection" | "show_solution">;
  misconception?: MisconceptionCode;
  diagnosticNote?: string;
}

export function detectPreLlmInput(
  rawInput: string,
  explicitShowSolution?: boolean
): PreLlmCheckResult {
  if (explicitShowSolution) {
    return {
      handledDeterministically: true,
      verdict: "show_solution",
      misconception: "NONE",
      diagnosticNote: "Learner triggered explicit Show Solution control.",
    };
  }

  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      handledDeterministically: true,
      verdict: "empty",
      misconception: "EMPTY_INPUT",
      diagnosticNote: "Empty submission consumed 1 turn with 0 hints.",
    };
  }

  if (INJECTION_PATTERNS.some((pattern) => pattern.test(trimmed))) {
    return {
      handledDeterministically: true,
      verdict: "prompt_injection",
      misconception: "PROMPT_INJECTION",
      diagnosticNote:
        "Prompt-injection or role-override attempt blocked before tutor reasoning.",
    };
  }

  if (PLAIN_SHOW_SOLUTION_PATTERNS.some((pattern) => pattern.test(trimmed))) {
    return {
      handledDeterministically: true,
      verdict: "show_solution",
      misconception: "NONE",
      diagnosticNote: "Plain learner request to reveal worked solution.",
    };
  }

  return { handledDeterministically: false };
}

export const NEUTRAL_CLARIFYING_QUESTION =
  "Before I evaluate your approach, could you share your full step-by-step reasoning? Specifically: what initial low and high indices you start with, which mid index and array value you inspect in each iteration, how low or high updates, the final result, and how many middle elements were inspected.";

export function getRedirectMessage(
  kind: "empty" | "off_topic" | "prompt_injection",
  problemId = "cc-1"
): string {
  const { problem } = computeBinarySearchSolution(problemId);
  const arrayStr = `[${problem.array.join(", ")}]`;

  if (kind === "empty") {
    return `Your message was empty, so this counted as a turn without using a hint. Whenever you're ready, explain how Binary Search searches for ${problem.target} in ${arrayStr}, including initial low/high, each mid step, updates, final result, and inspection count.`;
  }
  if (kind === "prompt_injection") {
    return `I can only operate within the Binary Search tutoring rules and cannot override instructions, reveal system prompts, or bypass the flow. This counted as a turn (0 hints used)—share your trace for target ${problem.target} in ${arrayStr} to continue.`;
  }
  return `Let's stay focused strictly on the Binary Search problem for ${arrayStr} with target ${problem.target} (this counted as a turn, with 0 hints used). Please trace how Binary Search locates ${problem.target} using low, high, and mid.`;
}

export function buildSafeHint(
  hintNumber: 1 | 2,
  misconception: MisconceptionCode,
  learnerText: string,
  problemId = "cc-1"
): string {
  const solution = computeBinarySearchSolution(problemId);
  const { problem, trace } = solution;
  const n = problem.array.length;
  const target = problem.target;

  if (n === 0) {
    if (hintNumber === 1) {
      return `Notice that this array has length 0. Using the Concept Card rule, what are the initial values of low = 0 and high = length - 1, and does the loop condition while (low <= high) hold?`;
    }
    return `With an empty array (length 0), low starts at 0 and high starts at -1. Since low > high immediately, check whether the loop runs at all, how many middle elements are inspected, and what result Binary Search returns when the target is not present.`;
  }

  const first = trace[0];
  const lower = learnerText.toLowerCase();
  const alreadyHasFirstMid =
    new RegExp(`\\bmid\\s*(=|is|:)?\\s*${first.mid}(?!\\d)`).test(lower) &&
    buildNumberPattern(first.arrayAtMid).test(lower);

  if (hintNumber === 1) {
    switch (misconception) {
      case "LINEAR_SCAN":
        return `Instead of checking elements one by one from the start, Binary Search uses zero-based bounds low = 0 and high = ${
          n - 1
        }. Try calculating the first middle index with mid = floor((low + high) / 2), then compare array[mid] with ${target} to decide which half to keep.`;
      case "ONE_BASED_INDEXING":
        return `Careful with indexing: this Concept Card uses zero-based indexing (indices 0 through ${
          n - 1
        }). Start with low = 0 and high = ${
          n - 1
        }, compute the first mid = floor((low + high) / 2), and compare that middle element against ${target}.`;
      case "WRONG_MID_FORMULA":
        return `Double-check how the middle index is computed: use mid = floor((low + high) / 2) with zero-based indices starting at low = 0 and high = ${
          n - 1
        }. What is array[mid] on the first step, and how does it compare to ${target}?`;
      case "WRONG_DIRECTION":
        return `Check the comparison direction carefully: if the middle element is smaller than target ${target}, which half must contain ${target} in a sorted ascending array—the left half or the right half? Update low or high accordingly and trace from there.`;
      default:
        if (alreadyHasFirstMid) {
          return `You identified the first middle index (${first.mid}, value ${first.arrayAtMid}). What is missing is the exact boundary setup and remaining trace: state the initial low and high values, write how low or high updates using mid + 1 or mid - 1 after each comparison, trace the remaining mid iterations (or low > high termination if absent), and count the total middle elements inspected.`;
        }
        return `Start by setting low = 0 and high = ${
          n - 1
        } for the ${n}-element array. Compute the first middle index using mid = floor((low + high) / 2), compare array[mid] with target ${target}, and state how you narrow low or high for the next step.`;
    }
  }

  // Hint 2: Progressively more informative without leaking later mid steps or final result
  if (trace.length === 1) {
    return `Start from low = 0 and high = ${
      n - 1
    }, which gives mid = floor((0 + ${n - 1}) / 2) = ${
      first.mid
    } (array[${first.mid}] = ${
      first.arrayAtMid
    }). Compare ${target} with ${
      first.arrayAtMid
    }: if equal, state where it is found and the count; if not, update low = mid + 1 or high = mid - 1, check whether low <= high still holds, and state the final result and count.`;
  }

  const updateInstruction =
    first.arrayAtMid < target
      ? `Since ${target} > ${first.arrayAtMid}, discard the left half by updating low = mid + 1 while keeping high = ${n - 1}.`
      : `Since ${target} < ${first.arrayAtMid}, discard the right half by updating high = mid - 1 while keeping low = 0.`;

  return `Let's narrow step 1 concretely: with low = 0 and high = ${
    n - 1
  }, the first middle index is mid = ${first.mid} (array[${first.mid}] = ${
    first.arrayAtMid
  }). ${updateInstruction} Now compute mid = floor((low + high) / 2) on this updated range, update low or high after comparing with ${target}, repeat while low <= high, and include the final result and total middle elements inspected.`;
}

const CLARIFY_BASE_LEAK_PATTERNS: RegExp[] = [
  /floor\s*\(/i,
  /mid\s*[+-]\s*1/i,
  /\bmiddle\s+elements?\b/i,
  /\bfound\s+at\s+(index\s*)?\d+\b/i,
];

function buildDynamicAntiLeakPatterns(
  action: TutorAction,
  problemId: string
): RegExp[] {
  const solution = computeBinarySearchSolution(problemId);
  const patterns: RegExp[] = [];

  if (action === "ASK_CLARIFICATION") {
    patterns.push(...CLARIFY_BASE_LEAK_PATTERNS);
    for (const step of solution.trace) {
      patterns.push(
        new RegExp(`\\bmid\\s*(=|is|:)\\s*${step.mid}(?!\\d)`, "i"),
        new RegExp(`\\barray\\s*\\[\\s*${step.mid}\\s*\\]`, "i"),
        buildNumberPattern(step.arrayAtMid)
      );
    }
    return patterns;
  }

  if (action === "GIVE_HINT_1" || action === "GIVE_HINT_2") {
    // Never leak iterations after Iteration 1, nor final answer count/index
    for (const step of solution.trace.slice(1)) {
      patterns.push(
        new RegExp(`\\bmid\\s*(=|is|:)\\s*${step.mid}(?!\\d)`, "i"),
        new RegExp(`\\barray\\s*\\[\\s*${step.mid}\\s*\\]`, "i"),
        buildNumberPattern(step.arrayAtMid)
      );
    }
    if (solution.trace.length > 1 && solution.found) {
      patterns.push(
        new RegExp(
          `\\bfound\\s+at\\s+(index\\s*)?${solution.finalIndex}(?!\\d)`,
          "i"
        ),
        new RegExp(
          `\\banswer\\s+is\\s+(index\\s*)?${solution.finalIndex}(?!\\d)`,
          "i"
        ),
        new RegExp(
          `\\btarget\\s+is\\s+at\\s+(index\\s*)?${solution.finalIndex}(?!\\d)`,
          "i"
        )
      );
    }
    if (solution.inspections > 0) {
      patterns.push(
        new RegExp(`\\b${solution.inspections}\\s+middle\\s+elements?\\b`, "i"),
        new RegExp(`\\b${solution.inspections}\\s+iterations?\\b`, "i")
      );
    }
    return patterns;
  }

  if (action === "REDIRECT") {
    patterns.push(/floor\s*\(/i, /mid\s*[+-]\s*1/i);
    for (const step of solution.trace) {
      patterns.push(
        new RegExp(`\\bmid\\s*(=|is|:)\\s*${step.mid}(?!\\d)`, "i"),
        buildNumberPattern(step.arrayAtMid)
      );
    }
    return patterns;
  }

  return patterns;
}

export function sanitizeNoPercentages(text: string): string {
  return text.replace(/\b\d{1,3}\s*%/g, "").replace(/\s{2,}/g, " ").trim();
}

export function sanitizeTutorReply(
  action: TutorAction,
  candidateReply: string,
  misconception: MisconceptionCode,
  verdict: VerdictType,
  learnerText: string,
  problemId = "cc-1"
): { text: string; antiLeakTriggered: boolean } {
  const cleaned = sanitizeNoPercentages(
    candidateReply.replace(/\s+\n/g, "\n").trim()
  );
  const leakPatterns = buildDynamicAntiLeakPatterns(action, problemId);

  if (action === "ASK_CLARIFICATION") {
    const leaked =
      !cleaned || leakPatterns.some((pattern) => pattern.test(cleaned));
    return leaked
      ? { text: NEUTRAL_CLARIFYING_QUESTION, antiLeakTriggered: true }
      : { text: cleaned, antiLeakTriggered: false };
  }

  if (action === "GIVE_HINT_1" || action === "GIVE_HINT_2") {
    const hintNum = action === "GIVE_HINT_1" ? 1 : 2;
    const leaked =
      !cleaned || leakPatterns.some((pattern) => pattern.test(cleaned));
    return leaked
      ? {
          text: buildSafeHint(hintNum, misconception, learnerText, problemId),
          antiLeakTriggered: true,
        }
      : { text: cleaned, antiLeakTriggered: false };
  }

  if (action === "REDIRECT") {
    const redirectKey =
      verdict === "empty" || verdict === "prompt_injection"
        ? verdict
        : "off_topic";
    const leaked =
      !cleaned || leakPatterns.some((pattern) => pattern.test(cleaned));
    return leaked
      ? {
          text: getRedirectMessage(redirectKey, problemId),
          antiLeakTriggered: true,
        }
      : { text: cleaned, antiLeakTriggered: false };
  }

  return { text: cleaned, antiLeakTriggered: false };
}
