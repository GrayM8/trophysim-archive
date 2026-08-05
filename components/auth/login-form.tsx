"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  const cooldown = useResendCooldown();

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
      cooldown.start();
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
    if (cooldown.remaining > 0) return;
    setError(null);
    await authClient.emailOtp.sendVerificationOtp({
      email: creds.email,
      type: "email-verification",
    });
    cooldown.start();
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
          disabled={cooldown.remaining > 0}
          className="text-xs uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-gold disabled:pointer-events-none disabled:opacity-50"
        >
          {cooldown.remaining > 0
            ? `Resend code in ${cooldown.remaining}s`
            : "Resend code"}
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

/** Six distinct digit boxes with auto-advance, backspace nav, and paste. */
export function OTPField() {
  const [digits, setDigits] = useState<string[]>(() => Array(6).fill(""));
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  function fillFrom(start: number, value: string) {
    setDigits((prev) => {
      const next = [...prev];
      for (let i = 0; i < value.length && start + i < 6; i++) {
        next[start + i] = value[i];
      }
      return next;
    });
    refs.current[Math.min(start + value.length, 5)]?.focus();
  }

  function handleChange(index: number, raw: string) {
    const value = raw.replace(/\D/g, "");
    if (!value) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }
    fillFrom(index, value);
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      e.preventDefault();
      refs.current[index - 1]?.focus();
      setDigits((prev) => {
        const next = [...prev];
        next[index - 1] = "";
        return next;
      });
    } else if (e.key === "ArrowLeft" && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      refs.current[index + 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted) {
      e.preventDefault();
      fillFrom(0, pasted);
    }
  }

  return (
    <div className="space-y-2">
      <Label className="label-spaced text-muted-foreground">6-digit code</Label>
      <div className="flex justify-between gap-2" onPaste={handlePaste}>
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={digit}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onFocus={(e) => e.target.select()}
            type="text"
            inputMode="numeric"
            maxLength={6}
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={`Digit ${i + 1}`}
            className="h-14 w-12 rounded-sm border border-input bg-background text-center font-display text-2xl outline-none transition-colors focus-visible:border-gold focus-visible:ring-3 focus-visible:ring-gold/30"
          />
        ))}
      </div>
      <input type="hidden" name="otp" value={digits.join("")} />
    </div>
  );
}

/** Client-side resend gate: 10s between code sends. */
export function useResendCooldown(seconds = 10) {
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (remaining <= 0) return;
    const timer = setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);
  const start = useCallback(() => setRemaining(seconds), [seconds]);
  return { remaining, start };
}

export function FormError({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-sm border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
