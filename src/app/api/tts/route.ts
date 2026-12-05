import { NextResponse } from "next/server";
import { z } from "zod";
import {
  extractClientIdentifier,
  getApiRateLimiters,
} from "@/lib/security/rate-limit";
import {
  generateSoftSpeechWav,
  isGeminiConfigured,
} from "@/lib/tutor/gemini-client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

const TtsRequestSchema = z.object({
  text: z
    .string()
    .transform((s) => s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim())
    .pipe(
      z
        .string()
        .min(1, "Narration text cannot be empty.")
        .max(600, "Narration text is too long.")
    ),
});

export async function POST(request: Request) {
  const clientKey = extractClientIdentifier(request);
  const rate = getApiRateLimiters().tts.check(clientKey);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many voice requests. Please wait a moment." },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(rate.retryAfterSeconds),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = TtsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid voice request.",
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      { mode: "browser" as const },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const result = await generateSoftSpeechWav(parsed.data.text);
    return NextResponse.json(
      {
        mode: "gemini" as const,
        mimeType: result.mimeType,
        audioBase64: result.audioBase64,
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { mode: "browser" as const },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }
}
