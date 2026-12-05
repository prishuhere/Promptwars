import { GoogleGenAI, Schema, ThinkingLevel } from "@google/genai";
import { z } from "zod";

const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";
const FALLBACK_GEMINI_MODEL = "gemini-3.1-flash-lite";
const PLACEHOLDER_KEY = "your_gemini_api_key_here";
const DEFAULT_REQUEST_TIMEOUT_MS = 12_000;

const DEPRECATED_MODELS = new Set([
  "gemini-1.5-flash",
  "gemini-1.5-pro",
  "gemini-pro",
  "gemini-2.0-flash",
  "gemini-2.0-pro",
  "gemini-2.0-flash-thinking",
]);

const VALID_MODEL_NAME_RE = /^[a-z0-9][a-z0-9._-]{1,63}$/i;

let cachedClient: { apiKey: string; client: GoogleGenAI } | null = null;
let cachedTtsClient: { apiKey: string; client: GoogleGenAI } | null = null;
const TTS_AUDIO_CACHE = new Map<string, string>();
const MAX_TTS_CACHE_ENTRIES = 40;
const TTS_MODEL = "gemini-3.8-flash-lite-tts";
const TTS_TIMEOUT_MS = 10_000;

export function getGeminiApiKey(): string | null {
  const raw =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim();
  if (!raw || raw === PLACEHOLDER_KEY) return null;
  return raw;
}

export function isGeminiConfigured(): boolean {
  return getGeminiApiKey() !== null;
}

export function getPrimaryGeminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  if (
    configured &&
    VALID_MODEL_NAME_RE.test(configured) &&
    !DEPRECATED_MODELS.has(configured.toLowerCase())
  ) {
    return configured;
  }
  return DEFAULT_GEMINI_MODEL;
}

export function getCandidateGeminiModels(): string[] {
  const primary = getPrimaryGeminiModel();
  return primary === FALLBACK_GEMINI_MODEL
    ? [primary]
    : [primary, FALLBACK_GEMINI_MODEL];
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  if (cachedClient && cachedClient.apiKey === apiKey) {
    return cachedClient.client;
  }

  const client = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  cachedClient = { apiKey, client };
  return client;
}

/**
 * Dedicated v1beta client for Gemini 3.8 TTS (speechMetadata & speechConfig require v1beta).
 */
export function getTtsGeminiClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  if (cachedTtsClient && cachedTtsClient.apiKey === apiKey) {
    return cachedTtsClient.client;
  }

  const client = new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  cachedTtsClient = { apiKey, client };
  return client;
}

/**
 * Synthesizes a soft, calm WAV narration using gemini-3.8-flash-lite-tts with in-memory caching.
 */
export async function generateSoftSpeechWav(
  spokenText: string
): Promise<{ audioBase64: string; mimeType: "audio/wav" }> {
  const normalized = spokenText.replace(/\s+/g, " ").trim();
  const cached = TTS_AUDIO_CACHE.get(normalized);
  if (cached) {
    return { audioBase64: cached, mimeType: "audio/wav" };
  }

  const ttsAi = getTtsGeminiClient();
  const response = await withTimeout(
    ttsAi.models.generateContent({
      model: TTS_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: normalized,
              speechMetadata: {
                style:
                  "Very soft, gentle, calm, warm tutor voice speaking smoothly at a relaxed teaching pace",
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Zephyr" },
          },
        },
      },
    }),
    TTS_TIMEOUT_MS
  );

  const base64Audio =
    response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    throw new Error("TTS model returned no audio data.");
  }

  if (TTS_AUDIO_CACHE.size >= MAX_TTS_CACHE_ENTRIES) {
    const oldestKey = TTS_AUDIO_CACHE.keys().next().value;
    if (oldestKey) TTS_AUDIO_CACHE.delete(oldestKey);
  }
  TTS_AUDIO_CACHE.set(normalized, base64Audio);

  return { audioBase64: base64Audio, mimeType: "audio/wav" };
}

function isTransientGeminiError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return /\b(429|500|502|503|504|UNAVAILABLE|DEADLINE_EXCEEDED|TIMEOUT|ECONNRESET|ETIMEDOUT)\b/i.test(
    msg
  );
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`DEADLINE_EXCEEDED: Gemini request timed out after ${timeoutMs}ms.`));
    }, timeoutMs);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function stripJsonCodeFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

export interface StructuredJsonCallParams<T> {
  systemInstruction: string;
  contents: string;
  responseSchema: Schema;
  zodSchema: z.ZodType<T>;
  timeoutMs?: number;
  maxAttemptsPerModel?: number;
}

/**
 * Unified server-side Gemini JSON generation utility with timeout guards,
 * model failover (gemini-4-hydrogen -> gemini-3.1-flash-lite), exponential
 * backoff on transient errors, and strict Zod output validation.
 */
export async function generateStructuredJson<T>(
  params: StructuredJsonCallParams<T>
): Promise<{ data: T; modelUsed: string }> {
  const ai = getGeminiClient();
  const candidateModels = getCandidateGeminiModels();
  const timeoutMs = params.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
  const maxAttempts = params.maxAttemptsPerModel ?? 2;

  let lastError: unknown = null;

  for (const model of candidateModels) {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const supportsThinkingLevel = model.startsWith("gemini-4-");
        const response = await withTimeout(
          ai.models.generateContent({
            model,
            contents: params.contents,
            config: {
              systemInstruction: params.systemInstruction,
              responseMimeType: "application/json",
              responseSchema: params.responseSchema,
              ...(supportsThinkingLevel
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
            },
          }),
          timeoutMs
        );

        const rawText = response.text ? stripJsonCodeFences(response.text) : "";
        if (!rawText) {
          throw new Error(`Model ${model} returned an empty response.`);
        }

        const parsedJson = JSON.parse(rawText) as unknown;
        const validated = params.zodSchema.parse(parsedJson);
        return { data: validated, modelUsed: model };
      } catch (error) {
        lastError = error;
        if (attempt < maxAttempts && isTransientGeminiError(error)) {
          const jitterMs = Math.floor(Math.random() * 120);
          await new Promise((resolve) =>
            setTimeout(resolve, 350 * attempt + jitterMs)
          );
          continue;
        }
        break;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Gemini API structured JSON call failed.");
}
