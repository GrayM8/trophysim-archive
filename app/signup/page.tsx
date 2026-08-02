import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = {
  title: "Create an account | TrophySim",
  robots: { index: false, follow: true },
};

export default function SignupPage() {
  return (
    <main className="mx-auto flex min-h-[60svh] w-full max-w-md flex-col justify-center px-6 py-24">
      <span className="label-spaced text-gold">TrophySim</span>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
        Create an account
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Save and share rig builds — and soon, upload your finished rig and
        review parts. We verify your email with a 6-digit code.
      </p>
      <div className="mt-8">
        <SignupForm />
      </div>
    </main>
  );
}
