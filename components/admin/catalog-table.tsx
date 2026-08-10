"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, Search } from "lucide-react";
import type { Category } from "@/lib/db/schema";
import type { AdminProductRow, AdminProductSort } from "@/app/admin/queries";
import { bulkProductAction, type BulkProductAction } from "@/app/admin/actions";
import { ProductThumb } from "@/components/configurator/product-thumb";
import { Input } from "@/components/ui/input";
import { dangerButtonClasses, selectClasses, smallButtonClasses } from "./ui";
import { PER_PAGE_OPTIONS, type CatalogParams } from "./catalog-params";

const statusBadgeClasses: Record<string, string> = {
  draft: "border-border text-muted-foreground",
  active: "border-gold/50 text-gold",
  discontinued: "border-destructive/40 text-destructive",
};

function fmtMsrp(cents: number | null): string {
  if (cents == null) return "—";
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });
}

function buildUrl(base: CatalogParams, next: Partial<CatalogParams>): string {
  const merged = { ...base, ...next };
  const sp = new URLSearchParams();
  if (merged.q) sp.set("q", merged.q);
  if (merged.category) sp.set("category", merged.category);
  if (merged.status) sp.set("status", merged.status);
  if (merged.missingImage) sp.set("missingImage", "1");
  if (merged.sort !== "category" || merged.dir !== "asc") {
    sp.set("sort", merged.sort);
    sp.set("dir", merged.dir);
  }
  if (merged.page > 1) sp.set("page", String(merged.page));
  if (merged.per !== 25) sp.set("per", String(merged.per));
  const s = sp.toString();
  return s ? `/admin/catalog?${s}` : "/admin/catalog";
}

