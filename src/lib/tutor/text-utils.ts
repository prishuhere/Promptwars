export function escapeRegExp(val: string): string {
  return val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Matches an integer (positive, zero, or negative) as a standalone number token,
 * avoiding partial matches inside larger numbers or hyphenated ranges.
 */
export function buildNumberPattern(num: number): RegExp {
  return new RegExp(`(?<![\\d-])${escapeRegExp(String(num))}(?!\\d)`);
}

/**
 * Neutralizes XML-like delimiter tags inside untrusted user text before
 * interpolating it into structured LLM prompts, preventing tag-breakout injections.
 */
export function sanitizePromptData(raw: string): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/<\/?(learner_message|learner_question|system|developer|assistant|instructions?)[^>]*>/gi, "[redacted-tag]")
    .trim();
}
