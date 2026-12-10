import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { getTrackerDatabase } from "@/lib/tracker-db";
import { getTrackerData, insertCost, insertLesson } from "@/lib/tracker-store";
import type { TrackerCost, TrackerLesson } from "@/lib/tracker-types";
import { parseCost, parseLesson } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  return NextResponse.json(getTrackerData(getTrackerDatabase()));
}

export async function POST(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body !== "object" ||
    !("lessons" in body) ||
    !Array.isArray(body.lessons) ||
    !("costs" in body) ||
    !Array.isArray(body.costs)
  ) {
    return NextResponse.json(
      { error: "That didn't look like a backup from this page. Copy the whole Full backup block and paste it again." },
      { status: 400 },
    );
  }

  const lessons: TrackerLesson[] = [];
  for (const rawLesson of body.lessons) {
    const parsed = parseLesson(rawLesson);
    if ("error" in parsed) {
      return NextResponse.json(
        { error: "That didn't look like a backup from this page. Copy the whole Full backup block and paste it again." },
        { status: 400 },
      );
    }
    lessons.push(parsed.value);
  }

  const costs: TrackerCost[] = [];
  for (const rawCost of body.costs) {
    const parsed = parseCost(rawCost);
    if ("error" in parsed) {
      return NextResponse.json(
        { error: "That didn't look like a backup from this page. Copy the whole Full backup block and paste it again." },
        { status: 400 },
      );
    }
    costs.push(parsed.value);
  }

  const database = getTrackerDatabase();
  try {
    const restore = database.transaction(() => {
      database.exec("DELETE FROM tracker_lessons; DELETE FROM tracker_costs;");
      lessons.forEach((lesson) => insertLesson(database, lesson));
      costs.forEach((cost) => insertCost(database, cost));
    });
    restore();
  } catch (error) {
    console.error("Could not restore tracker backup.", error);
    return NextResponse.json(
      { error: "That didn't look like a backup from this page. Copy the whole Full backup block and paste it again." },
      { status: 400 },
    );
  }

  return NextResponse.json({
    message: `Restored ${lessons.length} lesson entries and ${costs.length} costs.`,
  });
}

export async function DELETE() {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  getTrackerDatabase().exec("DELETE FROM tracker_lessons; DELETE FROM tracker_costs;");
  return NextResponse.json({ ok: true });
}
