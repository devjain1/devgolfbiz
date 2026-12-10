import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { getTrackerDatabase } from "@/lib/tracker-db";
import { insertLesson, updateLesson } from "@/lib/tracker-store";
import type { TrackerLesson } from "@/lib/tracker-types";
import { parseLesson } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const parsed = parseLesson(await request.json().catch(() => null));
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    insertLesson(getTrackerDatabase(), parsed.value);
    return NextResponse.json({ lesson: parsed.value }, { status: 201 });
  } catch (error) {
    console.error("Could not save tracker lesson.", error);
    return NextResponse.json({ error: "This lesson could not be saved." }, { status: 409 });
  }
}

export async function PUT(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => null);
  const id = body && typeof body === "object" && "id" in body ? String(body.id) : "";
  if (!id) return NextResponse.json({ error: "Choose a lesson entry to update." }, { status: 400 });

  const database = getTrackerDatabase();
  const stored = database.prepare("SELECT * FROM tracker_lessons WHERE id = ?").get(id) as
    | (Omit<TrackerLesson, "paid"> & { paid: number })
    | undefined;
  if (!stored) return NextResponse.json({ error: "That lesson entry no longer exists." }, { status: 404 });

  const existing: TrackerLesson = { ...stored, paid: stored.paid === 1 };
  const parsed = parseLesson(body, existing);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    updateLesson(database, parsed.value);
    return NextResponse.json({ lesson: parsed.value });
  } catch (error) {
    console.error("Could not update tracker lesson.", error);
    return NextResponse.json({ error: "This lesson could not be updated." }, { status: 409 });
  }
}

export async function DELETE(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Choose a lesson entry to delete." }, { status: 400 });

  const result = getTrackerDatabase().prepare("DELETE FROM tracker_lessons WHERE id = ?").run(id);
  if (result.changes === 0) {
    return NextResponse.json({ error: "That lesson entry no longer exists." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
