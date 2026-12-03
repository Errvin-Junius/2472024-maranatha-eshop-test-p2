import { Hono } from "hono";
import type { AppDeps } from "./products";
import {
  adminPasswordMatches,
  clearAdminCookie,
  requireAdmin,
  setAdminCookie,
} from "../lib/auth";

export function adminAuthRoutes(deps: AppDeps): Hono {
  const routes = new Hono();

  routes.post("/admin/login", async (c) => {
    const body = (await c.req.json().catch(() => null)) as { password?: string } | null;
    const password = body?.password;
    if (typeof password !== "string" || !adminPasswordMatches(password, deps.env.adminPassword)) {
      return c.json({ error: "WRONG_PASSWORD" }, 401);
    }
    setAdminCookie(c, deps.env);
    return c.json({ ok: true });
  });

  routes.post("/admin/logout", (c) => {
    clearAdminCookie(c);
    return c.json({ ok: true });
  });

  routes.get("/admin/me", requireAdmin(deps.env), (c) => {
    return c.json({ role: "admin" });
  });

  return routes;
}
