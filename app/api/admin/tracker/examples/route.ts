import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { getTrackerDatabase } from "@/lib/tracker-db";
import { insertCost, insertLesson } from "@/lib/tracker-store";
import type { TrackerLesson } from "@/lib/tracker-types";
import { parseCost, parseLesson } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => null);
  const date = body && typeof body === "object" && "date" in body ? body.date : "";
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Date needs to look like 2026-11-25." }, { status: 400 });
  }

  const database = getTrackerDatabase();
  const lessonCount = (database.prepare("SELECT COUNT(*) AS count FROM tracker_lessons").get() as { count: number }).count;
  const costCount = (database.prepare("SELECT COUNT(*) AS count FROM tracker_costs").get() as { count: number }).count;
  if (lessonCount || costCount) {
    return NextResponse.json({ error: "Example rows are only available when the tracker is empty." }, { status: 409 });
  }

  const examples = [
    { id: `ex-${randomUUID()}`, date, student: "Example Student A", type: "60", price: 50, minutes: 60, paid: true, method: "Venmo", notes: "" },
    { id: `ex-${randomUUID()}`, date, student: "Example Student B", type: "pack4", price: 180, minutes: 0, paid: true, method: "Zelle", notes: "" },
    { id: `ex-${randomUUID()}`, date, student: "Example Student B", type: "packuse", price: 0, minutes: 60, paid: true, method: "Package credit", notes: "" },
    { id: `ex-${randomUUID()}`, date, student: "Example Student C", type: "30", price: 30, minutes: 30, paid: false, method: "Cash", notes: "" },
  ];
  const parsedLessons: TrackerLesson[] = [];
  for (const lesson of examples) {
    const parsed = parseLesson(lesson);
    if ("error" in parsed) {
      return NextResponse.json({ error: "The example rows could not be created." }, { status: 500 });
    }
    parsedLessons.push(parsed.value);
  }
  const parsedCost = parseCost({
    id: `ex-${randomUUID()}`,
    date,
    category: "Range balls",
    amount: 12,
    note: "",
  });
  if ("error" in parsedCost) {
    return NextResponse.json({ error: "The example rows could not be created." }, { status: 500 });
  }

  try {
    const loadExamples = database.transaction(() => {
      parsedLessons.forEach((lesson) => insertLesson(database, lesson));
      insertCost(database, parsedCost.value);
    });
    loadExamples();
  } catch (error) {
    console.error("Could not load tracker example rows.", error);
    return NextResponse.json({ error: "The example rows could not be created." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  const database = getTrackerDatabase();
  const removeExamples = database.transaction(() => {
    database.prepare("DELETE FROM tracker_lessons WHERE id LIKE 'ex-%'").run();
    database.prepare("DELETE FROM tracker_costs WHERE id LIKE 'ex-%'").run();
  });
  removeExamples();
  return NextResponse.json({ ok: true });
}
