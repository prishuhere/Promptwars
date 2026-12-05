import { NextResponse } from "next/server";
import {
  getPrimaryGeminiModel,
  isGeminiConfigured,
} from "@/lib/tutor/gemini-client";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "Rotom",
    concept: "Binary Search Concept Card",
    aiConfigured: isGeminiConfigured(),
    model: getPrimaryGeminiModel(),
  });
}
