import { ThinkingLevel, Type } from "@google/genai";
import { z } from "zod";
import { CONCEPT_CARD } from "./concept-card";
import {
  getCandidateGeminiModels,
  getGeminiClient,
  isGeminiConfigured,
} from "./gemini-client";

export type ConceptTopicId =
  | "sorted-intuition"
  | "bounds-and-mid"
  | "half-elimination"
  | "termination"
  | "efficiency";

export type LessonStyle = "simple" | "deep" | "analogy";

export interface ConceptTopic {
  id: ConceptTopicId;
  stepNumber: number;
  shortTitle: string;
  title: string;
  simpleSummary: string;
  inDepthPoints: string[];
  formulaOrInvariant: string;
  watchOut: string;
}

export interface LandingExampleScenario {
  id: string;
  label: string;
  tag: string;
  array: readonly number[];
  target: number;
  whyThisExample: string;
}

/**
 * Fresh illustrative examples strictly separate from the PromptWars PDF
 * practice problem ([3, 8, 12, 17, 23, 31, 38, 42, 56], target 31) and
 * all PDF coding test cases.
 */
export const LANDING_EXAMPLE_SCENARIOS: readonly LandingExampleScenario[] = [
  {
    id: "ex-right-match",
    label: "Right-Half Narrowing",
    tag: "47 · Found",
    array: [5, 11, 16, 24, 33, 47, 58],
    target: 47,
    whyThisExample:
      "Shows how a single comparison drops the entire left half and sets low = mid + 1.",
  },
  {
    id: "ex-even-floor",
    label: "Even-Length Floor Mid",
    tag: "19 · Floor",
    array: [10, 19, 28, 35, 44, 62],
    target: 19,
    whyThisExample:
      "Shows how floor((low + high) / 2) rounds down cleanly when the range has an even count.",
  },
  {
    id: "ex-absent",
    label: "Missing Target Stop",
    tag: "32 · Absent",
    array: [7, 14, 21, 29, 36, 45, 52],
    target: 32,
    whyThisExample:
      "Shows exactly how low crosses past high (low > high) to prove a value is not present (-1).",
  },
] as const;

export const CONCEPT_TOPICS: readonly ConceptTopic[] = [
  {
    id: "sorted-intuition",
    stepNumber: 1,
    shortTitle: "Why Sorted?",
    title: "1. Why the Array Must Be Sorted",
    simpleSummary:
      "Think of opening a dictionary right in the middle: if your word comes later alphabetically, you never flip backward—you throw away the entire first half in one move.",
    inDepthPoints: [
      "Ascending order guarantees every element to the left of mid is smaller than array[mid], and every element to the right is larger.",
      "Because of that guarantee, checking just one middle item gives you reliable information about half the entire array at once.",
      "If the array were unsorted, a larger or smaller value could hide anywhere, so discarding half would risk throwing away the target.",
    ],
    formulaOrInvariant:
      "Invariant: array[0] < array[1] < ... < array[n - 1] (distinct, ascending)",
    watchOut:
      "Never run Binary Search on an unsorted list without sorting it first—half-elimination breaks immediately.",
  },
  {
    id: "bounds-and-mid",
    stepNumber: 2,
    shortTitle: "low, high & mid",
    title: "2. Tracking Bounds & Computing mid",
    simpleSummary:
      "Instead of copying smaller subarrays, Binary Search places two bookmarks—low at the start (0) and high at the end (length - 1)—and checks the exact middle bookmark.",
    inDepthPoints: [
      "Array indexing is zero-based: an array of n items starts at index 0 and ends at index n - 1.",
      "Each round computes mid = floor((low + high) / 2). Floor drops any .5 decimal so even-length ranges always pick the lower middle index.",
      "Because you only move integer indices instead of slicing the array, extra memory stays O(1).",
    ],
    formulaOrInvariant:
      "low = 0,  high = length - 1,  mid = floor((low + high) / 2)",
    watchOut:
      "Don't use 1-based positions or round up on .5—stick to zero-based indices and floor division.",
  },
  {
    id: "half-elimination",
    stepNumber: 3,
    shortTitle: "mid ± 1 Updates",
    title: "3. Three-Way Check & Why ± 1 Matters",
    simpleSummary:
      "Once you peek at array[mid], you already know whether it matches. If it doesn't, step one index past mid so you never re-check the same slot.",
    inDepthPoints: [
      "If array[mid] == target, stop immediately—you found the zero-based index mid.",
      "If array[mid] < target, everything from low through mid is too small, so set low = mid + 1 to search only the right half.",
      "If array[mid] > target, everything from mid through high is too big, so set high = mid - 1 to search only the left half.",
    ],
    formulaOrInvariant:
      "array[mid] < target → low = mid + 1   |   array[mid] > target → high = mid - 1",
    watchOut:
      "Writing low = mid or high = mid instead of mid ± 1 can trap the loop forever when low and high are adjacent.",
  },
  {
    id: "termination",
    stepNumber: 4,
    shortTitle: "low > high Stop",
    title: "4. Loop Condition & Missing Targets",
    simpleSummary:
      "Keep repeating while low <= high—even when low and high point to the very last remaining element. The moment they cross (low > high), nothing is left to check.",
    inDepthPoints: [
      "When low == high, one unchecked element still sits inside the search window, so the loop must run that final check.",
      "If that last element still doesn't match, the next mid + 1 or mid - 1 update pushes low past high (low > high).",
      "An empty range (low > high) proves the target is absent and returns -1. An empty array starts at low = 0, high = -1 and exits with 0 checks.",
    ],
    formulaOrInvariant:
      "while (low <= high) { ... }   →   if low > high, return -1 (not present)",
    watchOut:
      "Using while (low < high) skips the final single-element window when low == high and misses valid targets.",
  },
  {
    id: "efficiency",
    stepNumber: 5,
    shortTitle: "O(log n) Speed",
    title: "5. Why Halving Makes It O(log n)",
    simpleSummary:
      "Checking one-by-one through 1,000 sorted items could take 1,000 checks. Cutting the list in half each step takes at most 10 checks.",
    inDepthPoints: [
      "Every comparison cuts the remaining candidates roughly in half: n → n/2 → n/4 → ... → 1.",
      "The number of times you can halve n before reaching 1 is log₂(n), giving O(log n) worst-case time complexity.",
      "Iterative Binary Search only stores low, high, and mid—just O(1) auxiliary space regardless of array size.",
    ],
    formulaOrInvariant:
      "Time: O(log n)   |   Iterative Auxiliary Space: O(1)",
    watchOut:
      "Scanning items sequentially (index 0, 1, 2, ...) is Linear Search O(n), not Binary Search.",
  },
] as const;

