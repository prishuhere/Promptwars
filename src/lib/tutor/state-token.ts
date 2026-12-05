import crypto from "node:crypto";
import { z } from "zod";
import { BINARY_SEARCH_PROBLEMS } from "./problems";
import {
  CheckpointKeySchema,
  MisconceptionCodeSchema,
  RunState,
  VerdictSchema,
} from "./types";

const MAX_TOKEN_LENGTH = 32_768;
const VALID_PROBLEM_IDS = new Set(BINARY_SEARCH_PROBLEMS.map((p) => p.id));

const CheckpointStatusSchema = z.enum(["covered", "needs_review", "not_tested"]);

const TutorActionSchema = z.enum([
  "SHOW_SUMMARY",
  "ASK_CLARIFICATION",
  "GIVE_HINT_1",
  "GIVE_HINT_2",
  "REDIRECT",
  "REVEAL_SOLUTION",
]);

const UnderstandingLabelSchema = z.enum([
  "Demonstrated Understanding",
  "Developing",
  "Getting Started",
]);

const ConversationEntrySchema = z.object({
  turn: z.number().int().min(1).max(3),
  role: z.enum(["learner", "tutor"]),
  text: z.string().max(6000),
  action: TutorActionSchema.optional(),
  verdict: VerdictSchema.optional(),
  misconception: MisconceptionCodeSchema.optional(),
  timestamp: z.string().max(64),
});

const RunStateTokenSchema = z.object({
  runId: z.string().min(1).max(80),
  problemId: z
    .string()
    .refine((id) => VALID_PROBLEM_IDS.has(id), "Unknown problem ID"),
  turnCount: z.number().int().min(0).max(3),
  hintCount: z.number().int().min(0).max(2),
  clarificationUsed: z.boolean(),
  solutionRevealed: z.boolean(),
  isComplete: z.boolean(),
  understandingLabel: UnderstandingLabelSchema.nullable(),
  summaryExplanation: z.string().max(2000).nullable(),
  nextStepRecommendation: z.string().max(1000).nullable(),
  checkpoints: z.object({
    sorted_prerequisite: CheckpointStatusSchema,
    initial_bounds: CheckpointStatusSchema,
    mid_formula: CheckpointStatusSchema,
    half_elimination: CheckpointStatusSchema,
    boundary_updates: CheckpointStatusSchema,
    termination_and_count: CheckpointStatusSchema,
  }),
  observedGaps: z.array(z.string().max(64)).max(12),
  lastAction: TutorActionSchema.nullable(),
  lastMisconception: MisconceptionCodeSchema.nullable(),
  history: z.array(ConversationEntrySchema).max(6),
});

// Keep the ephemeral fallback key consistent across hot module reloads within one server process
const globalForSecret = globalThis as unknown as {
  __rotomEphemeralStateSecret?: string;
};

function getSecret(): string {
  const configured = process.env.TUTOR_STATE_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (!globalForSecret.__rotomEphemeralStateSecret) {
    globalForSecret.__rotomEphemeralStateSecret = crypto
      .randomBytes(32)
      .toString("hex");
  }
  return globalForSecret.__rotomEphemeralStateSecret;
}

export function signRunState(state: RunState): string {
  const payload = Buffer.from(JSON.stringify(state), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyRunState(token: string): RunState | null {
  if (typeof token !== "string" || token.length === 0 || token.length > MAX_TOKEN_LENGTH) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const raw = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as unknown;
    const parsed = RunStateTokenSchema.safeParse(raw);
    if (!parsed.success) return null;
    // Also verify checkpoint keys match canonical schema
    const checkpointKeysValid = Object.keys(parsed.data.checkpoints).every(
      (k) => CheckpointKeySchema.safeParse(k).success
    );
    if (!checkpointKeysValid) return null;
    return parsed.data;
  } catch {
    return null;
  }
}
