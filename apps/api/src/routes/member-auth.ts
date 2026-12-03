import { Hono } from "hono";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import * as schema from "../db/schema";
import type { AppDeps } from "./products";
import {
  clearMemberCookie,
  memberIdFromCookie,
  setMemberCookie,
} from "../lib/member-session";

const registerSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email().max(160),
  password: z.string().min(6).max(100),
});

const loginSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(1).max(100),
});

export function memberAuthRoutes(deps: AppDeps): Hono {
  const db = drizzle(deps.pool, { schema, mode: "default" });

  const routes = new Hono();

  routes.post("/auth/register", async (c) => {
    const parsed = registerSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json({ error: "VALIDATION" }, 400);
    }
    const { name, email, password } = parsed.data;
    const existing = await db
      .select({ id: schema.members.id })
      .from(schema.members)
      .where(eq(schema.members.email, email))
      .limit(1);
    if (existing.length > 0) {
      return c.json({ error: "EMAIL_TAKEN" }, 409);
    }
    const passwordHash = await Bun.password.hash(password);
    const [created] = await db
      .insert(schema.members)
      .values({ name, email, passwordHash });
    const memberId = created.insertId;
    setMemberCookie(c, deps.env, memberId);
    return c.json({ id: memberId, name }, 201);
  });

  routes.post("/auth/login", async (c) => {
    const parsed = loginSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json({ error: "VALIDATION" }, 400);
    }
    const { email, password } = parsed.data;
    const [member] = await db
      .select()
      .from(schema.members)
      .where(eq(schema.members.email, email))
      .limit(1);
    if (!member || !(await Bun.password.verify(password, member.passwordHash))) {
      return c.json({ error: "WRONG_CREDENTIALS" }, 401);
    }
    setMemberCookie(c, deps.env, member.id);
    return c.json({ name: member.name });
  });

  routes.post("/auth/logout", (c) => {
    clearMemberCookie(c);
    return c.json({ ok: true });
  });

  routes.get("/auth/me", async (c) => {
    const memberId = memberIdFromCookie(c, deps.env);
    if (memberId === null) {
      return c.json({ error: "UNAUTHORIZED" }, 401);
    }
    const [member] = await db
      .select()
      .from(schema.members)
      .where(eq(schema.members.id, memberId))
      .limit(1);
    if (!member) {
      return c.json({ error: "UNAUTHORIZED" }, 401);
    }
    return c.json({ id: member.id, name: member.name });
  });

  return routes;
}
