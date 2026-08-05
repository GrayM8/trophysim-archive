"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { Check, ImageUp, Loader2 } from "lucide-react";
import { upload } from "@vercel/blob/client";
import {
  createProduct,
  updateProduct,
  type AdminActionState,
} from "@/app/admin/actions";
import { checkSlug } from "@/app/admin/slug-actions";
import type { Brand, Category, Product } from "@/lib/db/schema";
import {
  PLATFORM_LABELS,
  type Platform,
  type SpecField,
} from "@/lib/configurator/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ProductThumb } from "@/components/configurator/product-thumb";
import {
  arr,
  checkLabelClasses,
  ErrorBanner,
  primaryButtonClasses,
  RowField,
  selectClasses,
  smallButtonClasses,
  str,
  SuccessBanner,
} from "./ui";

const initialState: AdminActionState = { ok: false };

const STATUS_VALUES = ["draft", "active", "discontinued"] as const;
const PLATFORM_VALUES: Platform[] = ["pc", "ps", "xbox"];
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type FormValues = Record<string, string | string[]>;

type SlugStatus =
  | { kind: "idle" }
  | { kind: "available" }
  | { kind: "taken"; suggestion: string }
  | { kind: "adopted"; base: string; slug: string };

function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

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

  // Name/slug are controlled for live slug generation; state survives the
  // remount-on-error key, so restored `values` still show what was typed.
  const [name, setName] = useState(() => str(current.name));
  const [slug, setSlug] = useState(() => str(current.slug));
  const [slugStatus, setSlugStatus] = useState<SlugStatus>({ kind: "idle" });
  const slugDirty = useRef(mode === "edit" || str(current.slug) !== "");
  const adoptedSlug = useRef<string | null>(null);

  function moveSlug(next: string) {
    if (next === slug) return;
    adoptedSlug.current = null;
    setSlug(next);
    setSlugStatus({ kind: "idle" });
  }

  function handleNameChange(v: string) {
    setName(v);
    if (mode === "create" && !slugDirty.current) moveSlug(slugify(v));
  }

  function handleSlugChange(v: string) {
    if (mode === "create" && v === "") {
      // Cleared — resume auto-generation from name.
      slugDirty.current = false;
      moveSlug(slugify(name));
    } else {
      slugDirty.current = true;
      moveSlug(v);
    }
  }

  // Debounced availability check. Advisory only — the create/update actions
  // still enforce uniqueness on write.
  useEffect(() => {
    if (adoptedSlug.current === slug) return; // suggestion already verified free
    if (!KEBAB.test(slug)) return;
    if (mode === "edit" && slug === product?.slug) return;
    let stale = false;
    const timer = setTimeout(async () => {
      const res = await checkSlug(
        slug,
        mode === "edit" ? product?.id : undefined,
      ).catch(() => null);
      if (stale || !res) return;
      if (res.available) {
        setSlugStatus({ kind: "available" });
      } else if (mode === "create" && !slugDirty.current) {
        adoptedSlug.current = res.suggestion;
        setSlug(res.suggestion);
        setSlugStatus({ kind: "adopted", base: slug, slug: res.suggestion });
      } else {
        setSlugStatus({ kind: "taken", suggestion: res.suggestion });
      }
    }, 350);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [slug, mode, product?.slug, product?.id]);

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

      <fieldset className="rounded-sm border border-border/70 bg-card px-5 py-1">
        <legend className="label-spaced px-2 text-gold">Product</legend>
        <RowField label="Name" htmlFor="name" error={err.name}>
          <Input
            id="name"
            name="name"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="Gran Turismo DD Pro"
          />
        </RowField>
        <RowField
          label="Slug"
          htmlFor="slug"
          error={err.slug}
          help={slugStatus.kind === "idle" ? "kebab-case, unique" : undefined}
        >
          <Input
            id="slug"
            name="slug"
            value={slug}
            onChange={(e) => handleSlugChange(e.target.value)}
            placeholder="gran-turismo-dd-pro"
          />
          {slugStatus.kind === "available" && (
            <p className="flex items-center gap-1 text-xs text-gold">
              <Check className="size-3" /> Available
            </p>
          )}
          {slugStatus.kind === "adopted" && (
            <p className="text-xs text-muted-foreground">
              {slugStatus.base} is taken — using {slugStatus.slug}
            </p>
          )}
          {slugStatus.kind === "taken" && (
            <p className="text-xs text-destructive">
              Already in use — try {slugStatus.suggestion}
            </p>
          )}
        </RowField>
        <RowField label="Brand" htmlFor="brandId" error={err.brandId}>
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
        </RowField>
        <RowField
          label="Category"
          htmlFor="category-display"
          help={mode === "create" ? "Set by the New Product menu." : "Fixed after creation."}
        >
          <div
            id="category-display"
            className="flex h-10 items-center rounded-sm border border-input bg-muted/30 px-3 text-sm text-muted-foreground"
          >
            {category.singular}
          </div>
        </RowField>
        <RowField label="Status" htmlFor="status" error={err.status}>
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
        </RowField>
        <RowField label="MSRP" htmlFor="msrp" error={err.msrp} help="Dollars — stored as cents.">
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
        </RowField>
        <ImageUrlField
          defaultValue={str(current.imageUrl)}
          error={err.imageUrl}
          slug={slug}
          categoryId={category.id}
          productName={name}
        />
        <RowField label="Description" htmlFor="description" error={err.description}>
          <Textarea
            id="description"
            name="description"
            rows={5}
            defaultValue={str(current.description)}
          />
        </RowField>
        <RowField label="Platforms" error={err.platforms}>
          <div className="flex flex-wrap gap-2">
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
        </RowField>
      </fieldset>

      <fieldset className="rounded-sm border border-border/70 bg-card px-5 py-1">
        <legend className="label-spaced px-2 text-gold">
          {category.singular} specs
        </legend>
        {category.specFields.length === 0 ? (
          <p className="py-3 text-sm text-muted-foreground">
            No spec fields defined for this category.
          </p>
        ) : (
          category.specFields.map((f) => (
            <SpecInput
              key={f.key}
              field={f}
              value={current[`spec_${f.key}`]}
              error={err[`spec_${f.key}`]}
            />
          ))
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
/* Image URL + upload                                                 */
/* ------------------------------------------------------------------ */

/** Only valid https URLs go through next/image (remotePatterns is https-only). */
function isPreviewableUrl(v: string): boolean {
  try {
    return new URL(v).protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Controlled Image URL input with an optional direct upload to Vercel Blob
 * (admin-gated token route, `products/` prefix) that fills the URL in. The
 * form still saves imageUrl through the normal create/update action.
 */
function ImageUrlField({
  defaultValue,
  error,
  slug,
  categoryId,
  productName,
}: {
  defaultValue: string;
  error?: string;
  slug: string;
  categoryId: string;
  productName: string;
}) {
  const [url, setUrl] = useState(defaultValue);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const blob = await upload(
        `products/${slug || "unassigned"}/${file.name}`,
        file,
        { access: "public", handleUploadUrl: "/api/blob/upload" },
      );
      setUrl(blob.url);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Upload failed — try again.",
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <RowField label="Image URL" htmlFor="imageUrl" error={error}>
      <div className="flex items-center gap-2">
        <Input
          id="imageUrl"
          name="imageUrl"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://…"
          className="flex-1"
        />
        {isPreviewableUrl(url) && (
          <ProductThumb
            imageUrl={url}
            categoryId={categoryId}
            name={productName || "Product image"}
          />
        )}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={uploading}
        className={smallButtonClasses}
      >
        {uploading ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <ImageUp className="size-3.5" />
        )}
        {uploading ? "Uploading…" : "Upload image"}
      </button>
      {uploadError && <p className="text-xs text-destructive">{uploadError}</p>}
    </RowField>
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
      <RowField label={labelText} error={error} help={field.help}>
        <div className="flex flex-wrap gap-2">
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
      </RowField>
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
    <RowField label={labelText} htmlFor={name} error={error} help={field.help}>
      {control}
    </RowField>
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
