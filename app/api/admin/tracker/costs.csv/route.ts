import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { costsCsv } from "@/lib/tracker-csv";
import { getTrackerDatabase } from "@/lib/tracker-db";
import { getTrackerData } from "@/lib/tracker-store";

export const runtime = "nodejs";

export async function GET() {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const csv = costsCsv(getTrackerData(getTrackerDatabase()).costs);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="golf-costs.csv"',
      "Cache-Control": "no-store",
    },
  });
}
