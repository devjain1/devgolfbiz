import { NextResponse } from "next/server";
import { getAvailableSlots, getPacificToday, isValidCalendarDate } from "@/lib/booking";
import { getTrackerDatabase } from "@/lib/tracker-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const date = url.searchParams.get("date");
  const type = url.searchParams.get("lessonType") || "60";
  if (!isValidCalendarDate(date) || date < getPacificToday()) {
    return NextResponse.json({ error: "Choose a valid date from today onward." }, { status: 400 });
  }

  const database = getTrackerDatabase();
  const lessonType = database
    .prepare("SELECT key, label, price, minutes, active FROM booking_lesson_types WHERE key = ? AND active = 1")
    .get(type) as { key: string; label: string; price: number; minutes: number } | undefined;
  if (!lessonType) return NextResponse.json({ error: "Choose an available lesson type." }, { status: 400 });

  return NextResponse.json({
    lessonType,
    slots: getAvailableSlots(database, date, lessonType.minutes),
  });
}
