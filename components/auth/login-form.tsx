"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, LogIn, ShieldCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleButton } from "@/components/auth/google-button";

export function LoginForm({
  next,
  googleEnabled = false,
}: {
  next?: string;
  googleEnabled?: boolean;
}) {
  const router = useRouter();
  const destination = next || "/account";
  const [step, setStep] = useState<"credentials" | "verify">("credentials");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [creds, setCreds] = useState({ email: "", password: "" });

  function finish() {
    router.push(destination);
    router.refresh();
  }

  async function handleCredentials(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    setCreds({ email, password });

    const { error: signInError } = await authClient.signIn.email({
      email,
      password,
    });
    if (!signInError) {
      finish();
      return;
    }
    if (signInError.status === 403) {
      // Unverified email — switch to the 6-digit code step.
      await authClient.emailOtp.sendVerificationOtp({
        email,
        type: "email-verification",
      });
      setStep("verify");
      setInfo(`We emailed a 6-digit code to ${email}.`);
      setPending(false);
      return;
    }
    setError(signInError.message ?? "Sign-in failed. Check your credentials.");
    setPending(false);
  }

  async function handleVerify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const otp = String(new FormData(e.currentTarget).get("otp") ?? "");
    const { error: verifyError } = await authClient.emailOtp.verifyEmail({
      email: creds.email,
      otp,
    });
    if (verifyError) {
      setError(verifyError.message ?? "That code didn't work — try again.");
      setPending(false);
      return;
    }
    const { error: signInError } = await authClient.signIn.email(creds);
    if (signInError) {
      setError(signInError.message ?? "Verified — now sign in again.");
      setStep("credentials");
      setPending(false);
      return;
    }
    finish();
  }

  async function handleResend() {
    setError(null);
    await authClient.emailOtp.sendVerificationOtp({
      email: creds.email,
      type: "email-verification",
    });
    setInfo(`New code sent to ${creds.email}.`);
  }

  if (step === "verify") {
    return (
      <form onSubmit={handleVerify} className="space-y-5" noValidate>
        {info && (
          <p className="flex items-start gap-2 rounded-sm border border-gold/40 bg-gold/5 px-4 py-3 text-sm text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-gold" />
            {info}
          </p>
        )}
        <OTPField />
        {error && <FormError message={error} />}
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Verifying…" : "Verify & sign in"}
        </button>
        <button
          type="button"
          onClick={handleResend}
          className="text-xs uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-gold"
        >
          Resend code
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleCredentials} className="space-y-5" noValidate>
      {googleEnabled && (
        <>
          <GoogleButton next={destination} />
          <OrDivider label="or sign in with email" />
        </>
      )}
      <div className="space-y-2">
        <Label htmlFor="email" className="label-spaced text-muted-foreground">
          Email
        </Label>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <Label htmlFor="password" className="label-spaced text-muted-foreground">
            Password
          </Label>
          <Link
            href="/forgot-password"
            className="text-xs text-muted-foreground underline-offset-4 hover:text-gold hover:underline"
          >
            Forgot?
          </Link>
        </div>
        <Input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
        />
      </div>
      {error && <FormError message={error} />}
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Signing in…" : "Sign in"}
        <LogIn className="size-4" />
      </button>

      <div className="border-t border-border/60 pt-5">
        <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          New to TrophySim?
        </p>
        <Link
          href="/signup"
          className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-sm border border-border text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground"
        >
          Create an account
        </Link>
      </div>
    </form>
  );
}

export function OrDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.16em] text-muted-foreground/60">
      <span aria-hidden className="h-px flex-1 bg-border" />
      {label}
      <span aria-hidden className="h-px flex-1 bg-border" />
    </div>
  );
}

export const primaryButton =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-sm border border-gold bg-gold px-8 text-base font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold disabled:opacity-50";

export function OTPField() {
  return (
    <div className="space-y-2">
      <Label htmlFor="otp" className="label-spaced text-muted-foreground">
        6-digit code
      </Label>
      <Input
        id="otp"
        name="otp"
        type="text"
        inputMode="numeric"
        pattern="[0-9]{6}"
        maxLength={6}
        required
        autoComplete="one-time-code"
        placeholder="000000"
        className="text-center font-display text-2xl tracking-[0.4em]"
      />
    </div>
  );
}

export function FormError({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-sm border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
