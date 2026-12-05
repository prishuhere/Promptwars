import { NextResponse } from "next/server";
import {
  generateConceptLesson,
  LessonRequestSchema,
} from "@/lib/tutor/lesson";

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

    const parsed = LessonRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid lesson request payload.",
        },
        { status: 400 }
      );
    }

    const lesson = await generateConceptLesson(parsed.data);
    return NextResponse.json(lesson, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unexpected lesson generation error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
