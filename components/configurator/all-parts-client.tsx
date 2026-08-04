"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Search,
  Star,
} from "lucide-react";
import type { Category } from "@/lib/db/schema";
import type { ProductWithOffers } from "@/lib/configurator/queries";
import { formatPrice } from "@/lib/configurator/format";
import { ProductThumb } from "@/components/configurator/product-thumb";

function displayPriceOf(p: ProductWithOffers): number | null {
  return p.bestOffer?.priceCents ?? p.msrpCents;
}

type SortKey = "product" | "brand" | "category" | "rating" | "price";
type SortDir = "asc" | "desc";

/** First-click direction per column — rating starts highest-first. */
const DEFAULT_DIR: Record<SortKey, SortDir> = {
  product: "asc",
  brand: "asc",
  category: "asc",
  rating: "desc",
  price: "asc",
};

/**
 * The full-catalog table at /parts — every active product across every
 * category, with client-side search, category + stock filters, and sortable
 * columns. No compare checkboxes here: comparison is same-category-only and
 * lives on the category choose tables.
 */
export function AllPartsClient({
  products,
  categories,
}: {
  products: ProductWithOffers[];
  categories: Category[];
}) {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(DEFAULT_DIR[key]);
    }
  }

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const rows = products.filter((p) => {
      if (
        needle &&
        !`${p.brand.name} ${p.name}`.toLowerCase().includes(needle)
      ) {
        return false;
      }
      if (categoryId !== "all" && p.categoryId !== categoryId) return false;
      if (inStockOnly && !p.bestOffer?.inStock) return false;
      return true;
    });
    if (!sortKey) return rows; // server order: brand A–Z, then name
    const dir = sortDir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      switch (sortKey) {
        case "product":
          return dir * a.name.localeCompare(b.name);
        case "brand":
          return (
            dir * a.brand.name.localeCompare(b.brand.name) ||
            a.name.localeCompare(b.name)
          );
        case "category":
          return (
            dir * a.category.name.localeCompare(b.category.name) ||
            a.name.localeCompare(b.name)
          );
        case "rating": {
          // Unrated parts sink to the bottom in either direction.
          if (a.ratingAvg === null && b.ratingAvg === null) return 0;
          if (a.ratingAvg === null) return 1;
          if (b.ratingAvg === null) return -1;
          return (
            dir * (a.ratingAvg - b.ratingAvg) || b.ratingCount - a.ratingCount
          );
        }
        case "price": {
          // Priceless parts sink to the bottom in either direction.
          const pa = displayPriceOf(a);
          const pb = displayPriceOf(b);
          if (pa === null && pb === null) return 0;
          if (pa === null) return 1;
          if (pb === null) return -1;
          return dir * (pa - pb);
        }
      }
    });
  }, [products, search, categoryId, inStockOnly, sortKey, sortDir]);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
            All parts
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            The complete catalog — every part we stock, spec, and install, in
            one table.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search parts…"
              className="h-9 w-52 rounded-sm border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 md:w-64"
            />
          </div>
          <select
            aria-label="Filter by category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="h-9 rounded-sm border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="size-4 accent-gold"
            />
            <span className="text-foreground/90">In stock only</span>
          </label>
        </div>
      </div>

      <p className="mb-2 text-xs text-muted-foreground">
        Showing {filtered.length} of {products.length} parts
      </p>
      <div className="overflow-x-auto rounded-sm border border-border/70 bg-card">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-border/60 text-left">
              <SortableTh
                label="Product"
                active={sortKey === "product"}
                dir={sortDir}
                onSort={() => handleSort("product")}
              />
              <SortableTh
                label="Brand"
                active={sortKey === "brand"}
                dir={sortDir}
                onSort={() => handleSort("brand")}
              />
              <SortableTh
                label="Category"
                active={sortKey === "category"}
                dir={sortDir}
                onSort={() => handleSort("category")}
              />
              <SortableTh
                label="Rating"
                active={sortKey === "rating"}
                dir={sortDir}
                onSort={() => handleSort("rating")}
              />
              <SortableTh
                label="Best price"
                active={sortKey === "price"}
                dir={sortDir}
                onSort={() => handleSort("price")}
                align="right"
              />
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {filtered.map((p) => (
              <tr key={p.id} className="transition-colors hover:bg-gold/5">
                <td className="px-4 py-2.5">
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
                <td className="px-4 py-3 text-muted-foreground">
                  {p.brand.name}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/parts/${p.categoryId}`}
                    className="text-muted-foreground transition-colors hover:text-gold"
                  >
                    {p.category.name}
                  </Link>
                </td>
                <td className="px-4 py-3">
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
                <td className="px-4 py-3 text-right">
                  <span className="font-medium">
                    {formatPrice(displayPriceOf(p))}
                  </span>
                  {p.bestOffer && !p.bestOffer.inStock && (
                    <span className="block text-xs text-muted-foreground">
                      Out of stock
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center text-muted-foreground"
                >
                  Nothing matches these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SortableTh({
  label,
  active,
  dir,
  onSort,
  align,
}: {
  label: string;
  active: boolean;
  dir: SortDir;
  onSort: () => void;
  align?: "right";
}) {
  const Icon = active
    ? dir === "asc"
      ? ChevronUp
      : ChevronDown
    : ChevronsUpDown;
  return (
    <th
      aria-sort={
        active ? (dir === "asc" ? "ascending" : "descending") : undefined
      }
      className={`px-4 py-3 text-[11px] font-medium ${align === "right" ? "text-right" : "text-left"}`}
    >
      <button
        type="button"
        onClick={onSort}
        className={`inline-flex items-center gap-1 uppercase tracking-[0.14em] transition-colors ${
          active ? "text-gold" : "text-muted-foreground hover:text-gold"
        }`}
      >
        {label}
        <Icon className="size-3" />
      </button>
    </th>
  );
}
