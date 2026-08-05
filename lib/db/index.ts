import { Pool } from "pg";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { attachDatabasePool } from "@vercel/functions";
import * as schema from "./schema";

/**
 * Pooled Neon connection (DATABASE_URL is the -pooler endpoint) via
 * node-postgres, per Neon's recommendation for Vercel Fluid compute.
 * The global cache prevents pool exhaustion from dev-server hot reloads.
 */
const globalForDb = globalThis as unknown as { __trophyPool?: Pool };

/**
 * Pin sslmode=verify-full explicitly. pg currently treats "require" as an
 * alias for verify-full but will downgrade it to weaker libpq semantics in
 * pg v9 — declaring it locks in cert + hostname verification and silences
 * the SECURITY WARNING the driver prints on every process start.
 */
function pinSslMode(url: string | undefined): string | undefined {
  if (!url) return url;
  return url.replace(/sslmode=(prefer|require|verify-ca)\b/, "sslmode=verify-full");
}

function createPool() {
  const pool = new Pool({
    connectionString: pinSslMode(process.env.DATABASE_URL),
    max: 5,
  });
  attachDatabasePool(pool);
  return pool;
}

const pool = globalForDb.__trophyPool ?? createPool();
if (process.env.NODE_ENV !== "production") globalForDb.__trophyPool = pool;

export const db: NodePgDatabase<typeof schema> = drizzle(pool, { schema });
export { schema };