export function CatalogTable({
  rows,
  categories,
  total,
  params,
}: {
  rows: AdminProductRow[];
  categories: Category[];
  total: number;
  params: CatalogParams;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  /* -------------------- URL-driven filters -------------------- */

  const [search, setSearch] = useState(params.q);
  const [pushedQ, setPushedQ] = useState<string | null>(null);
  // Adjust-during-render: reset the input only on EXTERNAL q changes (nav,
  // clear-filters). Values we pushed ourselves must not clobber keystrokes
  // typed while the URL round-trip was in flight.
  const [lastQ, setLastQ] = useState(params.q);
  if (lastQ !== params.q) {
    setLastQ(params.q);
    if (params.q !== pushedQ) setSearch(params.q);
  }
  useEffect(() => {
    if (search === params.q) return;
    const t = setTimeout(() => {
      setPushedQ(search);
      router.replace(buildUrl(params, { q: search, page: 1 }));
    }, 300);
    return () => clearTimeout(t);
  }, [search, params, router]);

  const go = (next: Partial<CatalogParams>) =>
    router.push(buildUrl(params, next));

  const toggleSort = (col: AdminProductSort) =>
    go({
      sort: col,
      dir: params.sort === col && params.dir === "asc" ? "desc" : "asc",
      page: 1,
    });

  /* -------------------- selection -------------------- */

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [armed, setArmed] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const allRef = useRef<HTMLInputElement>(null);

  // Selection only ever refers to visible rows — prune when the page changes
  // so bulk actions can't hit products the admin can no longer see.
  const visibleIds = new Set(rows.map((r) => r.id));
  if ([...selected].some((id) => !visibleIds.has(id))) {
    setSelected(new Set([...selected].filter((id) => visibleIds.has(id))));
    setArmed(false);
  }

  useEffect(() => {
    if (!allRef.current) return;
    allRef.current.indeterminate =
      selected.size > 0 && selected.size < rows.length;
  }, [selected, rows.length]);

  const toggleAll = () =>
    setSelected(
      selected.size === rows.length
        ? new Set()
        : new Set(rows.map((r) => r.id)),
    );

  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const apply = (action: BulkProductAction) => {
    const ids = [...selected];
    setBulkError(null);
    startTransition(async () => {
      const res = await bulkProductAction(ids, action);
      if (!res.ok) {
        setBulkError(res.error ?? "Something went wrong.");
        return;
      }
      setSelected(new Set());
      setArmed(false);
      router.refresh();
    });
  };

  // Auto-disarm the delete confirm if the admin walks away.
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  /* -------------------- render -------------------- */

  const maxPage = Math.max(1, Math.ceil(total / params.per));
  const from = total === 0 ? 0 : (params.page - 1) * params.per + 1;
  const to = Math.min(total, params.page * params.per);
  const filtered = Boolean(
    params.q || params.category || params.status || params.missingImage,
  );

  const sortButton = (label: string, col: AdminProductSort) => {
    const active = params.sort === col;
    return (
      <button
        type="button"
        onClick={() => toggleSort(col)}
        className={`inline-flex items-center gap-1 transition-colors ${
          active ? "text-gold" : "hover:text-foreground"
        }`}
      >
        {label}
        {active &&
          (params.dir === "asc" ? (
            <ArrowUp className="size-3" />
          ) : (
            <ArrowDown className="size-3" />
          ))}
      </button>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute inset-y-0 left-2.5 my-auto size-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, slug, or brand…"
            className="w-64 pl-8"
          />
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <select
            value={params.status}
            onChange={(e) => go({ status: e.target.value, page: 1 })}
            className={`${selectClasses} w-36`}
          >
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="discontinued">Discontinued</option>
          </select>
          {/* Deep-linked from the dashboard queue; rendered as a real toggle
              so an arriving filter is visible and clearable, not invisible. */}
          <button
            type="button"
            onClick={() => go({ missingImage: !params.missingImage, page: 1 })}
            aria-pressed={params.missingImage}
            className={`inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-sm border px-3 text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
              params.missingImage
                ? "border-gold bg-gold/10 text-gold"
                : "border-border text-muted-foreground hover:border-gold/60 hover:text-foreground"
            }`}
          >
            No image
          </button>
          <select
            value={params.category}
            onChange={(e) => go({ category: e.target.value, page: 1 })}
            className={`${selectClasses} w-52`}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <span className="label-spaced text-muted-foreground">Per page</span>
          <select
            value={params.per}
            onChange={(e) => go({ per: Number(e.target.value), page: 1 })}
            className={`${selectClasses} w-20`}
          >
            {PER_PAGE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-sm border border-border/70 bg-card">
        <table className="w-full min-w-[720px] text-xs md:min-w-[820px] md:text-sm">
          <thead>
            <tr className="border-b border-border/70 text-left">
              <th className="w-10 px-2.5 py-2 md:px-4 md:py-3">
                <input
                  ref={allRef}
                  type="checkbox"
                  checked={rows.length > 0 && selected.size === rows.length}
                  onChange={toggleAll}
                  aria-label="Select all on this page"
                  className="size-4 accent-gold"
                />
              </th>
              <th className="label-spaced px-2.5 py-2 md:px-4 md:py-3 text-muted-foreground">
                {sortButton("Product", "name")}
              </th>
              <th className="label-spaced px-2.5 py-2 md:px-4 md:py-3 text-muted-foreground">
                {sortButton("Brand", "brand")}
              </th>
              <th className="label-spaced px-2.5 py-2 md:px-4 md:py-3 text-muted-foreground">
                {sortButton("Category", "category")}
              </th>
              <th className="label-spaced px-2.5 py-2 md:px-4 md:py-3 text-muted-foreground">
                {sortButton("Status", "status")}
              </th>
              <th className="label-spaced px-2.5 py-2 md:px-4 md:py-3 text-right text-muted-foreground">
                {sortButton("MSRP", "msrp")}
              </th>
              <th className="label-spaced px-2.5 py-2 md:px-4 md:py-3 text-right text-muted-foreground">
                {sortButton("Offers", "offers")}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr
                key={p.id}
                className={`border-b border-border/40 transition-colors last:border-0 ${
                  selected.has(p.id) ? "bg-gold/5" : "hover:bg-gold/5"
                }`}
              >
                <td className="px-2.5 py-2 md:px-4 md:py-2.5">
                  <input
                    type="checkbox"
                    checked={selected.has(p.id)}
                    onChange={() => toggleOne(p.id)}
                    aria-label={`Select ${p.name}`}
                    className="size-4 accent-gold"
                  />
                </td>
                <td className="px-2.5 py-2 md:px-4 md:py-2.5">
                  <div className="flex items-center gap-3">
                    <ProductThumb
                      imageUrl={p.imageUrl}
                      categoryId={p.categoryId}
                      name={p.name}
                      size={40}
                    />
                    <div>
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="font-medium text-foreground hover:text-gold"
                      >
                        {p.name}
                      </Link>
                      <span className="block text-xs text-muted-foreground">
                        {p.slug}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="px-2.5 py-2 md:px-4 md:py-2.5">{p.brand.name}</td>
                <td className="px-2.5 py-2 md:px-4 md:py-2.5">{p.category.singular}</td>
                <td className="px-2.5 py-2 md:px-4 md:py-2.5">
                  <span
                    className={`inline-flex rounded-sm border px-2 py-0.5 text-xs uppercase tracking-[0.12em] ${statusBadgeClasses[p.status] ?? statusBadgeClasses.draft}`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="px-2.5 py-2 md:px-4 md:py-2.5 text-right">{fmtMsrp(p.msrpCents)}</td>
                <td className="px-2.5 py-2 md:px-4 md:py-2.5 text-right">{p.offerCount}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-2.5 py-12 md:px-4 text-center text-muted-foreground"
                >
                  {filtered
                    ? "No products match these filters."
                    : "No products yet. Use the New Product menu in the admin bar to add the first one."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {total === 0 ? "0 products" : `Showing ${from}–${to} of ${total}`}
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => go({ page: params.page - 1 })}
            disabled={params.page <= 1}
            className={smallButtonClasses}
          >
            Prev
          </button>
          <span className="text-xs text-muted-foreground">
            Page {params.page} of {maxPage}
          </span>
          <button
            type="button"
            onClick={() => go({ page: params.page + 1 })}
            disabled={params.page >= maxPage}
            className={smallButtonClasses}
          >
            Next
          </button>
        </div>
      </div>

      <AnimatePresence>
        {selected.size > 0 && (
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-6 z-40 flex justify-center px-6"
          >
            <div className="flex flex-wrap items-center gap-3 rounded-sm border border-border bg-popover px-4 py-3 shadow-lg">
              <span className="text-sm font-medium">
                {selected.size} selected
              </span>
              <button
                type="button"
                onClick={() => apply("activate")}
                disabled={pending}
                className={smallButtonClasses}
              >
                Set active
              </button>
              <button
                type="button"
                onClick={() => apply("draft")}
                disabled={pending}
                className={smallButtonClasses}
              >
                Set draft
              </button>
              <button
                type="button"
                onClick={() => apply("discontinue")}
                disabled={pending}
                className={smallButtonClasses}
              >
                Discontinue
              </button>
              <button
                type="button"
                onClick={() => (armed ? apply("delete") : setArmed(true))}
                disabled={pending}
                className={dangerButtonClasses}
              >
                {armed ? `Confirm delete ${selected.size}` : "Delete"}
              </button>
              <button
                type="button"
                onClick={() => setSelected(new Set())}
                disabled={pending}
                className="text-xs uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-foreground"
              >
                Clear
              </button>
              {pending && (
                <span className="text-xs text-muted-foreground">Applying…</span>
              )}
              {bulkError && (
                <span className="text-xs text-destructive">{bulkError}</span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
