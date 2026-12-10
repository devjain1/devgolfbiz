import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getPacificToday, isValidCalendarDate, isWithinBusinessHours, minutesFromTime } from "@/lib/booking";
import { requireAdminApi } from "@/lib/admin-api";
import { getTrackerDatabase } from "@/lib/tracker-db";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  const date = new URL(request.url).searchParams.get("date");
  if (!isValidCalendarDate(date)) {
    return NextResponse.json({ error: "Choose a valid date." }, { status: 400 });
  }
  const slots = getTrackerDatabase()
    .prepare("SELECT * FROM blocked_slots WHERE date = ? ORDER BY start_time")
    .all(date);
  return NextResponse.json({ slots });
}

export async function POST(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !("date" in body) || !("startTime" in body)) {
    return NextResponse.json({ error: "Choose a date and time to block." }, { status: 400 });
  }
  const { date, startTime } = body;
  const reason = "reason" in body && typeof body.reason === "string" ? body.reason.trim() : "";
  if (!isValidCalendarDate(date) || date < getPacificToday()) {
    return NextResponse.json({ error: "Choose a valid date from today onward." }, { status: 400 });
  }
  if (typeof startTime !== "string") {
    return NextResponse.json({ error: "Choose a valid start time." }, { status: 400 });
  }
  const startMinute = minutesFromTime(startTime);
  if (startMinute === null || startMinute % 30 !== 0 || !isWithinBusinessHours(date, startMinute, 30)) {
    return NextResponse.json({ error: "Choose a time inside the lesson schedule." }, { status: 400 });
  }
  if (reason.length > 200) return NextResponse.json({ error: "The reason is too long." }, { status: 400 });

  const database = getTrackerDatabase();
  const addBlock = database.transaction(() => {
    const bookings = database
      .prepare("SELECT start_time, minutes FROM bookings WHERE date = ? AND status != 'cancelled'")
      .all(date) as { start_time: string; minutes: number }[];
    const overlapsBooking = bookings.some((booking) => {
      const bookedMinute = minutesFromTime(booking.start_time);
      return bookedMinute !== null && startMinute < bookedMinute + booking.minutes && bookedMinute < startMinute + 30;
    });
    if (overlapsBooking) return { error: "A booking already uses that time.", status: 409 as const };

    const blocks = database.prepare("SELECT start_time FROM blocked_slots WHERE date = ?").all(date) as { start_time: string }[];
    const overlapsBlock = blocks.some((block) => {
      const blockMinute = minutesFromTime(block.start_time);
      return blockMinute !== null && startMinute < blockMinute + 30 && blockMinute < startMinute + 30;
    });
    if (overlapsBlock) return { error: "That time is already blocked.", status: 409 as const };

    const slot = { id: randomUUID(), date, start_time: startTime, reason, created_at: new Date().toISOString() };
    database
      .prepare("INSERT INTO blocked_slots (id, date, start_time, reason, created_at) VALUES (@id, @date, @start_time, @reason, @created_at)")
      .run(slot);
    return { slot };
  });
  try {
    const result = addBlock.immediate();
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Could not block lesson time.", error);
    return NextResponse.json({ error: "That time could not be blocked." }, { status: 409 });
  }
}