export const LessonRequestSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("concept"),
    topicId: z.enum([
      "sorted-intuition",
      "bounds-and-mid",
      "half-elimination",
      "termination",
      "efficiency",
    ]),
    style: z.enum(["simple", "deep", "analogy"]).default("simple"),
  }),
  z.object({
    kind: z.literal("example_step"),
    scenarioId: z.string().trim().min(1).max(40),
    stepIndex: z.number().int().min(0).max(20),
  }),
]);

export type LessonRequest = z.infer<typeof LessonRequestSchema>;

export interface LessonResponse {
  headline: string;
  explanation: string;
  keyTakeaway: string;
  mode: "gemini" | "concept-card";
  fallbackNote?: string;
}

export type LessonAiGenerator = (
  request: LessonRequest
) => Promise<{ headline: string; explanation: string; keyTakeaway: string }>;

const LESSON_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    headline: {
      type: Type.STRING,
      description: "Short plain-text heading (3-7 words).",
    },
    explanation: {
      type: Type.STRING,
      description:
        "Simple, clear, yet deeply insightful explanation in 3-5 sentences. Plain text only (no markdown headings or bullet walls).",
    },
    keyTakeaway: {
      type: Type.STRING,
      description:
        "One crisp memorable rule or invariant sentence summarizing the core idea.",
    },
  },
  required: ["headline", "explanation", "keyTakeaway"],
};

// Patterns blocking accidental leaks of the official PDF practice problem
// ([3, 8, 12, 17, 23, 31, 38, 42, 56], target 31, index 5)
const OFFICIAL_PDF_LEAK_PATTERNS: RegExp[] = [
  /3\s*,\s*8\s*,\s*12\s*,\s*17\s*,\s*23\s*,\s*31/,
  /\btarget\s*(=|is)?\s*31\b/i,
  /\bfound\s+at\s+(index\s*)?5\b.*\b31\b/i,
  /\barray\s*\[\s*4\s*\]\s*(=|is)\s*23\b/i,
  /\barray\s*\[\s*6\s*\]\s*(=|is)\s*38\b/i,
];

function leaksOfficialPdfProblem(text: string): boolean {
  return OFFICIAL_PDF_LEAK_PATTERNS.some((pattern) => pattern.test(text));
}

