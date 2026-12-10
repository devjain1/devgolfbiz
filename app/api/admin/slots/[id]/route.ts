import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { getTrackerDatabase } from "@/lib/tracker-db";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  context: RouteContext<"/api/admin/slots/[id]">,
) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  const { id } = await context.params;
  const result = getTrackerDatabase().prepare("DELETE FROM blocked_slots WHERE id = ?").run(id);
  if (!result.changes) return NextResponse.json({ error: "That blocked time no longer exists." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
