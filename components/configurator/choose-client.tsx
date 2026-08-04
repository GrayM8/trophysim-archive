"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowLeftRight,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
} from "lucide-react";
import type { Category } from "@/lib/db/schema";
import type {
  ProductWithOffers,
  ProductWithRefs,
} from "@/lib/configurator/queries";
import type { SpecField } from "@/lib/configurator/types";
import { evaluateBuild } from "@/lib/configurator/rules";
import {
  columnSpecFields,
  formatPrice,
  formatSpecValue,
  humanizeSpecValue,
} from "@/lib/configurator/format";
import { track } from "@/lib/analytics";
import {
  readBuildIds,
  useBuildIds,
  withProductAdded,
  writeBuildIds,
} from "@/components/configurator/use-build";
import { ProductThumb } from "@/components/configurator/product-thumb";

function displayPriceOf(p: ProductWithOffers): number | null {
  return p.bestOffer?.priceCents ?? p.msrpCents;
}

type Sort = "price-asc" | "price-desc" | "rating" | "name";

/* -------------------- pagination (mirrors all-parts-client) -------------------- */

const PER_PAGE_OPTIONS = [25, 50, 100];
const DEFAULT_PER = 25;

function parsePage(raw: string | null): number {
  const n = Number(raw);
  return Number.isInteger(n) && n > 1 ? n : 1;
}

function parsePer(raw: string | null): number {
  const n = Number(raw);
  return PER_PAGE_OPTIONS.includes(n) ? n : DEFAULT_PER;
}

/** Compact secondary button (house style, matches this page's controls). */
const pagerButtonClasses =
  "inline-flex h-8 items-center rounded-sm border border-border px-3 text-xs font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground disabled:pointer-events-none disabled:opacity-50";

type ChooseProps = {
  category: Category;
  products: ProductWithOffers[];
  allProducts: ProductWithRefs[];
};

/**
 * Category choose table. Pagination is URL-driven (?page / ?per) like the
 * all-parts index, slicing client-side over the filtered list so the route
 * stays static (SSG + ISR). The useSearchParams read needs a Suspense
 * boundary — the fallback renders page 1 with defaults.
 */
export function ChooseClient(props: ChooseProps) {
  return (
    <Suspense
      fallback={<ChooseInner {...props} requestedPage={1} per={DEFAULT_PER} />}
    >
      <ChooseWithUrlState {...props} />
    </Suspense>
  );
}

function ChooseWithUrlState(props: ChooseProps) {
  const searchParams = useSearchParams();
  return (
    <ChooseInner
      {...props}
      requestedPage={parsePage(searchParams.get("page"))}
      per={parsePer(searchParams.get("per"))}
    />
  );
}

