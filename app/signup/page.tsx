import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = {
  title: "Create an account | TrophySim",
  robots: { index: false, follow: true },
};

const googleEnabled = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
);

export default function SignupPage() {
  return (
    <main className="mx-auto flex min-h-[70svh] w-full max-w-md flex-col justify-center px-6 py-16">
      <div className="rounded-sm border border-border/70 bg-card p-8">
        <span className="label-spaced text-gold">TrophySim</span>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
          Create an account
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Save and share rig builds, publish your finished rig, and review
          parts. Email verification is a 6-digit code — no login links.
        </p>
        <div className="mt-6">
          <SignupForm googleEnabled={googleEnabled} />
        </div>
      </div>
    </main>
  );
}
