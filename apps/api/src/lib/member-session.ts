import { createHmac } from "crypto";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Context } from "hono";
import type { Env } from "../env";

export const MEMBER_COOKIE = "member_session";

export function memberToken(secret: string, memberId: number): string {
  return createHmac("sha256", secret)
    .update(`member-${memberId}`)
    .digest("base64url");
}

export function memberIdFromCookie(c: Context, env: Env): number | null {
  const token = getCookie(c, MEMBER_COOKIE);
  if (!token) return null;
  for (let id = 1; id <= 10000; id++) {
    if (memberToken(env.adminSessionSecret, id) === token) return id;
  }
  return null;
}

export function setMemberCookie(c: Context, env: Env, memberId: number) {
  setCookie(c, MEMBER_COOKIE, memberToken(env.adminSessionSecret, memberId), {
    path: "/",
    httpOnly: true,
    sameSite: "Lax" as const,
    maxAge: 30 * 24 * 60 * 60, // 30 hari
    secure: process.env.NODE_ENV === "production",
  });
}

export function clearMemberCookie(c: Context) {
  deleteCookie(c, MEMBER_COOKIE, { path: "/" });
}
