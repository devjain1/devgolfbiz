import { NextResponse } from "next/server";
import { escapeCalendarText, toPacificUtc, type Booking } from "@/lib/booking";
import { getTrackerDatabase } from "@/lib/tracker-db";

export const runtime = "nodejs";

export async function GET(_request: Request, context: RouteContext<"/api/booking/[id]/calendar">) {
  const { id } = await context.params;
  const booking = getTrackerDatabase().prepare("SELECT * FROM bookings WHERE id = ?").get(id) as
    | Booking
    | undefined;
  if (!booking || booking.status === "cancelled") {
    return NextResponse.json({ error: "That booking is no longer available." }, { status: 404 });
  }

  const start = toPacificUtc(booking.date, booking.start_time);
  const end = new Date(start.getTime() + booking.minutes * 60_000);
  const formatDate = (value: Date) => value.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Fairway Golf Lessons//Booking//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${booking.id}@devgolfbiz`,
    `DTSTAMP:${formatDate(new Date())}`,
    `DTSTART:${formatDate(start)}`,
    `DTEND:${formatDate(end)}`,
    `SUMMARY:${escapeCalendarText(`Golf lesson request: ${booking.lesson_label}`)}`,
    `DESCRIPTION:${escapeCalendarText(`Booking request for ${booking.student_name}. Status: ${booking.status}.`)}`,
    "LOCATION:San Juan Capistrano, CA",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  return new NextResponse(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="golf-lesson-${booking.date}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