export function computeLandingExampleSteps(
  array: readonly number[],
  target: number
) {
  const steps: Array<{
    stepNumber: number;
    low: number;
    high: number;
    mid: number | null;
    midValue: number | null;
    status: "searching" | "found" | "absent";
    formula: string;
    decisionShort: string;
    explanation: string;
  }> = [];

  let low = 0;
  let high = array.length - 1;
  let iter = 0;

  while (low <= high) {
    iter += 1;
    const mid = Math.floor((low + high) / 2);
    const val = array[mid];

    if (val === target) {
      steps.push({
        stepNumber: iter,
        low,
        high,
        mid,
        midValue: val,
        status: "found",
        formula: `mid = floor((${low} + ${high}) / 2) = ${mid}  →  arr[${mid}] = ${val}`,
        decisionShort: `Match! Found at index ${mid}`,
        explanation: `arr[${mid}] is ${val}, which equals target ${target}. Search succeeds at index ${mid} after ${iter} middle inspection${
          iter === 1 ? "" : "s"
        }.`,
      });
      return steps;
    }

    if (val < target) {
      const nextLow = mid + 1;
      steps.push({
        stepNumber: iter,
        low,
        high,
        mid,
        midValue: val,
        status: "searching",
        formula: `mid = floor((${low} + ${high}) / 2) = ${mid}  →  arr[${mid}] = ${val} < ${target}`,
        decisionShort: `${target} > ${val} → low = ${nextLow}`,
        explanation: `${val} is smaller than ${target}, so everything at index ${mid} and to its left is too small. Discard indices 0..${mid} and update low = mid + 1 = ${nextLow}.`,
      });
      low = nextLow;
    } else {
      const nextHigh = mid - 1;
      steps.push({
        stepNumber: iter,
        low,
        high,
        mid,
        midValue: val,
        status: "searching",
        formula: `mid = floor((${low} + ${high}) / 2) = ${mid}  →  arr[${mid}] = ${val} > ${target}`,
        decisionShort: `${target} < ${val} → high = ${nextHigh}`,
        explanation: `${val} is greater than ${target}, so everything at index ${mid} and to its right is too large. Discard indices ${mid}..${
          array.length - 1
        } and update high = mid - 1 = ${nextHigh}.`,
      });
      high = nextHigh;
    }
  }

  steps.push({
    stepNumber: iter + 1,
    low,
    high,
    mid: null,
    midValue: null,
    status: "absent",
    formula: `low = ${low} > high = ${high}  →  search window empty`,
    decisionShort: `low > high → return -1`,
    explanation: `Now low (${low}) is greater than high (${high}), so zero candidate indices remain. The while (low <= high) loop terminates and returns -1 (not present) after ${iter} inspections.`,
  });

  return steps;
}

