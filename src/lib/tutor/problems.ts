export interface TraceIteration {
  iteration: number;
  low: number;
  high: number;
  mid: number;
  arrayAtMid: number;
  comparison: string;
  decision: string;
  nextLow: number | null;
  nextHigh: number | null;
  found: boolean;
}

export interface BinarySearchProblem {
  id: string;
  number: number;
  title: string;
  category:
    | "Official Concept Card"
    | "Boundary & Edge Cases"
    | "Even-Length & Floor"
    | "Absent Target"
    | "Extended Traces";
  difficulty: "Core" | "Edge Case" | "Challenge";
  isOfficialConceptCard: boolean;
  array: number[];
  target: number;
  description: string;
}

export interface ComputedProblemSolution {
  problem: BinarySearchProblem;
  trace: TraceIteration[];
  finalIndex: number;
  found: boolean;
  inspections: number;
  midSequence: number[];
  referenceSummary: string;
}

export const BINARY_SEARCH_PROBLEMS: BinarySearchProblem[] = [
  {
    id: "cc-1",
    number: 1,
    title: "Official Concept Card Exercise",
    category: "Official Concept Card",
    difficulty: "Core",
    isOfficialConceptCard: true,
    array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
    target: 31,
    description: "Required Concept Card problem: locate 31 in a 9-element sorted array.",
  },
  {
    id: "bs-2",
    number: 2,
    title: "Leftmost Boundary Hit",
    category: "Boundary & Edge Cases",
    difficulty: "Edge Case",
    isOfficialConceptCard: false,
    array: [2, 5, 9, 14, 18, 21, 27],
    target: 2,
    description: "Find the minimum element at index 0 by repeatedly halving left.",
  },
  {
    id: "bs-3",
    number: 3,
    title: "Rightmost Boundary Hit",
    category: "Boundary & Edge Cases",
    difficulty: "Edge Case",
    isOfficialConceptCard: false,
    array: [2, 5, 9, 14, 18, 21, 27],
    target: 27,
    description: "Find the maximum element at the last index using low = mid + 1.",
  },
  {
    id: "bs-4",
    number: 4,
    title: "Target Absent Inside Range",
    category: "Absent Target",
    difficulty: "Edge Case",
    isOfficialConceptCard: false,
    array: [1, 4, 7, 10, 13],
    target: 6,
    description: "Trace how Binary Search terminates with low > high when 6 is missing.",
  },
  {
    id: "bs-5",
    number: 5,
    title: "Empty Array Guard",
    category: "Boundary & Edge Cases",
    difficulty: "Edge Case",
    isOfficialConceptCard: false,
    array: [],
    target: 9,
    description: "Explain why low = 0 and high = -1 terminates immediately with 0 checks.",
  },
  {
    id: "bs-6",
    number: 6,
    title: "Single Element Match",
    category: "Boundary & Edge Cases",
    difficulty: "Edge Case",
    isOfficialConceptCard: false,
    array: [8],
    target: 8,
    description: "Trace a 1-element array where low = high = mid = 0.",
  },
  {
    id: "bs-7",
    number: 7,
    title: "Immediate Center Match",
    category: "Official Concept Card",
    difficulty: "Core",
    isOfficialConceptCard: false,
    array: [4, 11, 19, 25, 34, 48, 60],
    target: 25,
    description: "Target sits directly at the initial midpoint in 1 iteration.",
  },
  {
    id: "bs-8",
    number: 8,
    title: "Even-Length Floor Rounding",
    category: "Even-Length & Floor",
    difficulty: "Core",
    isOfficialConceptCard: false,
    array: [6, 13, 21, 29, 37, 44, 52, 68],
    target: 29,
    description: "Demonstrate floor((0 + 7) / 2) = 3 on an 8-element array.",
  },
  {
    id: "bs-9",
    number: 9,
    title: "Even-Length Upper Half",
    category: "Even-Length & Floor",
    difficulty: "Core",
    isOfficialConceptCard: false,
    array: [6, 13, 21, 29, 37, 44, 52, 68],
    target: 52,
    description: "Trace an 8-element search moving into the right subarray.",
  },
  {
    id: "bs-10",
    number: 10,
    title: "Even-Length Last Element",
    category: "Even-Length & Floor",
    difficulty: "Core",
    isOfficialConceptCard: false,
    array: [10, 20, 30, 40, 50, 60],
    target: 60,
    description: "Verify how floor rounding behaves on a 6-element search reaching index 5.",
  },
  {
    id: "bs-11",
    number: 11,
    title: "Sorted Negative Values",
    category: "Extended Traces",
    difficulty: "Core",
    isOfficialConceptCard: false,
    array: [-18, -9, -4, 0, 7, 15, 22],
    target: -9,
    description: "Compare negative numbers carefully while narrowing left.",
  },
  {
    id: "bs-12",
    number: 12,
    title: "Negative Gap Absent",
    category: "Absent Target",
    difficulty: "Challenge",
    isOfficialConceptCard: false,
    array: [-25, -14, -3, 5, 12, 19],
    target: -10,
    description: "Trace negative intervals until low > high proves -10 is absent.",
  },
  {
    id: "bs-13",
    number: 13,
    title: "Two Elements — Left Target",
    category: "Boundary & Edge Cases",
    difficulty: "Edge Case",
    isOfficialConceptCard: false,
    array: [14, 29],
    target: 14,
    description: "With low = 0 and high = 1, floor((0 + 1) / 2) picks index 0 first.",
  },
  {
    id: "bs-14",
    number: 14,
    title: "Two Elements — Right Target",
    category: "Boundary & Edge Cases",
    difficulty: "Edge Case",
    isOfficialConceptCard: false,
    array: [14, 29],
    target: 29,
    description: "Requires updating low = mid + 1 from index 0 to reach index 1.",
  },
  {
    id: "bs-15",
    number: 15,
    title: "Single Element — Missing",
    category: "Absent Target",
    difficulty: "Edge Case",
    isOfficialConceptCard: false,
    array: [12],
    target: 5,
    description: "Show how high becomes -1 so low (0) > high (-1) ends the search.",
  },
  {
    id: "bs-16",
    number: 16,
    title: "10-Element Four-Step Left",
    category: "Extended Traces",
    difficulty: "Challenge",
    isOfficialConceptCard: false,
    array: [2, 6, 11, 16, 24, 33, 41, 49, 58, 72],
    target: 16,
    description: "A 4-iteration trace in a 10-element array showing log2(n) bounds.",
  },
  {
    id: "bs-17",
    number: 17,
    title: "10-Element Right Subarray",
    category: "Extended Traces",
    difficulty: "Challenge",
    isOfficialConceptCard: false,
    array: [2, 6, 11, 16, 24, 33, 41, 49, 58, 72],
    target: 58,
    description: "Move right then narrow toward index 8 across 3 middle elements.",
  },
  {
    id: "bs-18",
    number: 18,
    title: "Target Smaller Than Minimum",
    category: "Absent Target",
    difficulty: "Challenge",
    isOfficialConceptCard: false,
    array: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55],
    target: 3,
    description: "Repeatedly discard right halves until high drops below low = 0.",
  },
  {
    id: "bs-19",
    number: 19,
    title: "Absent Between Neighbors",
    category: "Absent Target",
    difficulty: "Challenge",
    isOfficialConceptCard: false,
    array: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55],
    target: 37,
    description: "4-step search proving 37 is missing between 35 and 40.",
  },
  {
    id: "bs-20",
    number: 20,
    title: "12-Element Fast Convergence",
    category: "Extended Traces",
    difficulty: "Challenge",
    isOfficialConceptCard: false,
    array: [1, 9, 18, 27, 36, 45, 54, 63, 72, 81, 90, 99],
    target: 72,
    description: "Find 72 inside a 12-element array in just 2 middle comparisons.",
  },
];

