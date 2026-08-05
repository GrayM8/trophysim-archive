"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, ShieldCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  FormError,
  OTPField,
  primaryButton,
} from "@/components/auth/login-form";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "reset">("email");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [email, setEmail] = useState("");

  async function handleEmail(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const value = String(new FormData(e.currentTarget).get("email") ?? "");
    setEmail(value);
    await authClient.emailOtp.sendVerificationOtp({
      email: value,
      type: "forget-password",
    });
    // Always advance — don't leak whether the account exists.
    setStep("reset");
    setInfo(`If an account exists for ${value}, a 6-digit code is on its way.`);
    setPending(false);
  }

  async function handleReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(e.currentTarget);
    const otp = String(form.get("otp") ?? "");
    const password = String(form.get("password") ?? "");
    const { error: resetError } = await authClient.emailOtp.resetPassword({
      email,
      otp,
      password,
    });
    if (resetError) {
      setError(resetError.message ?? "That code didn't work — try again.");
      setPending(false);
      return;
    }
    router.push("/login");
  }

  if (step === "reset") {
    return (
      <form onSubmit={handleReset} className="space-y-5" noValidate>
        {info && (
          <p className="flex items-start gap-2 rounded-sm border border-gold/40 bg-gold/5 px-4 py-3 text-sm text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-gold" />
            {info}
          </p>
        )}
        <OTPField />
        <div className="space-y-2">
          <Label htmlFor="password" className="label-spaced text-muted-foreground">
            New password
          </Label>
          <Input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
          />
        </div>
        {error && <FormError message={error} />}
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Resetting…" : "Reset password"}
          <KeyRound className="size-4" />
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleEmail} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label htmlFor="email" className="label-spaced text-muted-foreground">
          Email
        </Label>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </div>
      {error && <FormError message={error} />}
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Sending…" : "Send reset code"}
      </button>
      <p className="text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link
          href="/login"
          className="font-medium text-gold underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
