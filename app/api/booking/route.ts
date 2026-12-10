import { NextResponse } from "next/server";
import {
  createBooking,
  getAvailableSlots,
  getPacificToday,
  isValidCalendarDate,
  isWithinBusinessHours,
  minutesFromTime,
} from "@/lib/booking";
import { getTrackerDatabase } from "@/lib/tracker-db";

export const runtime = "nodejs";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!isRecord(body)) return NextResponse.json({ error: "Complete the booking form." }, { status: 400 });

  const date = body.date;
  const startTime = body.startTime;
  const lessonTypeKey = body.lessonType;
  const studentName = typeof body.studentName === "string" ? body.studentName.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const notes = typeof body.notes === "string" ? body.notes.trim() : "";

  if (!isValidCalendarDate(date) || date < getPacificToday()) {
    return NextResponse.json({ error: "Choose a valid date from today onward." }, { status: 400 });
  }
  if (typeof lessonTypeKey !== "string") {
    return NextResponse.json({ error: "Choose an available lesson type." }, { status: 400 });
  }
  if (!studentName) return NextResponse.json({ error: "Add your name." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (studentName.length > 120 || email.length > 254 || phone.length > 40 || notes.length > 1000) {
    return NextResponse.json({ error: "Some booking details are too long." }, { status: 400 });
  }

  const database = getTrackerDatabase();
  const lessonType = database
    .prepare("SELECT key, label, price, minutes, active FROM booking_lesson_types WHERE key = ? AND active = 1")
    .get(lessonTypeKey) as
    | { key: string; label: string; price: number; minutes: number; active: number }
    | undefined;
  const startMinute = typeof startTime === "string" ? minutesFromTime(startTime) : null;
  if (!lessonType || typeof startTime !== "string" || startMinute === null) {
    return NextResponse.json({ error: "Choose an available lesson type and time." }, { status: 400 });
  }
  if (!isWithinBusinessHours(date, startMinute, lessonType.minutes)) {
    return NextResponse.json({ error: "That time is outside the lesson schedule." }, { status: 400 });
  }

  try {
    const book = database.transaction(() => {
        const stillAvailable = getAvailableSlots(database, date, lessonType.minutes).some(
          (slot) => slot.time === startTime && slot.available,
        );
        if (!stillAvailable) return null;
        return createBooking(database, {
          date,
          startTime,
          lessonType,
          studentName,
          email,
          phone,
          notes,
        });
      });
    const booking = book.immediate();
    if (!booking) {
      return NextResponse.json(
        { error: "That time was just booked. Choose another available time." },
        { status: 409 },
      );
    }
    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) {
    console.error("Could not save booking.", error);
    return NextResponse.json({ error: "The booking could not be saved. Please try again." }, { status: 500 });
  }
}
