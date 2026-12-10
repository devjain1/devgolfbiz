import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { getTrackerDatabase } from "@/lib/tracker-db";
import { getTrackerData } from "@/lib/tracker-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  return NextResponse.json(getTrackerData(getTrackerDatabase()));
}
