import { NextResponse } from "next/server";
import { getAvailableSlots, getPacificToday, isValidCalendarDate, type Booking } from "@/lib/booking";
import { requireAdminApi } from "@/lib/admin-api";
import { getTrackerDatabase } from "@/lib/tracker-db";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/admin/bookings/[id]">,
) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  const { id } = await context.params;
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !("status" in body)) {
    return NextResponse.json({ error: "Choose a booking status." }, { status: 400 });
  }
  const status = body.status;
  if (status !== "confirmed" && status !== "cancelled") {
    return NextResponse.json({ error: "Choose confirm or cancel." }, { status: 400 });
  }

  const database = getTrackerDatabase();
  const changeStatus = database.transaction(() => {
    const booking = database.prepare("SELECT * FROM bookings WHERE id = ?").get(id) as Booking | undefined;
    if (!booking) return { error: "That booking no longer exists.", status: 404 as const };
    if (status === "confirmed" && booking.status === "cancelled") {
      if (!isValidCalendarDate(booking.date) || booking.date < getPacificToday()) {
        return { error: "A past booking cannot be confirmed.", status: 409 as const };
      }
      const available = getAvailableSlots(database, booking.date, booking.minutes).some(
        (slot) => slot.time === booking.start_time && slot.available,
      );
      if (!available) return { error: "That time is no longer available.", status: 409 as const };
    }
    database
      .prepare("UPDATE bookings SET status = ?, updated_at = ? WHERE id = ?")
      .run(status, new Date().toISOString(), id);
    return { booking: { ...booking, status, updated_at: new Date().toISOString() } };
  });

  const result = changeStatus.immediate();
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ booking: result.booking });
}
