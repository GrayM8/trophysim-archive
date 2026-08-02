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
  OTPField,
  primaryButton,
} from "@/components/auth/login-form";

export function SignupForm() {
  const router = useRouter();
  const [step, setStep] = useState<"details" | "verify">("details");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [creds, setCreds] = useState({ email: "", password: "" });

  async function handleDetails(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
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
          {pending ? "Verifying…" : "Verify email"}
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
    <form onSubmit={handleDetails} className="space-y-5" noValidate>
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
      <p className="text-sm text-muted-foreground">
        Already have an account?{" "}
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
