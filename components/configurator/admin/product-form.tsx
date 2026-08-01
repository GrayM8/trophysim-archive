"use client";

import { useActionState, useMemo } from "react";
import {
  createProduct,
  updateProduct,
  type AdminActionState,
} from "@/app/configurator/admin/actions";
import type { Brand, Category, Product } from "@/lib/db/schema";
import {
  PLATFORM_LABELS,
  type Platform,
  type SpecField,
} from "@/lib/configurator/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  arr,
  checkLabelClasses,
  ErrorBanner,
  Field,
  FieldError,
  FieldHelp,
  primaryButtonClasses,
  selectClasses,
  str,
  SuccessBanner,
} from "./ui";

const initialState: AdminActionState = { ok: false };

const STATUS_VALUES = ["draft", "active", "discontinued"] as const;
const PLATFORM_VALUES: Platform[] = ["pc", "ps", "xbox"];

type FormValues = Record<string, string | string[]>;

export function ProductForm({
  mode,
  category,
  brands,
  product,
}: {
  mode: "create" | "edit";
  category: Category;
  brands: Brand[];
  product?: Product;
}) {
  const [state, formAction, pending] = useActionState(
    mode === "create" ? createProduct : updateProduct,
    initialState,
  );

  const defaults = useMemo(
    () => buildDefaults(product, category.specFields),
    [product, category.specFields],
  );
  const current: FormValues = { ...defaults, ...(state.values ?? {}) };
  const err = state.fieldErrors ?? {};

  return (
    <form
      key={state.values ? JSON.stringify(state.values) : "initial"}
      action={formAction}
      noValidate
      className="space-y-8"
    >
      {mode === "create" ? (
        <input type="hidden" name="categoryId" value={category.id} />
      ) : (
        <input type="hidden" name="productId" value={product?.id ?? ""} />
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Name" htmlFor="name" error={err.name}>
          <Input
            id="name"
            name="name"
            defaultValue={str(current.name)}
            placeholder="Gran Turismo DD Pro"
          />
        </Field>
        <Field label="Slug" htmlFor="slug" error={err.slug} help="kebab-case, unique">
          <Input
            id="slug"
            name="slug"
            defaultValue={str(current.slug)}
            placeholder="gran-turismo-dd-pro"
          />
        </Field>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <Field label="Brand" htmlFor="brandId" error={err.brandId}>
          <select
            id="brandId"
            name="brandId"
            defaultValue={str(current.brandId)}
            className={selectClasses}
          >
            <option value="" disabled>
              Pick a brand
            </option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Category"
          htmlFor="category-display"
          help={mode === "create" ? "Set by the New-product link." : "Fixed after creation."}
        >
          <div
            id="category-display"
            className="flex h-10 items-center rounded-sm border border-input bg-muted/30 px-3 text-sm text-muted-foreground"
          >
            {category.singular}
          </div>
        </Field>
        <Field label="Status" htmlFor="status" error={err.status}>
          <select
            id="status"
            name="status"
            defaultValue={str(current.status) || "draft"}
            className={selectClasses}
          >
            {STATUS_VALUES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Field label="MSRP" htmlFor="msrp" error={err.msrp} help="Dollars — stored as cents.">
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-xs text-muted-foreground">
              $
            </span>
            <Input
              id="msrp"
              name="msrp"
              type="number"
              step="0.01"
              min="0"
              defaultValue={str(current.msrp)}
              className="pl-6"
              placeholder="599.99"
            />
          </div>
        </Field>
        <Field label="Image URL" htmlFor="imageUrl" error={err.imageUrl}>
          <Input
            id="imageUrl"
            name="imageUrl"
            defaultValue={str(current.imageUrl)}
            placeholder="https://…"
          />
        </Field>
      </div>

      <Field label="Description" htmlFor="description" error={err.description}>
        <Textarea
          id="description"
          name="description"
          rows={5}
          defaultValue={str(current.description)}
        />
      </Field>

      <fieldset className="space-y-3">
        <legend className="label-spaced text-muted-foreground">Platforms</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {PLATFORM_VALUES.map((p) => (
            <label key={p} className={checkLabelClasses}>
              <input
                type="checkbox"
                name="platforms"
                value={p}
                defaultChecked={arr(current.platforms).includes(p)}
                className="size-4 accent-gold"
              />
              {PLATFORM_LABELS[p]}
            </label>
          ))}
        </div>
        {err.platforms && <FieldError>{err.platforms}</FieldError>}
      </fieldset>

      <fieldset className="space-y-5 rounded-sm border border-border/70 bg-card p-5">
        <legend className="label-spaced px-2 text-gold">
          {category.singular} specs
        </legend>
        {category.specFields.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No spec fields defined for this category.
          </p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {category.specFields.map((f) => (
              <SpecInput
                key={f.key}
                field={f}
                value={current[`spec_${f.key}`]}
                error={err[`spec_${f.key}`]}
              />
            ))}
          </div>
        )}
      </fieldset>

      {state.error && <ErrorBanner>{state.error}</ErrorBanner>}
      {state.ok && mode === "edit" && <SuccessBanner>Saved.</SuccessBanner>}

      <button type="submit" disabled={pending} className={primaryButtonClasses}>
        {pending
          ? "Saving…"
          : mode === "create"
            ? "Create product"
            : "Save changes"}
      </button>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Dynamic spec inputs                                                */
/* ------------------------------------------------------------------ */

function SpecInput({
  field,
  value,
  error,
}: {
  field: SpecField;
  value: string | string[] | undefined;
  error?: string;
}) {
  const name = `spec_${field.key}`;
  const labelText = field.required ? `${field.label} *` : field.label;

  if (field.type === "multiselect") {
    return (
      <fieldset className="space-y-2 md:col-span-2">
        <legend className="label-spaced text-muted-foreground">{labelText}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(field.options ?? []).map((opt) => (
            <label key={opt} className={checkLabelClasses}>
              <input
                type="checkbox"
                name={name}
                value={opt}
                defaultChecked={arr(value).includes(opt)}
                className="size-4 accent-gold"
              />
              {opt}
            </label>
          ))}
        </div>
        {field.help && <FieldHelp>{field.help}</FieldHelp>}
        {error && <FieldError>{error}</FieldError>}
      </fieldset>
    );
  }

  let control: React.ReactNode;
  switch (field.type) {
    case "number":
      control = (
        <div className="relative">
          <Input
            id={name}
            name={name}
            type="number"
            step="any"
            defaultValue={str(value)}
            className={field.unit ? "pr-12" : undefined}
          />
          {field.unit && (
            <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-xs text-muted-foreground">
              {field.unit}
            </span>
          )}
        </div>
      );
      break;
    case "boolean":
      control = (
        <select id={name} name={name} defaultValue={str(value)} className={selectClasses}>
          <option value="">—</option>
          <option value="true">Yes</option>
          <option value="false">No</option>
        </select>
      );
      break;
    case "select":
      control = (
        <select id={name} name={name} defaultValue={str(value)} className={selectClasses}>
          <option value="">—</option>
          {(field.options ?? []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      );
      break;
    default:
      control = <Input id={name} name={name} defaultValue={str(value)} />;
  }

  return (
    <Field label={labelText} htmlFor={name} error={error} help={field.help}>
      {control}
    </Field>
  );
}

/* ------------------------------------------------------------------ */
/* Defaults                                                           */
/* ------------------------------------------------------------------ */

function buildDefaults(
  product: Product | undefined,
  specFields: SpecField[],
): FormValues {
  const d: FormValues = {
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    brandId: product?.brandId ?? "",
    status: product?.status ?? "draft",
    msrp: product?.msrpCents != null ? String(product.msrpCents / 100) : "",
    imageUrl: product?.imageUrl ?? "",
    description: product?.description ?? "",
    platforms: [...(product?.platforms ?? ["pc"])],
  };
  for (const f of specFields) {
    const key = `spec_${f.key}`;
    const v = product?.specs?.[f.key];
    if (v == null) {
      d[key] = f.type === "multiselect" ? [] : "";
    } else if (Array.isArray(v)) {
      d[key] = v.map(String);
    } else if (typeof v === "boolean") {
      d[key] = v ? "true" : "false";
    } else {
      d[key] = String(v);
    }
  }
  return d;
}
