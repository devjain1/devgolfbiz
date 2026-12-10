import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import type { Booking } from "@/lib/booking";
import { getTrackerDatabase } from "@/lib/tracker-db";

export const runtime = "nodejs";

export async function POST(
  _request: Request,
  context: RouteContext<"/api/admin/bookings/[id]/log-lesson">,
) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  const { id } = await context.params;
  const database = getTrackerDatabase();
  const logLesson = database.transaction(() => {
    const booking = database.prepare("SELECT * FROM bookings WHERE id = ?").get(id) as Booking | undefined;
    if (!booking) return { error: "That booking no longer exists.", status: 404 as const };
    if (booking.status !== "confirmed") {
      return { error: "Confirm the booking before logging it as a lesson.", status: 409 as const };
    }
    const existing = database.prepare("SELECT id FROM tracker_lessons WHERE booking_id = ?").get(id) as
      | { id: string }
      | undefined;
    if (existing) return { lessonId: existing.id, alreadyLogged: true };

    const now = new Date().toISOString();
    const lessonId = randomUUID();
    database
      .prepare(
        `INSERT INTO tracker_lessons
          (id, date, student, type, price, minutes, paid, method, notes, booking_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, 'Venmo', ?, ?, ?, ?)`,
      )
      .run(
        lessonId,
        booking.date,
        booking.student_name,
        booking.lesson_type,
        booking.price,
        booking.minutes,
        booking.notes,
        booking.id,
        now,
        now,
      );
    return { lessonId, alreadyLogged: false };
  });

  try {
    const result = logLesson.immediate();
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error("Could not link booking to tracker lesson.", error);
    return NextResponse.json({ error: "The lesson could not be logged." }, { status: 500 });
  }
}
