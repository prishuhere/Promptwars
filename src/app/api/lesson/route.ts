import { NextResponse } from "next/server";
import {
  extractClientIdentifier,
  getApiRateLimiters,
} from "@/lib/security/rate-limit";
import {
  generateConceptLesson,
  LessonRequestSchema,
} from "@/lib/tutor/lesson";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const clientKey = extractClientIdentifier(request);
  const rate = getApiRateLimiters().lesson.check(clientKey);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many lesson requests. Please wait a moment and retry." },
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

    const parsed = LessonRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid lesson request payload.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const lesson = await generateConceptLesson(parsed.data);
    return NextResponse.json(lesson, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load explanation right now. Please try again." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
