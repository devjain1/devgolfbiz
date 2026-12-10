import { NextResponse } from "next/server";
import { getTrackerDatabase } from "@/lib/tracker-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const lessonTypes = getTrackerDatabase()
    .prepare(
      `SELECT key, label, price, minutes FROM booking_lesson_types WHERE active = 1
       ORDER BY CASE key WHEN '30' THEN 1 WHEN '60' THEN 2 WHEN '90' THEN 3
         WHEN 'buddy' THEN 4 WHEN 'clinic' THEN 5 WHEN 'nine' THEN 6 ELSE 99 END`,
    )
    .all();
  return NextResponse.json({ lessonTypes });
}
