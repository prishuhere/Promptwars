import { z } from "zod";

export const VerdictSchema = z.enum([
  "correct",
  "partial",
  "incorrect",
  "missing_info",
  "off_topic",
  "empty",
  "prompt_injection",
  "show_solution",
]);

export type VerdictType = z.infer<typeof VerdictSchema>;

export const MisconceptionCodeSchema = z.enum([
  "NONE",
  "LINEAR_SCAN",
  "ONE_BASED_INDEXING",
  "WRONG_MID_FORMULA",
  "BAD_BOUNDARY_UPDATE",
  "WRONG_DIRECTION",
  "MISSING_STEPS",
  "MISSING_COUNT_OR_INDEX",
  "INCOMPLETE_TRACE",
  "AMBIGUOUS_SUMMARY",
  "OFF_TOPIC",
  "PROMPT_INJECTION",
  "EMPTY_INPUT",
]);

export type MisconceptionCode = z.infer<typeof MisconceptionCodeSchema>;

export const CheckpointKeySchema = z.enum([
  "sorted_prerequisite",
  "initial_bounds",
  "mid_formula",
  "half_elimination",
  "boundary_updates",
  "termination_and_count",
]);

export type CheckpointKey = z.infer<typeof CheckpointKeySchema>;

export type CheckpointStatus = "covered" | "needs_review" | "not_tested";

export type TutorAction =
  | "SHOW_SUMMARY"
  | "ASK_CLARIFICATION"
  | "GIVE_HINT_1"
  | "GIVE_HINT_2"
  | "REDIRECT"
  | "REVEAL_SOLUTION";

export type UnderstandingLabel =
  | "Demonstrated Understanding"
  | "Developing"
  | "Getting Started";

export type RotomMood =
  | "idle"
  | "scanning"
  | "clarifying"
  | "guiding"
  | "guardrail"
  | "complete_mastered"
  | "complete_developing"
  | "complete_started";

export const AiDiagnosticSchema = z.object({
  verdict: VerdictSchema,
  misconception: MisconceptionCodeSchema,
  covered_checkpoints: z.array(CheckpointKeySchema),
  missing_checkpoints: z.array(CheckpointKeySchema),
  tutor_message: z.string().min(1).max(1000),
  evidence_summary: z.string().min(1).max(600),
  next_step: z.string().min(1).max(400),
  diagnostic_note: z.string().min(1).max(300),
});

export type AiDiagnosticOutput = z.infer<typeof AiDiagnosticSchema>;

export interface ConversationEntry {
  turn: number;
  role: "learner" | "tutor";
  text: string;
  action?: TutorAction;
  verdict?: VerdictType;
  misconception?: MisconceptionCode;
  timestamp: string;
}

export interface RunState {
  runId: string;
  problemId: string;
  turnCount: number;
  hintCount: number;
  clarificationUsed: boolean;
  solutionRevealed: boolean;
  isComplete: boolean;
  understandingLabel: UnderstandingLabel | null;
  summaryExplanation: string | null;
  nextStepRecommendation: string | null;
  checkpoints: Record<CheckpointKey, CheckpointStatus>;
  observedGaps: string[];
  lastAction: TutorAction | null;
  lastMisconception: MisconceptionCode | null;
  history: ConversationEntry[];
}

export interface TutorApiResponse {
  state: RunState;
  stateToken: string;
  tutorReply: string;
  action: TutorAction;
  mood: RotomMood;
  providerMode: "gemini" | "fallback" | "deterministic";
  providerModel?: string;
  fallbackReason?: string;
  diagnostics: {
    verdict: VerdictType;
    misconception: MisconceptionCode;
    diagnosticNote: string;
    guardrailTriggered: boolean;
    antiLeakTriggered: boolean;
    rawAiJson?: AiDiagnosticOutput;
  };
}
