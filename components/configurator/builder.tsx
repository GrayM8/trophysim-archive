"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Info,
  Link2,
  OctagonX,
  Plus,
  Search,
  X,
} from "lucide-react";
import type { Category } from "@/lib/db/schema";
import type { ProductWithRefs } from "@/lib/configurator/queries";
import type { Platform, Verdict } from "@/lib/configurator/types";
import { PLATFORM_LABELS } from "@/lib/configurator/types";
import { evaluateBuild } from "@/lib/configurator/rules";
import { formatPrice } from "@/lib/configurator/format";
import { saveBuild } from "@/app/configurator/actions";
import { track } from "@/lib/analytics";

const STORAGE_KEY = "trophysim-build-v1";

type Props = {
  categories: Category[];
  products: ProductWithRefs[];
  /** From a shared-build "customize" link (?load=slug) — overrides localStorage. */
  initialProductIds?: string[];
  /** From a product page "add to build" link (?add=id). */
  addProductId?: string;
};

export function Builder({
  categories,
  products,
  initialProductIds,
  addProductId,
}: Props) {
  const router = useRouter();
  const productById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products],
  );

  const [ids, setIds] = useState<string[]>(() => initialProductIds ?? []);
  const [hydrated, setHydrated] = useState(false);
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [savedSlug, setSavedSlug] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const completedFired = useRef(false);
  const seenIncompat = useRef<Set<string>>(new Set());
  const addHandled = useRef(false);

  /* Restore from localStorage (unless a shared build was loaded). */
  useEffect(() => {
    if (!initialProductIds) {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const stored = (JSON.parse(raw) as string[]).filter((id) =>
            productById.has(id),
          );
          if (stored.length) setIds(stored);
        }
      } catch {
        // Corrupt storage — start fresh.
      }
    }
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Persist. */
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // Storage full/blocked — non-fatal.
    }
  }, [ids, hydrated]);

  const selected = useMemo(
    () => ids.map((id) => productById.get(id)).filter((p): p is ProductWithRefs => Boolean(p)),
    [ids, productById],
  );

  const selectedByCategory = useMemo(() => {
    const map = new Map<string, ProductWithRefs[]>();
    for (const p of selected) {
      const list = map.get(p.categoryId) ?? [];
      list.push(p);
      map.set(p.categoryId, list);
    }
    return map;
  }, [selected]);

  const addProduct = useCallback(
    (product: ProductWithRefs) => {
      setIds((prev) => {
        if (prev.includes(product.id)) return prev;
        const category = categories.find((c) => c.id === product.categoryId);
        const next = category?.multi
          ? prev
          : prev.filter((id) => productById.get(id)?.categoryId !== product.categoryId);
        return [...next, product.id];
      });
      setSavedSlug(null);
      setOpenCategory(null);
      setQuery("");
      track("part_added", {
        category: product.categoryId,
        product_slug: product.slug,
        price_cents: product.msrpCents,
      });
    },
    [categories, productById],
  );

  const removeProduct = useCallback(
    (id: string) => {
      const product = productById.get(id);
      setIds((prev) => prev.filter((x) => x !== id));
      setSavedSlug(null);
      if (product) {
        track("part_removed", {
          category: product.categoryId,
          product_slug: product.slug,
        });
      }
    },
    [productById],
  );

  /* Handle ?add= from product pages, once. */
  useEffect(() => {
    if (!addProductId || addHandled.current) return;
    addHandled.current = true;
    const product = productById.get(addProductId);
    if (product) addProduct(product);
    window.history.replaceState(null, "", "/configurator");
  }, [addProductId, productById, addProduct]);

  const { verdicts, platforms } = useMemo(
    () => evaluateBuild(selected),
    [selected],
  );

  const incompatibleIds = useMemo(() => {
    const set = new Set<string>();
    for (const v of verdicts) {
      if (v.level === "incompatible") v.productIds.forEach((id) => set.add(id));
    }
    return set;
  }, [verdicts]);

  /* Funnel: fire each distinct incompatibility once. */
  useEffect(() => {
    for (const v of verdicts) {
      if (v.level !== "incompatible") continue;
      const key = `${v.rule}:${[...v.productIds].sort().join(",")}`;
      if (!seenIncompat.current.has(key)) {
        seenIncompat.current.add(key);
        track("incompatibility_hit", { rule: v.rule, products: v.productIds });
      }
    }
  }, [verdicts]);

  const requiredCategories = categories.filter((c) => c.required);
  const filledRequired = requiredCategories.filter(
    (c) => (selectedByCategory.get(c.id)?.length ?? 0) > 0,
  );
  const complete =
    requiredCategories.length > 0 &&
    filledRequired.length === requiredCategories.length;

  const totalCents = selected.reduce((sum, p) => sum + (p.msrpCents ?? 0), 0);
  const unpriced = selected.filter((p) => p.msrpCents === null).length;

  useEffect(() => {
    if (complete && !completedFired.current) {
      completedFired.current = true;
      track("build_completed", {
        total_cents: totalCents,
        platforms,
        item_count: selected.length,
      });
    }
  }, [complete, totalCents, platforms, selected.length]);

  const ensureSaved = useCallback(async (): Promise<string | null> => {
    if (savedSlug) return savedSlug;
    if (ids.length === 0) return null;
    setSaving(true);
    setSaveError(null);
    const result = await saveBuild({ productIds: ids, source: "configurator" });
    setSaving(false);
    if (!result.ok) {
      setSaveError(result.error);
      return null;
    }
    setSavedSlug(result.slug);
    return result.slug;
  }, [ids, savedSlug]);

  async function handleShare() {
    const slug = await ensureSaved();
    if (!slug) return;
    track("build_saved", { slug, item_count: ids.length });
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/configurator/build/${slug}`,
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked — the permalink is still shown below.
    }
  }

  async function handleQuote() {
    const slug = await ensureSaved();
    track("quote_requested", { slug, total_cents: totalCents });
    const params = new URLSearchParams({ source: "configurator" });
    if (slug) params.set("build", slug);
    router.push(`/contact?${params.toString()}`);
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
      {/* Slots */}
      <div className="space-y-4">
        {categories.map((category) => {
          const items = selectedByCategory.get(category.id) ?? [];
          const showChoose = category.multi || items.length === 0;
          const options = products.filter((p) => p.categoryId === category.id);
          const isOpen = openCategory === category.id;
          const filtered = query
            ? options.filter((p) =>
                `${p.brand.name} ${p.name}`.toLowerCase().includes(query.toLowerCase()),
              )
            : options;

          return (
            <section
              key={category.id}
              className="rounded-sm border border-border/70 bg-card"
            >
              <header className="flex items-center justify-between gap-3 border-b border-border/50 px-5 py-3">
                <div className="flex items-baseline gap-2">
                  <h2 className="font-display text-lg font-semibold tracking-tight">
                    {category.singular}
                  </h2>
                  {category.required && (
                    <span className="text-[10px] uppercase tracking-[0.16em] text-gold">
                      Core
                    </span>
                  )}
                </div>
                <Link
                  href={`/configurator/parts/${category.id}`}
                  className="text-xs text-muted-foreground underline-offset-4 hover:text-gold hover:underline"
                >
                  Browse all
                </Link>
              </header>

              <div className="divide-y divide-border/40">
                {items.map((p) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-3 px-5 py-3 ${
                      incompatibleIds.has(p.id) ? "bg-destructive/5" : ""
                    }`}
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/configurator/parts/${p.categoryId}/${p.slug}`}
                        className="block truncate text-sm font-medium hover:text-gold"
                      >
                        {p.name}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">
                        {specSummary(p, category)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="text-sm font-medium">
                        {formatPrice(p.msrpCents)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeProduct(p.id)}
                        aria-label={`Remove ${p.name}`}
                        className="rounded-sm p-1 text-muted-foreground transition-colors hover:text-destructive"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  </div>
                ))}

                {showChoose && (
                  <div className="px-5 py-3">
                    {isOpen ? (
                      <div className="space-y-3">
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                          <input
                            autoFocus
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={`Search ${category.name.toLowerCase()}…`}
                            className="h-10 w-full rounded-sm border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
                          />
                        </div>
                        <ul className="max-h-72 space-y-1 overflow-y-auto">
                          {filtered.length === 0 && (
                            <li className="px-2 py-3 text-sm text-muted-foreground">
                              Nothing matches — try the full{" "}
                              <Link
                                href={`/configurator/parts/${category.id}`}
                                className="text-gold underline underline-offset-4"
                              >
                                {category.name} listing
                              </Link>
                              .
                            </li>
                          )}
                          {filtered.map((p) => (
                            <li key={p.id}>
                              <button
                                type="button"
                                onClick={() => addProduct(p)}
                                className="flex w-full items-center justify-between gap-3 rounded-sm px-2 py-2 text-left transition-colors hover:bg-gold/10"
                              >
                                <span className="min-w-0">
                                  <span className="block truncate text-sm font-medium">
                                    {p.name}
                                  </span>
                                  <span className="block truncate text-xs text-muted-foreground">
                                    {specSummary(p, category)}
                                  </span>
                                </span>
                                <span className="shrink-0 text-sm">
                                  {formatPrice(p.msrpCents)}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenCategory(null);
                            setQuery("");
                          }}
                          className="text-xs uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenCategory(category.id);
                          setQuery("");
                        }}
                        className="inline-flex items-center gap-2 text-sm font-medium text-gold transition-colors hover:text-gold-soft"
                      >
                        <Plus className="size-4" />
                        {category.multi && items.length > 0
                          ? `Add another ${category.singular.toLowerCase()}`
                          : `Choose a ${category.singular.toLowerCase()}`}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Summary */}
      <aside className="h-fit space-y-4 lg:sticky lg:top-24">
        <div className="rounded-sm border border-border/70 bg-card p-5">
          <div className="flex items-baseline justify-between">
            <span className="label-spaced text-muted-foreground">Build total</span>
            <span className="font-display text-3xl font-semibold tracking-tight">
              {formatPrice(totalCents)}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            MSRP estimate{unpriced > 0 ? ` · ${unpriced} unpriced item${unpriced > 1 ? "s" : ""}` : ""} · installation quoted separately
          </p>

          <div className="mt-4 flex items-center gap-2">
            {(["pc", "ps", "xbox"] as Platform[]).map((platform) => {
              const active = platforms.includes(platform);
              return (
                <span
                  key={platform}
                  className={`rounded-sm border px-2 py-1 text-[10px] uppercase tracking-[0.16em] ${
                    active
                      ? "border-gold/60 bg-gold/10 text-gold"
                      : "border-border/60 text-muted-foreground/50 line-through"
                  }`}
                >
                  {PLATFORM_LABELS[platform]}
                </span>
              );
            })}
          </div>

          <p className="mt-2 text-xs text-muted-foreground">
            {filledRequired.length}/{requiredCategories.length} core parts chosen
          </p>

          <div className="mt-5 space-y-2">
            <button
              type="button"
              onClick={handleQuote}
              disabled={selected.length === 0 || saving}
              className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-sm border border-gold bg-gold px-6 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold disabled:opacity-50"
            >
              Get this built
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </button>
            <button
              type="button"
              onClick={handleShare}
              disabled={selected.length === 0 || saving}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-sm border border-border px-6 text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground disabled:opacity-50"
            >
              {copied ? <Check className="size-4 text-gold" /> : <Link2 className="size-4" />}
              {saving ? "Saving…" : copied ? "Link copied" : "Save & share"}
            </button>
          </div>

          {savedSlug && (
            <p className="mt-3 break-all text-xs text-muted-foreground">
              Permalink:{" "}
              <Link
                href={`/configurator/build/${savedSlug}`}
                className="text-gold underline underline-offset-4"
              >
                /configurator/build/{savedSlug}
              </Link>
            </p>
          )}
          {saveError && (
            <p className="mt-3 text-xs text-destructive">{saveError}</p>
          )}
        </div>

        {verdicts.length > 0 && (
          <div className="space-y-2 rounded-sm border border-border/70 bg-card p-5">
            <span className="label-spaced text-muted-foreground">
              Compatibility
            </span>
            <ul className="space-y-3 pt-1">
              {verdicts.map((v, i) => (
                <li key={`${v.rule}-${i}`} className="flex items-start gap-2 text-sm">
                  <VerdictIcon level={v.level} />
                  <span
                    className={
                      v.level === "incompatible"
                        ? "text-destructive"
                        : v.level === "warning"
                          ? "text-foreground/90"
                          : "text-muted-foreground"
                    }
                  >
                    {v.message}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="px-1 text-xs text-muted-foreground/70">
          Prices are manufacturer MSRPs for planning. Some outbound links on
          part pages may be affiliate links — TrophySim may earn a commission.
        </p>
      </aside>
    </div>
  );
}

function VerdictIcon({ level }: { level: Verdict["level"] }) {
  if (level === "incompatible") {
    return <OctagonX className="mt-0.5 size-4 shrink-0 text-destructive" />;
  }
  if (level === "warning") {
    return <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber" />;
  }
  return <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />;
}

/** Short spec line: first few meaningful spec values for this category. */
function specSummary(product: ProductWithRefs, category: Category): string {
  const parts: string[] = [];
  for (const field of category.specFields) {
    if (parts.length >= 3) break;
    const value = product.specs[field.key];
    if (value === undefined || value === null || value === "" || value === false) continue;
    if (value === true) {
      parts.push(field.label);
    } else if (Array.isArray(value)) {
      if (value.length) parts.push(value.join("/"));
    } else {
      parts.push(`${value}${field.unit ?? ""}`);
    }
  }
  return parts.join(" · ");
}
