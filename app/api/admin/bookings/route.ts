import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { getTrackerDatabase } from "@/lib/tracker-db";
import type { Booking } from "@/lib/booking";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const bookings = getTrackerDatabase()
    .prepare("SELECT * FROM bookings ORDER BY date DESC, start_time DESC, created_at DESC")
    .all() as Booking[];
  return NextResponse.json({ bookings });
}
