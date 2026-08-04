import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = {
  title: "Reset password | TrophySim",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex min-h-[70svh] w-full max-w-md flex-col justify-center px-6 py-16">
      <div className="rounded-sm border border-border/70 bg-card p-8">
        <span className="label-spaced text-gold">TrophySim</span>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
          Reset your password
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          We&rsquo;ll email you a 6-digit code.
        </p>
        <div className="mt-6">
          <ForgotPasswordForm />
        </div>
      </div>
    </main>
  );
}
