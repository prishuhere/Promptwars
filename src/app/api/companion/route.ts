import { NextResponse } from "next/server";
import {
  extractClientIdentifier,
  getApiRateLimiters,
} from "@/lib/security/rate-limit";
import {
  answerCompanionQuestion,
  CompanionRequestSchema,
} from "@/lib/tutor/companion";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const clientKey = extractClientIdentifier(request);
  const rate = getApiRateLimiters().companion.check(clientKey);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many companion questions. Please wait a moment and retry." },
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
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const parsed = CompanionRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Please enter a valid Binary Search question.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const result = await answerCompanionQuestion(parsed.data);
    return NextResponse.json(result, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to answer right now. Please try again in a moment." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