function ChooseInner({
  category,
  products,
  allProducts,
  requestedPage,
  per,
}: ChooseProps & {
  requestedPage: number;
  per: number;
}) {
  const router = useRouter();
  const pathname = usePathname();

  /** Merge page/per into the current URL, dropping defaults, keeping other params. */
  const setPageParams = (next: { page?: number; per?: number }) => {
    const sp = new URLSearchParams(window.location.search);
    const nextPage = next.page ?? requestedPage;
    const nextPer = next.per ?? per;
    if (nextPage > 1) sp.set("page", String(nextPage));
    else sp.delete("page");
    if (nextPer !== DEFAULT_PER) sp.set("per", String(nextPer));
    else sp.delete("per");
    const s = sp.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  };

  const listTopRef = useRef<HTMLDivElement>(null);
  /** Pager clicks change page, then glide back to the top of the list. */
  const goToPage = (p: number) => {
    setPageParams({ page: p });
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  /** Any filter/sort change lands back on page 1. */
  const resetPage = () => {
    if (new URLSearchParams(window.location.search).has("page")) {
      setPageParams({ page: 1 });
    }
  };

  /* Current build (SSR-safe reactive read from localStorage). */
  const buildIds = useBuildIds();

  const allById = useMemo(
    () => new Map(allProducts.map((p) => [p.id, p])),
    [allProducts],
  );

  /** The rest of the build, excluding items from this category (they'd be replaced). */
  const buildOthers = useMemo(
    () =>
      buildIds
        .map((id) => allById.get(id))
        .filter(
          (p): p is ProductWithRefs =>
            Boolean(p) && p!.categoryId !== category.id,
        ),
    [buildIds, allById, category.id],
  );

  /* Filters */
  const [search, setSearch] = useState("");
  const [compatOnly, setCompatOnly] = useState(true);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [compareSel, setCompareSel] = useState<Set<string>>(new Set());
  const [brandSel, setBrandSel] = useState<Set<string>>(new Set());
  const [specSel, setSpecSel] = useState<Record<string, Set<string>>>({});
  const [boolSel, setBoolSel] = useState<Set<string>>(new Set());
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [sort, setSort] = useState<Sort>("price-asc");

  const brands = useMemo(
    () =>
      [...new Map(products.map((p) => [p.brand.id, p.brand])).values()].sort(
        (a, b) => a.name.localeCompare(b.name),
      ),
    [products],
  );

  const optionFields = useMemo(
    () =>
      category.specFields.filter(
        (f) =>
          (f.type === "select" || f.type === "multiselect") &&
          (f.options?.length ?? 0) > 0,
      ),
    [category.specFields],
  );
  const boolFields = useMemo(
    () => category.specFields.filter((f) => f.type === "boolean"),
    [category.specFields],
  );

  const compatibility = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const p of products) {
      const { verdicts } = evaluateBuild([...buildOthers, p], allProducts);
      map.set(p.id, verdicts.every((v) => v.level !== "incompatible"));
    }
    return map;
  }, [products, buildOthers, allProducts]);

  const filtered = useMemo(() => {
    const min = priceMin ? Number(priceMin) * 100 : null;
    const max = priceMax ? Number(priceMax) * 100 : null;
    const needle = search.trim().toLowerCase();
    const rows = products.filter((p) => {
      if (
        needle &&
        !`${p.brand.name} ${p.name}`.toLowerCase().includes(needle)
      ) {
        return false;
      }
      if (compatOnly && !compatibility.get(p.id)) return false;
      if (inStockOnly && !p.bestOffer?.inStock) return false;
      if (brandSel.size > 0 && !brandSel.has(p.brand.id)) return false;
      const price = displayPriceOf(p);
      if (min !== null && (price === null || price < min)) return false;
      if (max !== null && (price === null || price > max)) return false;
      for (const [key, sel] of Object.entries(specSel)) {
        if (sel.size === 0) continue;
        const value = p.specs[key];
        const values = Array.isArray(value)
          ? value.map(String)
          : value === undefined || value === null
            ? []
            : [String(value)];
        if (!values.some((v) => sel.has(v))) return false;
      }
      for (const key of boolSel) {
        if (p.specs[key] !== true) return false;
      }
      return true;
    });
    return rows.sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "rating") {
        return (b.ratingAvg ?? -1) - (a.ratingAvg ?? -1) || b.ratingCount - a.ratingCount;
      }
      const pa = displayPriceOf(a) ?? Number.MAX_SAFE_INTEGER;
      const pb = displayPriceOf(b) ?? Number.MAX_SAFE_INTEGER;
      return sort === "price-asc" ? pa - pb : pb - pa;
    });
  }, [
    products,
    search,
    compatOnly,
    inStockOnly,
    compatibility,
    brandSel,
    specSel,
    boolSel,
    priceMin,
    priceMax,
    sort,
  ]);

  const total = filtered.length;
  const maxPage = Math.max(1, Math.ceil(total / per));
  // Clamp during render: if ?page strands past the filtered set, show the last page.
  const page = Math.min(requestedPage, maxPage);
  const from = total === 0 ? 0 : (page - 1) * per + 1;
  const to = Math.min(total, page * per);
  const pageRows = filtered.slice((page - 1) * per, page * per);

  // Normalize a stranded ?page in the URL to the clamped page.
  useEffect(() => {
    if (requestedPage <= maxPage) return;
    const sp = new URLSearchParams(window.location.search);
    if (maxPage > 1) sp.set("page", String(maxPage));
    else sp.delete("page");
    const s = sp.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  }, [requestedPage, maxPage, pathname, router]);

  function toggleCompare(slug: string) {
    setCompareSel((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else if (next.size < 4) next.add(slug);
      return next;
    });
  }

  const hiddenByCompat = useMemo(
    () => products.filter((p) => !compatibility.get(p.id)).length,
    [products, compatibility],
  );

  const columns = columnSpecFields(category.specFields, 4);

  function toggleSet<T>(set: Set<T>, value: T): Set<T> {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    return next;
  }

  function resetFilters() {
    setBrandSel(new Set());
    setSpecSel({});
    setBoolSel(new Set());
    setPriceMin("");
    setPriceMax("");
    resetPage();
  }

  function handleAdd(product: ProductWithOffers) {
    const next = withProductAdded(
      readBuildIds(),
      product,
      category.multi,
      (id) => allById.get(id)?.categoryId,
    );
    writeBuildIds(next);
    track("part_added", {
      category: product.categoryId,
      product_slug: product.slug,
      price_cents: product.msrpCents,
      via: "choose",
    });
    router.push("/builder");
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/builder"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-gold"
          >
            <ArrowLeft className="size-3.5" />
            Back to builder
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            {category.name}
          </h1>
          {category.description && (
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              {category.description}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPage();
              }}
              placeholder={`Search ${category.name.toLowerCase()}…`}
              className="h-9 w-52 rounded-sm border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 md:w-64"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="inline-flex h-9 items-center gap-2 rounded-sm border border-border px-3 text-xs font-medium uppercase tracking-[0.12em] text-foreground/80 lg:hidden"
          >
            <SlidersHorizontal className="size-3.5" />
            Filters
          </button>
          <label className="text-xs text-muted-foreground" htmlFor="sort">
            Sort
          </label>
          <select
            id="sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as Sort);
              resetPage();
            }}
            className="h-9 rounded-sm border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring"
          >
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="rating">Rating</option>
            <option value="name">Name</option>
          </select>
          <label className="text-xs text-muted-foreground" htmlFor="per-page">
            Per page
          </label>
          <select
            id="per-page"
            value={per}
            onChange={(e) =>
              setPageParams({ per: Number(e.target.value), page: 1 })
            }
            className="h-9 rounded-sm border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring"
          >
            {PER_PAGE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        {/* Filter sidebar */}
        <aside
          className={`${showFilters ? "block" : "hidden"} h-fit space-y-6 rounded-sm border border-border/70 bg-card p-5 lg:block`}
        >
          <div>
            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={compatOnly}
                onChange={(e) => {
                  setCompatOnly(e.target.checked);
                  resetPage();
                }}
                className="mt-0.5 size-4 accent-gold"
              />
              <span>
                <span className="block text-sm font-medium">
                  Compatibility filter
                </span>
                <span className="block text-xs text-muted-foreground">
                  {buildOthers.length === 0
                    ? "Nothing in your build to check against yet."
                    : hiddenByCompat > 0
                      ? `Hiding ${hiddenByCompat} incompatible part${hiddenByCompat > 1 ? "s" : ""}.`
                      : "All parts fit your current build."}
                </span>
              </span>
            </label>
          </div>

          <FilterGroup label="Availability">
            <FilterCheckbox
              label="In stock only"
              checked={inStockOnly}
              onChange={() => {
                setInStockOnly((v) => !v);
                resetPage();
              }}
            />
          </FilterGroup>

          <FilterGroup label="Price">
            <div className="flex items-center gap-2">
              <input
                type="number"
                inputMode="numeric"
                placeholder="Min"
                value={priceMin}
                onChange={(e) => {
                  setPriceMin(e.target.value);
                  resetPage();
                }}
                className="h-9 w-full rounded-sm border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring"
              />
              <span className="text-muted-foreground">–</span>
              <input
                type="number"
                inputMode="numeric"
                placeholder="Max"
                value={priceMax}
                onChange={(e) => {
                  setPriceMax(e.target.value);
                  resetPage();
                }}
                className="h-9 w-full rounded-sm border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring"
              />
            </div>
          </FilterGroup>

          <FilterGroup label="Brand">
            {brands.map((brand) => (
              <FilterCheckbox
                key={brand.id}
                label={brand.name}
                checked={brandSel.has(brand.id)}
                onChange={() => {
                  setBrandSel((s) => toggleSet(s, brand.id));
                  resetPage();
                }}
              />
            ))}
          </FilterGroup>

          {optionFields.map((field) => (
            <FilterGroup key={field.key} label={field.label}>
              {field.options!.map((option) => (
                <FilterCheckbox
                  key={option}
                  label={humanizeSpecValue(option)}
                  checked={specSel[field.key]?.has(option) ?? false}
                  onChange={() => {
                    setSpecSel((prev) => ({
                      ...prev,
                      [field.key]: toggleSet(
                        prev[field.key] ?? new Set<string>(),
                        option,
                      ),
                    }));
                    resetPage();
                  }}
                />
              ))}
            </FilterGroup>
          ))}

          {boolFields.length > 0 && (
            <FilterGroup label="Features">
              {boolFields.map((field) => (
                <FilterCheckbox
                  key={field.key}
                  label={field.label}
                  checked={boolSel.has(field.key)}
                  onChange={() => {
                    setBoolSel((s) => toggleSet(s, field.key));
                    resetPage();
                  }}
                />
              ))}
            </FilterGroup>
          )}

          <button
            type="button"
            onClick={resetFilters}
            className="text-xs uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-gold"
          >
            Reset filters
          </button>
        </aside>

        {/* Product table */}
        <div className="min-w-0">
          <div
            ref={listTopRef}
            className="scroll-mt-28 overflow-x-auto rounded-sm border border-border/70 bg-card"
          >
            <table className="w-full min-w-[620px] text-xs md:min-w-[720px] md:text-sm">
              <thead>
                <tr className="border-b border-border/60 text-left">
                  <Th className="w-px whitespace-nowrap text-center">
                    <span
                      className="inline-flex items-center gap-1.5"
                      title="Select 2–4 parts to compare side by side"
                    >
                      <ArrowLeftRight className="size-3" />
                      Compare
                    </span>
                  </Th>
                  <Th>Product</Th>
                  {columns.map((field) => (
                    <Th key={field.key}>{field.label}</Th>
                  ))}
                  <Th>Rating</Th>
                  <Th>Availability</Th>
                  <Th className="text-right">Price</Th>
                  <Th className="w-24"> </Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {pageRows.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-gold/5">
                    <td className="px-2 py-2 md:px-3 md:py-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={compareSel.has(p.slug)}
                        disabled={!compareSel.has(p.slug) && compareSel.size >= 4}
                        onChange={() => toggleCompare(p.slug)}
                        aria-label={`Add ${p.name} to comparison`}
                        title={
                          compareSel.has(p.slug)
                            ? "Remove from comparison"
                            : compareSel.size >= 4
                              ? "Comparison is full — 4 parts max"
                              : "Add to comparison"
                        }
                        className="size-4 cursor-pointer accent-gold disabled:cursor-not-allowed disabled:opacity-40"
                      />
                    </td>
                    <td className="px-2.5 py-2 md:px-4 md:py-2.5">
                      <span className="flex items-center gap-3">
                        <ProductThumb
                          imageUrl={p.imageUrl}
                          categoryId={p.categoryId}
                          name={p.name}
                          size={44}
                        />
                        <Link
                          href={`/parts/${p.categoryId}/${p.slug}`}
                          className="font-medium hover:text-gold"
                        >
                          {p.name}
                        </Link>
                      </span>
                    </td>
                    {columns.map((field: SpecField) => (
                      <td
                        key={field.key}
                        className="px-2.5 py-2 md:px-4 md:py-3 text-muted-foreground"
                      >
                        {formatSpecValue(field, p.specs) || "—"}
                      </td>
                    ))}
                    <td className="px-2.5 py-2 md:px-4 md:py-3">
                      {p.ratingCount > 0 && p.ratingAvg !== null ? (
                        <span className="inline-flex items-center gap-1">
                          <Star className="size-3.5 fill-gold stroke-gold" />
                          <span>{p.ratingAvg.toFixed(1)}</span>
                          <span className="text-xs text-muted-foreground">
                            ({p.ratingCount})
                          </span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground/60">—</span>
                      )}
                    </td>
                    <td className="px-2.5 py-2 md:px-4 md:py-3">
                      {p.bestOffer ? (
                        p.bestOffer.inStock ? (
                          <span className="text-foreground/90">In stock</span>
                        ) : (
                          <span className="text-muted-foreground">
                            Out of stock
                          </span>
                        )
                      ) : (
                        <span className="text-muted-foreground/60">—</span>
                      )}
                    </td>
                    <td className="px-2.5 py-2 md:px-4 md:py-3 text-right font-medium">
                      {formatPrice(displayPriceOf(p))}
                    </td>
                    <td className="px-2.5 py-2 md:px-4 md:py-3">
                      <button
                        type="button"
                        onClick={() => handleAdd(p)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-gold bg-gold px-3 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-all hover:bg-transparent hover:text-gold"
                      >
                        <Plus className="size-3.5" />
                        Add
                      </button>
                    </td>
                  </tr>
                ))}
                {total === 0 && (
                  <tr>
                    <td
                      colSpan={columns.length + 6}
                      className="px-2.5 py-10 md:px-4 text-center text-muted-foreground"
                    >
                      Nothing matches these filters
                      {compatOnly && hiddenByCompat > 0
                        ? " — try turning off the compatibility filter to see incompatible parts"
                        : ""}
                      .
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {total === 0
                ? `0 of ${products.length} ${category.name.toLowerCase()}`
                : `Showing ${from}–${to} of ${total} ${category.name.toLowerCase()}`}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => goToPage(page - 1)}
                disabled={page <= 1}
                className={pagerButtonClasses}
              >
                Prev
              </button>
              <span className="text-xs text-muted-foreground">
                Page {page} of {maxPage}
              </span>
              <button
                type="button"
                onClick={() => goToPage(page + 1)}
                disabled={page >= maxPage}
                className={pagerButtonClasses}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Floating compare bar */}
      <AnimatePresence>
      {compareSel.size >= 2 && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 bottom-6 z-40 flex justify-center px-6">
          <div className="flex items-center gap-3 rounded-sm border border-border bg-popover px-4 py-3 shadow-lg">
            <Link
              href={`/compare?p=${[...compareSel].join(",")}`}
              className="inline-flex h-9 items-center gap-2 rounded-sm border border-gold bg-gold px-5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
            >
              Compare {compareSel.size} parts
            </Link>
            <button
              type="button"
              onClick={() => setCompareSel(new Set())}
              className="text-xs uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground"
            >
              Clear
            </button>
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}

function Th({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <th
      className={`px-2.5 py-2 md:px-4 md:py-3 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground ${className}`}
    >
      {children}
    </th>
  );
}

function FilterGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="label-spaced mb-2 text-muted-foreground">{label}</p>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function FilterCheckbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="size-4 accent-gold"
      />
      <span className="text-foreground/90">{label}</span>
    </label>
  );
}
