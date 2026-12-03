import { timingSafeEqual } from "crypto";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Context, MiddlewareHandler } from "hono";
import { createHmac } from "crypto";
import type { Env } from "../env";

export const ADMIN_COOKIE = "admin_session";

export function adminToken(secret: string): string {
  return createHmac("sha256", secret).update("admin-session").digest("base64url");
}

export function adminPasswordMatches(input: string, expected: string): boolean {
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function adminCookieOptions(env: Env) {
  return {
    path: "/",
    httpOnly: true,
    sameSite: "Lax" as const,
    maxAge: 8 * 60 * 60, // 8 jam
    secure: process.env.NODE_ENV === "production",
  };
}

export function requireAdmin(env: Env): MiddlewareHandler {
  return async (c: Context, next) => {
    const token = getCookie(c, ADMIN_COOKIE);
    if (!token || token !== adminToken(env.adminSessionSecret)) {
      return c.json({ error: "UNAUTHORIZED" }, 401);
    }
    await next();
  };
}

export function setAdminCookie(c: Context, env: Env) {
  setCookie(c, ADMIN_COOKIE, adminToken(env.adminSessionSecret), adminCookieOptions(env));
}

export function clearAdminCookie(c: Context) {
  deleteCookie(c, ADMIN_COOKIE, { path: "/" });
}
