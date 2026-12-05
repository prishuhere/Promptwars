import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  extractClientIdentifier,
  getApiRateLimiters,
} from "@/lib/security/rate-limit";
import { isGeminiConfigured } from "@/lib/tutor/gemini-client";
import { getProblemById } from "@/lib/tutor/problems";
import {
  processTutorTurn,
  startFreshRun,
  TutorSessionError,
} from "@/lib/tutor/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

const TurnRequestSchema = z.object({
  action: z.enum(["submit", "new_run"]).optional(),
  problemId: z.string().max(40).optional(),
  message: z.string().max(4000).optional(),
  stateToken: z.string().max(32_768).optional(),
  explicitShowSolution: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const problemId = req.nextUrl.searchParams.get("problemId") ?? "cc-1";
  const resolved = getProblemById(problemId);
  const { state, stateToken } = startFreshRun(resolved.id);

  return NextResponse.json(
    {
      state,
      stateToken,
      aiConfigured: isGeminiConfigured(),
    },
    { headers: NO_STORE_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  const clientKey = extractClientIdentifier(req);
  const rate = getApiRateLimiters().tutor.check(clientKey);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many tutoring requests. Please wait a moment and retry." },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(rate.retryAfterSeconds),
        },
      }
    );
  }

  try {
    const body = await req.json().catch(() => null);
    const parsed = TurnRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const resolvedProblem = getProblemById(parsed.data.problemId);

    if (parsed.data.action === "new_run") {
      const fresh = startFreshRun(resolvedProblem.id);
      return NextResponse.json(fresh, { headers: NO_STORE_HEADERS });
    }

    const result = await processTutorTurn({
      message: parsed.data.message ?? "",
      problemId: resolvedProblem.id,
      stateToken: parsed.data.stateToken,
      explicitShowSolution: parsed.data.explicitShowSolution,
    });

    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (error) {
    if (error instanceof TutorSessionError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { error: "Unexpected error processing tutoring turn." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
