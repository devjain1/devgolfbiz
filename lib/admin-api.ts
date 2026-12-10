import { NextResponse } from "next/server";
import { hasAdminSession } from "./admin-auth";

export async function requireAdminApi() {
  if (await hasAdminSession()) return null;
  return NextResponse.json({ error: "Admin passcode required." }, { status: 401 });
}