export function buildFallbackLesson(request: LessonRequest): {
  headline: string;
  explanation: string;
  keyTakeaway: string;
} {
  if (request.kind === "concept") {
    const topic =
      CONCEPT_TOPICS.find((t) => t.id === request.topicId) ?? CONCEPT_TOPICS[0];

    if (request.style === "analogy") {
      const analogies: Record<ConceptTopicId, string> = {
        "sorted-intuition":
          "Imagine guessing a page number in a 400-page numbered book. Opening straight to page 200 immediately tells you whether to look only in pages 1–199 or 201–400—because page numbers are strictly ordered. If the pages were shuffled randomly, opening to page 200 would tell you nothing about where the target page sits.",
        "bounds-and-mid":
          "Think of low and high as two fingers pinching the section of a bookshelf that might still hold your book. You never pull books off the shelf to copy them—you simply look at the book halfway between your two fingers using floor((low + high) / 2), which leans slightly left whenever there is an even count.",
        "half-elimination":
          "Suppose you are playing a number-guessing game from 0 to 100 and guess 50, only to hear 'higher.' You would never guess 50 again—your new smallest valid guess is 51 (mid + 1). Skipping past mid every single round is what guarantees the gap strictly shrinks.",
        termination:
          "Picture two searchers walking toward each other from opposite ends of a hallway. While the left searcher is at or before the right searcher (low <= high), there is still at least one door left to check. The instant they walk past each other (low > high), every door has been ruled out and the item is missing (-1).",
        efficiency:
          "Folding a sheet of paper in half shrinks its area exponentially fast. Binary Search does the same thing to a sorted array: even a million sorted items drop to 500,000, then 250,000, reaching 1 candidate in only about 20 checks instead of up to 1,000,000.",
      };
      return {
        headline: `${topic.shortTitle} — Everyday Analogy`,
        explanation: analogies[topic.id],
        keyTakeaway: topic.formulaOrInvariant,
      };
    }

    if (request.style === "deep") {
      return {
        headline: `${topic.shortTitle} — Under the Hood`,
        explanation: `${topic.inDepthPoints.join(" ")} Watch out: ${topic.watchOut}`,
        keyTakeaway: topic.formulaOrInvariant,
      };
    }

    return {
      headline: `${topic.shortTitle} — Plain & Clear`,
      explanation: `${topic.simpleSummary} ${topic.inDepthPoints[0]} ${topic.inDepthPoints[1]}`,
      keyTakeaway: topic.formulaOrInvariant,
    };
  }

  const scenario =
    LANDING_EXAMPLE_SCENARIOS.find((s) => s.id === request.scenarioId) ??
    LANDING_EXAMPLE_SCENARIOS[0];
  const steps = computeLandingExampleSteps(scenario.array, scenario.target);
  const step = steps[Math.min(request.stepIndex, steps.length - 1)];

  if (step.status === "found") {
    return {
      headline: `Step ${step.stepNumber}: Target Located at Index ${step.mid}`,
      explanation: `With low = ${step.low} and high = ${step.high}, the midpoint formula gives mid = floor((${step.low} + ${step.high}) / 2) = ${step.mid}. Checking arr[${step.mid}] gives ${step.midValue}, which matches target ${scenario.target} exactly. Because every earlier step discarded an entire half safely, we reached the answer in only ${step.stepNumber} middle inspection${step.stepNumber === 1 ? "" : "s"}.`,
      keyTakeaway: `Equal match ends the loop immediately and returns zero-based index ${step.mid}.`,
    };
  }

  if (step.status === "absent") {
    return {
      headline: `Termination: Empty Window (low > high)`,
      explanation: `After the last comparison updated the boundary, low became ${step.low} while high became ${step.high}. Because low > high, there are zero valid indices left between them. The loop condition while (low <= high) becomes false, proving ${scenario.target} does not exist anywhere in [${scenario.array.join(", ")}] and returning -1.`,
      keyTakeaway:
        "Binary Search proves an element is missing the exact moment low crosses past high.",
    };
  }

  const direction =
    (step.midValue ?? 0) < scenario.target ? "right" : "left";
  const updateRule =
    direction === "right"
      ? `low = mid + 1 = ${(step.mid ?? 0) + 1}`
      : `high = mid - 1 = ${(step.mid ?? 0) - 1}`;

  return {
    headline: `Step ${step.stepNumber}: Halving Toward the ${
      direction === "right" ? "Right" : "Left"
    }`,
    explanation: `Currently our active window spans indices ${step.low} through ${step.high}. Computing mid = floor((${step.low} + ${step.high}) / 2) lands on index ${step.mid}, where arr[${step.mid}] = ${step.midValue}. Since target ${scenario.target} is ${
      direction === "right" ? "greater" : "smaller"
    } than ${step.midValue} and the array is sorted ascending, the entire ${
      direction === "right" ? "left" : "right"
    } side including mid can be discarded by setting ${updateRule}.`,
    keyTakeaway: `One comparison eliminates half the active range without ever re-checking index ${step.mid}.`,
  };
}

