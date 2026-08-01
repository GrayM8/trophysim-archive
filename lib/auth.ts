import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { db, schema } from "@/lib/db";

/**
 * Server auth instance. v1 is admin-only: public signup is disabled and
 * accounts are created with `npm run admin:create -- <email> <password>`.
 * Public configurator users stay anonymous (builds are permalink-shared).
 */
export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  secret: process.env.BETTER_AUTH_SECRET,
  // Local dev sets this in .env.local; production sets it in Vercel env
  // (https://www.trophysim.com). Falls back to request-derived origin.
  baseURL: process.env.BETTER_AUTH_URL,
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },
  session: {
    cookieCache: { enabled: true, maxAge: 60 * 5 },
  },
  plugins: [admin(), nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
