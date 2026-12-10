import { NextResponse } from "next/server";
import { getTrackerDatabase } from "@/lib/tracker-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const lessonTypes = getTrackerDatabase()
    .prepare("SELECT key, label, price, minutes FROM booking_lesson_types WHERE active = 1 ORDER BY minutes, key")
    .all();
  return NextResponse.json({ lessonTypes });
}
