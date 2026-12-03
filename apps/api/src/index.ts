import { buildApp } from "./app";
import { createDb } from "./db/client";
import { envFromProcess } from "./env";

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) throw new Error("DATABASE_URL is required");
const { pool } = createDb(dbUrl);

const app = buildApp({ pool, env: envFromProcess() });

const port = Number(process.env.API_PORT ?? 8787);

export default {
  port,
  fetch: app.fetch,
};
