"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  History,
  PackageCheck,
  RotateCcw,
  Save,
  ChevronDown,
  Copy,
  Download,
  Link2,
  Plus,
  X,
} from "lucide-react";
import type { Category } from "@/lib/db/schema";
import type { ProductWithOffers } from "@/lib/configurator/queries";
import { evaluateBuild } from "@/lib/configurator/rules";
import { CompatPanel } from "@/components/configurator/compat-panel";
import { encodeListCode } from "@/lib/configurator/list-code";
import { site } from "@/lib/site";

/** Canonical host for the spelled-out permalink display. */
const SITE_HOST = site.url.replace(/^https?:\/\//, "");

const EASE = [0.22, 1, 0.36, 1] as const;

/** Shared popover animation for the toolbar menus. */
const menuMotion = {
  initial: { opacity: 0, y: -4 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -4 },
  transition: { duration: 0.18, ease: EASE },
} as const;

import { formatPrice } from "@/lib/configurator/format";
import { saveBuild } from "@/lib/configurator/actions";
import { track } from "@/lib/analytics";
import {
  readBuildHistory,
  readBuildIds,
  writeBuildIds,
  type BuildHistoryEntry,
} from "@/components/configurator/use-build";
import { ProductThumb } from "@/components/configurator/product-thumb";
import { OfferLink } from "@/components/configurator/offer-link";
import { Expand } from "@/components/motion/expand";

type Props = {
  categories: Category[];
  products: ProductWithOffers[];
  /** From a shared-build "customize" link (?load=slug) — overrides localStorage. */
  initialProductIds?: string[];
  /** From a product page "add to build" link (?add=id). */
  addProductId?: string;
};

function displayPriceOf(p: ProductWithOffers): number | null {
  return p.bestOffer?.priceCents ?? p.msrpCents;
}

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

  const categoryById = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const [ids, setIds] = useState<string[]>(() => initialProductIds ?? []);
  const [hydrated, setHydrated] = useState(false);
  // A saved permalink is only valid for the exact list it captured — editing
  // the list derives savedSlug back to null so Share can't copy a stale URL.
  const [saved, setSaved] = useState<{ slug: string; forIds: string } | null>(
    null,
  );
  const savedSlug =
    saved && saved.forIds === ids.join(",") ? saved.slug : null;
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const [confirmNew, setConfirmNew] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyEntries, setHistoryEntries] = useState<BuildHistoryEntry[]>([]);
  const exportRef = useRef<HTMLDivElement>(null);

  // Auto-disarm the start-new confirm if the user walks away.
  useEffect(() => {
    if (!confirmNew) return;
    const t = setTimeout(() => setConfirmNew(false), 4000);
    return () => clearTimeout(t);
  }, [confirmNew]);

  const completedFired = useRef(false);
  const seenIncompat = useRef<Set<string>>(new Set());
  const addHandled = useRef(false);

  useEffect(() => {
    if (!exportOpen) return;
    function onClick(e: MouseEvent) {
      if (!exportRef.current?.contains(e.target as Node)) setExportOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [exportOpen]);

  const historyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!historyOpen) return;
    function onClick(e: MouseEvent) {
      if (!historyRef.current?.contains(e.target as Node)) setHistoryOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [historyOpen]);

  /* Restore from localStorage (unless a shared build/list was loaded), then
     apply a ?add= deep link on top — merged so the add sees the hydrated
     list and its history snapshot is accurate. */
  useEffect(() => {
    let base = initialProductIds ?? [];
    if (!initialProductIds) {
      const stored = readBuildIds().filter((id) => productById.has(id));
      if (stored.length) base = stored;
    }
    if (addProductId && !addHandled.current) {
      addHandled.current = true;
      const product = productById.get(addProductId);
      if (product && !base.includes(product.id)) {
        const category = categories.find((c) => c.id === product.categoryId);
        const kept = category?.multi
          ? base
          : base.filter(
              (id) => productById.get(id)?.categoryId !== product.categoryId,
            );
        base = [...kept, product.id];
        track("part_added", {
          category: product.categoryId,
          product_slug: product.slug,
          price_cents: product.msrpCents,
          via: "deep-link",
        });
      }
      window.history.replaceState(null, "", "/builder");
    }
    setIds(base);
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Persist. */
  useEffect(() => {
    if (!hydrated) return;
    writeBuildIds(ids);
  }, [ids, hydrated]);

  const selected = useMemo(
    () =>
      ids
        .map((id) => productById.get(id))
        .filter((p): p is ProductWithOffers => Boolean(p)),
    [ids, productById],
  );

  /** Deterministic /list code for any set of product ids. */
  const codeForIds = useCallback(
    (list: string[]) =>
      encodeListCode(
        list
          .map((id) => productById.get(id))
          .filter((p): p is ProductWithOffers => Boolean(p))
          .map((p) => ({ numId: p.numId })),
      ),
    [productById],
  );
  const listCode = useMemo(() => codeForIds(ids), [codeForIds, ids]);

  function toggleHistory() {
    const next = !historyOpen;
    setHistoryOpen(next);
    if (next) setHistoryEntries(readBuildHistory());
  }

  function restoreHistory(entry: BuildHistoryEntry) {
    const valid = entry.ids.filter((id) => productById.has(id));
    // Labeled write first — the persist effect's follow-up write is a no-op diff.
    writeBuildIds(valid, "restore");
    setIds(valid);
    if (historyOpen) setHistoryEntries(readBuildHistory());
  }

  /** Render-time label for a history entry (survives product deletions). */
  function historyLabel(entry: BuildHistoryEntry): string {
    if (entry.a === "restore") return `Restored a ${entry.ids.length}-part version`;
    if (entry.a === "clear") return "Cleared the list";
    return entry.p ? (productById.get(entry.p)?.name ?? "a part") : "a part";
  }

  const selectedByCategory = useMemo(() => {
    const map = new Map<string, ProductWithOffers[]>();
    for (const p of selected) {
      const list = map.get(p.categoryId) ?? [];
      list.push(p);
      map.set(p.categoryId, list);
    }
    return map;
  }, [selected]);

  /**
   * Slots covered by another selected part (bundle wheels/pedals, cockpit
   * seats/mounts, integrated wheels). Rendered as a boxed hint on the empty
   * slot row and counted toward build completeness.
   */
  const inclusions = useMemo(() => {
    const map = new Map<string, { label: string; integrated: boolean }>();
    const has = (p: ProductWithOffers | undefined, key: string) =>
      p?.specs?.[key] === true;
    const base = selectedByCategory.get("wheelbase")?.[0];
    const cockpit = selectedByCategory.get("cockpit")?.[0];
    if (base) {
      if (has(base, "integratedWheel")) {
        map.set("wheel", {
          label: `Integrated into ${base.name} — not swappable`,
          integrated: true,
        });
      } else if (has(base, "includedWheel")) {
        map.set("wheel", { label: `Included with ${base.name}`, integrated: false });
      }
      if (has(base, "includedPedals")) {
        map.set("pedals", { label: `Included with ${base.name}`, integrated: false });
      }
    }
    if (cockpit) {
      if (has(cockpit, "seatIncluded")) {
        map.set("seat", { label: `Included with ${cockpit.name}`, integrated: false });
      }
      if (has(cockpit, "monitorMountIncluded")) {
        map.set("monitor-mount", {
          label: `Included with ${cockpit.name}`,
          integrated: false,
        });
      }
    }
    return map;
  }, [selectedByCategory]);

  const removeProduct = useCallback(
    (id: string) => {
      const product = productById.get(id);
      const next = ids.filter((x) => x !== id);
      setIds(next);
      if (product) {
        track("part_removed", {
          category: product.categoryId,
          product_slug: product.slug,
        });
      }
    },
    [ids, productById],
  );

  const { verdicts, platforms } = useMemo(
    () => evaluateBuild(selected, products),
    [selected, products],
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
    (c) =>
      (selectedByCategory.get(c.id)?.length ?? 0) > 0 || inclusions.has(c.id),
  );
  const complete =
    requiredCategories.length > 0 &&
    filledRequired.length === requiredCategories.length;

  const totalCents = selected.reduce(
    (sum, p) => sum + (displayPriceOf(p) ?? 0),
    0,
  );
  const unpriced = selected.filter((p) => displayPriceOf(p) === null).length;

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
    setSaved({ slug: result.slug, forIds: ids.join(",") });
    return result.slug;
  }, [ids, savedSlug]);

  async function handleSave() {
    const slug = await ensureSaved();
    if (!slug) return;
    track("build_saved", { slug, item_count: ids.length });
    setSaveFeedback("Saved — permalink below");
    setTimeout(() => setSaveFeedback(null), 2500);
  }

  async function handleShare() {
    track("build_shared", { list: listCode, item_count: ids.length });
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/list/${listCode}`,
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked — the permalink is still shown below.
    }
  }

  function handleStartNew() {
    if (!confirmNew) {
      setConfirmNew(true);
      return;
    }
    setConfirmNew(false);
    // Labeled write first — the persist effect's follow-up write is a no-op diff.
    writeBuildIds([], "clear");
    setIds([]);
    setSaved(null);
    setSaveError(null);
    if (historyOpen) setHistoryEntries(readBuildHistory());
  }

  function handleQuote() {
    track("quote_requested", { list: listCode, total_cents: totalCents });
    const params = new URLSearchParams({
      source: "configurator",
      list: listCode,
    });
    if (savedSlug) params.set("build", savedSlug);
    router.push(`/contact?${params.toString()}`);
  }

  async function handleExport(
    format: "text" | "markdown" | "markdown-file" | "csv",
  ) {
    setExportOpen(false);
    if (selected.length === 0) return;
    const slug = await ensureSaved();
    const link = slug ? `${window.location.origin}/builds/${slug}` : "";
    const rows = selected.map((p) => ({
      component: categoryById.get(p.categoryId)?.singular ?? p.categoryId,
      name: p.name,
      price: displayPriceOf(p),
      vendor: p.bestOffer?.vendor ?? "",
      url: p.bestOffer?.url ?? "",
    }));
    track("build_exported", { format, item_count: rows.length, slug });

    if (format === "csv") {
      const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
      const csv = [
        ["Component", "Product", "Price (USD)", "Vendor", "Vendor URL"].join(","),
        ...rows.map((r) =>
          [
            esc(r.component),
            esc(r.name),
            r.price !== null ? (r.price / 100).toFixed(2) : "",
            esc(r.vendor),
            esc(r.url),
          ].join(","),
        ),
        ["Total", "", (totalCents / 100).toFixed(2), "", esc(link)].join(","),
      ].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `trophysim-build-${slug ?? "draft"}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
      setExportFeedback("CSV downloaded");
    } else if (format === "markdown" || format === "markdown-file") {
      const md = [
        "# TrophySim rig build",
        "",
        "| Component | Product | Price |",
        "| --- | --- | --- |",
        ...rows.map(
          (r) => `| ${r.component} | ${r.name} | ${formatPrice(r.price)} |`,
        ),
        `| **Total** |  | **${formatPrice(totalCents)}** |`,
        "",
        ...(link ? [`[View this build](${link})`] : []),
      ].join("\n");
      if (format === "markdown-file") {
        const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `trophysim-build-${slug ?? "draft"}.md`;
        a.click();
        URL.revokeObjectURL(a.href);
        setExportFeedback("Markdown downloaded");
      } else {
        try {
          await navigator.clipboard.writeText(md);
          setExportFeedback("Markdown copied");
        } catch {
          setExportFeedback("Copy blocked by browser");
        }
      }
    } else {
      const text = [
        "TrophySim rig build",
        "",
        ...rows.map((r) => `${r.component}: ${r.name} — ${formatPrice(r.price)}`),
        "",
        `Total: ${formatPrice(totalCents)}`,
        ...(link ? [link] : []),
      ].join("\n");
      try {
        await navigator.clipboard.writeText(text);
        setExportFeedback("Copied as text");
      } catch {
        setExportFeedback("Copy blocked by browser");
      }
    }
    setTimeout(() => setExportFeedback(null), 2500);
  }


  return (
    <div className="space-y-6">
      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleQuote}
          disabled={selected.length === 0 || saving}
          className="group inline-flex h-11 items-center gap-2 rounded-sm border border-gold bg-gold px-6 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold disabled:opacity-50"
        >
          Get this built
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={selected.length === 0 || saving || Boolean(savedSlug)}
          className="inline-flex h-11 items-center gap-2 rounded-sm border border-border px-6 text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground disabled:opacity-50"
        >
          {savedSlug ? (
            <Check className="size-4 text-gold" />
          ) : (
            <Save className="size-4" />
          )}
          {saving ? "Saving…" : savedSlug ? "Saved" : "Save"}
        </button>
        <button
          type="button"
          onClick={handleShare}
          disabled={selected.length === 0 || saving}
          className="inline-flex h-11 items-center gap-2 rounded-sm border border-border px-6 text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground disabled:opacity-50"
        >
          {copied ? <Check className="size-4 text-gold" /> : <Link2 className="size-4" />}
          {copied ? "Link copied" : "Copy link"}
        </button>
        <div ref={exportRef} className="relative">
          <button
            type="button"
            onClick={() => setExportOpen((v) => !v)}
            disabled={selected.length === 0 || saving}
            aria-expanded={exportOpen}
            className="inline-flex h-11 items-center gap-2 rounded-sm border border-border px-5 text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground disabled:opacity-50"
          >
            Export
            <ChevronDown
              className={`size-4 transition-transform ${exportOpen ? "rotate-180" : ""}`}
            />
          </button>
          <AnimatePresence>
            {exportOpen && (
              <motion.div
                {...menuMotion}
                className="absolute left-0 top-full z-40 mt-1 w-48 rounded-sm border border-border bg-popover py-1 shadow-lg"
              >
                <ExportItem onClick={() => handleExport("text")} icon={Copy}>
                  Copy as text
                </ExportItem>
                <ExportItem onClick={() => handleExport("markdown")} icon={Copy}>
                  Copy as Markdown
                </ExportItem>
                <ExportItem
                  onClick={() => handleExport("markdown-file")}
                  icon={Download}
                >
                  Download Markdown
                </ExportItem>
                <ExportItem onClick={() => handleExport("csv")} icon={Download}>
                  Download CSV
                </ExportItem>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div ref={historyRef} className="relative">
          <button
            type="button"
            onClick={toggleHistory}
            aria-expanded={historyOpen}
            className="inline-flex h-11 items-center gap-2 rounded-sm border border-border px-5 text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground"
          >
            <History className="size-4" />
            History
            <ChevronDown
              className={`size-4 transition-transform ${historyOpen ? "rotate-180" : ""}`}
            />
          </button>
          <AnimatePresence>
            {historyOpen && (
              <motion.div
                {...menuMotion}
                className="absolute left-0 top-full z-40 mt-1 w-[22rem] max-w-[85vw] rounded-sm border border-border bg-popover px-4 py-3 shadow-lg"
              >
                <ul className="max-h-72 space-y-1.5 overflow-y-auto">
                  {historyEntries.length === 0 && (
                    <li className="text-xs text-muted-foreground">
                      No changes logged yet — add or remove parts and
                      they&rsquo;ll show up here.
                    </li>
                  )}
                  {historyEntries.slice(0, 30).map((entry, i) => (
                    <li
                      key={`${entry.t}-${i}`}
                      className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
                    >
                      <span className="w-16 shrink-0 font-mono text-muted-foreground">
                        {new Date(entry.t).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      <span
                        className={
                          entry.a === "remove" || entry.a === "clear"
                            ? "text-muted-foreground"
                            : "text-foreground/90"
                        }
                      >
                        {entry.a === "add"
                          ? "+"
                          : entry.a === "remove"
                            ? "−"
                            : entry.a === "restore"
                              ? "↺"
                              : "×"}{" "}
                        {historyLabel(entry)}
                      </span>
                      <span className="ml-auto flex items-center gap-3">
                        <Link
                          href={`/list/${codeForIds(entry.ids)}`}
                          className="text-muted-foreground underline-offset-4 transition-colors hover:text-gold hover:underline"
                        >
                          View
                        </Link>
                        <button
                          type="button"
                          onClick={() => restoreHistory(entry)}
                          className="text-muted-foreground underline-offset-4 transition-colors hover:text-gold hover:underline"
                        >
                          Restore
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <button
          type="button"
          onClick={handleStartNew}
          disabled={selected.length === 0}
          className={`inline-flex h-11 items-center gap-2 rounded-sm border px-5 text-sm font-medium uppercase tracking-[0.12em] transition-colors disabled:opacity-50 ${
            confirmNew
              ? "border-destructive/50 text-destructive hover:border-destructive"
              : "border-border text-foreground/80 hover:border-gold hover:text-foreground"
          }`}
        >
          <RotateCcw className="size-4" />
          {confirmNew ? "Confirm — clear list" : "Start new"}
        </button>
        {saveFeedback && <span className="text-xs text-gold">{saveFeedback}</span>}
        {exportFeedback && (
          <span className="text-xs text-gold">{exportFeedback}</span>
        )}
        {saveError && <p className="text-xs text-destructive">{saveError}</p>}
      </div>

      {/* Permalink bar — the deterministic list URL, spelled out live. */}
      <Expand show={selected.length > 0}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-sm border border-border/60 bg-muted/30 px-3 py-2">
          <Link2 className="size-3.5 shrink-0 text-muted-foreground" />
          <Link
            href={`/list/${listCode}`}
            className="break-all font-mono text-xs text-foreground/90 underline-offset-4 hover:text-gold hover:underline"
          >
            {SITE_HOST}/list/{listCode}
          </Link>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-gold"
          >
            {copied ? <Check className="size-3 text-gold" /> : <Copy className="size-3" />}
            {copied ? "Copied" : "Copy"}
          </button>
          {savedSlug && (
            <Link
              href={`/builds/${savedSlug}`}
              className="text-xs text-muted-foreground underline-offset-4 hover:text-gold hover:underline"
            >
              saved: /builds/{savedSlug}
            </Link>
          )}
        </div>
      </Expand>

      {/* Compatibility banner */}
      <Expand show={selected.length > 0}>
        <CompatPanel
          verdicts={verdicts}
          platforms={platforms}
          extra={
            <span className="text-muted-foreground">
              {filledRequired.length}/{requiredCategories.length} core parts
            </span>
          }
        />
      </Expand>

      {/* Build table */}
      <div className="overflow-x-auto rounded-sm border border-border/70 bg-card">
        <table className="w-full min-w-[780px] text-xs md:text-sm">
          <thead>
            <tr className="border-b border-border/60 text-left">
              <Th className="w-40">Component</Th>
              <Th>Selection</Th>
              <Th className="w-24 text-right">Base</Th>
              <Th className="w-28">Availability</Th>
              <Th className="w-24 text-right">Price</Th>
              <Th className="w-32">Where</Th>
              <Th className="w-10"> </Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {categories.map((category) => {
              const items = selectedByCategory.get(category.id) ?? [];
              const showChoose = category.multi || items.length === 0;
              return (
                <ComponentRows
                  key={category.id}
                  category={category}
                  items={items}
                  showChoose={showChoose}
                  incompatibleIds={incompatibleIds}
                  onRemove={removeProduct}
                  inclusion={inclusions.get(category.id)}
                />
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-border/60">
              <td colSpan={4} className="px-2.5 py-2 text-right font-medium md:px-4 md:py-3">
                Total:
              </td>
              <td className="px-2.5 py-2 text-right font-display text-lg font-semibold md:px-4 md:py-3">
                {formatPrice(totalCents)}
              </td>
              <td colSpan={2} className="px-2.5 py-2 text-xs text-muted-foreground md:px-4 md:py-3">
                {unpriced > 0
                  ? `${unpriced} unpriced item${unpriced > 1 ? "s" : ""}`
                  : ""}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="text-xs text-muted-foreground/70">
        Prices show the best listed vendor price, falling back to manufacturer
        MSRP. Some vendor links may be affiliate links — TrophySim may earn a
        commission. Installation is quoted separately.
      </p>
    </div>
  );
}

function ExportItem({
  onClick,
  icon: Icon,
  children,
}: {
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-foreground/90 transition-colors hover:bg-gold/10 hover:text-gold"
    >
      <Icon className="size-4" />
      {children}
    </button>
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
      className={`px-2.5 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground md:px-4 md:py-3 ${className}`}
    >
      {children}
    </th>
  );
}

function ComponentRows({
  category,
  items,
  showChoose,
  incompatibleIds,
  onRemove,
  inclusion,
}: {
  category: Category;
  items: ProductWithOffers[];
  showChoose: boolean;
  incompatibleIds: Set<string>;
  onRemove: (id: string) => void;
  inclusion?: { label: string; integrated: boolean };
}) {
  return (
    <>
      {items.map((p, i) => (
        <tr
          key={p.id}
          className={incompatibleIds.has(p.id) ? "bg-destructive/5" : undefined}
        >
          <td className="px-2.5 py-2 align-middle text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground md:px-4 md:py-3">
            {i === 0 ? category.singular : ""}
          </td>
          <td className="px-2.5 py-2 md:px-4 md:py-2.5">
            <span className="flex items-center gap-3">
              <ProductThumb
                imageUrl={p.imageUrl}
                categoryId={p.categoryId}
                name={p.name}
                size={40}
              />
              <Link
                href={`/parts/${p.categoryId}/${p.slug}`}
                className="font-medium hover:text-gold"
              >
                {p.name}
              </Link>
            </span>
          </td>
          <td className="px-2.5 py-2 text-right text-muted-foreground md:px-4 md:py-3">
            {formatPrice(p.msrpCents)}
          </td>
          <td className="px-2.5 py-2 md:px-4 md:py-3">
            {p.bestOffer ? (
              p.bestOffer.inStock ? (
                <span className="text-foreground/90">In stock</span>
              ) : (
                <span className="text-muted-foreground">Out of stock</span>
              )
            ) : (
              <span className="text-muted-foreground/60">—</span>
            )}
          </td>
          <td className="px-2.5 py-2 text-right font-medium md:px-4 md:py-3">
            {formatPrice(displayPriceOf(p))}
          </td>
          <td className="px-2.5 py-2 md:px-4 md:py-3">
            {p.bestOffer ? (
              <OfferLink
                href={p.bestOffer.url}
                vendor={p.bestOffer.vendor}
                productSlug={p.slug}
              >
                {p.bestOffer.vendor}
              </OfferLink>
            ) : (
              <span className="text-muted-foreground/60">—</span>
            )}
          </td>
          <td className="px-2.5 py-2 md:px-4 md:py-3">
            <button
              type="button"
              onClick={() => onRemove(p.id)}
              aria-label={`Remove ${p.name}`}
              className="rounded-sm p-1 text-muted-foreground transition-colors hover:text-destructive"
            >
              <X className="size-4" />
            </button>
          </td>
        </tr>
      ))}
      {showChoose && (
        <tr>
          <td className="px-2.5 py-2 align-middle text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground md:px-4 md:py-3">
            {items.length === 0 ? category.singular : ""}
          </td>
          <td colSpan={6} className="px-2.5 py-2 md:px-4 md:py-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/parts/${category.id}`}
                className="inline-flex h-9 items-center gap-2 rounded-sm border border-gold/50 px-4 text-xs font-semibold uppercase tracking-[0.12em] text-gold transition-colors hover:bg-gold hover:text-white"
              >
                <Plus className="size-3.5" />
                {items.length > 0
                  ? `Add another ${category.singular.toLowerCase()}`
                  : `Choose a ${category.singular.toLowerCase()}`}
              </Link>
              {inclusion && items.length === 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-sm border border-gold/25 bg-gold/5 px-2.5 py-1.5 text-xs text-muted-foreground">
                  <PackageCheck className="size-3.5 shrink-0 text-gold/70" />
                  {inclusion.label}
                </span>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

