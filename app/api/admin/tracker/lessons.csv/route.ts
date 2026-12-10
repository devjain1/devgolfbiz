import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { lessonsCsv } from "@/lib/tracker-csv";
import { getTrackerDatabase } from "@/lib/tracker-db";
import { getTrackerData } from "@/lib/tracker-store";

export const runtime = "nodejs";

export async function GET() {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const csv = lessonsCsv(getTrackerData(getTrackerDatabase()).lessons);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="golf-lessons.csv"',
      "Cache-Control": "no-store",
    },
  });
}
