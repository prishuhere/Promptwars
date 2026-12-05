import crypto from "node:crypto";
import { RunState } from "./types";

function getSecret(): string {
  return (
    process.env.TUTOR_STATE_SECRET ||
    process.env.GEMINI_API_KEY ||
    "rotom-local-dev-ephemeral-secret"
  );
}

export function signRunState(state: RunState): string {
  const payload = Buffer.from(JSON.stringify(state), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyRunState(token: string): RunState | null {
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
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as RunState;
    if (
      typeof parsed.runId !== "string" ||
      typeof parsed.turnCount !== "number" ||
      typeof parsed.hintCount !== "number"
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
