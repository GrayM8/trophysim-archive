import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin, emailOTP } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { db, schema } from "@/lib/db";
import { sendOTPEmail } from "@/lib/auth-email";

/**
 * Server auth instance. Public email/password signup is open (site-wide
 * accounts for saved builds and, later, uploads/comments/reviews). Email
 * verification uses 6-digit OTP codes — never magic links. Admin role is
 * only granted via `npm run admin:create -- <email> <password>`.
 */
export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  secret: process.env.BETTER_AUTH_SECRET,
  // Local dev sets this in .env.local; production sets it in Vercel env
  // (https://www.trophysim.com). Falls back to request-derived origin.
  baseURL: process.env.BETTER_AUTH_URL,
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
  },
  // Google sign-in activates automatically once OAuth credentials exist
  // (Google Cloud Console → OAuth client → redirect URI
  // <site>/api/auth/callback/google). Absent creds = email/password only.
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        socialProviders: {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          },
        },
      }
    : {}),
  session: {
    cookieCache: { enabled: true, maxAge: 60 * 5 },
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 60 * 10,
      sendVerificationOnSignUp: true,
      async sendVerificationOTP({ email, otp, type }) {
        await sendOTPEmail(email, otp, type);
      },
    }),
    admin(),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
