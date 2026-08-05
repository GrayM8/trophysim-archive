/**
 * Create (or promote) an admin account for the configurator admin UI.
 * Public signup is disabled in the app's auth instance, so this script uses
 * a local instance with signup enabled, then promotes the user to admin.
 *
 * Usage: npm run admin:create -- <email> <password> [name]
 */
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";

async function main() {
  const [email, password, name] = process.argv.slice(2);
  if (!email || !password) {
    console.error("Usage: npm run admin:create -- <email> <password> [name]");
    process.exit(1);
  }
  if (password.length < 8) {
    console.error("Password must be at least 8 characters.");
    process.exit(1);
  }

  const seedAuth = betterAuth({
    database: drizzleAdapter(db, { provider: "pg", schema }),
    secret: process.env.BETTER_AUTH_SECRET,
    emailAndPassword: { enabled: true },
  });

  const existing = await db.query.user.findFirst({
    where: eq(schema.user.email, email),
  });

  if (!existing) {
    await seedAuth.api.signUpEmail({
      body: { email, password, name: name ?? email.split("@")[0] },
    });
  }

  await db
    .update(schema.user)
    .set({ role: "admin", emailVerified: true })
    .where(eq(schema.user.email, email));

  console.log(
    existing
      ? `Promoted existing user to admin: ${email}`
      : `Admin account created: ${email}`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
