import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPrice, getBrands, getOffers } from "@/lib/configurator/queries";
import { getAdminProduct } from "@/app/configurator/admin/queries";
import { ProductForm } from "@/components/configurator/admin/product-form";
import {
  DeleteOfferButton,
  OfferForm,
} from "@/components/configurator/admin/offer-form";
import { DeleteProductForm } from "@/components/configurator/admin/delete-product-form";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const row = await getAdminProduct(id);
  if (!row) notFound();

  const { product, brand, category } = row;
  const [brands, offers] = await Promise.all([getBrands(), getOffers(product.id)]);

  return (
    <div className="max-w-3xl space-y-12">
      <div>
        <Link
          href="/configurator/admin"
          className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-gold"
        >
          ← All products
        </Link>
        <p className="label-spaced mt-4 text-gold">Edit product</p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight">
          {product.name}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {brand.name} · {category.singular}
        </p>
      </div>

      <ProductForm mode="edit" product={product} category={category} brands={brands} />

      <section className="space-y-4">
        <div>
          <p className="label-spaced text-gold">Offers</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Vendor listings for this product — the public page shows the cheapest
            in-stock price.
          </p>
        </div>

        {offers.length === 0 ? (
          <p className="text-sm text-muted-foreground">No offers yet.</p>
        ) : (
          <ul className="divide-y divide-border/60 rounded-sm border border-border/70 bg-card">
            {offers.map((o) => (
              <li
                key={o.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{o.vendor}</p>
                  <a
                    href={o.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block max-w-full truncate text-xs text-muted-foreground transition-colors hover:text-gold"
                  >
                    {o.url}
                  </a>
                </div>
                <span className="font-medium">{formatPrice(o.priceCents)}</span>
                <span
                  className={
                    o.inStock
                      ? "text-xs uppercase tracking-[0.12em] text-gold"
                      : "text-xs uppercase tracking-[0.12em] text-muted-foreground"
                  }
                >
                  {o.inStock ? "In stock" : "Out of stock"}
                </span>
                <DeleteOfferButton offerId={o.id} />
              </li>
            ))}
          </ul>
        )}

        <OfferForm productId={product.id} />
      </section>

      <section className="space-y-4 rounded-sm border border-destructive/30 p-5">
        <p className="label-spaced text-destructive">Danger zone</p>
        <DeleteProductForm productId={product.id} productName={product.name} />
      </section>
    </div>
  );
}
