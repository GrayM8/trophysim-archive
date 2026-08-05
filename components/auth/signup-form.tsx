"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, UserPlus } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { track } from "@/lib/analytics";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  FormError,
  OrDivider,
  OTPField,
  primaryButton,
  useResendCooldown,
} from "@/components/auth/login-form";
import { GoogleButton } from "@/components/auth/google-button";

export function SignupForm({
  googleEnabled = false,
}: {
  googleEnabled?: boolean;
}) {
  const router = useRouter();
  const [step, setStep] = useState<"details" | "verify">("details");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [creds, setCreds] = useState({ email: "", password: "" });
  const [agreed, setAgreed] = useState(false);
  const cooldown = useResendCooldown();

  const AGREE_ERROR =
    "Please agree to the Terms of Service and Privacy Policy to continue.";

  async function handleDetails(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!agreed) {
      setError(AGREE_ERROR);
      return;
    }
    setPending(true);
    const form = new FormData(e.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    setCreds({ email, password });

    const { error: signUpError } = await authClient.signUp.email({
      name,
      email,
      password,
    });
    if (signUpError) {
      setError(signUpError.message ?? "Sign-up failed — try again.");
      setPending(false);
      return;
    }
    // The verification OTP is auto-sent on signup.
    cooldown.start();
    setStep("verify");
    setInfo(`We emailed a 6-digit code to ${email}.`);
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
    track("account_created", {});
    const { error: signInError } = await authClient.signIn.email(creds);
    if (signInError) {
      router.push("/login");
      return;
    }
    router.push("/account");
    router.refresh();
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
          {pending ? "Verifying…" : "Verify email"}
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

  const agreeCheckbox = (
    <label className="flex cursor-pointer items-start gap-2.5">
      <input
        type="checkbox"
        checked={agreed}
        onChange={(e) => {
          setAgreed(e.target.checked);
          if (e.target.checked) setError(null);
        }}
        className="mt-0.5 size-4 accent-gold"
      />
      <span className="text-sm text-muted-foreground">
        I agree to the{" "}
        <Link
          href="/terms"
          target="_blank"
          className="font-medium text-gold underline underline-offset-4 hover:text-gold-soft"
        >
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link
          href="/privacy"
          target="_blank"
          className="font-medium text-gold underline underline-offset-4 hover:text-gold-soft"
        >
          Privacy Policy
        </Link>
        .
      </span>
    </label>
  );

  return (
    <form onSubmit={handleDetails} className="space-y-5" noValidate>
      {agreeCheckbox}
      {googleEnabled && (
        <>
          {/* Capture-phase gate: Google sign-up also requires the acknowledgment. */}
          <div
            onClickCapture={(e) => {
              if (!agreed) {
                e.preventDefault();
                e.stopPropagation();
                setError(AGREE_ERROR);
              }
            }}
          >
            <GoogleButton label="Sign up with Google" />
          </div>
          <OrDivider label="or sign up with email" />
        </>
      )}
      <div className="space-y-2">
        <Label htmlFor="name" className="label-spaced text-muted-foreground">
          Name
        </Label>
        <Input id="name" name="name" required autoComplete="name" placeholder="Jane Driver" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email" className="label-spaced text-muted-foreground">
          Email
        </Label>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password" className="label-spaced text-muted-foreground">
          Password
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
        />
        <p className="text-xs text-muted-foreground">At least 8 characters.</p>
      </div>
      {error && <FormError message={error} />}
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Creating account…" : "Create account"}
        <UserPlus className="size-4" />
      </button>

      <div className="border-t border-border/60 pt-5">
        <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          Already have an account?
        </p>
        <Link
          href="/login"
          className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-sm border border-border text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground"
        >
          Sign in
        </Link>
      </div>
    </form>
  );
}
