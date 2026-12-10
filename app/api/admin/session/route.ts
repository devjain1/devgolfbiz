import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  adminCookieOptions,
  createAdminSessionToken,
  hasAdminConfiguration,
  verifyAdminPasscode,
} from "@/lib/admin-auth";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { passcode?: unknown } | null;
  if (!body || typeof body.passcode !== "string" || !body.passcode) {
    return NextResponse.json({ error: "Enter the admin passcode." }, { status: 400 });
  }
  if (!hasAdminConfiguration()) {
    return NextResponse.json(
      { error: "Set ADMIN_PASSCODE and an ADMIN_SESSION_SECRET of at least 32 characters." },
      { status: 503 },
    );
  }
  if (!verifyAdminPasscode(body.passcode)) {
    return NextResponse.json({ error: "That password is not correct." }, { status: 401 });
  }

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, createAdminSessionToken(), adminCookieOptions);
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
  return NextResponse.json({ ok: true });
}
