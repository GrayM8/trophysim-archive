import Link from "next/link";
import { formatPrice, getCategories } from "@/lib/configurator/queries";
import { getAdminProducts } from "./queries";
import {
  selectClasses,
  smallButtonClasses,
} from "@/components/configurator/admin/ui";

export const dynamic = "force-dynamic";

const statusBadgeClasses: Record<string, string> = {
  draft: "border-border text-muted-foreground",
  active: "border-gold/50 text-gold",
  discontinued: "border-destructive/40 text-destructive",
};

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category: categoryFilter } = await searchParams;
  const [categories, products] = await Promise.all([
    getCategories(),
    getAdminProducts(categoryFilter || undefined),
  ]);

  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <p className="label-spaced text-gold">New product</p>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/configurator/admin/products/new?category=${c.id}`}
              className={smallButtonClasses}
            >
              + {c.singular}
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label-spaced text-gold">Products</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {products.length} {products.length === 1 ? "product" : "products"}
              {categoryFilter ? " in this category" : " across all categories"} — all
              statuses.
            </p>
          </div>
          <form method="get" action="/configurator/admin" className="flex items-end gap-3">
            <div className="space-y-2">
              <label
                htmlFor="category"
                className="label-spaced block text-muted-foreground"
              >
                Category
              </label>
              <div className="w-56">
                <select
                  id="category"
                  name="category"
                  defaultValue={categoryFilter ?? ""}
                  className={selectClasses}
                >
                  <option value="">All categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" className={`${smallButtonClasses} h-10`}>
              Apply
            </button>
          </form>
        </div>

        <div className="overflow-x-auto rounded-sm border border-border/70 bg-card">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-border/70 text-left">
                <th className="label-spaced px-4 py-3 text-muted-foreground">Product</th>
                <th className="label-spaced px-4 py-3 text-muted-foreground">Brand</th>
                <th className="label-spaced px-4 py-3 text-muted-foreground">Category</th>
                <th className="label-spaced px-4 py-3 text-muted-foreground">Status</th>
                <th className="label-spaced px-4 py-3 text-right text-muted-foreground">
                  MSRP
                </th>
                <th className="label-spaced px-4 py-3 text-right text-muted-foreground">
                  Offers
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr
                  key={p.id}
                  className="border-b border-border/40 transition-colors last:border-0 hover:bg-gold/5"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/configurator/admin/products/${p.id}`}
                      className="font-medium text-foreground hover:text-gold"
                    >
                      {p.name}
                    </Link>
                    <span className="block text-xs text-muted-foreground">{p.slug}</span>
                  </td>
                  <td className="px-4 py-3">{p.brand.name}</td>
                  <td className="px-4 py-3">{p.category.singular}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-sm border px-2 py-0.5 text-xs uppercase tracking-[0.12em] ${statusBadgeClasses[p.status] ?? statusBadgeClasses.draft}`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">{formatPrice(p.msrpCents)}</td>
                  <td className="px-4 py-3 text-right">{p.offerCount}</td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-muted-foreground"
                  >
                    No products yet. Use a New-product button above to add the first
                    one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
