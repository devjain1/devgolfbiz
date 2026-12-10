import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_SESSION_COOKIE = "devgolf_admin_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;

export function hasAdminConfiguration() {
  return Boolean(
    process.env.ADMIN_PASSCODE &&
      process.env.ADMIN_SESSION_SECRET &&
      process.env.ADMIN_SESSION_SECRET.length >= 32,
  );
}

export function verifyAdminPasscode(candidate: string) {
  const configuredPasscode = process.env.ADMIN_PASSCODE;
  if (!configuredPasscode || !hasAdminConfiguration()) return false;

  const candidateHash = createHash("sha256").update(candidate).digest();
  const configuredHash = createHash("sha256").update(configuredPasscode).digest();
  return timingSafeEqual(candidateHash, configuredHash);
}

export function createAdminSessionToken() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must be set to at least 32 characters.");
  }

  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const signature = createHmac("sha256", secret)
    .update(String(expiresAt))
    .digest("base64url");
  return `${expiresAt}.${signature}`;
}

export async function hasAdminSession() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32 || !process.env.ADMIN_PASSCODE) return false;

  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token || !/^\d+\.[A-Za-z0-9_-]+$/.test(token)) return false;

  const [expiresAt, signature] = token.split(".");
  if (Number(expiresAt) <= Math.floor(Date.now() / 1000)) return false;

  const expected = createHmac("sha256", secret).update(expiresAt).digest();
  const received = Buffer.from(signature, "base64url");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export const adminCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
  maxAge: SESSION_TTL_SECONDS,
};
