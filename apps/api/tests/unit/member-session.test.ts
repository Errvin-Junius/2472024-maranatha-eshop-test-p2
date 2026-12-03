import { Hono } from "hono";
import { describe, test, expect } from "bun:test";
import {
  MEMBER_COOKIE,
  memberToken,
  memberIdFromCookie,
} from "../../src/lib/member-session";
import type { Env } from "../../src/env";

const env = {
  adminSessionSecret: "test-secret",
} as Env;

describe("sesi member", () => {
  test("memberToken konsisten untuk secret dan ID yang sama", () => {
    expect(memberToken(env.adminSessionSecret, 42)).toBe(
      memberToken(env.adminSessionSecret, 42),
    );
    expect(memberToken(env.adminSessionSecret, 42)).not.toBe(
      memberToken(env.adminSessionSecret, 43),
    );
  });

  test("token menghasilkan member ID yang benar", async () => {
    const app = new Hono();

    app.get("/", (c) => {
      return c.json({ id: memberIdFromCookie(c, env) });
    });

    const token = memberToken(env.adminSessionSecret, 42);
    const res = await app.request("/", {
      headers: { cookie: `${MEMBER_COOKIE}=${token}` },
    });
    expect(await res.json()).toEqual({ id: 42 });
  });

  test("cookie salah atau tidak ada menghasilkan null", async () => {
    const app = new Hono();

    app.get("/", (c) => c.json({ id: memberIdFromCookie(c, env) }));

    const invalidCookie = await app.request("/", {
      headers: { cookie: `${MEMBER_COOKIE}=invalid-token` },
    });
    expect(await invalidCookie.json()).toEqual({ id: null });

    const noCookie = await app.request("/");
    expect(await noCookie.json()).toEqual({ id: null });
  });
});