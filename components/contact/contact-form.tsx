"use client";

import { Suspense, useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useSearchParams } from "next/navigation";
import { usePostHog } from "posthog-js/react";
import { CheckCircle2, AlertCircle, Mail, Wrench } from "lucide-react";
import { submitContact, type ContactState } from "@/app/contact/actions";
import { budgetLabels, audienceValues, budgetValues } from "@/lib/schemas";
import { site } from "@/lib/site";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Expand } from "@/components/motion/expand";

const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

const initialState: ContactState = { status: "idle" };

const audienceLabels: Record<(typeof audienceValues)[number], string> = {
  individual: "Individual",
  enterprise: "Team / enterprise",
};

export function ContactForm() {
  return (
    <Suspense fallback={<ContactFormInner source="" />}>
      <ContactFormWithSource />
    </Suspense>
  );
}

function ContactFormWithSource() {
  const searchParams = useSearchParams();
  const source = searchParams.get("source") ?? "";
  const build = searchParams.get("build") ?? "";
  const list = searchParams.get("list") ?? "";
  return <ContactFormInner source={source} build={build} list={list} />;
}

function ContactFormInner({
  source,
  build = "",
  list = "",
}: {
  source: string;
  build?: string;
  list?: string;
}) {
  const [state, formAction, pending] = useActionState(
    submitContact,
    initialState,
  );
  const ph = usePostHog();
  const captured = useRef(false);
  const [audience, setAudience] = useState<(typeof audienceValues)[number]>(
    () => (state.values?.audience === "enterprise" ? "enterprise" : "individual"),
  );

  useEffect(() => {
    if (!ph) return;
    if (state.status === "success" && state.event && !captured.current) {
      const { email, name, phone, audience, budget, source: src } = state.event;
      ph.identify(email, {
        name,
        ...(phone ? { phone } : {}),
        audience,
        budget,
      });
      ph.capture("lead_submitted", {
        audience,
        budget,
        source: src,
        has_phone: Boolean(phone),
      });
      captured.current = true;
    } else if (state.status === "error" && state.failureReason) {
      ph.capture("lead_failed", { reason: state.failureReason });
    }
  }, [state, ph]);

  if (state.status === "success") {
    return (
      <div className="rounded-sm border border-gold/40 bg-gold/5 p-10 text-center">
        <CheckCircle2 className="mx-auto size-10 text-gold" />
        <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight">
          Message received.
        </h2>
        <p className="mt-3 text-muted-foreground">{state.message}</p>

        <div className="mx-auto mt-8 max-w-sm space-y-3 text-left text-sm text-muted-foreground">
          <p className="label-spaced text-gold">What happens next</p>
          <ol className="list-decimal space-y-2 pl-5">
            <li>We review your inquiry and put together a recommendation.</li>
            <li>You hear back within 24 hours with a clear next step.</li>
            <li>If it&rsquo;s a fit, we schedule a discovery call.</li>
          </ol>
        </div>

        <div className="mt-8">
          <Link
            href="/"
            className="group inline-flex h-10 items-center gap-2 rounded-sm border border-border px-6 text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground"
          >
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  const err = state.fieldErrors ?? {};
  const val = state.values ?? {};

  return (
    <form key={state.status === "error" ? JSON.stringify(val) : "idle"} action={formAction} className="space-y-6" noValidate>
      <input type="hidden" name="source" value={source} />
      <input type="hidden" name="build" value={build} />
      <input type="hidden" name="list" value={list} />
      {build ? (
        <p className="rounded-sm border border-gold/40 bg-gold/5 px-4 py-3 text-sm text-muted-foreground">
          Your configurator build{" "}
          <Link
            href={`/builds/${build}`}
            target="_blank"
            className="font-medium text-gold underline underline-offset-4"
          >
            #{build}
          </Link>{" "}
          will be attached to this inquiry.
        </p>
      ) : list ? (
        <p className="rounded-sm border border-gold/40 bg-gold/5 px-4 py-3 text-sm text-muted-foreground">
          Your{" "}
          <Link
            href={`/list/${list}`}
            target="_blank"
            className="font-medium text-gold underline underline-offset-4"
          >
            parts list
          </Link>{" "}
          will be attached to this inquiry.
        </p>
      ) : (
        <div className="flex items-start gap-3 rounded-sm border border-border/70 bg-card px-4 py-3">
          <Wrench className="mt-0.5 size-4 shrink-0 text-gold" />
          <p className="text-sm text-muted-foreground">
            Already know exactly what you want?{" "}
            <Link
              href="/builder"
              className="font-medium text-gold underline underline-offset-4 hover:text-gold-soft"
            >
              Spec it in the parts builder
            </Link>{" "}
            and hit &ldquo;Get this built&rdquo; — the parts list attaches to
            your quote automatically.
          </p>
        </div>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Name" htmlFor="name" error={err.name}>
          <Input id="name" name="name" required autoComplete="name" defaultValue={val.name} placeholder="John Smith" />
        </Field>
        <Field label="Email" htmlFor="email" error={err.email}>
          <Input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            defaultValue={val.email}
            placeholder="john@company.com"
          />
        </Field>
      </div>

      <Field
        label="Phone (optional)"
        htmlFor="phone"
        error={err.phone}
      >
        <Input id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={val.phone} placeholder="(512) 555-0100" />
      </Field>

      <fieldset className="space-y-3">
        <legend className="label-spaced text-muted-foreground">
          You&rsquo;re inquiring as
        </legend>
        <div className="grid gap-3 md:grid-cols-2">
          {audienceValues.map((v) => (
            <label
              key={v}
              className="flex cursor-pointer items-center gap-3 rounded-sm border border-border bg-card px-4 py-3 transition-colors hover:border-gold/60 has-[input:checked]:border-gold has-[input:checked]:bg-gold/5"
            >
              <input
                type="radio"
                name="audience"
                value={v}
                required
                className="size-4 accent-gold"
                checked={audience === v}
                onChange={() => setAudience(v)}
              />
              <span className="text-sm font-medium">{audienceLabels[v]}</span>
            </label>
          ))}
        </div>
        {err.audience && <FieldError>{err.audience}</FieldError>}
      </fieldset>

      <Expand show={audience === "enterprise"}>
        <div className="space-y-5 pb-1">
          <Field label="Company" htmlFor="company" error={err.company}>
            <Input
              id="company"
              name="company"
              autoComplete="organization"
              defaultValue={val.company}
              placeholder="Circuit of the Americas"
            />
          </Field>
          <Field
            label="Company address (optional)"
            htmlFor="address"
            error={err.address}
          >
            <Input
              id="address"
              name="address"
              autoComplete="street-address"
              defaultValue={val.address}
              placeholder="9201 Circuit of the Americas Blvd, Austin, TX"
            />
          </Field>
        </div>
      </Expand>

      <Field label="Rough budget" htmlFor="budget" error={err.budget}>
        <select
          key={val.budget ?? "empty"}
          id="budget"
          name="budget"
          defaultValue={val.budget ?? ""}
          required
          className="h-10 w-full rounded-sm border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <option value="" disabled>
            Pick a range
          </option>
          {budgetValues.map((v) => (
            <option key={v} value={v}>
              {budgetLabels[v]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Tell us about the build" htmlFor="message" error={err.message}>
        <Textarea
          id="message"
          name="message"
          required
          defaultValue={val.message}
          rows={6}
          placeholder="Goals, space, what you've already got, what you've been driving — anything that helps us scope a good answer."
        />
      </Field>

      {turnstileSiteKey && (
        <>
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js"
            strategy="afterInteractive"
            async
            defer
          />
          <div
            className="cf-turnstile"
            data-sitekey={turnstileSiteKey}
            data-theme="auto"
          />
        </>
      )}

      {state.status === "error" && state.message && (
        <div className="flex items-start gap-2 rounded-sm border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-sm border border-gold bg-gold px-8 text-base font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold disabled:opacity-50 md:w-auto"
      >
        {pending ? "Sending…" : "Send inquiry"}
        <Mail className="size-4" />
      </button>

      <p className="text-xs text-muted-foreground">
        We&rsquo;ll get back to you within 24 hours. Prefer email?{" "}
        <a
          href={`mailto:${site.email.contact}`}
          className="font-medium text-gold underline underline-offset-4 hover:text-gold-soft"
        >
          {site.email.contact}
        </a>
      </p>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor} className="label-spaced text-muted-foreground">
        {label}
      </Label>
      {children}
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}

function FieldError({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-destructive">{children}</p>;
}
