import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Sign in | TrophySim",
  robots: { index: false, follow: true },
};

const googleEnabled = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
);

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  // Only allow same-site redirect targets.
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : undefined;

  return (
    <main className="mx-auto flex min-h-[70svh] w-full max-w-md flex-col justify-center px-6 py-16">
      <div className="rounded-sm border border-border/70 bg-card p-8">
        <span className="label-spaced text-gold">TrophySim</span>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
          Sign in
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Saved builds, reviews, and the community.
        </p>
        <div className="mt-6">
          <LoginForm next={safeNext} googleEnabled={googleEnabled} />
        </div>
      </div>
    </main>
  );
}