function buildLessonPrompt(request: LessonRequest): {
  systemInstruction: string;
  contents: string;
} {
  const systemInstruction = `You are Rotom, a warm, crystal-clear AI teacher introducing Binary Search on the landing page before the learner starts their graded practice exercise.
RULES:
1. Teach in SIMPLE, approachable everyday words while explaining the real depth and "why" behind the invariant.
2. Stay 100% grounded in the Binary Search Concept Card:
   - Steps: ${CONCEPT_CARD.steps.join(" ")}
   - Key points: ${CONCEPT_CARD.importantPoints.join(" ")}
3. CRITICAL EXCLUSION: NEVER mention, use, or allude to the official practice problem array [3, 8, 12, 17, 23, 31, 38, 42, 56] or target 31, nor any of the guideline test arrays ([2, 5, 9, 14, 18, 21, 27], [1, 4, 7, 10, 13], [], [8]).
4. Output plain, readable prose (3-5 concise sentences) with no markdown headers, no bullet walls, no Pokémon lore, and no unrelated algorithms.`;

  if (request.kind === "concept") {
    const topic =
      CONCEPT_TOPICS.find((t) => t.id === request.topicId) ?? CONCEPT_TOPICS[0];
    const styleGuide =
      request.style === "analogy"
        ? "Use a vivid real-world everyday analogy and tie it back precisely to the Binary Search invariant."
        : request.style === "deep"
        ? "Go deeper into the exact invariant, edge case (such as even-length floor rounding or off-by-one pitfalls), and why it prevents bugs."
        : "Explain in simple beginner-friendly words that still give complete, accurate understanding of the mechanics.";

    return {
      systemInstruction,
      contents: `Teach the Binary Search concept "${topic.title}" (${topic.formulaOrInvariant}).
Style requested: ${styleGuide}
Remember: Do NOT use [3, 8, 12, 17, 23, 31, 38, 42, 56] or target 31. Return JSON matching the schema.`,
    };
  }

  const scenario =
    LANDING_EXAMPLE_SCENARIOS.find((s) => s.id === request.scenarioId) ??
    LANDING_EXAMPLE_SCENARIOS[0];
  const steps = computeLandingExampleSteps(scenario.array, scenario.target);
  const step = steps[Math.min(request.stepIndex, steps.length - 1)];

  return {
    systemInstruction,
    contents: `Narrate Step ${step.stepNumber} of ${steps.length} for the illustrative landing-page example:
- Sorted array: ${JSON.stringify(scenario.array)} (zero-based indices 0..${
      scenario.array.length - 1
    })
- Target: ${scenario.target}
- Current state: low = ${step.low}, high = ${step.high}, mid = ${
      step.mid === null ? "none (loop ended)" : step.mid
    }, arr[mid] = ${step.midValue === null ? "none" : step.midValue}
- Status: ${step.status}
- Decision: ${step.decisionShort}

Explain in simple words with real depth why this exact step happens and what the learner should notice. Return JSON matching the schema.`,
  };
}

function isTransientError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return /\b(429|500|502|503|504|UNAVAILABLE|DEADLINE_EXCEEDED)\b/i.test(msg);
}

async function generateLessonWithGemini(
  request: LessonRequest
): Promise<{ headline: string; explanation: string; keyTakeaway: string }> {
  const ai = getGeminiClient();
  const candidateModels = getCandidateGeminiModels();
  const { systemInstruction, contents } = buildLessonPrompt(request);

  let lastError: unknown = null;

  for (const model of candidateModels) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const supportsThinkingLevel = model.startsWith("gemini-4-");
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: LESSON_RESPONSE_SCHEMA,
            ...(supportsThinkingLevel
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
          },
        });

        const rawText = response.text?.trim();
        if (!rawText) {
          throw new Error(`Model ${model} returned empty lesson text.`);
        }

        const parsed = JSON.parse(rawText) as {
          headline?: unknown;
          explanation?: unknown;
          keyTakeaway?: unknown;
        };

        const headline =
          typeof parsed.headline === "string" ? parsed.headline.trim() : "";
        const explanation =
          typeof parsed.explanation === "string"
            ? parsed.explanation.trim()
            : "";
        const keyTakeaway =
          typeof parsed.keyTakeaway === "string"
            ? parsed.keyTakeaway.trim()
            : "";

        if (!headline || !explanation || !keyTakeaway) {
          throw new Error("Incomplete lesson JSON returned by Gemini.");
        }

        return { headline, explanation, keyTakeaway };
      } catch (error) {
        lastError = error;
        if (attempt < 2 && isTransientError(error)) {
          await new Promise((resolve) => setTimeout(resolve, 350 * attempt));
          continue;
        }
        break;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Gemini lesson generation failed.");
}

export async function generateConceptLesson(
  request: LessonRequest,
  options?: { aiGenerator?: LessonAiGenerator }
): Promise<LessonResponse> {
  const aiRunner =
    options?.aiGenerator ??
    (isGeminiConfigured() ? generateLessonWithGemini : null);

  if (aiRunner) {
    try {
      const result = await aiRunner(request);
      const combined = `${result.headline} ${result.explanation} ${result.keyTakeaway}`;
      if (!leaksOfficialPdfProblem(combined)) {
        return {
          ...result,
          mode: "gemini",
        };
      }
    } catch {
      // Fall back transparently to Concept Card explanation below
    }
  }

  const fallback = buildFallbackLesson(request);
  return {
    ...fallback,
    mode: "concept-card",
    fallbackNote: isGeminiConfigured()
      ? "Concept-Card fallback active while AI provider retries."
      : "Showing Concept-Card lesson. Add GEMINI_API_KEY in Settings > Secrets for live AI explanations.",
  };
}
