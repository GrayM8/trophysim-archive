import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Sign in | TrophySim",
  robots: { index: false, follow: true },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  // Only allow same-site redirect targets.
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : undefined;

  return (
    <main className="mx-auto flex min-h-[60svh] w-full max-w-md flex-col justify-center px-6 py-24">
      <span className="label-spaced text-gold">TrophySim</span>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
        Sign in
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Saved builds, and soon: uploads, comments, and part reviews.
      </p>
      <div className="mt-8">
        <LoginForm next={safeNext} />
      </div>
    </main>
  );
}
