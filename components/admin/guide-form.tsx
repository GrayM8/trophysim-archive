"use client";

import { useActionState } from "react";
import {
  createGuide,
  deleteGuide,
  updateGuide,
  type AdminActionState,
} from "@/app/admin/actions";
import type { Guide } from "@/lib/db/schema";
import { tiers } from "@/lib/tiers";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  ErrorBanner,
  Field,
  SuccessBanner,
  arr,
  checkLabelClasses,
  dangerButtonClasses,
  primaryButtonClasses,
  selectClasses,
  str,
} from "@/components/admin/ui";

const initialState: AdminActionState = { ok: false };

export function GuideForm({
  guide,
  buildSlug,
}: {
  guide?: Guide;
  /** The referenced build's public slug (edit mode). */
  buildSlug?: string;
}) {
  const action = guide ? updateGuide : createGuide;
  const [state, formAction, pending] = useActionState(action, initialState);
  const err = state.fieldErrors ?? {};
  const v = state.values;
  void arr;

  return (
    <form
      key={state.error ? JSON.stringify(state.values) : "idle"}
      action={formAction}
      className="max-w-xl space-y-6"
      noValidate
    >
      {guide && <input type="hidden" name="guideId" value={guide.id} />}

      <Field label="Title" htmlFor="title" error={err.title}>
        <Input
          id="title"
          name="title"
          required
          defaultValue={v ? str(v.title) : (guide?.title ?? "")}
          placeholder="The Trophy Premium build"
        />
      </Field>

      <Field
        label="Slug"
        htmlFor="slug"
        error={err.slug}
        help="kebab-case, unique — becomes /guides/<slug>"
      >
        <Input
          id="slug"
          name="slug"
          required
          defaultValue={v ? str(v.slug) : (guide?.slug ?? "")}
          placeholder="trophy-premium-build"
        />
      </Field>

      <Field
        label="Tier"
        htmlFor="tier"
        error={err.tier}
        help="Optional — links the guide to a service package."
      >
        <select
          id="tier"
          name="tier"
          defaultValue={v ? str(v.tier) : (guide?.tier ?? "")}
          className={selectClasses}
        >
          <option value="">No tier</option>
          {tiers.map((tier) => (
            <option key={tier.name} value={tier.name}>
              {tier.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Blurb" htmlFor="blurb" error={err.blurb}>
        <Textarea
          id="blurb"
          name="blurb"
          required
          rows={4}
          defaultValue={v ? str(v.blurb) : (guide?.blurb ?? "")}
          placeholder="Who this build is for and why these parts."
        />
      </Field>

      <Field
        label="Build slug"
        htmlFor="buildSlug"
        error={err.buildSlug}
        help="Save the parts list in the builder, then paste the slug from its /builds/… permalink."
      >
        <Input
          id="buildSlug"
          name="buildSlug"
          required
          defaultValue={v ? str(v.buildSlug) : (buildSlug ?? "")}
          placeholder="x7k2m9ab41"
        />
      </Field>

      <Field label="Sort order" htmlFor="sortOrder" error={err.sortOrder}>
        <Input
          id="sortOrder"
          name="sortOrder"
          type="number"
          min={0}
          max={999}
          defaultValue={v ? str(v.sortOrder) : String(guide?.sortOrder ?? 0)}
          className="w-28"
        />
      </Field>

      <label className={checkLabelClasses}>
        <input
          type="checkbox"
          name="published"
          defaultChecked={v ? str(v.published) === "on" : (guide?.published ?? false)}
          className="size-4 accent-gold"
        />
        Published (visible on /guides)
      </label>

      {state.error && <ErrorBanner>{state.error}</ErrorBanner>}
      {state.ok && <SuccessBanner>Guide saved.</SuccessBanner>}

      <button type="submit" disabled={pending} className={primaryButtonClasses}>
        {pending ? "Saving…" : guide ? "Save guide" : "Create guide"}
      </button>
    </form>
  );
}

export function DeleteGuideButton({ guideId }: { guideId: string }) {
  const [state, formAction, pending] = useActionState(deleteGuide, initialState);
  return (
    <form action={formAction}>
      <input type="hidden" name="guideId" value={guideId} />
      {state.error && <ErrorBanner>{state.error}</ErrorBanner>}
      <button type="submit" disabled={pending} className={dangerButtonClasses}>
        {pending ? "Deleting…" : "Delete guide"}
      </button>
    </form>
  );
}
