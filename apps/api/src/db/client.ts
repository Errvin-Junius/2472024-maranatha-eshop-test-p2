import { drizzle } from "drizzle-orm/mysql2";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { createPool } from "mysql2/promise";
import * as schema from "./schema";

export type DrizzleDb = MySql2Database<typeof schema>;

export function createDb(url: string) {
  // lokal (docker): mysql8 default caching_sha2_password butuh allowPublicKeyRetrieval tanpa TLS
  const pool = createPool({ uri: url, allowPublicKeyRetrieval: true });
  return { db: drizzle(pool, { schema, mode: "default" }) as DrizzleDb, pool };
}
