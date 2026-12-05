import { NextResponse } from "next/server";
import {
  answerCompanionQuestion,
  CompanionRequestSchema,
} from "@/lib/tutor/companion";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400 }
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
        { status: 400 }
      );
    }

    const result = await answerCompanionQuestion(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unexpected companion error occurred.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