export function getProblemById(problemId?: string): BinarySearchProblem {
  if (!problemId) return BINARY_SEARCH_PROBLEMS[0];
  return (
    BINARY_SEARCH_PROBLEMS.find((p) => p.id === problemId) ??
    BINARY_SEARCH_PROBLEMS[0]
  );
}

const SOLUTION_CACHE = new Map<string, ComputedProblemSolution>();

export function computeBinarySearchSolution(
  problemId?: string
): ComputedProblemSolution {
  const problem = getProblemById(problemId);
  const cached = SOLUTION_CACHE.get(problem.id);
  if (cached) return cached;

  const arr = problem.array;
  const target = problem.target;

  const trace: TraceIteration[] = [];
  let low = 0;
  let high = arr.length - 1;
  let iteration = 0;
  let finalIndex = -1;

  while (low <= high) {
    iteration += 1;
    const mid = Math.floor((low + high) / 2);
    const val = arr[mid];

    if (val === target) {
      trace.push({
        iteration,
        low,
        high,
        mid,
        arrayAtMid: val,
        comparison: `${target} == ${val}`,
        decision: `Target found at index ${mid} after inspecting ${iteration} middle element${
          iteration === 1 ? "" : "s"
        }.`,
        nextLow: null,
        nextHigh: null,
        found: true,
      });
      finalIndex = mid;
      break;
    } else if (val < target) {
      const nextLow = mid + 1;
      trace.push({
        iteration,
        low,
        high,
        mid,
        arrayAtMid: val,
        comparison: `${target} > ${val}`,
        decision: `${target} is greater than ${val}. Discard the left half and set low = mid + 1 = ${nextLow}.`,
        nextLow,
        nextHigh: high,
        found: false,
      });
      low = nextLow;
    } else {
      const nextHigh = mid - 1;
      trace.push({
        iteration,
        low,
        high,
        mid,
        arrayAtMid: val,
        comparison: `${target} < ${val}`,
        decision: `${target} is smaller than ${val}. Discard the right half and set high = mid - 1 = ${nextHigh}.`,
        nextLow: low,
        nextHigh,
        found: false,
      });
      high = nextHigh;
    }
  }

  const found = finalIndex !== -1;
  const inspections = trace.length;
  const midSequence = trace.map((t) => t.mid);

  const lines: string[] = [
    `Worked Reference Solution for [${arr.join(", ")}] (target = ${target}):`,
  ];

  if (arr.length === 0) {
    lines.push(
      `• Initialise low = 0 and high = -1 (array length is 0).`,
      `• Since low > high immediately, the while (low <= high) loop never runs.`,
      `• Final result: Target ${target} is not present (index -1), with 0 middle elements inspected.`
    );
  } else {
    lines.push(`• Initialise low = 0 and high = ${arr.length - 1}.`);
    for (const step of trace) {
      lines.push(
        `• Iteration ${step.iteration}: low = ${step.low}, high = ${step.high}, mid = floor((${step.low} + ${step.high}) / 2) = ${step.mid}, array[${step.mid}] = ${step.arrayAtMid}. ${step.decision}`
      );
    }
    if (!found) {
      lines.push(
        `• Termination: Now low = ${low} and high = ${high} (low > high), so the search range is empty.`,
        `• Final result: Target ${target} is not present (index -1), with ${inspections} middle element${
          inspections === 1 ? "" : "s"
        } inspected.`
      );
    } else {
      lines.push(
        `• Final result: Found at index ${finalIndex}, with ${inspections} middle element${
          inspections === 1 ? "" : "s"
        } inspected (${trace.map((t) => t.arrayAtMid).join(", ")}).`
      );
    }
  }

  const computed: ComputedProblemSolution = {
    problem,
    trace,
    finalIndex,
    found,
    inspections,
    midSequence,
    referenceSummary: lines.join("\n"),
  };
  SOLUTION_CACHE.set(problem.id, computed);
  return computed;
}
