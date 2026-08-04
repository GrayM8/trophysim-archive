"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db, schema } from "@/lib/db";

const USERNAME = /^[a-z0-9][a-z0-9-]{2,29}$/;

/** Route/brand collisions and obvious impersonation targets. */
const RESERVED = new Set([
  "admin", "account", "api", "builder", "builds", "compare", "contact",
  "guides", "login", "logout", "parts", "privacy", "services", "settings",
  "showcase", "signup", "trophysim", "u", "about", "support", "mod",
  "moderator", "staff", "team",
]);

export type UsernameResult =
  | { ok: true; username: string }
  | { ok: false; error: string };

/**
 * Claim the signed-in user's public handle. Handles are PERMANENT once set
 * (moderation/attribution stability — display names can change, handles
 * can't). Only the claim path exists; there is no change path.
 */
export async function setUsername(raw: string): Promise<UsernameResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, error: "Sign in first." };

  const me = await db.query.user.findFirst({
    where: eq(schema.user.id, session.user.id),
    columns: { username: true },
  });
  if (me?.username) {
    return {
      ok: false,
      error: "Handles are permanent once claimed and can't be changed.",
    };
  }

  const username = raw.trim().toLowerCase();
  if (!USERNAME.test(username)) {
    return {
      ok: false,
      error:
        "3–30 characters: lowercase letters, numbers, hyphens; must start with a letter or number.",
    };
  }
  if (RESERVED.has(username)) {
    return { ok: false, error: "That handle is reserved." };
  }

  try {
    await db
      .update(schema.user)
      .set({ username })
      .where(eq(schema.user.id, session.user.id));
  } catch (err) {
    const e = err as { code?: unknown; cause?: { code?: unknown } };
    if (e.code === "23505" || e.cause?.code === "23505") {
      return { ok: false, error: "That handle is taken." };
    }
    console.error("[account] setUsername failed:", err);
    return { ok: false, error: "Something went wrong — try again." };
  }

  revalidatePath("/account");
  revalidatePath(`/u/${username}`);
  revalidatePath("/builds");
  return { ok: true, username };
}