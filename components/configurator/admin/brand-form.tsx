"use client";

import { useActionState } from "react";
import { createBrand, type AdminActionState } from "@/app/configurator/admin/actions";
import { Input } from "@/components/ui/input";
import {
  ErrorBanner,
  Field,
  smallButtonClasses,
  str,
  SuccessBanner,
} from "./ui";

const initialState: AdminActionState = { ok: false };

export function BrandForm() {
  const [state, formAction, pending] = useActionState(createBrand, initialState);
  const err = state.fieldErrors ?? {};
  const val = state.values ?? {};

  return (
    <form
      key={state.ok ? "reset" : state.values ? JSON.stringify(state.values) : "initial"}
      action={formAction}
      noValidate
      className="space-y-4 rounded-sm border border-border/70 bg-card p-5"
    >
      <p className="label-spaced text-muted-foreground">Add brand</p>

      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Id" htmlFor="brand-id" error={err.id} help="kebab-case slug, e.g. moza">
          <Input id="brand-id" name="id" defaultValue={str(val.id)} placeholder="moza" />
        </Field>
        <Field label="Name" htmlFor="brand-name" error={err.name}>
          <Input
            id="brand-name"
            name="name"
            defaultValue={str(val.name)}
            placeholder="MOZA Racing"
          />
        </Field>
        <Field
          label="Website (optional)"
          htmlFor="brand-website"
          error={err.websiteUrl}
        >
          <Input
            id="brand-website"
            name="websiteUrl"
            defaultValue={str(val.websiteUrl)}
            placeholder="https://mozaracing.com"
          />
        </Field>
      </div>

      {state.error && <ErrorBanner>{state.error}</ErrorBanner>}
      {state.ok && <SuccessBanner>Brand added.</SuccessBanner>}

      <button type="submit" disabled={pending} className={smallButtonClasses}>
        {pending ? "Adding…" : "Add brand"}
      </button>
    </form>
  );
}
