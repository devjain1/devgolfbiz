import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { getTrackerDatabase } from "@/lib/tracker-db";
import { insertCost, updateCost } from "@/lib/tracker-store";
import type { TrackerCost } from "@/lib/tracker-types";
import { parseCost } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const parsed = parseCost(await request.json().catch(() => null));
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    insertCost(getTrackerDatabase(), parsed.value);
    return NextResponse.json({ cost: parsed.value }, { status: 201 });
  } catch (error) {
    console.error("Could not save tracker cost.", error);
    return NextResponse.json({ error: "This cost could not be saved." }, { status: 409 });
  }
}

export async function PUT(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => null);
  const id = body && typeof body === "object" && "id" in body ? String(body.id) : "";
  if (!id) return NextResponse.json({ error: "Choose a cost entry to update." }, { status: 400 });

  const database = getTrackerDatabase();
  const existing = database.prepare("SELECT * FROM tracker_costs WHERE id = ?").get(id) as
    | TrackerCost
    | undefined;
  if (!existing) return NextResponse.json({ error: "That cost entry no longer exists." }, { status: 404 });

  const parsed = parseCost(body, existing);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    updateCost(database, parsed.value);
    return NextResponse.json({ cost: parsed.value });
  } catch (error) {
    console.error("Could not update tracker cost.", error);
    return NextResponse.json({ error: "This cost could not be updated." }, { status: 409 });
  }
}

export async function DELETE(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Choose a cost entry to delete." }, { status: 400 });

  const result = getTrackerDatabase().prepare("DELETE FROM tracker_costs WHERE id = ?").run(id);
  if (result.changes === 0) {
    return NextResponse.json({ error: "That cost entry no longer exists." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
