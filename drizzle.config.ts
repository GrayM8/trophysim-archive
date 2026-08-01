import { readFileSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// drizzle-kit only auto-loads .env; this project keeps env in .env.local
// (managed by `vercel env pull`), so load it here without adding a dep.
try {
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)="?([^"]*)"?$/);
    if (match && !(match[1] in process.env)) process.env[match[1]] = match[2];
  }
} catch {
  // No .env.local (CI) — rely on real env vars.
}

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    // Direct (unpooled) connection for schema operations, per Neon guidance.
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL!,
  },
});
