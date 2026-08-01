"use client";

import { useActionState } from "react";
import {
  createOffer,
  deleteOffer,
  type AdminActionState,
} from "@/app/configurator/admin/actions";
import { Input } from "@/components/ui/input";
import {
  checkLabelClasses,
  dangerButtonClasses,
  ErrorBanner,
  Field,
  smallButtonClasses,
  str,
} from "./ui";

const initialState: AdminActionState = { ok: false };

export function OfferForm({ productId }: { productId: string }) {
  const [state, formAction, pending] = useActionState(createOffer, initialState);
  const err = state.fieldErrors ?? {};
  const val = state.values ?? {};

  return (
    <form
      key={state.ok ? "reset" : state.values ? JSON.stringify(state.values) : "initial"}
      action={formAction}
      noValidate
      className="space-y-4 rounded-sm border border-border/70 bg-card p-5"
    >
      <p className="label-spaced text-muted-foreground">Add offer</p>
      <input type="hidden" name="productId" value={productId} />

      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Vendor" htmlFor="vendor" error={err.vendor}>
          <Input
            id="vendor"
            name="vendor"
            defaultValue={str(val.vendor)}
            placeholder="Fanatec"
          />
        </Field>
        <Field label="URL" htmlFor="url" error={err.url}>
          <Input
            id="url"
            name="url"
            defaultValue={str(val.url)}
            placeholder="https://…"
          />
        </Field>
        <Field label="Price" htmlFor="price" error={err.price} help="Dollars.">
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-xs text-muted-foreground">
              $
            </span>
            <Input
              id="price"
              name="price"
              type="number"
              step="0.01"
              min="0"
              defaultValue={str(val.price)}
              className="pl-6"
              placeholder="599.99"
            />
          </div>
        </Field>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className={checkLabelClasses}>
          <input
            type="checkbox"
            name="inStock"
            defaultChecked={state.values ? val.inStock === "on" : true}
            className="size-4 accent-gold"
          />
          In stock
        </label>
        <button type="submit" disabled={pending} className={smallButtonClasses}>
          {pending ? "Adding…" : "Add offer"}
        </button>
      </div>

      {state.error && <ErrorBanner>{state.error}</ErrorBanner>}
    </form>
  );
}

export function DeleteOfferButton({ offerId }: { offerId: string }) {
  const [state, formAction, pending] = useActionState(deleteOffer, initialState);

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="offerId" value={offerId} />
      <button type="submit" disabled={pending} className={dangerButtonClasses}>
        {pending ? "Removing…" : "Delete"}
      </button>
      {state.error && <span className="text-xs text-destructive">{state.error}</span>}
    </form>
  );
}
