"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  OctagonX,
  Plus,
} from "lucide-react";
import type { ProductWithRefs } from "@/lib/configurator/queries";
import { evaluateBuild } from "@/lib/configurator/rules";
import { VerdictMessage } from "@/components/configurator/verdict-message";
import { fetchBuildProducts } from "@/lib/configurator/actions";
import { track } from "@/lib/analytics";
import {
  readBuildIds,
  useBuildIds,
  withProductAdded,
  writeBuildIds,
} from "@/components/configurator/use-build";

/**
 * "Does this fit your build?" — evaluates this product against the visitor's
 * current build (localStorage) using the rules engine, and offers the add
 * action. Lives on static product pages; build resolution happens through a
 * server action on mount.
 */
export function BuildFit({
  product,
  multi,
}: {
  product: ProductWithRefs;
  multi: boolean;
}) {
  const router = useRouter();
  const buildIds = useBuildIds();
  const inBuild = buildIds.includes(product.id);

  const otherIds = useMemo(
    () => buildIds.filter((id) => id !== product.id),
    [buildIds, product.id],
  );
  const otherKey = otherIds.join(",");

  const [fetched, setFetched] = useState<{
    key: string;
    products: ProductWithRefs[];
  }>({ key: "", products: [] });

  useEffect(() => {
    if (otherKey === "" || fetched.key === otherKey) return;
    let alive = true;
    fetchBuildProducts(otherIds).then((products) => {
      if (alive) setFetched({ key: otherKey, products });
    });
    return () => {
      alive = false;
    };
  }, [otherKey, otherIds, fetched.key]);

  const loading = otherKey !== "" && fetched.key !== otherKey;

  /** Simulate the build after adding: non-multi slots replace same-category items. */
  const relevantVerdicts = useMemo(() => {
    if (otherKey === "" || loading) return null;
    const others = fetched.products.filter(
      (p) => multi || p.categoryId !== product.categoryId,
    );
    const { verdicts } = evaluateBuild([...others, product]);
    return verdicts.filter((v) => v.productIds.includes(product.id));
  }, [otherKey, loading, fetched.products, multi, product]);

  function handleAdd() {
    const next = withProductAdded(
      readBuildIds(),
      product,
      multi,
      // Same-category replacement is handled via the fetched build products.
      (id) =>
        fetched.products.find((p) => p.id === id)?.categoryId ??
        (id === product.id ? product.categoryId : undefined),
    );
    writeBuildIds(next);
    track("part_added", {
      category: product.categoryId,
      product_slug: product.slug,
      price_cents: product.msrpCents,
      via: "product-page",
    });
    router.push("/builder");
  }

  return (
    <div className="space-y-3">
      {/* Fit summary */}
      {otherKey === "" ? (
        <p className="text-xs text-muted-foreground">
          Nothing in your build yet — this can start one.
        </p>
      ) : loading ? (
        <p className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" />
          Checking against your build…
        </p>
      ) : relevantVerdicts && relevantVerdicts.length > 0 ? (
        <ul className="space-y-1.5 text-xs">
          {relevantVerdicts.map((v, i) => (
            <li key={i} className="flex items-start gap-1.5">
              {v.level === "incompatible" ? (
                <OctagonX className="mt-0.5 size-3.5 shrink-0 text-destructive" />
              ) : v.level === "warning" ? (
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber" />
              ) : (
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
              )}
              <span
                className={
                  v.level === "incompatible"
                    ? "text-destructive"
                    : "text-muted-foreground"
                }
              >
                <VerdictMessage verdict={v} />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="inline-flex items-center gap-1.5 text-xs text-gold">
          <CheckCircle2 className="size-3.5" />
          Fits your current build.
        </p>
      )}

      {/* Action */}
      {inBuild ? (
        <Link
          href="/builder"
          className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-sm border border-gold/50 px-6 text-sm font-semibold uppercase tracking-[0.12em] text-gold transition-colors hover:bg-gold hover:text-white"
        >
          <Check className="size-4" />
          In your build — view it
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      ) : (
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-sm border border-gold bg-gold px-6 text-sm font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold"
        >
          <Plus className="size-4" />
          Add to build
        </button>
      )}
    </div>
  );
}
