import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { getTrackerDatabase } from "@/lib/tracker-db";

export const runtime = "nodejs";

export async function GET() {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  const lessonTypes = getTrackerDatabase()
    .prepare(
      `SELECT key, label, price, minutes, active FROM booking_lesson_types
       ORDER BY CASE key WHEN '30' THEN 1 WHEN '60' THEN 2 WHEN '90' THEN 3
         WHEN 'buddy' THEN 4 WHEN 'clinic' THEN 5 WHEN 'nine' THEN 6 ELSE 99 END`,
    )
    .all();
  return NextResponse.json({ lessonTypes });
}

export async function PATCH(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !("key" in body) || !("price" in body)) {
    return NextResponse.json({ error: "Choose a lesson and enter a price." }, { status: 400 });
  }
  const { key, price } = body;
  if (typeof key !== "string" || typeof price !== "number" || !Number.isFinite(price) || price < 0 || price > 10000) {
    return NextResponse.json({ error: "Price must be a number from $0 to $10,000." }, { status: 400 });
  }

  const database = getTrackerDatabase();
  const result = database.prepare("UPDATE booking_lesson_types SET price = ? WHERE key = ?").run(price, key);
  if (result.changes === 0) {
    return NextResponse.json({ error: "That lesson type does not exist." }, { status: 404 });
  }
  const lessonType = database
    .prepare("SELECT key, label, price, minutes, active FROM booking_lesson_types WHERE key = ?")
    .get(key);
  return NextResponse.json({ lessonType });
}
