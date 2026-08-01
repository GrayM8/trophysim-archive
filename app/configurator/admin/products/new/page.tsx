import Link from "next/link";
import { getBrands, getCategories, getCategory } from "@/lib/configurator/queries";
import { ProductForm } from "@/components/configurator/admin/product-form";
import { smallButtonClasses } from "@/components/configurator/admin/ui";

export const dynamic = "force-dynamic";

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category: categoryId } = await searchParams;
  const category = categoryId ? await getCategory(categoryId) : undefined;

  if (!category) {
    const categories = await getCategories();
    return (
      <div className="max-w-3xl space-y-6">
        <div>
          <p className="label-spaced text-gold">New product</p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight">
            Pick a category first.
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            The category decides which spec fields the product gets, and it can&rsquo;t
            change after creation.
          </p>
        </div>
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
      </div>
    );
  }

  const brands = await getBrands();

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <Link
          href="/configurator/admin"
          className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-gold"
        >
          ← All products
        </Link>
        <p className="label-spaced mt-4 text-gold">New product</p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight">
          New {category.singular.toLowerCase()}
        </h2>
      </div>

      {brands.length === 0 && (
        <p className="rounded-sm border border-border/70 bg-card px-4 py-3 text-sm text-muted-foreground">
          No brands yet — you&rsquo;ll need one before this product can save.{" "}
          <Link
            href="/configurator/admin/brands"
            className="font-medium text-gold underline underline-offset-4 hover:text-gold-soft"
          >
            Add a brand first.
          </Link>
        </p>
      )}

      <ProductForm mode="create" category={category} brands={brands} />
    </div>
  );
}
